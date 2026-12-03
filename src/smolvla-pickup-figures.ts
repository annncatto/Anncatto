import {PK} from './smolvla-pickup-data.js';

/* Pure SVG renderers for the SmolVLA pickup article. No DOM access: the build
   script renders the default state; smolvla-pickup.ts re-renders on interaction. */

export type Metric='val'|'train'|'gap'|'clip';
export type XMode='steps'|'epochs';
export type Preset='split'|'merged'|'earlier'|'precision';
export interface CurveState{preset:Preset;metric:Metric;x:XMode;log:boolean;solo?:string|null}
type Run=(typeof PK.runs)[number];
type Pt=[number,number];

const INK='#273b43',MUTED='#556b73',SOFT='#61747b',BLUE='#237ab2',GREEN='#4b9c80',ALERT='#b55d4c';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export const bi=(en:string,zh:string)=>`<span lang="en">${en}</span><span lang="zh-CN">${zh}</span>`;
const t=(x:number,y:number,en:string,zh=en,o:{size?:number,anchor?:string,cls?:string,fill?:string,weight?:number}={})=>
 `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size??16}"${o.anchor?` text-anchor="${o.anchor}"`:''}${o.cls?` class="${o.cls}"`:''}${o.fill?` style="fill:${o.fill}"`:''}${o.weight?` font-weight="${o.weight}"`:''}><tspan lang="en">${esc(en)}</tspan><tspan lang="zh-CN">${esc(zh)}</tspan></text>`;
const svg=(id:string,h:number,title:string,body:string)=>`<svg viewBox="0 0 1000 ${h}" role="img" aria-label="${esc(title)}" data-pk-svg="${id}">${body}</svg>`;

export const STYLE:Record<string,{color:string;dash?:string;width?:number}>={
 p08:{color:BLUE},p08_02:{color:BLUE,dash:'7 5'},p09:{color:GREEN},p09_02:{color:GREEN,dash:'7 5'},
 p08_merged:{color:'#1b5a86',width:3.6},p09_merged:{color:'#2f6f59',width:3.6},
 p06_full:{color:MUTED},p07_full:{color:'#93a7ad'},
 p06_trim:{color:MUTED},p06_trim_fp32:{color:BLUE,dash:'7 5'},
};
export const PRESETS:Record<Preset,string[]>={
 split:['p08','p08_02','p09','p09_02'],
 merged:['p08','p08_02','p08_merged','p09','p09_02','p09_merged'],
 earlier:['p06_full','p07_full','p08','p09'],
 precision:['p06_trim','p06_trim_fp32'],
};
export const run=(key:string)=>PK.runs.find(r=>r.key===key)!;
export const epochOf=(r:Run,step:number)=>step*r.batch/r.trainFrames;

export function series(r:Run,m:Metric,x:XMode):Pt[]{
 const X=(s:number)=>x==='epochs'?epochOf(r,s):s/1000;
 if(m==='val')return r.val.map(v=>[X(v[0]),v[1] as number]);
 if(m==='gap')return r.val.filter(v=>v[2]!=null).map(v=>[X(v[0]),(v[1] as number)-(v[2] as number)]);
 if(m==='train')return r.train.map(v=>[X(v[0]),v[1] as number]);
 return r.clip.map(v=>[X(v[0]),v[1] as number]);
}
const metricLabel:Record<Metric,[string,string]>={
 val:['Validation flow loss','验证集流匹配损失'],train:['Training flow loss (1k-step mean)','训练流匹配损失（每 1k 步均值）'],
 gap:['Validation − training loss','验证损失 − 训练损失'],clip:['Share of clipped updates','触发梯度裁剪的更新占比'],
};
const niceTicks=(lo:number,hi:number,n=5)=>{
 const span=hi-lo||1,step0=span/n,mag=10**Math.floor(Math.log10(step0)),f=step0/mag,step=(f<1.5?1:f<3?2:f<7?5:10)*mag;
 const out:number[]=[];for(let v=Math.ceil(lo/step)*step;v<=hi+1e-9;v+=step)out.push(+v.toFixed(10));return out;
};
const fmt=(v:number)=>Math.abs(v)<1e-12?'0':Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1).replace(/\.0$/,''):Math.abs(v)>=1?v.toFixed(2).replace(/0$/,''):Math.abs(v)>=.1?v.toFixed(2):v.toFixed(3);
function logTicks(lo:number,hi:number){
 const out:number[]=[];for(let e=Math.floor(Math.log10(lo));e<=Math.ceil(Math.log10(hi));e++)for(const m of [1,2,5]){const v=m*10**e;if(v>=lo*0.999&&v<=hi*1.001)out.push(v);}return out;
}

export interface CurveFrame{L:number;R:number;T:number;B:number;H:number;x0:number;x1:number;y0:number;y1:number;log:boolean;keys:string[]}
export function curveFrame(s:CurveState):CurveFrame{
 const keys=PRESETS[s.preset],L=78,R=224,T=38,B=470,H=540;
 const all=keys.flatMap(k=>series(run(k),s.metric,s.x));
 const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]).filter(Number.isFinite);
 const log=s.log&&s.metric!=='gap'&&s.metric!=='clip'&&ys.every(v=>v>0);
 let y0=Math.min(...ys),y1=Math.max(...ys);
 if(log){y0=Math.min(...ys)*0.85;y1=y1*1.15;}
 else{const pad=(y1-y0)*.09;y0=s.metric==='gap'?Math.min(0,y0)-pad:0;y1=y1+pad;}
 return {L,R,T,B,H,x0:0,x1:Math.max(...xs)*1.0,y0,y1,log,keys};
}
export const fx=(f:CurveFrame,v:number)=>f.L+(v-f.x0)/(f.x1-f.x0)*(1000-f.R-f.L);
export const fy=(f:CurveFrame,v:number)=>f.log?f.B-(Math.log(v)-Math.log(f.y0))/(Math.log(f.y1)-Math.log(f.y0))*(f.B-f.T):f.B-(v-f.y0)/(f.y1-f.y0)*(f.B-f.T);

