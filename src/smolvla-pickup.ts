import {language,onLanguageChange} from './language.js';
import {mountAnchorReveal,mountTooltips} from './sv-tooltip.js';
import {PK} from './smolvla-pickup-data.js';
import {
 curvesSVG,curveFrame,fx,fy,series,run,epochOf,STYLE,PRESETS,datasetsSVG,boundSVG,histogram,ablationSVG,ablationRows,ablationValue,levelsSVG,
 DEFAULT_CURVES,type CurveState,type Metric,type XMode,type Preset,type DataMetric,type Joint,type Factor,type AMetric,type LevelView,
} from './smolvla-pickup-figures.js';

const root=document.querySelector<HTMLElement>('.pk-article');
if(root){
 const zh=()=>language==='zh';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 mountAnchorReveal(root);mountTooltips();

 /** Wire a segmented button group; returns a getter for the active value. */
 const segment=(fig:HTMLElement,attr:string,onChange:()=>void)=>{
  const group=fig.querySelector<HTMLElement>(`[data-${attr}]`);
  const buttons=[...(group?.querySelectorAll<HTMLButtonElement>('button')??[])];
  buttons.forEach(b=>b.addEventListener('click',()=>{buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));onChange();}));
  return ()=>buttons.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.value??'';
 };
 /** Reveal line plots from left to right the first time they enter the viewport. */
 const reveal=(host:Element)=>{
  const rect=host.querySelector<SVGRectElement>('.pk-reveal');if(!rect||reduce)return;
  rect.classList.add('is-hidden');
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){requestAnimationFrame(()=>rect.classList.remove('is-hidden'));io.disconnect();}},{threshold:.3});
  io.observe(host);
 };

 /* ---- curves explorer ---- */
 const cf=root.querySelector<HTMLElement>('[data-pk-figure="curves"]');
 if(cf){
  const plot=cf.querySelector<HTMLElement>('.pk-plot')!,readout=cf.querySelector<HTMLElement>('[data-pk-readout="curves"]')!;
  const logBox=cf.querySelector<HTMLInputElement>('[data-pk-log]')!;
  const playBtn=cf.querySelector<HTMLButtonElement>('[data-pk-play]');
  let state:CurveState={...DEFAULT_CURVES,solo:null},playTimer=0,playPos=0;
  const stopPlay=()=>{
   if(playTimer){window.clearInterval(playTimer);playTimer=0;}
   if(playBtn){playBtn.setAttribute('aria-pressed','false');playBtn.innerHTML='<span lang="en">Play</span><span lang="zh-CN">回放</span>';}
  };
  const getPreset=segment(cf,'pk-preset',()=>{stopPlay();state.solo=null;update();});
  const getMetric=segment(cf,'pk-metric',()=>{stopPlay();const m=getMetric() as Metric;logBox.checked=m==='train';logBox.disabled=m==='gap'||m==='clip';update();});
  const getX=segment(cf,'pk-x',()=>{stopPlay();update();});
  logBox.addEventListener('change',()=>{stopPlay();update();});

  const summary=()=>{
   const keys=state.solo?[state.solo]:PRESETS[state.preset];
   if(state.metric==='val'){
    const parts=keys.map(k=>{const r=run(k),v=r.val;let i=0;v.forEach((p,j)=>{if((p[1] as number)<(v[i][1] as number))i=j;});const last=v[v.length-1];
     return zh()?`${r.zh}：最低 ${(v[i][1] as number).toFixed(3)}（${v[i][0]/1000}k 步，${epochOf(r,v[i][0]).toFixed(1)} 轮），最新 ${(last[1] as number).toFixed(3)}`
      :`${r.en}: lowest ${(v[i][1] as number).toFixed(3)} (${v[i][0]/1000}k steps, ${epochOf(r,v[i][0]).toFixed(1)} epochs), latest ${(last[1] as number).toFixed(3)}`;});
    return parts.join(zh()?'；':'; ')+(zh()?'。':'.');
   }
   if(state.metric==='clip'){const parts=keys.map(k=>{const r=run(k),e=r.early.filter(x=>x[0]<=1000);const c=e.reduce((s,x)=>s+(x[2] as number),0)/e.length;return zh()?`${r.zh} 前 1k 步 ${(c*100).toFixed(0)}%`:`${r.en} ${(c*100).toFixed(0)}% in the first 1k steps`;});return parts.join(zh()?'；':'; ')+(zh()?'。':'.');}
   return zh()?'将指针移到图上或点击“回放”可同步对比各训练在同一位置的数值；点击右侧标签可单独高亮一条曲线。':'Hover over the plot or click Play to compare runs at the same position; click a right-margin label to solo one curve.';
  };

  let curDrawAt:((xv:number)=>void)|null=null;
  const update=(animate=true)=>{
   const m=getMetric() as Metric;
   logBox.disabled=m==='gap'||m==='clip';
   state={preset:getPreset() as Preset,metric:m,x:getX() as XMode,log:logBox.checked&&!logBox.disabled,solo:state.solo};
   plot.innerHTML=curvesSVG(state);readout.textContent=summary();bindHover(animate);
  };
  const bindHover=(animate:boolean)=>{
   const svgEl=plot.querySelector('svg')!,hit=svgEl.querySelector<SVGRectElement>('[data-pk-plot]')!,layer=svgEl.querySelector<SVGGElement>('[data-pk-hover]')!;
   const f=curveFrame(state);
   const drawAt=(xv:number)=>{
    const qx=fx(f,Math.max(f.x0,Math.min(f.x1,xv)));
    let html=`<path d="M${qx.toFixed(1)} ${f.T}V${f.B}" class="pk-cross"/>`,rows:string[]=[];
    const activeKeys=state.solo?[state.solo]:f.keys;
    for(const k of activeKeys){
     const s=series(run(k),state.metric,state.x).filter(v=>Number.isFinite(v[1])&&(!f.log||v[1]>0));if(!s.length)continue;
     let best=s[0];for(const v of s)if(Math.abs(v[0]-xv)<Math.abs(best[0]-xv))best=v;
     if(Math.abs(best[0]-xv)>(f.x1-f.x0)*.07)continue;
     html+=`<circle cx="${fx(f,best[0]).toFixed(1)}" cy="${fy(f,best[1]).toFixed(1)}" r="5" class="pk-dot" style="stroke:${STYLE[k].color}"/>`;
     const r=run(k),xl=state.x==='epochs'?(zh()?`${best[0].toFixed(1)} 轮`:`${best[0].toFixed(1)} ep`):`${Math.round(best[0])}k`;
     const val=state.metric==='clip'?`${(best[1]*100).toFixed(1)}%`:best[1].toFixed(state.metric==='train'?4:3);
     rows.push(`${zh()?r.zh:r.en} ${val} @ ${xl}`);
    }
    layer.innerHTML=html;if(rows.length)readout.textContent=rows.join(' · ');
   };
   curDrawAt=drawAt;
   hit.addEventListener('pointermove',(ev:PointerEvent)=>{
    stopPlay();
    const p=svgEl.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svgEl.getScreenCTM()!.inverse());
    drawAt(f.x0+(q.x-f.L)/(1000-f.R-f.L)*(f.x1-f.x0));
   });
   hit.addEventListener('pointerleave',()=>{if(!playTimer){layer.innerHTML='';readout.textContent=summary();}});
   svgEl.querySelectorAll<SVGGElement>('[data-pk-solo]').forEach(el=>{
    const toggle=()=>{stopPlay();const k=el.dataset.pkSolo!;state.solo=state.solo===k?null:k;update(false);};
    el.addEventListener('click',toggle);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
   });
   if(animate)reveal(plot);
  };
  playBtn?.addEventListener('click',()=>{
   if(playTimer){stopPlay();return;}
   const f=curveFrame(state);
   playPos=0;
   playBtn.setAttribute('aria-pressed','true');
   playBtn.innerHTML='<span lang="en">Pause</span><span lang="zh-CN">暂停</span>';
   const total=reduce?12:40;
   const tick=()=>{
    playPos++;
    const xv=f.x0+(f.x1-f.x0)*(playPos/total);
    curDrawAt?.(xv);
    if(playPos>=total)stopPlay();
   };
   tick();
   playTimer=window.setInterval(tick,reduce?350:110);
  });
  update();onLanguageChange(()=>{if(!playTimer)readout.textContent=summary();});
 }

 /* ---- dataset bars ---- */
 const df=root.querySelector<HTMLElement>('[data-pk-figure="datasets"]');
 if(df){const host=df.querySelector('.sv-diagram-scroll')!;const get=segment(df,'pk-dmetric',()=>{host.innerHTML=datasetsSVG(get() as DataMetric);});}

 /* ---- limit histogram ---- */
 const bf=root.querySelector<HTMLElement>('[data-pk-figure="bound"]');
 if(bf){
  const host=bf.querySelector('.sv-diagram-scroll')!,readout=bf.querySelector<HTMLElement>('[data-pk-readout="bound"]')!;
  const draw=()=>{const j=gj() as Joint,r=gr(),n=gn() as '1'|'0';host.innerHTML=boundSVG(r,j,n);
   const h=histogram(r,j,n),o=histogram(r,j,n==='1'?'0':'1');if(!h)return;
   readout.textContent=zh()?`${j}：标签位于限位 0.5 单位以内的 ${h.n} 个时间步中，${(h.beyond*100).toFixed(1)}% 的预测越过限位，中位偏差 ${h.median>0?'+':''}${h.median.toFixed(2)}。${o?`噪声 σ = ${n==='1'?'0':'1'} 时为 ${(o.beyond*100).toFixed(1)}%。`:''}`
    :`${j}: among ${h.n} steps whose label lies within 0.5 of the limit, ${(h.beyond*100).toFixed(1)}% of predictions pass it; median offset ${h.median>0?'+':''}${h.median.toFixed(2)}.${o?` With noise σ = ${n==='1'?'0':'1'}: ${(o.beyond*100).toFixed(1)}%.`:''}`;};
  const gj=segment(bf,'pk-joint',draw),gr=segment(bf,'pk-hrun',draw),gn=segment(bf,'pk-noise',draw);
  draw();onLanguageChange(draw);
 }

 /* ---- ablation ---- */
 const af=root.querySelector<HTMLElement>('[data-pk-figure="ablation"]');
 if(af){
  const host=af.querySelector('.sv-diagram-scroll')!,readout=af.querySelector<HTMLElement>('[data-pk-readout="ablation"]')!;
  const ametGrp=af.querySelector<HTMLElement>('[data-pk-amet]'),arunGrp=af.querySelector<HTMLElement>('[data-pk-arun]');
  const notes:Record<Factor,[string,string]>={
   step:['Later checkpoints fit training episodes more closely, raising out-of-range chunk frequency while narrowing overshoot amplitude.','越靠后的检查点越贴合训练回合，提高越界块占比同时缩小单步越界幅度。'],
   clamp:['Allowing logged soft clamping up to ±2–3 units lifts valid 200k chunk acceptance from 13%–25% to 99.7%–100% (±5 reaches 99.5%–99.6% on merged 100k) while lowering physical MAE.','允许 ±2–3 单位内的有记录软限幅，可将 200k 有效块通过率从 13%–25% 提至 99.7%–100%（合并 100k 在 ±5 达 99.5%–99.6%），同时降低物理 MAE。'],
   solver:['Varying Euler integration from 5 to 50 steps leaves chunk out-of-range rates near 80%–97%, ruling out solver discretization error.','将 Euler 积分从 5 步调至 50 步，越界块占比仍维持在 80%–97%，排除了离散积分误差。'],
   noise:['Setting initial noise σ = 0 removes sampling spread, yet 73%–96% of chunks still cross a limit due to a small systematic offset at the boundary.','将初始噪声设为 σ = 0 消除采样分散后，仍有 73%–96% 的动作块越界，源于速度场在限位处的微小系统偏移。'],
   data:['Every dataset with limit-pinned labels yields 61%–96% out-of-range chunks, with training episodes exceeding limits more often than held-out episodes.','所有含贴限位标签的数据集均产生 61%–96% 的越界块，且训练回合越界率高于留出回合。'],
   state:['Zeroing or shuffling residual base-velocity channels shifts 200k left-arm targets by 0.09–0.22 units—less than drawing a fresh noise seed (0.34).','将残留底盘速度置 0 或打乱仅令 200k 左臂目标偏移 0.09–0.22 单位，小于更换噪声种子的 0.34。'],
   lift:['On pickup06 and pickup07 (where lift state was kept with σ = 0.005–0.0006 mm), a +0.05 mm offset deflects left-arm targets by 6.0–8.1 units and doubles MAE; lift-excluded models shift by 0.00.','在保留极窄方差升降状态的 pickup06 与 pickup07 上，仅 +0.05 mm 偏移便使左臂偏转 6.0–8.1 单位且 MAE 翻倍；剔除升降的模型偏移为 0.00。'],
  };
  const fmtV=(v:number,m:AMetric)=>m==='mae'?v.toFixed(2):`${(v*100).toFixed(1)}%`;
  const stateDelta=(r:string)=>{const d=PK.deltas as Record<string,number>;const g=(k:string)=>d[`${r}_200k_val_${k}`];
   const s=g('seed'),b0=g('base0'),bp=g('baseperm'),gs=g('grip_shift');if(s==null)return '';
   return zh()?` 左臂均值变化：换种子 ${s.toFixed(2)}，底盘置 0 ${b0?.toFixed(2)}，打乱 ${bp?.toFixed(2)}，夹爪 +1 ${gs?.toFixed(2)}。`
    :` Mean left-arm shift: new seed ${s.toFixed(2)}, base 0 ${b0?.toFixed(2)}, shuffled ${bp?.toFixed(2)}, gripper +1 ${gs?.toFixed(2)}.`;};
  const draw=()=>{const f=gf() as Factor,m=gm() as AMetric,r=gr() as 'p08'|'p09';
   const special=f==='clamp'||f==='lift';
   if(ametGrp)ametGrp.hidden=special;
   if(arunGrp)arunGrp.hidden=special||f==='data';
   host.innerHTML=ablationSVG(f,m,r);
   const rows=ablationRows(f,r);const vals=rows.map(x=>ablationValue(x.val,m)).filter((v):v is number=>v!=null);
   const extra=vals.length?(zh()?` 留出范围 ${fmtV(Math.min(...vals),m)}–${fmtV(Math.max(...vals),m)}。`:` Held-out range ${fmtV(Math.min(...vals),m)}–${fmtV(Math.max(...vals),m)}.`):'';
   readout.textContent=(zh()?notes[f][1]:notes[f][0])+extra+(f==='state'?stateDelta(r):'');};
  const gf=segment(af,'pk-factor',draw),gm=segment(af,'pk-amet',draw),gr=segment(af,'pk-arun',draw);
  draw();onLanguageChange(draw);
 }

 /* ---- loss level vs physical error & cross-session ---- */
 const lf=root.querySelector<HTMLElement>('[data-pk-figure="levels"]');
 if(lf){
  const host=lf.querySelector('.sv-diagram-scroll')!,readout=lf.querySelector<HTMLElement>('[data-pk-readout="levels"]');
  const notes:Record<LevelView,[string,string]>={
   scatter:['pickup_09 ends 37% higher in validation flow loss than pickup_09_02 (0.638 vs. 0.467) yet achieves 12% lower physical joint MAE (4.85 vs. 5.52). Hover markers for exact statistics.','pickup_09 最终验证损失比 pickup_09_02 高 37%（0.638 对比 0.467），物理关节 MAE 却低 12%（4.85 对比 5.52）。悬停圆点可查看精确数值。'],
   norm:['In normalized coordinates (RMSE ÷ σ)², low-variance wrist channels dominate: pickup_09 wrist_roll reaches 0.79 (σ = 2.9) vs. 0.35 on pickup_09_02 (σ = 3.9).','在归一化平方误差 (RMSE ÷ σ)² 中，小方差腕部关节占主导：pickup_09 的 wrist_roll 达 0.79（σ = 2.9），而 pickup_09_02 仅 0.35（σ = 3.9）。'],
   phys:['In calibrated physical units, shoulder_lift and elbow_flex carry 4–6× larger RMSE (13–19 units) than wrist_roll (2.3–2.7 units), inverting the normalized ranking.','在标定物理单位下，shoulder_lift 与 elbow_flex 的 RMSE（13–19 单位）比 wrist_roll（2.3–2.7 单位）大 4–6 倍，与归一化排序相反。'],
   cross:['Single-session models lose 84%–169% MAE on the unseen session while their out-of-range chunk rate drops. Merging cuts cross-session MAE by 34%–58%.','单批模型评测到未见批次时 MAE 上升 84%–169%，但越界块占比反而下降。合并两批后跨批次 MAE 降低 34%–58%。'],
   cameras:['Across EDU 3- and 4-camera runs, swapping forward_right barely moves left-arm commands (+0.19 to +0.42 MAE). Merging two sessions doubles to triples visual grounding on primary front and wrist views.','在 EDU 三相机与四相机模型中，替换右前视几乎不改变左臂输出（+0.19 至 +0.42 MAE）。合并两批数据将主前视与腕部画面的视觉依赖强度提升 2–3 倍。'],
   horizon:['Replanning every 15 steps (0.50 s) instead of executing all 50 steps (1.67 s) lowers open-loop left-arm MAE by 27%–33% across every evaluated checkpoint.','将执行窗口从 50 步（1.67 s）缩至 15 步（0.50 s）再重规划，可在所有评测检查点上将开环左臂 MAE 降低 27%–33%。'],
  };
  const draw=()=>{const v=get() as LevelView;host.innerHTML=levelsSVG(v);if(readout)readout.textContent=zh()?notes[v][1]:notes[v][0];};
  const get=segment(lf,'pk-lview',draw);
  draw();onLanguageChange(draw);
 }
}
