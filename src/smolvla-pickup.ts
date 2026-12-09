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
 const setSegment=(fig:HTMLElement,attr:string,val:string)=>{
  const group=fig.querySelector<HTMLElement>(`[data-${attr}]`);
  group?.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===val)));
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
  const getPreset=segment(cf,'pk-preset',()=>{
   stopPlay();state.solo=null;
   const pr=getPreset() as Preset;
   if(pr==='algo'){setSegment(cf,'pk-metric','rel');setSegment(cf,'pk-x','epochs');logBox.checked=false;}
   else if(pr==='views'||pr==='precision'){setSegment(cf,'pk-metric','val');setSegment(cf,'pk-x','epochs');logBox.checked=false;}
   update();
  });
  const getMetric=segment(cf,'pk-metric',()=>{stopPlay();const m=getMetric() as Metric;logBox.checked=m==='train';logBox.disabled=m==='gap'||m==='clip';update();});
  const getX=segment(cf,'pk-x',()=>{stopPlay();update();});
  logBox.addEventListener('change',()=>{stopPlay();update();});

  const summary=()=>{
   const keys=state.solo?[state.solo]:PRESETS[state.preset];
   if(state.metric==='val'||state.metric==='rel'){
    const parts=keys.map(k=>{const r=run(k),v=r.val;let i=0;v.forEach((p,j)=>{if((p[1] as number)<(v[i][1] as number))i=j;});const last=v[v.length-1];
     const ratio=(last[1] as number)/(v[i][1] as number);
     if(state.metric==='rel')return zh()?`${r.zh}：终点 ${ratio.toFixed(2)}× 最低值`:`${r.en}: final ${ratio.toFixed(2)}× min`;
     return zh()?`${r.zh}：最低 ${(v[i][1] as number).toFixed(3)}（${epochOf(r,v[i][0]).toFixed(1)} 轮），终点 ${(last[1] as number).toFixed(3)}`
      :`${r.en}: min ${(v[i][1] as number).toFixed(3)} (${epochOf(r,v[i][0]).toFixed(1)} ep), final ${(last[1] as number).toFixed(3)}`;});
    return parts.join(zh()?'；':'; ')+(zh()?'。':'.');
   }
   return zh()?'悬停曲线或点击“回放”可同步对比数值；点击右侧标签可单独高亮一条曲线。':'Hover over the plot or click Play to compare runs at the same position; click a right-margin label to solo one curve.';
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
     const s=series(run(k),state.metric,state.x).filter(v=>Number.isFinite(v[1])&&v[0]<=f.x1+1e-9&&(!f.log||v[1]>0));if(!s.length)continue;
     let best=s[0];for(const v of s)if(Math.abs(v[0]-xv)<Math.abs(best[0]-xv))best=v;
     if(Math.abs(best[0]-xv)>(f.x1-f.x0)*.07)continue;
     const col=(STYLE[k]??{color:'#237ab2'}).color;
     html+=`<circle cx="${fx(f,best[0]).toFixed(1)}" cy="${fy(f,best[1]).toFixed(1)}" r="5" class="pk-dot" style="stroke:${col}"/>`;
     const r=run(k),xl=state.x==='epochs'?(zh()?`${best[0].toFixed(1)} 轮`:`${best[0].toFixed(1)} ep`):`${Math.round(best[0])}k`;
     const val=state.metric==='clip'?`${(best[1]*100).toFixed(1)}%`:state.metric==='rel'?`${best[1].toFixed(2)}×`:best[1].toFixed(state.metric==='train'?4:3);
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
   readout.textContent=zh()?`${j}：标签位于限位 0.5 单位以内的 ${h.n} 步中，${(h.beyond*100).toFixed(1)}% 越过限位，中位偏差 ${h.median>0?'+':''}${h.median.toFixed(2)}。${o?`噪声 σ = ${n==='1'?'0':'1'} 时为 ${(o.beyond*100).toFixed(1)}%。`:''}`
    :`${j}: among ${h.n} steps within 0.5 of the limit, ${(h.beyond*100).toFixed(1)}% cross it; median offset ${h.median>0?'+':''}${h.median.toFixed(2)}.${o?` With σ = ${n==='1'?'0':'1'}: ${(o.beyond*100).toFixed(1)}%.`:''}`;};
  const gj=segment(bf,'pk-joint',draw),gr=segment(bf,'pk-hrun',draw),gn=segment(bf,'pk-noise',draw);
  draw();onLanguageChange(draw);
 }

 /* ---- ablation ---- */
 const af=root.querySelector<HTMLElement>('[data-pk-figure="ablation"]');
 if(af){
  const host=af.querySelector('.sv-diagram-scroll')!,readout=af.querySelector<HTMLElement>('[data-pk-readout="ablation"]')!;
  const ametGrp=af.querySelector<HTMLElement>('[data-pk-amet]'),arunGrp=af.querySelector<HTMLElement>('[data-pk-arun]');
  const notes:Record<Factor,[string,string]>={
   step:['Deeper fitting aligns outputs tightly with limit-pinned training targets, raising out-of-range frequency while narrowing overshoot amplitude.','拟合越深，输出越紧贴限位训练标签，越界块占比升高而单步过冲幅度收窄。'],
   clamp:['Clamping tiny ±3-unit overshoots restores 98.2%–100% chunk acceptance while slightly lowering physical MAE.','对 ±3 标定单位内的微小过冲执行软限幅，可将动作块通过率恢复至 98.2%–100% 且略降 MAE。'],
   solver:['Sweeping Euler integration from 5 to 50 steps leaves out-of-range chunk rates at 80%–97%, ruling out solver discretization error.','欧拉积分从 5 步增至 50 步，越界块占比仍为 80%–97%，排除了积分步数误差。'],
   noise:['Zeroing initial noise (σ = 0) still leaves 73%–96% out-of-range chunks due to a small systematic offset at mechanical stops.','初始噪声清零（σ = 0）后仍有 73%–96% 动作块越界，源于限位处存在微小系统偏置。'],
   data:['Across all datasets with limit-pinned demonstrations, training episodes exceed bounds more frequently than held-out episodes.','在所有含贴限位示教的数据集上，训练回合越界占比均高于留出回合。'],
   state:['Zeroing or shuffling residual base-velocity states shifts 200k arm predictions by 0.09–0.22 units, below drawing a fresh noise seed (0.34).','将残留底盘速度置 0 或打乱仅引起 0.09–0.22 单位左臂偏移，小于重采噪声种子（0.34）。'],
   lift:['Retaining near-constant lift states causes a +0.05 mm offset to deflect arm outputs by 6.0–8.1 units; lift-excluded models shift by 0.00.','保留极窄方差升降状态时，+0.05 mm 偏移即可引起 6.0–8.1 单位左臂偏移；剔除升降的模型偏移为 0.00。'],
  };
  const fmtV=(v:number,m:AMetric)=>m==='mae'?v.toFixed(2):`${(v*100).toFixed(1)}%`;
  const stateDelta=(r:string)=>{const d=PK.deltas as Record<string,number>;const g=(k:string)=>d[`${r}_200k_val_${k}`];
   const s=g('seed'),b0=g('base0'),bp=g('baseperm'),gs=g('grip_shift');if(s==null)return '';
   return zh()?` 左臂平均偏移：换种子 ${s.toFixed(2)}，底盘置 0 ${b0?.toFixed(2)}，打乱 ${bp?.toFixed(2)}，夹爪 +1 ${gs?.toFixed(2)}。`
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

 /* ---- legacy levels switcher if present ---- */
 const lf=root.querySelector<HTMLElement>('[data-pk-figure="levels"]');
 if(lf){
  const host=lf.querySelector('.sv-diagram-scroll')!;
  const get=segment(lf,'pk-lview',()=>{host.innerHTML=levelsSVG(get() as LevelView);});
 }
}