export function curvesSVG(s:CurveState){
 const f=curveFrame(s),{L,R,T,B,H}=f,W=1000-R,solo=s.solo??null;
 let g='';
 const yt=f.log?logTicks(f.y0,f.y1):niceTicks(f.y0,f.y1);
 for(const v of yt){const y=fy(f,v);g+=`<path d="M${L} ${y.toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,y+5,s.metric==='clip'?`${(v*100).toFixed(0)}%`:fmt(v),undefined,{size:14.5,anchor:'end',fill:SOFT});}
 for(const v of niceTicks(f.x0,f.x1,6)){const x=fx(f,v);g+=`<path d="M${x.toFixed(1)} ${B}V${B+6}" class="pk-axis"/>`+t(x,B+26,s.x==='epochs'?fmt(v):(v===0?'0':`${fmt(v)}k`),undefined,{size:14.5,anchor:'middle',fill:SOFT});}
 g+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 g+=t((L+W)/2,B+56,s.x==='epochs'?'Epochs over the training split (steps × batch ÷ training frames)':'Optimizer steps',s.x==='epochs'?'训练集轮数（步数 × batch ÷ 训练帧数）':'优化器步数',{size:15.5,anchor:'middle',fill:MUTED});
 const [ml,mz]=metricLabel[s.metric];
 g+=t(L,T-14,ml+(f.log?' · log scale':''),mz+(f.log?' · 对数坐标':''),{size:15.5,fill:MUTED});
 if(s.metric==='val'&&s.x==='epochs'){
  const best=f.keys.map(k=>{const r=run(k),v=r.val;let i=0;v.forEach((p,j)=>{if((p[1] as number)<(v[i][1] as number))i=j;});return epochOf(r,v[i][0]);});
  const a=fx(f,Math.min(...best)),b=fx(f,Math.max(...best));
  g+=`<rect x="${(a-3).toFixed(1)}" y="${T}" width="${(b-a+6).toFixed(1)}" height="${B-T}" class="pk-band"/>`+t(b+8,T+18,'lowest validation loss (1.2–2.8 ep)','验证损失最低区间（1.2–2.8 轮）',{size:13.5,fill:SOFT});
 }
 if(s.metric==='gap')g+=`<path d="M${L} ${fy(f,0).toFixed(1)}H${W}" class="pk-zero"/>`;
 let lines='',ends:{y:number;origY:number;key:string;x:number}[]=[];
 for(const k of f.keys){
  const r=run(k),st=STYLE[k],p=series(r,s.metric,s.x).filter(q=>Number.isFinite(q[1])&&(!f.log||q[1]>0));
  if(!p.length)continue;
  const dim=solo!=null&&solo!==k;
  const op=dim?0.18:1;
  const d=p.map((q,i)=>`${i?'L':'M'}${fx(f,q[0]).toFixed(1)},${fy(f,q[1]).toFixed(1)}`).join('');
  const isVal=s.metric==='val'||s.metric==='gap';
  lines+=`<g data-run-group="${k}" style="opacity:${op}">`;
  lines+=`<path d="${d}" class="pk-line" style="stroke:${st.color};stroke-width:${solo===k?(st.width??2.6)+1.1:(st.width??2.6)}${st.dash?`;stroke-dasharray:${st.dash}`:''}" data-run="${k}"/>`;
  if(isVal)lines+=p.map(q=>`<circle cx="${fx(f,q[0]).toFixed(1)}" cy="${fy(f,q[1]).toFixed(1)}" r="2.6" style="fill:${st.color}"/>`).join('');
  if(s.metric==='val'){let i=0;p.forEach((q,j)=>{if(q[1]<p[i][1])i=j;});lines+=`<circle cx="${fx(f,p[i][0]).toFixed(1)}" cy="${fy(f,p[i][1]).toFixed(1)}" r="6.5" class="pk-min" style="stroke:${st.color}"/>`;}
  const last=p[p.length-1];
  if(!r.complete)lines+=`<circle cx="${fx(f,last[0]).toFixed(1)}" cy="${fy(f,last[1]).toFixed(1)}" r="5.5" class="pk-end" style="stroke:${st.color}"/>`;
  lines+=`</g>`;
  ends.push({key:k,x:fx(f,last[0]),y:fy(f,last[1]),origY:fy(f,last[1])});
 }
 ends.sort((a,b)=>a.y-b.y);
 for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<22)ends[i].y=ends[i-1].y+22;
 const over=ends.length?ends[ends.length-1].y-(B-6):0;if(over>0)ends.forEach(e=>e.y-=over);
 let labels='',leaders='';
 for(const e of ends){const r=run(e.key),st=STYLE[e.key],dim=solo!=null&&solo!==e.key;
  const elbowX=Math.min(W+2,e.x+14);
  leaders+=`<path d="M${(e.x+6).toFixed(1)} ${e.origY.toFixed(1)} L${elbowX.toFixed(1)} ${e.y.toFixed(1)} H${W+8}" class="pk-leader${dim?' is-dim':''}"/>`;
  labels+=`<g class="pk-run-label${dim?' is-dim':''}" data-pk-solo="${e.key}" tabindex="0" role="button" aria-pressed="${solo===e.key}">`;
  labels+=`<rect x="${W+8}" y="${(e.y-10).toFixed(1)}" width="${R-10}" height="20" fill="transparent"/>`;
  labels+=t(W+12,e.y+5,r.en+(r.complete?'':` · ${Math.round(r.maxStep/1000)}k`),r.zh+(r.complete?'':` · ${Math.round(r.maxStep/1000)}k`),{size:14,fill:st.color,weight:solo===e.key?700:500});
  labels+=`</g>`;
 }
 const body=`<defs><clipPath id="pk-clip-curves"><rect class="pk-reveal" x="${L-8}" y="0" width="${W-L+16}" height="${H}"/></clipPath></defs>${g}<g clip-path="url(#pk-clip-curves)">${lines}</g>${leaders}<g class="pk-hover" data-pk-hover></g><rect x="${L}" y="${T}" width="${W-L}" height="${B-T}" fill="transparent" data-pk-plot/>${labels}`;
 return svg('curves',H,'Training curves',body);
}

/* ---------- dataset comparison ---------- */
export type DataMetric='secMedian'|'boundShoulder'|'boundElbow'|'boundGripper'|'gapShoulder'|'waitMedian';
export const DATA_METRICS:Record<DataMetric,[string,string,string]>={
 secMedian:['Median episode duration','回合时长中位数','s'],
 boundShoulder:['shoulder_lift labels within 0.5 of −100','shoulder_lift 标签距 −100 在 0.5 以内的占比','%'],
 boundElbow:['elbow_flex labels within 0.5 of +100','elbow_flex 标签距 +100 在 0.5 以内的占比','%'],
 boundGripper:['Gripper labels within 0.5 of 0 %','夹爪标签距 0% 在 0.5 以内的占比','%'],
 gapShoulder:['shoulder_lift command − feedback gap at −100','shoulder_lift 指令在 −100 时与反馈的差值','units'],
 waitMedian:['Median idle time before the left arm moves','左臂开始运动前的静止时长中位数','s'],
};
export const dsColor=(k:string)=>k.startsWith('pickup_08')?BLUE:k.startsWith('pickup_09')?GREEN:'#8a9ea4';
export function datasetsSVG(m:DataMetric){
 const rows=PK.datasets,L=148,R=105,T=44,rowH=46,H=T+rows.length*rowH+20,W=1000-R;
 const vals=rows.map(r=>(r as any)[m] as number*(DATA_METRICS[m][2]==='%'?100:1));
 const max=Math.max(...vals)*1.08;
 let b=t(L,26,DATA_METRICS[m][0],DATA_METRICS[m][1],{size:16,fill:MUTED});
 rows.forEach((r,i)=>{
  const y=T+i*rowH,v=vals[i],w=(W-L)*v/max;
  b+=t(L-12,y+rowH/2+5,r.key,undefined,{size:15,anchor:'end'});
  b+=`<rect x="${L}" y="${y+10}" width="${(W-L).toFixed(1)}" height="${rowH-20}" rx="4" class="pk-track"/>`;
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${r.key}: ${v.toFixed(2)} ${DATA_METRICS[m][2]} · ${r.episodes} episodes (${r.frames} frames) · ${r.robot} · ${r.cameras} cameras`)}" data-tip-zh="${esc(`${r.key}：${v.toFixed(2)} ${DATA_METRICS[m][2]==='units'?'标定单位':DATA_METRICS[m][2]} · ${r.episodes} 回合（${r.frames} 帧）· ${r.robot} · ${r.cameras} 路相机`)}"><rect x="${L}" y="${y+10}" width="${Math.max(1,w).toFixed(1)}" height="${rowH-20}" rx="4" class="pk-bar" style="fill:${dsColor(r.key)}"/></g>`;
  b+=t(L+Math.max(1,w)+8,y+rowH/2+5,`${v.toFixed(DATA_METRICS[m][2]==='%'?1:2)}${DATA_METRICS[m][2]==='%'?' %':DATA_METRICS[m][2]==='s'?' s':''}`,undefined,{size:14.5,fill:INK,weight:500});
 });
 return svg('datasets',H,'Dataset comparison',b);
}

/* ---------- prediction distribution at the joint limit ---------- */
export type Joint='gripper'|'elbow_flex'|'shoulder_lift';
export function histogram(runKey:string,joint:Joint,noise:'1'|'0'){
 const h=(PK.hist as any)[runKey+(noise==='0'?'_s0':'')] as {joint:string;lo:number;width:number;counts:number[];n:number;beyond:number;median:number}[]|undefined;
 return h?.find(x=>x.joint===joint);
}
export function boundSVG(runKey:string,joint:Joint,noise:'1'|'0'){
 const h=histogram(runKey,joint,noise),H=440,L=70,R=40,T=52,B=368,W=1000-R;
 if(!h)return svg('bound',H,'Prediction distribution','');
 const n=h.counts.length,max=Math.max(...h.counts),bw=(W-L)/n,zero=L+(-h.lo/h.width)*bw,topScale=(B-T)*0.88;
 let b=`<rect x="${zero.toFixed(1)}" y="${T}" width="${(W-zero).toFixed(1)}" height="${B-T}" class="pk-beyond"/>`;
 for(const v of niceTicks(0,max/h.n,4)){const y=B-(v*h.n/max)*topScale;if(y<T-2)continue;b+=`<path d="M${L} ${y.toFixed(1)}H${W}" class="pk-grid"/>`+t(L-8,y+5,`${(v*100).toFixed(0)}%`,undefined,{size:14,anchor:'end',fill:SOFT});}
 h.counts.forEach((c,i)=>{const x=L+i*bw,hh=(c/max)*topScale,lo=h.lo+i*h.width;
  b+=`<rect x="${(x+1).toFixed(1)}" y="${(B-hh).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${hh.toFixed(1)}" class="pk-hbar${lo>=0?' is-beyond':''}"/>`;});
 for(let v=h.lo;v<=h.lo+n*h.width+1e-9;v+=2){const x=L+(v-h.lo)/h.width*bw;b+=t(x,B+24,v>0?`+${v}`:`${v}`,undefined,{size:14,anchor:'middle',fill:SOFT});}
 b+=`<path d="M${zero.toFixed(1)} ${T-4}V${B}" class="pk-limit"/>`;
 b+=t(zero-10,T+18,'calibrated limit →','标定限位 →',{size:14,anchor:'end',fill:ALERT,weight:500});
 b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 b+=t((L+W)/2,B+54,'Predicted target − limit, for steps whose label sits within 0.5 of the limit (calibrated units; >0 is out of range)','标签距限位 ≤ 0.5 单位的时间步：预测目标 − 限位（标定单位；>0 表示越界）',{size:14.5,anchor:'middle',fill:MUTED});
 b+=t(L,T-16,`${runKey==='p08'?'pickup_08':'pickup_09'} · ${joint} · σ = ${noise}`,`${runKey==='p08'?'pickup_08':'pickup_09'} · ${joint} · 噪声 σ = ${noise}`,{size:15,fill:MUTED});
 b+=t(W,T-16,`${(h.beyond*100).toFixed(1)}% beyond the limit · median ${h.median>0?'+':''}${h.median.toFixed(2)} · n=${h.n}`,`${(h.beyond*100).toFixed(1)}% 越过限位 · 中位 ${h.median>0?'+':''}${h.median.toFixed(2)} · n=${h.n}`,{size:14.5,anchor:'end',fill:INK,weight:600});
 return svg('bound',H,'Prediction distribution at the joint limit',b);
}

/* ---------- ablation ---------- */
export type Factor='step'|'clamp'|'solver'|'noise'|'data'|'state'|'lift';
export type AMetric='chunk'|'gripper'|'elbow'|'shoulder'|'mae';
type Row={en:string;zh:string;val?:string;train?:string};
export function ablationRows(f:Factor,runKey:'p08'|'p09'):Row[]{
 const R=runKey;
 if(f==='clamp'||f==='lift')return [];
 if(f==='step')return [50,100,150,200].map(s=>({en:`${s}k steps`,zh:`${s}k 步`,val:`${R}_${s}k_val`,train:`${R}_${s}k_train`}));
 if(f==='solver')return [5,10,20,50].map(n=>({en:`${n} Euler steps`,zh:`${n} 步 Euler`,val:n===10?`${R}_200k_val_seed0`:`${R}_200k_val_n${n}`,train:n===10?`${R}_200k_train_seed0`:`${R}_200k_train_n${n}`}));
 if(f==='noise')return (['0.0','0.5','1.0'] as const).map(s=>({en:`initial noise σ = ${s}`,zh:`初始噪声 σ = ${s}`,val:s==='1.0'?`${R}_200k_val_seed0`:`${R}_200k_val_s${s}`,train:s==='1.0'?`${R}_200k_train_seed0`:`${R}_200k_train_s${s}`}));
 if(f==='data')return [['p06_full_50k','pickup06 · 50k'],['p06_full_200k','pickup06 · 200k'],['p08_200k','pickup_08 · 200k'],['p08_02_200k','pickup_08_02 · 200k'],['p09_200k','pickup_09 · 200k'],['p09_02_200k','pickup_09_02 · 200k'],['p08_merged_50k','pickup_08 merged · 50k'],['p08_merged_100k','pickup_08 merged · 100k'],['p09_merged_50k','pickup_09 merged · 50k'],['p09_merged_100k','pickup_09 merged · 100k']]
  .map(([k,l])=>({en:l,zh:l.replace('merged','合并'),val:`${k}_val`,train:`${k}_train`}));
 return [['','recorded state','记录的状态'],['_base0','base velocity set to 0','底盘速度状态置 0'],['_baseperm','base velocity shuffled','底盘速度状态打乱'],['_grip_shift','gripper state +1 unit','夹爪状态 +1 单位']]
  .map(([m,en,zh])=>({en:`${R==='p08'?'pickup_08':'pickup_09'} · ${en}`,zh:`${R==='p08'?'pickup_08':'pickup_09'} · ${zh}`,val:m?`${R}_200k_val${m}`:`${R}_200k_val_seed0`}));
}
export const A_METRICS:Record<AMetric,[string,string,boolean]>={
 chunk:['Chunks with any left-arm target out of range','含越界目标的动作块占比',true],
 gripper:['Gripper: out of range when label is within 0.5 of 0 %','夹爪：标签位于 0% 附近时的越界率',true],
 elbow:['elbow_flex: out of range when label is within 0.5 of +100','elbow_flex：标签位于 +100 附近时的越界率',true],
 shoulder:['shoulder_lift: out of range when label is within 0.5 of −100','shoulder_lift：标签位于 −100 附近时的越界率',true],
 mae:['Left-arm joint MAE (calibrated units)','左臂关节 MAE（标定单位）',false],
};
export function ablationValue(key:string|undefined,m:AMetric):number|undefined{
 const a=key?(PK.ablation as any)[key]:undefined;if(!a)return undefined;
 if(m==='chunk')return a.chunkOOR;if(m==='mae')return a.maeLeft;
 const j=a.joints[m==='gripper'?'gripper':m==='elbow'?'elbow_flex':'shoulder_lift'];return j?.oorGivenBound??undefined;
}
export function ablationSVG(f:Factor,m:AMetric,runKey:'p08'|'p09'){
 if(f==='clamp'){
  const cl=(PK as any).clamp as Record<string,any>;
  const tols=['0.0','0.5','1.0','2.0','3.0','5.0'];
  const items:[string,string,string,string,string?][]=[
   ['p06_full_200k_val','pickup06 · 200k','pickup06 · 200k',MUTED,'5 4'],
   ['p08_200k_val','pickup_08 · 200k','pickup_08 · 200k',BLUE],
   ['p09_200k_val','pickup_09 · 200k','pickup_09 · 200k',GREEN],
   ['p08_merged_100k_val','pickup_08 merged · 100k','pickup_08 合并 · 100k','#1b5a86','7 4'],
   ['p09_merged_100k_val','pickup_09 merged · 100k','pickup_09 合并 · 100k','#2f6f59','7 4'],
  ];
  const H=420,L=74,R=258,T=48,B=340,W=1000-R;
  const X=(i:number)=>L+i/(tols.length-1)*(W-L),Y=(v:number)=>B-v*(B-T);
  let b=t(L,24,'Valid held-out chunk pass rate vs. soft-clamp margin (calibrated units)','留出动作块通过率随软限幅容差变化（标定单位）',{size:15.5,fill:MUTED});
  for(const v of [0,0.25,0.5,0.75,1]){b+=`<path d="M${L} ${Y(v).toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,Y(v)+5,`${Math.round(v*100)}%`,undefined,{size:14,anchor:'end',fill:SOFT});}
  tols.forEach((tol,i)=>{b+=t(X(i),B+26,tol==='0.0'?'0 (strict)':`±${tol}`,tol==='0.0'?'0（严拦）':`±${tol}`,{size:13.5,anchor:'middle',fill:SOFT});});
  b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
  b+=t((L+W)/2,B+58,'Maximum allowed overshoot clamped to calibrated limits (larger excursions abort)','允许裁回标定限位的最大过冲幅度（超出则硬拦截）',{size:14.5,anchor:'middle',fill:MUTED});
  const ends:{y:number;origY:number;en:string;zh:string;col:string;v:number}[]=[];
  for(const [k,en,zh,col,dash] of items){
   const d=cl[k];if(!d)continue;
   const pts=tols.map((tol,i)=>[X(i),Y(d.clampPass[tol])] as [number,number]);
   b+=`<path d="${pts.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')}" class="pk-line" style="stroke:${col};stroke-width:2.6${dash?`;stroke-dasharray:${dash}`:''}"/>`;
   pts.forEach(([x,y],i)=>{const tol=tols[i],p=d.clampPass[tol]*100;
    b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} @ ±${tol}: ${p.toFixed(1)}% pass (MAE ${d.maeLeft.toFixed(2)} → ${d.maeLeftClip.toFixed(2)} clipped, max overshoot ${d.overMaxAll.toFixed(2)})`)}" data-tip-zh="${esc(`${zh} @ ±${tol}：通过率 ${p.toFixed(1)}%（MAE ${d.maeLeft.toFixed(2)} → 裁剪后 ${d.maeLeftClip.toFixed(2)}，最大过冲 ${d.overMaxAll.toFixed(2)}）`)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" style="fill:${col};stroke:#fff;stroke-width:1.4"/></g>`;});
   const lastV=d.clampPass['5.0'];
   ends.push({y:Y(lastV),origY:Y(lastV),en,zh,col,v:lastV});
  }
  ends.sort((a,c)=>a.y-c.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<22)ends[i].y=ends[i-1].y+22;
  for(const e of ends){
   b+=`<path d="M${W+4} ${e.origY.toFixed(1)} L${W+12} ${e.y.toFixed(1)}" class="pk-leader"/>`;
   b+=t(W+16,e.y+5,`${e.en} (${(e.v*100).toFixed(1)}%)`,`${e.zh}（${(e.v*100).toFixed(1)}%）`,{size:13.5,fill:e.col,weight:500});
  }
  return svg('ablation',H,'Soft boundary clamp pass rate',b);
 }
 if(f==='lift'){
  const lf=(PK as any).deep?.lift as Record<string,any>;
  const rows:[string,string,string][]=[
   ['p06_full','pickup06 · 18-D (σ = 0.005 mm)','pickup06 · 18 维（σ = 0.005 mm）'],
   ['p07_full','pickup07 · 18-D (σ = 0.0006 mm)','pickup07 · 18 维（σ = 0.0006 mm）'],
   ['p06_trim','pickup06 left-only (excluded)','pickup06 仅左臂（已剔除）'],
   ['p08','pickup_08 (excluded)','pickup_08（已剔除）'],
  ];
  const L=295,R=145,T=58,rowH=56,H=T+rows.length*rowH+32,W=1000-R,max=9.5;
  let b=t(L,22,'Mean left-arm action shift Δ under +0.05 mm and +0.25 mm lift-height offsets (200k)','升降高度读数偏移 +0.05 mm 与 +0.25 mm 引起的左臂动作偏移 Δ（200k）',{size:15,fill:MUTED});
  b+=`<rect x="${L}" y="33" width="14" height="10" rx="2" style="fill:${ALERT}"/>`+t(L+20,42,'+0.05 mm lift shift','+0.05 mm 高度偏移',{size:13.5,fill:SOFT});
  b+=`<rect x="${L+195}" y="33" width="14" height="10" rx="2" style="fill:#8e3c2f"/>`+t(L+215,42,'+0.25 mm lift shift','+0.25 mm 高度偏移',{size:13.5,fill:SOFT});
  rows.forEach(([k,en,zh],i)=>{
   const d=lf?.[k];if(!d)return;
   const y=T+i*rowH;
   b+=t(L-14,y+rowH/2+4,en,zh,{size:14,anchor:'end'});
   (['0.05','0.25'] as const).forEach((sh,j)=>{
    const s=d.shifts[sh],v=s.deltaArm as number,yy=y+9+j*19,w=(W-L)*v/max;
    const col=v===0?GREEN:(j===0?ALERT:'#8e3c2f');
    b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} (+${sh} mm): Δ arm ${v.toFixed(2)}, MAE ${d.base.maeLeft.toFixed(2)} → ${s.maeLeft.toFixed(2)}, chunk OOR ${(d.base.chunkOOR*100).toFixed(1)}% → ${(s.chunkOOR*100).toFixed(1)}%`)}" data-tip-zh="${esc(`${zh}（+${sh} mm）：左臂偏移 ${v.toFixed(2)}，MAE ${d.base.maeLeft.toFixed(2)} → ${s.maeLeft.toFixed(2)}，越界块 ${(d.base.chunkOOR*100).toFixed(1)}% → ${(s.chunkOOR*100).toFixed(1)}%`)}"><rect x="${L}" y="${yy}" width="${Math.max(3,w).toFixed(1)}" height="15" rx="3" style="fill:${col}" class="pk-abar"/></g>`;
    b+=t(L+Math.max(3,w)+8,yy+12.5,v===0?'0.00 (immune)':`Δ ${v.toFixed(2)} · MAE ${s.maeLeft.toFixed(2)}`,v===0?'0.00（免疫）':`Δ ${v.toFixed(2)} · MAE ${s.maeLeft.toFixed(2)}`,{size:13,fill:v===0?GREEN:INK});
   });
  });
  b+=`<path d="M${L} ${T-4}V${T+rows.length*rowH}" class="pk-axis"/>`;
  return svg('ablation',H,'Lift-axis sensitivity ablation',b);
 }
 const rows=ablationRows(f,runKey),L=295,R=88,T=56,rowH=48,H=T+rows.length*rowH+32,W=1000-R,pct=A_METRICS[m][2];
 const hasTrain=rows.some(r=>ablationValue(r.train,m)!=null);
 const vals=rows.flatMap(r=>[ablationValue(r.val,m),ablationValue(r.train,m)]).filter((v):v is number=>v!=null);
 const max=pct?Math.min(1,Math.max(...vals,0.05)*1.12):Math.max(...vals)*1.14;
 const col=m==='mae'?[BLUE,'#9cc3de']:[ALERT,'#d9a79c'];
 let b=t(L,22,A_METRICS[m][0],A_METRICS[m][1],{size:15.5,fill:MUTED});
 b+=`<rect x="${L}" y="32" width="14" height="10" rx="2" style="fill:${col[0]}"/>`+t(L+20,41,'held-out episodes','留出回合',{size:13.5,fill:SOFT});
 if(hasTrain)b+=`<rect x="${L+155}" y="32" width="14" height="10" rx="2" style="fill:${col[1]}"/>`+t(L+175,41,'training episodes','训练回合',{size:13.5,fill:SOFT});
 rows.forEach((r,i)=>{
  const y=T+i*rowH;
  b+=t(L-14,y+rowH/2+5,r.en,r.zh,{size:14.5,anchor:'end'});
  const splits=hasTrain?([['val',0],['train',1]] as const):([['val',0]] as const);
  splits.forEach(([sp,j])=>{
   const v=ablationValue((r as any)[sp],m);if(v==null)return;
   const yy=hasTrain?(y+8+j*17):(y+15),hBar=hasTrain?14:18,w=(W-L)*v/max;
   b+=`<rect x="${L}" y="${yy}" width="${Math.max(1,w).toFixed(1)}" height="${hBar}" rx="3" style="fill:${col[j]}" class="pk-abar"/>`;
   b+=t(L+Math.max(1,w)+6,yy+hBar-2,pct?`${(v*100).toFixed(1)}%`:v.toFixed(2),undefined,{size:13.5,fill:INK});
  });
 });
 b+=`<path d="M${L} ${T-4}V${T+rows.length*rowH}" class="pk-axis"/>`;
 return svg('ablation',H,'Ablation of out-of-range predictions',b);
}

/* ---------- loss level versus physical error & cross-session transfer ---------- */
export type LevelView='scatter'|'norm'|'phys'|'cross'|'cameras'|'horizon';
export function levelsSVG(view:LevelView){
 const keys=['p06_full','p07_full','p08','p08_02','p09','p09_02'],H=480,L=80,R=200,T=42,B=400,W=1000-R;
 let b='';
 if(view==='scatter'){
  const pts=keys.map(k=>{const r=run(k);return {k,r,x:r.val[r.val.length-1][1] as number,y:r.offlineLeft as number};});
  const x0=0.2,x1=0.7,y0=3.2,y1=6.2;
  const X=(v:number)=>L+(v-x0)/(x1-x0)*(W-L),Y=(v:number)=>B-(v-y0)/(y1-y0)*(B-T);
  for(const v of niceTicks(y0,y1,4)){b+=`<path d="M${L} ${Y(v).toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,Y(v)+5,fmt(v),undefined,{size:14.5,anchor:'end',fill:SOFT});}
  for(const v of niceTicks(x0,x1,5)){b+=t(X(v),B+26,fmt(v),undefined,{size:14.5,anchor:'middle',fill:SOFT});}
  b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
  b+=t((L+W)/2,B+56,'Validation flow loss at 200k (normalized, 18 action dimensions)','200k 步验证流匹配损失（归一化，18 维动作）',{size:15,anchor:'middle',fill:MUTED});
  b+=t(L,T-14,'Held-out left-arm joint MAE at 200k (calibrated units)','200k 步留出回合左臂关节 MAE（标定单位）',{size:15,fill:MUTED});
  const p9=pts.find(p=>p.k==='p09')!,p92=pts.find(p=>p.k==='p09_02')!;
  b+=`<path d="M${X(p92.x).toFixed(1)} ${Y(p92.y).toFixed(1)} L${X(p9.x).toFixed(1)} ${Y(p9.y).toFixed(1)}" style="stroke:${GREEN};stroke-width:1.6;stroke-dasharray:4 4;fill:none;opacity:.75"/>`;
  b+=t((X(p9.x)+X(p92.x))/2-6,(Y(p9.y)+Y(p92.y))/2+28,'rank inverted','排序反转',{size:13,anchor:'end',fill:GREEN,weight:600});
  const offsets:Record<string,[number,number]>={p06_full:[14,5],p07_full:[14,5],p08:[14,5],p08_02:[14,5],p09:[14,5],p09_02:[14,-4]};
  for(const p of pts){const st=STYLE[p.k],[dx,dy]=offsets[p.k]??[14,5];
   b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${p.r.en}: validation ${p.x.toFixed(3)}, joint MAE ${p.y.toFixed(2)}, gripper MAE ${(p.r.offlineGrip??0).toFixed(2)}, ${epochOf(p.r,200000).toFixed(0)} epochs`)}" data-tip-zh="${esc(`${p.r.zh}：验证损失 ${p.x.toFixed(3)}，关节 MAE ${p.y.toFixed(2)}，夹爪 MAE ${(p.r.offlineGrip??0).toFixed(2)}，${epochOf(p.r,200000).toFixed(0)} 轮`)}"><circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="9" style="fill:${st.color};fill-opacity:${st.dash?.35:.9};stroke:${st.color};stroke-width:2"/></g>`;
   b+=t(X(p.x)+dx,Y(p.y)+dy,p.r.en.replace(' · 18-D',''),p.r.zh.replace(' · 18 维',''),{size:14.5,fill:st.color,weight:500});
  }
  return svg('levels',H,'Validation loss versus physical error',b);
 }
 if(view==='norm'||view==='phys'){
  const ks=['p08','p08_02','p09','p09_02'],J=['shoulder_pan','shoulder_lift','elbow_flex','wrist_flex','wrist_yaw','wrist_roll','gripper'];
  const val=(k:string,j:number)=>{const r=run(k),e=(r.rmse as number[])[j],sd=(r.std as number[])[j];return view==='norm'?(e/sd)**2:e;};
  const max=Math.max(...ks.flatMap(k=>J.map((_,j)=>val(k,j))))*1.12,L2=168,R2=70,T2=66,rowH=56,H2=T2+J.length*rowH+24,W2=1000-R2,bh=10;
  let o=t(L2,22,view==='norm'?'Held-out squared error in normalized units, (RMSE ÷ σ)², per joint':'Held-out RMSE in calibrated units, per joint',view==='norm'?'留出回合在归一化坐标下的平方误差 (RMSE ÷ σ)²，按关节':'留出回合 RMSE（标定单位），按关节',{size:15.5,fill:MUTED});
  ks.forEach((k,i)=>{o+=`<rect x="${L2+i*128}" y="35" width="14" height="10" rx="2" style="fill:${STYLE[k].color};fill-opacity:${STYLE[k].dash?.45:1}"/>`+t(L2+20+i*128,44,run(k).en,undefined,{size:13.5,fill:SOFT});});
  J.forEach((name,j)=>{const y=T2+j*rowH+4;o+=t(L2-12,y+rowH/2+2,name,undefined,{size:14.5,anchor:'end'});
   ks.forEach((k,i)=>{const r=run(k),e=(r.rmse as number[])[j],sd=(r.std as number[])[j],v=val(k,j),w=(W2-L2)*v/max,yy=y+i*(bh+2);
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${r.en} · ${name}: RMSE ${e.toFixed(2)}, σ = ${sd.toFixed(1)}, (RMSE/σ)² = ${((e/sd)**2).toFixed(3)}`)}" data-tip-zh="${esc(`${r.zh} · ${name}：RMSE ${e.toFixed(2)}，σ = ${sd.toFixed(1)}，(RMSE/σ)² = ${((e/sd)**2).toFixed(3)}`)}"><rect x="${L2}" y="${yy}" width="${Math.max(2,w).toFixed(1)}" height="${bh}" rx="2" style="fill:${STYLE[k].color};fill-opacity:${STYLE[k].dash?.45:1}" class="pk-abar"/></g>`;});
   const top=Math.max(...ks.map(q=>val(q,j)));o+=t(L2+(W2-L2)*top/max+8,y+rowH/2+2,view==='norm'?top.toFixed(2):top.toFixed(1),undefined,{size:13.5,fill:INK});});
  o+=`<path d="M${L2} ${T2-4}V${T2+J.length*rowH}" class="pk-axis"/>`;
  return svg('levels',H2,'Per-joint error',o);
 }
 if(view==='cross'){
  const cross=PK.cross as any;
  const rows:{en:string;zh:string;s1:any;s2:any;c1:string;c2:string;k1:string;k2:string}[]=[
   {en:'pickup_08 · 200k',zh:'pickup_08 · 200k',s1:cross.edu.p08_200k.pickup_08,s2:cross.edu.p08_200k.pickup_08_02,c1:BLUE,c2:ALERT,k1:'pickup_08',k2:'pickup_08_02'},
   {en:'pickup_08_02 · 200k',zh:'pickup_08_02 · 200k',s1:cross.edu.p08_02_200k.pickup_08,s2:cross.edu.p08_02_200k.pickup_08_02,c1:ALERT,c2:BLUE,k1:'pickup_08',k2:'pickup_08_02'},
   {en:'pickup_08 merged · 100k',zh:'pickup_08 合并 · 100k',s1:cross.edu.p08_merged_100k.pickup_08,s2:cross.edu.p08_merged_100k.pickup_08_02,c1:'#1b5a86',c2:'#1b5a86',k1:'pickup_08',k2:'pickup_08_02'},
   {en:'pickup_09 · 200k',zh:'pickup_09 · 200k',s1:cross.pro.p09_200k.pickup_09,s2:cross.pro.p09_200k.pickup_09_02,c1:GREEN,c2:ALERT,k1:'pickup_09',k2:'pickup_09_02'},
   {en:'pickup_09_02 · 200k',zh:'pickup_09_02 · 200k',s1:cross.pro.p09_02_200k.pickup_09,s2:cross.pro.p09_02_200k.pickup_09_02,c1:ALERT,c2:GREEN,k1:'pickup_09',k2:'pickup_09_02'},
   {en:'pickup_09 merged · 100k',zh:'pickup_09 合并 · 100k',s1:cross.pro.p09_merged_100k.pickup_09,s2:cross.pro.p09_merged_100k.pickup_09_02,c1:'#2f6f59',c2:'#2f6f59',k1:'pickup_09',k2:'pickup_09_02'},
  ];
  const L2=235,R2=175,T2=66,rowH=56,H2=T2+rows.length*rowH+32,W2=1000-R2,max=14.2;
  let o=t(L2,22,'In-session vs. cross-session held-out left-arm MAE (calibrated units)','同批次与跨批次留出回合左臂 MAE（标定单位）',{size:15.5,fill:MUTED});
  o+=`<rect x="${L2}" y="35" width="14" height="10" rx="2" style="fill:${BLUE}"/>`+t(L2+20,44,'in-session / merged (EDU)','同批或合并（EDU）',{size:13,fill:SOFT});
  o+=`<rect x="${L2+215}" y="35" width="14" height="10" rx="2" style="fill:${GREEN}"/>`+t(L2+235,44,'in-session / merged (Pro)','同批或合并（Pro）',{size:13,fill:SOFT});
  o+=`<rect x="${L2+430}" y="35" width="14" height="10" rx="2" style="fill:${ALERT}"/>`+t(L2+450,44,'cross-session (unseen batch)','跨批次（未见采集批）',{size:13,fill:SOFT});
  rows.forEach((r,i)=>{
   const y=T2+i*rowH+(i>=3?12:0);
   if(i===3)o+=`<path d="M24 ${y-8}H960" class="pk-grid"/>`;
   o+=t(L2-14,y+28,r.en,r.zh,{size:14.5,anchor:'end',weight:r.en.includes('merged')?600:400});
   ([[r.s1,r.c1,r.k1,0],[r.s2,r.c2,r.k2,1]] as const).forEach(([st,col,dk,j])=>{
    const w=(W2-L2)*st.maeLeft/max,yy=y+7+j*19;
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${r.en} → ${dk} val: MAE ${st.maeLeft.toFixed(2)}, OOR chunks ${(st.chunkOOR*100).toFixed(1)}%, first-step jump >10 ${(st.firstJumpGt10*100).toFixed(1)}% (GT ${(st.gtJumpGt10*100).toFixed(1)}%)`)}" data-tip-zh="${esc(`${r.zh} → ${dk} 验证集：MAE ${st.maeLeft.toFixed(2)}，越界块 ${(st.chunkOOR*100).toFixed(1)}%，首步跳变 >10 占 ${(st.firstJumpGt10*100).toFixed(1)}%（示教本身 ${(st.gtJumpGt10*100).toFixed(1)}%）`)}"><rect x="${L2}" y="${yy}" width="${Math.max(2,w).toFixed(1)}" height="15" rx="3" style="fill:${col};fill-opacity:${j===1&&col!==ALERT?.72:1}" class="pk-abar"/></g>`;
    o+=t(L2+w+7,yy+12.5,`${st.maeLeft.toFixed(2)} (${dk.endsWith('02')?'S2':'S1'}) · OOR ${(st.chunkOOR*100).toFixed(0)}%`,undefined,{size:12.5,fill:col===ALERT?ALERT:INK});
   });
  });
  o+=`<path d="M${L2} ${T2-4}V${T2+rows.length*rowH+10}" class="pk-axis"/>`;
  return svg('levels',H2+12,'Cross-session transfer comparison',o);
 }
 if(view==='cameras'){
  const cams=(PK as any).deep?.cameras as Record<string,any>;
  const models:[string,string,string,string[]][]=[
   ['p06_full_200k','pickup06 · EDU 4-cam','pickup06 · EDU 4 相机',['chest','wrist_left','forward_left','forward_right']],
   ['p08_200k','pickup_08 · EDU 3-cam','pickup_08 · EDU 3 相机',['forward_left','wrist_left','forward_right']],
   ['p08_merged_100k','pickup_08 merged · EDU 3-cam','pickup_08 合并 · EDU 3 相机',['forward_left','wrist_left','forward_right']],
   ['p09_200k','pickup_09 · Pro 2-cam','pickup_09 · Pro 2 相机',['forward','wrist_left']],
   ['p09_merged_100k','pickup_09 merged · Pro 2-cam','pickup_09 合并 · Pro 2 相机',['forward','wrist_left']],
  ];
  const camCol=(c:string)=>c==='wrist_left'?GREEN:(c==='forward_right'?MUTED:(c==='chest'?'#1b5a86':BLUE));
  const L2=255,R2=155,T2=66,W2=1000-R2,max=13.4,bh=13,gap=4;
  let curY=T2,o=t(L2,22,'Left-arm action shift Δ under cross-episode camera swap (calibrated units)','跨回合替换单路相机画面引起的左臂动作偏移 Δ（标定单位）',{size:15,fill:MUTED});
  o+=`<rect x="${L2}" y="35" width="14" height="10" rx="2" style="fill:${BLUE}"/>`+t(L2+20,44,'primary front / chest','主前视 / 胸部',{size:13,fill:SOFT});
  o+=`<rect x="${L2+180}" y="35" width="14" height="10" rx="2" style="fill:${GREEN}"/>`+t(L2+200,44,'wrist_left','左腕',{size:13,fill:SOFT});
  o+=`<rect x="${L2+295}" y="35" width="14" height="10" rx="2" style="fill:${MUTED}"/>`+t(L2+315,44,'forward_right (off-side)','右前视（非主侧）',{size:13,fill:SOFT});
  models.forEach(([mk,en,zh,list],mi)=>{
   const d=cams?.[mk];if(!d)return;
   const blockH=list.length*(bh+gap)+12;
   if(mi>0)o+=`<path d="M24 ${curY-6}H960" class="pk-grid"/>`;
   o+=t(L2-14,curY+blockH/2-1,en,zh,{size:14,anchor:'end',weight:mk.includes('merged')?600:400});
   list.forEach((c,ci)=>{
    const sw=d.swap[c],bl=d.blank[c],v=sw.deltaArm as number,w=(W2-L2)*v/max,yy=curY+ci*(bh+gap);
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} · swap ${c}: Δ arm ${v.toFixed(2)}, Δ grip ${sw.deltaGrip.toFixed(2)}, MAE ${d.base.maeLeft.toFixed(2)} → ${sw.maeLeft.toFixed(2)} (+${sw.maeGain.toFixed(2)}); gray blank Δ ${bl.deltaArm.toFixed(2)}`)}" data-tip-zh="${esc(`${zh} · 替换 ${c}：左臂偏移 ${v.toFixed(2)}，夹爪偏移 ${sw.deltaGrip.toFixed(2)}，MAE ${d.base.maeLeft.toFixed(2)} → ${sw.maeLeft.toFixed(2)}（+${sw.maeGain.toFixed(2)}）；灰帧屏蔽偏移 ${bl.deltaArm.toFixed(2)}`)}"><rect x="${L2}" y="${yy}" width="${Math.max(2,w).toFixed(1)}" height="${bh}" rx="2.5" style="fill:${camCol(c)}" class="pk-abar"/></g>`;
    o+=t(L2+w+7,yy+bh-1.5,`${c} · ${v.toFixed(2)} (+${sw.maeGain.toFixed(2)} MAE)`,undefined,{size:12.5,fill:c==='forward_right'?SOFT:INK});
   });
   curY+=blockH+8;
  });
  o+=`<path d="M${L2} ${T2-4}V${curY-8}" class="pk-axis"/>`;
  return svg('levels',curY+12,'Camera view causal ablation',o);
 }
 const ser=keys.map(k=>({k,r:run(k),h:run(k).horizon as number[]}));
 const y1=Math.max(...ser.flatMap(s=>s.h))*1.08;
 const X=(i:number)=>L+i/49*(W-L),Y=(v:number)=>B-v/y1*(B-T);
 for(const v of niceTicks(0,y1,5)){b+=`<path d="M${L} ${Y(v).toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,Y(v)+5,fmt(v),undefined,{size:14.5,anchor:'end',fill:SOFT});}
 for(const i of [0,10,20,30,40,49]){b+=t(X(i),B+26,`${(i/30).toFixed(2)} s`,undefined,{size:14.5,anchor:'middle',fill:SOFT});}
 b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 b+=t((L+W)/2,B+56,'Offset within the predicted 50-step chunk (30 Hz)','预测动作块内的时间偏移（50 步，30 Hz）',{size:15,anchor:'middle',fill:MUTED});
 b+=t(L,T-14,'Left-arm joint MAE by horizon, 200k, held-out episodes','按预测步统计的左臂关节 MAE（200k，留出回合）',{size:15,fill:MUTED});
 const ends:{y:number;origY:number;k:string}[]=[];
 for(const s of ser){const st=STYLE[s.k];
  b+=`<path d="${s.h.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')}" class="pk-line" style="stroke:${st.color};stroke-width:${st.width??2.6}${st.dash?`;stroke-dasharray:${st.dash}`:''}"/>`;
  ends.push({k:s.k,y:Y(s.h[49]),origY:Y(s.h[49])});}
 ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<20)ends[i].y=ends[i-1].y+20;
 for(const e of ends){const r=run(e.k);
  b+=`<path d="M${W+2} ${e.origY.toFixed(1)} L${W+8} ${e.y.toFixed(1)}" class="pk-leader"/>`;
  b+=t(W+12,e.y+5,r.en.replace(' · 18-D',''),r.zh.replace(' · 18 维',''),{size:14.5,fill:STYLE[e.k].color,weight:500});}
 return svg('levels',H,'Error by prediction horizon',b);
}

/* ---------- static server-side figure markup ---------- */
const seg=(attr:string,items:[string,string,string][],active:string)=>`<div class="pk-seg" role="group" data-${attr}>${items.map(([v,en,zh])=>`<button type="button" data-value="${v}" aria-pressed="${v===active}">${bi(en,zh)}</button>`).join('')}</div>`;
const cap=(en:string,zh:string,den:string,dzh:string)=>`<figcaption><span class="figure-title">${bi(en,zh)}</span><span class="figure-description">${bi(den,dzh)}</span></figcaption>`;
export const DEFAULT_CURVES:CurveState={preset:'split',metric:'val',x:'steps',log:false};
export function renderPickupFigure(id:string){
 if(id==='curves')return `<figure class="sv-figure pk-figure" data-pk-figure="curves">
<div class="pk-toolbar">${seg('pk-preset',[['split','08 / 09 split','08 / 09 分开训练'],['merged','Merged vs split','合并与分开'],['earlier','Earlier datasets','早期数据集'],['precision','BF16 vs FP32','BF16 与 FP32']],'split')}
${seg('pk-metric',[['val','Validation','验证损失'],['train','Training','训练损失'],['gap','Gap','差值'],['clip','Clipping','梯度裁剪']],'val')}
${seg('pk-x',[['steps','Steps','步数'],['epochs','Epochs','轮数']],'steps')}<button type="button" class="pk-play" data-pk-play aria-pressed="false">${bi('Play','回放')}</button><label class="pk-check"><input type="checkbox" data-pk-log> ${bi('Log','对数')}</label></div>
<div class="sv-diagram-scroll pk-plot" tabindex="0">${curvesSVG(DEFAULT_CURVES)}</div>
<p class="sv-readout" data-pk-readout="curves" aria-live="polite">${bi('Hover over the plot or click Play to compare runs at the same position; click a right-margin label to solo one curve.','将指针移到图上或点击“回放”可同步对比各训练在同一位置的数值；点击右侧标签可单独高亮一条曲线。')}</p>
${cap('Training and validation curves of the SmolVLA pickup runs','SmolVLA 抓取训练的训练与验证曲线',
 'Validation points every 5k steps on held-out episodes; training loss is averaged over 1k-step windows. Rings mark each run’s lowest validation loss; hollow end points mark the two merged runs, which stopped at 103k and 106k steps. The epoch axis divides processed samples (steps × batch 2) by the number of training frames.',
 '验证点每 5k 步在留出回合上计算一次；训练损失按 1k 步窗口取均值。圆环标出各训练的最低验证损失；空心端点为两组合并训练，分别停在 103k 与 106k 步。轮数坐标等于已处理样本数（步数 × batch 2）除以训练帧数。')}</figure>`;
 if(id==='datasets')return `<figure class="sv-figure pk-figure" data-pk-figure="datasets">
<div class="pk-toolbar">${seg('pk-dmetric',[['secMedian','Duration','时长'],['boundShoulder','shoulder_lift at −100','shoulder_lift 位于 −100'],['boundElbow','elbow_flex at +100','elbow_flex 位于 +100'],['boundGripper','Gripper at 0 %','夹爪位于 0%'],['gapShoulder','Gap at limit','限位处差值'],['waitMedian','Idle start','起始静止']],'boundGripper')}</div>
<div class="sv-diagram-scroll" tabindex="0">${datasetsSVG('boundGripper')}</div>
${cap('Demonstration statistics of the pickup datasets','抓取示教数据集统计',
 'Shares count all recorded action frames whose command lies within 0.5 calibrated units of the limit. The gap is the mean absolute difference between the commanded and the measured position on those limit-pinned frames.',
 '占比按全部动作帧统计指令距标定限位 0.5 单位以内的比例。差值为这些贴限位帧上指令位置与实测位置之差的平均绝对值。')}</figure>`;
 if(id==='bound'){
  const h=histogram('p08','gripper','1')!;
  return `<figure class="sv-figure pk-figure" data-pk-figure="bound">
<div class="pk-toolbar">${seg('pk-joint',[['gripper','Gripper','夹爪'],['elbow_flex','elbow_flex','elbow_flex'],['shoulder_lift','shoulder_lift','shoulder_lift']],'gripper')}
${seg('pk-hrun',[['p08','pickup_08','pickup_08'],['p09','pickup_09','pickup_09']],'p08')}
${seg('pk-noise',[['1','Noise σ = 1','噪声 σ = 1'],['0','Noise σ = 0','噪声 σ = 0']],'1')}</div>
<div class="sv-diagram-scroll" tabindex="0">${boundSVG('p08','gripper','1')}</div>
<p class="sv-readout" data-pk-readout="bound" aria-live="polite">${bi(`gripper: among ${h.n} steps whose label lies within 0.5 of the limit, ${(h.beyond*100).toFixed(1)}% of predictions pass it; median offset +${h.median.toFixed(2)}.`,`gripper：标签位于限位 0.5 单位以内的 ${h.n} 个时间步中，${(h.beyond*100).toFixed(1)}% 的预测越过限位，中位偏差 +${h.median.toFixed(2)}。`)}</p>
${cap('Predicted targets around the calibrated joint limit','标定限位附近的预测目标分布',
 'Pooled 200k-checkpoint predictions on four held-out and four training episodes (every fifth frame, 50 steps per chunk, two noise seeds). Only time steps whose recorded label lies within 0.5 calibrated units of the limit are counted.',
 '合并 200k 检查点在 4 个留出回合与 4 个训练回合上的预测（每 5 帧取一次观测，每块 50 步，两组噪声种子）。仅统计记录标签距标定限位 0.5 单位以内的时间步。')}</figure>`;
 }
 if(id==='ablation')return `<figure class="sv-figure pk-figure" data-pk-figure="ablation">
<div class="pk-toolbar">${seg('pk-factor',[['step','Checkpoint','检查点'],['clamp','Soft clamp','软限幅'],['solver','Euler steps','积分步数'],['noise','Noise scale','噪声尺度'],['data','Dataset','数据集'],['state','State input','状态输入'],['lift','Lift drift','升降偏移']],'step')}
${seg('pk-amet',[['chunk','Chunk','动作块'],['gripper','Gripper','夹爪'],['elbow','Elbow','肘关节'],['shoulder','Shoulder','肩关节'],['mae','MAE','MAE']],'chunk')}
${seg('pk-arun',[['p08','pickup_08','pickup_08'],['p09','pickup_09','pickup_09']],'p08')}</div>
<div class="sv-diagram-scroll" tabindex="0">${ablationSVG('step','chunk','p08')}</div>
<p class="sv-readout" data-pk-readout="ablation" aria-live="polite">${bi('Later checkpoints fit training episodes more closely, raising the out-of-range share of chunks from 46.3% to 80.7% on held-out episodes and 73.9% to 96.2% on training episodes.','越靠后的检查点越贴合训练回合，含越界动作块的占比在留出回合上从 46.3% 升至 80.7%，在训练回合上从 73.9% 升至 96.2%。')}</p>
${cap('Controlled offline ablations of out-of-range outputs, soft clamping, and lift sensitivity','越界输出、软限幅与升降敏感性的离线消融',
 'Each panel changes one factor while holding observations and noise seeds fixed. Soft clamp measures held-out chunk acceptance as a function of clamped overshoot margin; lift drift adds +0.05 mm or +0.25 mm solely to the lift state.',
 '各面板固定观测与噪声种子仅改变单一因素。软限幅统计不同允许过冲容差下的动作块通过率；升降偏移仅向高度状态叠加 +0.05 mm 或 +0.25 mm。')}</figure>`;
 if(id==='levels')return `<figure class="sv-figure pk-figure" data-pk-figure="levels">
<div class="pk-toolbar">${seg('pk-lview',[['scatter','Loss vs MAE','损失与 MAE'],['norm','Normalized error','归一化误差'],['phys','Calibrated error','标定单位误差'],['cross','Cross-session','跨批次迁移'],['cameras','Camera views','相机视角'],['horizon','MAE by horizon','按预测步的 MAE']],'scatter')}</div>
<div class="sv-diagram-scroll" tabindex="0">${levelsSVG('scatter')}</div>
<p class="sv-readout" data-pk-readout="levels" aria-live="polite">${bi('pickup_09 ends at 37% higher validation flow loss than pickup_09_02 (0.638 vs. 0.467) yet achieves 12% lower physical joint MAE (4.85 vs. 5.52). Hover points or bars for exact statistics.','pickup_09 最终验证损失比 pickup_09_02 高 37%（0.638 对比 0.467），物理关节 MAE 却低 12%（4.85 对比 5.52）。悬停圆点或柱条可查看精确数值。')}</p>
${cap('Validation loss, per-joint scaling, cross-session transfer, and camera reliance','验证损失、分关节缩放、跨批次迁移与相机视角依赖',
 'Scatter, per-joint errors, and horizon curves use each run’s final held-out evaluation (σ is training-split standard deviation). Cross-session bars test single-session 200k and merged 100k checkpoints on both splits; Camera views replaces one camera stream with another held-out episode while holding all other inputs fixed.',
 '散点、分关节误差与预测步曲线取自各训练最终留出评估（σ 为训练集标准差）。跨批次柱图将单批 200k 与合并 100k 检查点评测至两批留出集；相机视角图在保持其余输入不变时跨回合替换单路相机画面。')}</figure>`;
 return '';
}
