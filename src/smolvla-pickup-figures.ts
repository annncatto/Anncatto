import {PK} from './smolvla-pickup-data.js';

/* Pure bilingual SVG renderers for the Pickup article. No DOM access: build.mjs
   renders default states server-side; smolvla-pickup.ts hydrates interactions. */

export type Metric='val'|'train'|'gap'|'clip';
export type XMode='epochs'|'steps';
export type Preset='merged'|'algo'|'views'|'precision'|'split'|'earlier';
export interface CurveState{preset:Preset;metric:Metric;x:XMode;log:boolean;solo?:string|null;xMax?:number|null}
type Run=(typeof PK.runs)[number];
type Pt=[number,number];

const INK='#273b43',MUTED='#556b73',SOFT='#61747b',BLUE='#237ab2',BLUE_DEEP='#1b5a86',GREEN='#4b9c80',GREEN_DEEP='#2f6f59',GREEN_SOFT='#8bc2ae',ALERT='#b55d4c',AMBER='#c77442';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const bi=(en:string,zh:string)=>`<span lang="en">${en}</span><span lang="zh-CN">${zh}</span>`;
const t=(x:number,y:number,en:string,zh=en,o:{size?:number,anchor?:string,cls?:string,fill?:string,weight?:number}={})=>
 `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size??15.5}"${o.anchor?` text-anchor="${o.anchor}"`:''}${o.cls?` class="${o.cls}"`:''}${o.fill?` style="fill:${o.fill}"`:''}${o.weight?` font-weight="${o.weight}"`:''}><tspan lang="en">${esc(en)}</tspan><tspan lang="zh-CN">${esc(zh)}</tspan></text>`;
const svg=(id:string,h:number,title:string,body:string)=>`<svg viewBox="0 0 1000 ${h}" role="img" aria-label="${esc(title)}" data-pk-svg="${id}">${body}</svg>`;

export const STYLE:Record<string,{color:string;dash?:string;width?:number}>={
 p08:{color:BLUE},p08_02:{color:BLUE,dash:'7 5'},p09:{color:GREEN},p09_02:{color:GREEN,dash:'7 5'},
 p08_merged:{color:BLUE_DEEP,width:3.4},p09_merged:{color:GREEN_DEEP,width:3.4},p09_13_merged:{color:GREEN,dash:'4 4',width:2.6},
 p06_full:{color:MUTED},p07_full:{color:'#93a7ad'},
 p06_trim:{color:MUTED,width:3.0},p06_trim_fp32:{color:BLUE,dash:'7 5',width:2.8},
 amact_stereo_b12:{color:ALERT,width:3.2},amact_mono_b12:{color:AMBER,width:3.2},amact_mono_b1:{color:AMBER,dash:'7 5',width:2.6},
};
export const PRESETS:Record<Preset,string[]>={
 merged:['p08','p08_02','p08_merged','p09','p09_02','p09_merged'],
 algo:['p08_merged','p09_merged','p09','amact_stereo_b12','amact_mono_b12','amact_mono_b1'],
 views:['p08_merged','p09_merged','amact_stereo_b12','amact_mono_b12'],
 precision:['p06_trim','p06_trim_fp32'],
 split:['p08','p08_02','p09','p09_02'],
 earlier:['p06_full','p07_full','p08','p09'],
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
 val:['Validation loss','验证损失'],
 train:['Training loss (1k-step mean)','训练损失（1k 步均值）'],
 gap:['Validation − training loss','验证损失 − 训练损失'],
 clip:['Share of clipped updates','梯度裁剪更新占比'],
};
const niceTicks=(lo:number,hi:number,n=5)=>{
 const span=hi-lo||1,step0=span/n,mag=10**Math.floor(Math.log10(step0)),f=step0/mag,step=(f<1.5?1:f<3?2:f<7?5:10)*mag;
 const out:number[]=[];for(let v=Math.ceil(lo/step-1e-12)*step;v<=hi+1e-9;v+=step)out.push(+v.toFixed(10));return out;
};
const fmt=(v:number)=>Math.abs(v)<1e-12?'0':Math.abs(v)>=100?v.toFixed(0):Math.abs(v)>=10?v.toFixed(1).replace(/\.0$/,''):Math.abs(v)>=1?v.toFixed(2).replace(/0$/,''):Math.abs(v)>=.1?v.toFixed(2):v.toFixed(3);
function logTicks(lo:number,hi:number){
 const out:number[]=[];for(let e=Math.floor(Math.log10(Math.max(lo,1e-9)));e<=Math.ceil(Math.log10(Math.max(hi,1e-9)));e++)for(const m of [1,2,5]){const v=m*10**e;if(v>=lo*0.999&&v<=hi*1.001)out.push(v);}return out;
}

export interface CurveFrame{L:number;R:number;T:number;B:number;H:number;x0:number;x1:number;y0:number;y1:number;log:boolean;keys:string[]}
export function curveFrame(s:CurveState):CurveFrame{
 const keys=PRESETS[s.preset],L=78,R=236,T=42,B=470,H=540;
 const autoCap=s.xMax??(s.x==='epochs'?(s.preset==='merged'?28:s.preset==='algo'?56:null):null);
 const ptsFor=(k:string)=>{
  let pts=series(run(k),s.metric,s.x).filter(p=>Number.isFinite(p[1]));
  if(autoCap!=null)pts=pts.filter(p=>p[0]<=autoCap+1e-9);
  return pts;
 };
 const all=keys.flatMap(ptsFor);
 const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
 const log=s.log&&s.metric!=='gap'&&s.metric!=='clip'&&ys.every(v=>v>0);
 let y0=Math.min(...ys),y1=Math.max(...ys);
 if(log){y0=Math.min(...ys)*0.85;y1=y1*1.15;}
 else{const pad=(y1-y0)*.09||0.05;y0=s.metric==='gap'?Math.min(0,y0)-pad:0;y1=y1+pad;}
 const x1=autoCap??Math.max(...xs);
 return {L,R,T,B,H,x0:0,x1:x1>0?x1:1,y0,y1,log,keys};
}
export const fx=(f:CurveFrame,v:number)=>f.L+(v-f.x0)/(f.x1-f.x0)*(1000-f.R-f.L);
export const fy=(f:CurveFrame,v:number)=>f.log?f.B-(Math.log(v)-Math.log(f.y0))/(Math.log(f.y1)-Math.log(f.y0))*(f.B-f.T):f.B-(v-f.y0)/(f.y1-f.y0)*(f.B-f.T);

export function curvesSVG(s:CurveState){
 const f=curveFrame(s),{L,R,T,B,H}=f,W=1000-R,solo=s.solo??null;
 const autoCap=s.xMax??(s.x==='epochs'?(s.preset==='merged'?28:s.preset==='algo'?56:null):null);
 let g='';
 const yt=f.log?logTicks(f.y0,f.y1):niceTicks(f.y0,f.y1);
 for(const v of yt){
  const y=fy(f,v);if(y<T-2||y>B+2)continue;
  const lbl=s.metric==='clip'?`${(v*100).toFixed(0)}%`:fmt(v);
  g+=`<path d="M${L} ${y.toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,y+5,lbl,lbl,{size:14.5,anchor:'end',fill:SOFT});
 }
 for(const v of niceTicks(f.x0,f.x1,6)){
  const x=fx(f,v);if(x<L-1||x>W+1)continue;
  const xl=s.x==='epochs'?fmt(v):(v===0?'0':`${fmt(v)}k`);
  g+=`<path d="M${x.toFixed(1)} ${B}V${B+6}" class="pk-axis"/>`+t(x,B+26,xl,xl,{size:14.5,anchor:'middle',fill:SOFT});
 }
 g+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 g+=t((L+W)/2,B+56,s.x==='epochs'?'Effective epochs':'Optimizer steps',s.x==='epochs'?'有效训练轮数':'优化器步数',{size:15.5,anchor:'middle',fill:MUTED});
 const [ml,mz]=metricLabel[s.metric];
 g+=t(L,T-14,ml+(f.log?' · log scale':''),mz+(f.log?' · 对数坐标':''),{size:15.5,fill:MUTED});
 if(s.metric==='val'&&s.x==='epochs'&&s.preset!=='views'){
  const smolKeys=f.keys.filter(k=>run(k).policy==='smolvla');
  if(smolKeys.length){
   const best=smolKeys.map(k=>{const r=run(k),v=r.val;let i=0;v.forEach((p,j)=>{if((p[1] as number)<(v[i][1] as number))i=j;});return epochOf(r,v[i][0]);});
   const a=fx(f,Math.min(...best)),b=fx(f,Math.max(...best));
   const txtEn=s.preset==='algo'?'SmolVLA valley':'min val (1.2–2.8 ep)';
   const txtZh=s.preset==='algo'?'SmolVLA 谷底':'最低验证区间 (1.2–2.8 轮)';
   g+=`<rect x="${(a-3).toFixed(1)}" y="${T}" width="${Math.max(4,b-a+6).toFixed(1)}" height="${B-T}" class="pk-band"/>`+t(b+8,T+18,txtEn,txtZh,{size:13,fill:SOFT});
  }
 }
 if(s.metric==='gap')g+=`<path d="M${L} ${fy(f,0).toFixed(1)}H${W}" class="pk-zero"/>`;
 let lines='',ends:{y:number;origY:number;key:string;x:number}[]=[];
 for(const k of f.keys){
  const r=run(k),st=STYLE[k]??{color:BLUE};
  let p=series(r,s.metric,s.x).filter(q=>Number.isFinite(q[1])&&(!f.log||q[1]>0));
  if(autoCap!=null)p=p.filter(q=>q[0]<=autoCap+1e-9);
  if(!p.length)continue;
  const dim=solo!=null&&solo!==k;
  const op=dim?0.18:1;
  const d=p.map((q,i)=>`${i?'L':'M'}${fx(f,q[0]).toFixed(1)},${fy(f,q[1]).toFixed(1)}`).join('');
  const isVal=s.metric==='val'||s.metric==='gap';
  lines+=`<g data-run-group="${k}" style="opacity:${op}">`;
  lines+=`<path d="${d}" class="pk-line" style="stroke:${st.color};stroke-width:${solo===k?(st.width??2.6)+1.1:(st.width??2.6)}${st.dash?`;stroke-dasharray:${st.dash}`:''}" data-run="${k}"/>`;
  if(isVal)lines+=p.map(q=>`<circle cx="${fx(f,q[0]).toFixed(1)}" cy="${fy(f,q[1]).toFixed(1)}" r="2.5" style="fill:${st.color}"/>`).join('');
  if(s.metric==='val'){let i=0;p.forEach((q,j)=>{if(q[1]<p[i][1])i=j;});lines+=`<circle cx="${fx(f,p[i][0]).toFixed(1)}" cy="${fy(f,p[i][1]).toFixed(1)}" r="6.5" class="pk-min" style="stroke:${st.color}"/>`;}
  const last=p[p.length-1];
  lines+=`</g>`;
  ends.push({key:k,x:fx(f,last[0]),y:fy(f,last[1]),origY:fy(f,last[1])});
 }
 ends.sort((a,b)=>a.y-b.y);
 for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<23)ends[i].y=ends[i-1].y+23;
 const over=ends.length?ends[ends.length-1].y-(B-6):0;if(over>0)ends.forEach(e=>e.y-=over);
 let labels='',leaders='';
 for(const e of ends){
  const r=run(e.key),st=STYLE[e.key]??{color:BLUE},dim=solo!=null&&solo!==e.key;
  const elbowX=Math.min(W+4,e.x+14);
  const enLbl=s.preset==='algo'||s.preset==='views'?(r.policy==='smolvla'?`SmolVLA · ${r.en}`:r.en):r.en;
  const zhLbl=s.preset==='algo'||s.preset==='views'?(r.policy==='smolvla'?`SmolVLA · ${r.zh}`:r.zh):r.zh;
  const isMerged=e.key==='p08_merged'||e.key==='p09_merged';
  leaders+=`<path d="M${(e.x+6).toFixed(1)} ${e.origY.toFixed(1)} L${elbowX.toFixed(1)} ${e.y.toFixed(1)} H${W+10}" class="pk-leader${dim?' is-dim':''}"/>`;
  labels+=`<g class="pk-run-label${dim?' is-dim':''}" data-pk-solo="${e.key}" tabindex="0" role="button" aria-pressed="${solo===e.key}">`;
  labels+=`<rect x="${W+8}" y="${(e.y-10).toFixed(1)}" width="${R-10}" height="20" fill="transparent"/>`;
  labels+=t(W+14,e.y+5,enLbl,zhLbl,{size:13.8,fill:st.color,weight:(solo===e.key||isMerged)?600:500});
  labels+=`</g>`;
 }
 const body=`<defs><clipPath id="pk-clip-curves-${s.preset}-${s.x}"><rect class="pk-reveal" x="${L-8}" y="0" width="${W-L+16}" height="${H}"/></clipPath></defs>${g}<g clip-path="url(#pk-clip-curves-${s.preset}-${s.x})">${lines}</g>${leaders}<g class="pk-hover" data-pk-hover></g><rect x="${L}" y="${T}" width="${W-L}" height="${B-T}" fill="transparent" data-pk-plot/>${labels}`;
 return svg('curves',H,'Controlled training curves',body);
}

/* ---------- per-joint physical MAE vs MEAN_STD (RMSE/std)^2 ---------- */
export function perJointSVG(){
 const r1=run('p09'),r2=run('p09_02');
 const names=['shoulder_lift','elbow_flex','wrist_flex','shoulder_pan','wrist_yaw','wrist_roll','gripper'];
 const order=[1,2,3,0,4,5,6];
 const m1=(r1 as any).left7Maes as number[],m2=(r2 as any).left7Maes as number[];
 const rm1=r1.rmse as readonly number[],rm2=r2.rmse as readonly number[];
 const s1=r1.std as readonly number[],s2=r2.std as readonly number[];
 const n1=order.map(i=>(rm1[i]/s1[i])**2),n2=order.map(i=>(rm2[i]/s2[i])**2);
 const tot1=n1.reduce((a,b)=>a+b,0),tot2=n2.reduce((a,b)=>a+b,0);
 const L1=195,R1=535,L2=605,R2=945,TOP=78,ROW=46,H=440;
 let b='';
 b+=`<rect x="${L1}" y="22" width="14" height="10" rx="2.5" style="fill:${GREEN_DEEP}"/>`;
 b+=t(L1+20,32,'bowl_mono_b1 (val 0.638 · MAE 4.85)','bowl_mono_b1（验证损失 0.638 · 物理 MAE 4.85）',{size:13.5,fill:INK,weight:500});
 b+=`<rect x="555" y="22" width="14" height="10" rx="2.5" style="fill:${GREEN_SOFT}"/>`;
 b+=t(575,32,'bowl_mono_b2 (val 0.467 · MAE 5.52)','bowl_mono_b2（验证损失 0.467 · 物理 MAE 5.52）',{size:13.5,fill:MUTED});
 b+=t(L1,62,'Physical MAE (calibrated units)','物理 MAE（标定单位）',{size:14,fill:INK,weight:600});
 b+=t(L2,62,'Normalized (RMSE/σ)² (% of 7-dim sum)','归一化平方误差 (RMSE/σ)²（括号内为 7 维占比）',{size:14,fill:INK,weight:600});
 b+=`<rect x="${L1-6}" y="${TOP-4}" width="${R1-L1+14}" height="${2*ROW}" rx="5" class="pk-band"/>`;
 b+=`<rect x="${L2-6}" y="${TOP+5*ROW-4}" width="${R2-L2+42}" height="${ROW}" rx="5" class="pk-beyond"/>`;
 for(const v of [0,3,6,9,12]){
  const x=L1+(v/12)*(R1-L1);
  b+=`<path d="M${x.toFixed(1)} ${TOP-6}V${TOP+7*ROW-4}" class="${v?'pk-grid':'pk-axis'}"/>`+t(x,TOP+7*ROW+16,String(v),String(v),{size:12.5,anchor:'middle',fill:SOFT});
 }
 for(const v of [0,0.2,0.4,0.6,0.8]){
  const x=L2+(v/0.92)*(R2-L2);
  b+=`<path d="M${x.toFixed(1)} ${TOP-6}V${TOP+7*ROW-4}" class="${v?'pk-grid':'pk-axis'}"/>`+t(x,TOP+7*ROW+16,v.toFixed(1),v.toFixed(1),{size:12.5,anchor:'middle',fill:SOFT});
 }
 order.forEach((j,idx)=>{
  const y0=TOP+idx*ROW,name=names[idx],isWr=name==='wrist_roll';
  const a1=m1[j],a2=m2[j],q1=n1[idx],q2=n2[idx],p1=100*q1/tot1,p2=100*q2/tot2;
  b+=t(182,y0+16,name,name,{size:13.5,anchor:'end',fill:isWr?ALERT:INK,weight:isWr?600:500});
  b+=t(182,y0+32,`σ = ${s1[j].toFixed(1)} / ${s2[j].toFixed(1)}`,`σ = ${s1[j].toFixed(1)} / ${s2[j].toFixed(1)}`,{size:11.2,anchor:'end',fill:SOFT});
  const w1=(a1/12)*(R1-L1),w2=(a2/12)*(R1-L1);
  const tip1En=`bowl_mono_b1 · ${name}: MAE ${a1.toFixed(2)}, RMSE ${rm1[j].toFixed(2)}, σ = ${s1[j].toFixed(2)}, (RMSE/σ)² = ${q1.toFixed(3)} (${p1.toFixed(1)}%)`;
  const tip1Zh=`bowl_mono_b1 · ${name}：MAE ${a1.toFixed(2)}，RMSE ${rm1[j].toFixed(2)}，σ = ${s1[j].toFixed(2)}，(RMSE/σ)² = ${q1.toFixed(3)}（占 ${p1.toFixed(1)}%）`;
  const tip2En=`bowl_mono_b2 · ${name}: MAE ${a2.toFixed(2)}, RMSE ${rm2[j].toFixed(2)}, σ = ${s2[j].toFixed(2)}, (RMSE/σ)² = ${q2.toFixed(3)} (${p2.toFixed(1)}%)`;
  const tip2Zh=`bowl_mono_b2 · ${name}：MAE ${a2.toFixed(2)}，RMSE ${rm2[j].toFixed(2)}，σ = ${s2[j].toFixed(2)}，(RMSE/σ)² = ${q2.toFixed(3)}（占 ${p2.toFixed(1)}%）`;
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(tip1En)}" data-tip-zh="${esc(tip1Zh)}"><rect x="${L1}" y="${y0+4}" width="${w1.toFixed(1)}" height="14" rx="3" style="fill:${GREEN_DEEP}" class="pk-abar"/></g>`;
  b+=t(L1+w1+6,y0+15.5,a1.toFixed(2),a1.toFixed(2),{size:12,fill:GREEN_DEEP,weight:600});
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(tip2En)}" data-tip-zh="${esc(tip2Zh)}"><rect x="${L1}" y="${y0+21}" width="${w2.toFixed(1)}" height="14" rx="3" style="fill:${GREEN_SOFT}" class="pk-abar"/></g>`;
  b+=t(L1+w2+6,y0+32.5,a2.toFixed(2),a2.toFixed(2),{size:12,fill:MUTED});
  const rw1=(q1/0.92)*(R2-L2),rw2=(q2/0.92)*(R2-L2),c1=isWr?ALERT:GREEN_DEEP;
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(tip1En)}" data-tip-zh="${esc(tip1Zh)}"><rect x="${L2}" y="${y0+4}" width="${rw1.toFixed(1)}" height="14" rx="3" style="fill:${c1}" class="pk-abar"/></g>`;
  b+=t(L2+rw1+6,y0+15.5,`${q1.toFixed(2)} (${p1.toFixed(0)}%)`,`${q1.toFixed(2)} (${p1.toFixed(0)}%)`,{size:12,fill:c1,weight:600});
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(tip2En)}" data-tip-zh="${esc(tip2Zh)}"><rect x="${L2}" y="${y0+21}" width="${rw2.toFixed(1)}" height="14" rx="3" style="fill:${GREEN_SOFT}" class="pk-abar"/></g>`;
  b+=t(L2+rw2+6,y0+32.5,`${q2.toFixed(2)} (${p2.toFixed(0)}%)`,`${q2.toFixed(2)} (${p2.toFixed(0)}%)`,{size:12,fill:MUTED});
 });
 return svg('perjoint',H,'Per-joint physical MAE vs normalized error',b);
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
export const dsColor=(k:string)=>k.includes('stereo')||k.startsWith('pickup_08')?BLUE:k.includes('mono')||k.startsWith('pickup_09')?GREEN:'#8a9ea4';
export function datasetsSVG(m:DataMetric){
 const rows=PK.datasets,L=148,R=105,T=44,rowH=46,H=T+rows.length*rowH+20,W=1000-R;
 const vals=rows.map(r=>(r as any)[m] as number*(DATA_METRICS[m][2]==='%'?100:1));
 const max=Math.max(...vals)*1.08;
 let b=t(L,26,DATA_METRICS[m][0],DATA_METRICS[m][1],{size:16,fill:MUTED});
 rows.forEach((r,i)=>{
  const lbl=(r as any).label??r.key,y=T+i*rowH,v=vals[i],w=(W-L)*v/max;
  b+=t(L-12,y+rowH/2+5,lbl,lbl,{size:15,anchor:'end'});
  b+=`<rect x="${L}" y="${y+10}" width="${(W-L).toFixed(1)}" height="${rowH-20}" rx="4" class="pk-track"/>`;
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${lbl}: ${v.toFixed(2)} ${DATA_METRICS[m][2]} · ${r.episodes} episodes (${r.frames} frames) · ${r.robot} · ${r.cameras} cameras`)}" data-tip-zh="${esc(`${lbl}：${v.toFixed(2)} ${DATA_METRICS[m][2]==='units'?'标定单位':DATA_METRICS[m][2]} · ${r.episodes} 回合（${r.frames} 帧）· ${r.robot} · ${r.cameras} 路相机`)}"><rect x="${L}" y="${y+10}" width="${Math.max(1,w).toFixed(1)}" height="${rowH-20}" rx="4" class="pk-bar" style="fill:${dsColor(lbl)}"/></g>`;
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
 const tag=runKey==='p08'?'bowl_stereo_b1':'bowl_mono_b1';
 const n=h.counts.length,max=Math.max(...h.counts),bw=(W-L)/n,zero=L+(-h.lo/h.width)*bw,topScale=(B-T)*0.88;
 let b=`<rect x="${zero.toFixed(1)}" y="${T}" width="${(W-zero).toFixed(1)}" height="${B-T}" class="pk-beyond"/>`;
 for(const v of niceTicks(0,max/h.n,4)){const y=B-(v*h.n/max)*topScale;if(y<T-2)continue;b+=`<path d="M${L} ${y.toFixed(1)}H${W}" class="pk-grid"/>`+t(L-8,y+5,`${(v*100).toFixed(0)}%`,undefined,{size:14,anchor:'end',fill:SOFT});}
 h.counts.forEach((c,i)=>{const x=L+i*bw,hh=(c/max)*topScale,lo=h.lo+i*h.width;
  b+=`<rect x="${(x+1).toFixed(1)}" y="${(B-hh).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${hh.toFixed(1)}" class="pk-hbar${lo>=0?' is-beyond':''}"/>`;});
 for(let v=h.lo;v<=h.lo+n*h.width+1e-9;v+=2){const x=L+(v-h.lo)/h.width*bw;b+=t(x,B+24,v>0?`+${v}`:`${v}`,undefined,{size:14,anchor:'middle',fill:SOFT});}
 b+=`<path d="M${zero.toFixed(1)} ${T-4}V${B}" class="pk-limit"/>`;
 b+=t(zero-10,T+18,'calibrated limit →','标定限位 →',{size:14,anchor:'end',fill:ALERT,weight:500});
 b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 b+=t((L+W)/2,B+54,'Predicted target − limit on limit-pinned steps (calibrated units)','贴限位步的预测偏移（标定单位，>0 表示越界）',{size:14.5,anchor:'middle',fill:MUTED});
 b+=t(L,T-16,`${tag} · ${joint} · σ = ${noise}`,`${tag} · ${joint} · 噪声 σ = ${noise}`,{size:15,fill:MUTED});
 b+=t(W,T-16,`${(h.beyond*100).toFixed(1)}% beyond · median ${h.median>0?'+':''}${h.median.toFixed(2)} · n=${h.n}`,`${(h.beyond*100).toFixed(1)}% 越界 · 中位 ${h.median>0?'+':''}${h.median.toFixed(2)} · n=${h.n}`,{size:14.5,anchor:'end',fill:INK,weight:600});
 return svg('bound',H,'Prediction distribution at the joint limit',b);
}

/* ---------- ablation ---------- */
export type Factor='step'|'clamp'|'solver'|'noise'|'data'|'state'|'lift';
export type AMetric='chunk'|'gripper'|'elbow'|'shoulder'|'mae';
type Row={en:string;zh:string;val?:string;train?:string};
export function ablationRows(f:Factor,runKey:'p08'|'p09'):Row[]{
 const R=runKey,tag=R==='p08'?'bowl_stereo_b1':'bowl_mono_b1';
 if(f==='clamp'||f==='lift')return [];
 if(f==='step')return [50,100,150,200].map(s=>({en:`${s}k steps`,zh:`${s}k 步`,val:`${R}_${s}k_val`,train:`${R}_${s}k_train`}));
 if(f==='solver')return [5,10,20,50].map(n=>({en:`${n} Euler steps`,zh:`${n} 步欧拉积分`,val:n===10?`${R}_200k_val_seed0`:`${R}_200k_val_n${n}`,train:n===10?`${R}_200k_train_seed0`:`${R}_200k_train_n${n}`}));
 if(f==='noise')return (['0.0','0.5','1.0'] as const).map(s=>({en:`initial noise σ = ${s}`,zh:`初始噪声 σ = ${s}`,val:s==='1.0'?`${R}_200k_val_seed0`:`${R}_200k_val_s${s}`,train:s==='1.0'?`${R}_200k_train_seed0`:`${R}_200k_train_s${s}`}));
 if(f==='data')return [
  ['p06_full_50k','bowl_v0_4cam · 50k'],['p06_full_200k','bowl_v0_4cam · 200k'],
  ['p08_200k','bowl_stereo_b1 · 200k'],['p08_02_200k','bowl_stereo_b2 · 200k'],
  ['p09_200k','bowl_mono_b1 · 200k'],['p09_02_200k','bowl_mono_b2 · 200k'],
  ['p08_merged_100k','bowl_stereo_b12 · 100k'],['p09_merged_100k','bowl_mono_b12 · 100k'],
 ].map(([k,l])=>({en:l,zh:l,val:`${k}_val`,train:`${k}_train`}));
 return [['','recorded state','记录状态'],['_base0','base velocity = 0','底盘速度置 0'],['_baseperm','base velocity shuffled','底盘速度打乱'],['_grip_shift','gripper +1 unit','夹爪状态 +1']]
  .map(([m,en,zh])=>({en:`${tag} · ${en}`,zh:`${tag} · ${zh}`,val:m?`${R}_200k_val${m}`:`${R}_200k_val_seed0`}));
}
export const A_METRICS:Record<AMetric,[string,string,boolean]>={
 chunk:['50-step chunks with any out-of-range target','含越界目标的 50 步动作块占比',true],
 gripper:['Gripper out-of-range share on 0% limit steps','夹爪位于 0% 限位步的越界率',true],
 elbow:['elbow_flex out-of-range share on +100 limit steps','elbow_flex 位于 +100 限位步的越界率',true],
 shoulder:['shoulder_lift out-of-range share on −100 limit steps','shoulder_lift 位于 −100 限位步的越界率',true],
 mae:['Left-arm joint MAE (calibrated units)','左臂 6 关节物理 MAE（标定单位）',false],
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
  const items:[string,string,string,string?][]=[
   ['p06_full_200k_val','bowl_v0_4cam · 200k',MUTED,'5 4'],
   ['p08_200k_val','bowl_stereo_b1 · 200k',BLUE],
   ['p09_200k_val','bowl_mono_b1 · 200k',GREEN],
   ['p08_merged_100k_val','bowl_stereo_b12 · 100k',BLUE_DEEP,'7 4'],
   ['p09_merged_100k_val','bowl_mono_b12 · 100k',GREEN_DEEP,'7 4'],
  ];
  const H=410,L=74,R=258,T=48,B=330,W=1000-R;
  const X=(i:number)=>L+i/(tols.length-1)*(W-L),Y=(v:number)=>B-v*(B-T);
  let b=t(L,24,'Held-out chunk acceptance vs. soft-clamp tolerance','留出动作块通过率随软限幅容差变化',{size:15.5,fill:MUTED});
  for(const v of [0,0.25,0.5,0.75,1]){b+=`<path d="M${L} ${Y(v).toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,Y(v)+5,`${Math.round(v*100)}%`,undefined,{size:14,anchor:'end',fill:SOFT});}
  tols.forEach((tol,i)=>{b+=t(X(i),B+26,tol==='0.0'?'0 (strict)':`±${tol}`,tol==='0.0'?'0（严拦）':`±${tol}`,{size:13.5,anchor:'middle',fill:SOFT});});
  b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
  b+=t((L+W)/2,B+56,'Soft-clamp tolerance (calibrated units)','软限幅容差（标定单位）',{size:14.5,anchor:'middle',fill:MUTED});
  const ends:{y:number;origY:number;lbl:string;col:string;v:number}[]=[];
  for(const [k,lbl,col,dash] of items){
   const d=cl[k];if(!d)continue;
   const pts=tols.map((tol,i)=>[X(i),Y(d.clampPass[tol])] as [number,number]);
   b+=`<path d="${pts.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')}" class="pk-line" style="stroke:${col};stroke-width:2.6${dash?`;stroke-dasharray:${dash}`:''}"/>`;
   pts.forEach(([x,y],i)=>{const tol=tols[i],p=d.clampPass[tol]*100;
    b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${lbl} @ ±${tol}: ${p.toFixed(1)}% acceptance (MAE ${d.maeLeft.toFixed(2)} → ${d.maeLeftClip.toFixed(2)} clipped)`)}" data-tip-zh="${esc(`${lbl} @ ±${tol}：通过率 ${p.toFixed(1)}%（MAE ${d.maeLeft.toFixed(2)} → 裁回后 ${d.maeLeftClip.toFixed(2)}）`)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" style="fill:${col};stroke:#fff;stroke-width:1.4"/></g>`;});
   const lastV=d.clampPass['5.0'];
   ends.push({y:Y(lastV),origY:Y(lastV),lbl,col,v:lastV});
  }
  ends.sort((a,c)=>a.y-c.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<22)ends[i].y=ends[i-1].y+22;
  for(const e of ends){
   b+=`<path d="M${W+4} ${e.origY.toFixed(1)} L${W+12} ${e.y.toFixed(1)}" class="pk-leader"/>`;
   b+=t(W+16,e.y+5,`${e.lbl} (${(e.v*100).toFixed(1)}%)`,`${e.lbl}（${(e.v*100).toFixed(1)}%）`,{size:13.5,fill:e.col,weight:500});
  }
  return svg('ablation',H,'Soft boundary clamp acceptance',b);
 }
 if(f==='lift'){
  const lf=(PK as any).deep?.lift as Record<string,any>;
  const rows:[string,string,string][]=[
   ['p06_full','bowl_v0_4cam · 18-D (σ = 0.005 mm)','bowl_v0_4cam · 18 维（σ = 0.005 mm）'],
   ['p07_full','bowl_v0_3cam · 18-D (σ = 0.0006 mm)','bowl_v0_3cam · 18 维（σ = 0.0006 mm）'],
   ['p06_trim','bowl_v0_4cam_7d (excluded)','bowl_v0_4cam_7d（已剔除）'],
   ['p08','bowl_stereo_b1 (excluded)','bowl_stereo_b1（已剔除）'],
  ];
  const L=305,R=145,T=58,rowH=56,H=T+rows.length*rowH+28,W=1000-R,max=9.5;
  let b=t(L,22,'Left-arm action shift Δ under +0.05 mm and +0.25 mm lift offsets (200k)','升降读数偏移 +0.05 mm 与 +0.25 mm 引起的左臂动作偏移 Δ（200k）',{size:15,fill:MUTED});
  b+=`<rect x="${L}" y="33" width="14" height="10" rx="2" style="fill:${ALERT}"/>`+t(L+20,42,'+0.05 mm offset','+0.05 mm 偏移',{size:13.5,fill:SOFT});
  b+=`<rect x="${L+175}" y="33" width="14" height="10" rx="2" style="fill:#8e3c2f"/>`+t(L+195,42,'+0.25 mm offset','+0.25 mm 偏移',{size:13.5,fill:SOFT});
  rows.forEach(([k,en,zh],i)=>{
   const d=lf?.[k];if(!d)return;
   const y=T+i*rowH;
   b+=t(L-14,y+rowH/2+4,en,zh,{size:13.8,anchor:'end'});
   (['0.05','0.25'] as const).forEach((sh,j)=>{
    const s=d.shifts[sh],v=s.deltaArm as number,yy=y+9+j*19,w=(W-L)*v/max;
    const col=v===0?GREEN:(j===0?ALERT:'#8e3c2f');
    b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} (+${sh} mm): Δ arm ${v.toFixed(2)}, MAE ${d.base.maeLeft.toFixed(2)} → ${s.maeLeft.toFixed(2)}`)}" data-tip-zh="${esc(`${zh}（+${sh} mm）：左臂偏移 ${v.toFixed(2)}，MAE ${d.base.maeLeft.toFixed(2)} → ${s.maeLeft.toFixed(2)}`)}"><rect x="${L}" y="${yy}" width="${Math.max(3,w).toFixed(1)}" height="15" rx="3" style="fill:${col}" class="pk-abar"/></g>`;
    b+=t(L+Math.max(3,w)+8,yy+12.5,v===0?'0.00 (immune)':`Δ ${v.toFixed(2)} · MAE ${s.maeLeft.toFixed(2)}`,v===0?'0.00（完全免疫）':`Δ ${v.toFixed(2)} · MAE ${s.maeLeft.toFixed(2)}`,{size:13,fill:v===0?GREEN:INK});
   });
  });
  b+=`<path d="M${L} ${T-4}V${T+rows.length*rowH}" class="pk-axis"/>`;
  return svg('ablation',H,'Lift-axis sensitivity ablation',b);
 }
 const rows=ablationRows(f,runKey),L=295,R=88,T=56,rowH=48,H=T+rows.length*rowH+28,W=1000-R,pct=A_METRICS[m][2];
 const hasTrain=rows.some(r=>ablationValue(r.train,m)!=null);
 const vals=rows.flatMap(r=>[ablationValue(r.val,m),ablationValue(r.train,m)]).filter((v):v is number=>v!=null);
 const max=pct?Math.min(1,Math.max(...vals,0.05)*1.12):Math.max(...vals)*1.14;
 const col=m==='mae'?[BLUE,'#9cc3de']:[ALERT,'#d9a79c'];
 let b=t(L,22,A_METRICS[m][0],A_METRICS[m][1],{size:15.5,fill:MUTED});
 b+=`<rect x="${L}" y="32" width="14" height="10" rx="2" style="fill:${col[0]}"/>`+t(L+20,41,'held-out episodes','留出回合',{size:13.5,fill:SOFT});
 if(hasTrain)b+=`<rect x="${L+155}" y="32" width="14" height="10" rx="2" style="fill:${col[1]}"/>`+t(L+175,41,'training episodes','训练回合',{size:13.5,fill:SOFT});
 rows.forEach((r,i)=>{
  const y=T+i*rowH;
  b+=t(L-14,y+rowH/2+5,r.en,r.zh,{size:14.2,anchor:'end'});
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

/* ---------- cross-batch, clean camera ablation, and execution horizon ---------- */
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
  b+=t((L+W)/2,B+56,'200k validation loss (18-D normalized MSE)','200k 验证损失（18 维归一化 MSE）',{size:15,anchor:'middle',fill:MUTED});
  b+=t(L,T-14,'Held-out left-arm 6-joint physical MAE (calibrated units)','留出左臂 6 关节物理 MAE（标定单位）',{size:15,fill:MUTED});
  const p9=pts.find(p=>p.k==='p09')!,p92=pts.find(p=>p.k==='p09_02')!;
  b+=`<path d="M${X(p92.x).toFixed(1)} ${Y(p92.y).toFixed(1)} L${X(p9.x).toFixed(1)} ${Y(p9.y).toFixed(1)}" style="stroke:${GREEN};stroke-width:1.6;stroke-dasharray:4 4;fill:none;opacity:.75"/>`;
  for(const p of pts){const st=STYLE[p.k];
   b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${p.r.en}: val ${p.x.toFixed(3)}, physical MAE ${p.y.toFixed(2)}`)}" data-tip-zh="${esc(`${p.r.zh}：验证损失 ${p.x.toFixed(3)}，物理 MAE ${p.y.toFixed(2)}`)}"><circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="9" style="fill:${st.color};fill-opacity:${st.dash?.35:.9};stroke:${st.color};stroke-width:2"/></g>`;
   b+=t(X(p.x)+14,Y(p.y)+4,p.r.en,p.r.zh,{size:14.2,fill:st.color,weight:500});
  }
  return svg('levels',H,'Validation loss versus physical MAE',b);
 }
 if(view==='norm'||view==='phys')return perJointSVG();
 if(view==='cross'){
  const cr=PK.cross as any,al=(PK as any).aligned as any;
  const rows:{lbl:string;bold?:boolean;v1:number;v2:number;c1:string;c2:string;u1?:boolean;u2?:boolean}[]=[
   {lbl:'SmolVLA · bowl_stereo_b1',v1:cr.edu.p08_200k.pickup_08.maeLeft,v2:cr.edu.p08_200k.pickup_08_02.maeLeft,c1:BLUE,c2:ALERT,u2:true},
   {lbl:'SmolVLA · bowl_stereo_b2',v1:cr.edu.p08_02_200k.pickup_08.maeLeft,v2:cr.edu.p08_02_200k.pickup_08_02.maeLeft,c1:ALERT,c2:'#5a9bc4',u1:true},
   {lbl:'SmolVLA · bowl_stereo_b12',bold:true,v1:al.smolvla_stereo_b12_200k.evals.pickup_08.mae50,v2:al.smolvla_stereo_b12_200k.evals.pickup_08_02.mae50,c1:BLUE_DEEP,c2:'#5a8cb0'},
   {lbl:'AM-ACT · bowl_stereo_b12',bold:true,v1:al.amact_stereo_b12_100k.evals.pickup_08.mae50,v2:al.amact_stereo_b12_100k.evals.pickup_08_02.mae50,c1:AMBER,c2:'#d9a07c'},
   {lbl:'SmolVLA · bowl_mono_b1',v1:cr.pro.p09_200k.pickup_09.maeLeft,v2:cr.pro.p09_200k.pickup_09_02.maeLeft,c1:GREEN,c2:ALERT,u2:true},
   {lbl:'SmolVLA · bowl_mono_b2',v1:cr.pro.p09_02_200k.pickup_09.maeLeft,v2:cr.pro.p09_02_200k.pickup_09_02.maeLeft,c1:ALERT,c2:GREEN_SOFT,u1:true},
   {lbl:'SmolVLA · bowl_mono_b12',bold:true,v1:al.smolvla_mono_b12_200k.evals.pickup_09.mae50,v2:al.smolvla_mono_b12_200k.evals.pickup_09_02.mae50,c1:GREEN_DEEP,c2:'#679c88'},
   {lbl:'SmolVLA · bowl_mono_b13',v1:al.smolvla_mono_b13_200k.evals.pickup_09.mae50,v2:al.smolvla_mono_b13_200k.evals.pickup_09_02.mae50,c1:GREEN_DEEP,c2:ALERT,u2:true},
   {lbl:'AM-ACT · bowl_mono_b1',v1:al.amact_mono_b1_100k.evals.pickup_09.mae50,v2:al.amact_mono_b1_100k.evals.pickup_09_02.mae50,c1:AMBER,c2:ALERT,u2:true},
   {lbl:'AM-ACT · bowl_mono_b12',bold:true,v1:al.amact_mono_b12_100k.evals.pickup_09.mae50,v2:al.amact_mono_b12_100k.evals.pickup_09_02.mae50,c1:AMBER,c2:'#d9a07c'},
  ];
  const L2=250,R2=145,T2=66,rowH=48,H2=T2+rows.length*rowH+32,W2=1000-R2,max=14.0;
  let o=t(L2,22,'Aligned 50-step left-arm physical MAE (calibrated units)','左臂 50 步物理 MAE（标定单位）',{size:15.5,fill:MUTED});
  o+=`<rect x="${L2}" y="35" width="13" height="10" rx="2.5" style="fill:${BLUE_DEEP}"/>`+t(L2+18,44,'Stereo 3-cam','双目 3 相机',{size:12.8,fill:SOFT});
  o+=`<rect x="${L2+130}" y="35" width="13" height="10" rx="2.5" style="fill:${GREEN_DEEP}"/>`+t(L2+148,44,'Mono 2-cam','单目 2 相机',{size:12.8,fill:SOFT});
  o+=`<rect x="${L2+260}" y="35" width="13" height="10" rx="2.5" style="fill:${AMBER}"/>`+t(L2+278,44,'AM-ACT (50-step)','AM-ACT（50 步）',{size:12.8,fill:SOFT});
  o+=`<rect x="${L2+415}" y="35" width="13" height="10" rx="2.5" style="fill:${ALERT}"/>`+t(L2+433,44,'Unseen batch','未见批次',{size:12.8,fill:SOFT});
  rows.forEach((r,i)=>{
   const y=T2+i*rowH+(i>=4?14:0);
   if(i===4)o+=`<path d="M24 ${y-8}H960" class="pk-grid"/>`;
   o+=t(L2-14,y+24,r.lbl,r.lbl,{size:13.8,anchor:'end',weight:r.bold?600:400});
   ([[r.v1,r.c1,'b1',r.u1,0],[r.v2,r.c2,'b2',r.u2,1]] as const).forEach(([v,col,bk,unseen,j])=>{
    const w=(W2-L2)*v/max,yy=y+6+j*17;
    const tagEn=`${v.toFixed(2)} (${bk}${unseen?' unseen':''})`,tagZh=`${v.toFixed(2)}（${bk}${unseen?' 未见':''}）`;
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${r.lbl} on ${bk}${unseen?' (unseen)':''}: 50-step MAE ${v.toFixed(2)}`)}" data-tip-zh="${esc(`${r.lbl} 在 ${bk}${unseen?'（未见）':''}：50 步 MAE ${v.toFixed(2)}`)}"><rect x="${L2}" y="${yy}" width="${Math.max(2,w).toFixed(1)}" height="14" rx="3" style="fill:${col}" class="pk-abar"/></g>`;
    o+=t(L2+w+7,yy+11.5,tagEn,tagZh,{size:12.2,fill:unseen?ALERT:INK,weight:unseen?600:400});
   });
  });
  o+=`<path d="M${L2} ${T2-4}V${T2+rows.length*rowH+12}" class="pk-axis"/>`;
  return svg('levels',H2+8,'Aligned 50-step cross-batch physical MAE',o);
 }
 if(view==='cameras'){
  const cc=(PK as any).cleanCam as Record<string,any>;
  const groups:[string,string,string,string[],boolean][]=[
   ['smolvla_mono_b1_200k','SmolVLA · bowl_mono_b1','SmolVLA · bowl_mono_b1（单批）',['forward','wrist_left'],false],
   ['smolvla_mono_b12_200k','SmolVLA · bowl_mono_b12','SmolVLA · bowl_mono_b12（合并）',['forward','wrist_left'],true],
   ['amact_mono_b1_100k','AM-ACT · bowl_mono_b1','AM-ACT · bowl_mono_b1（单批）',['forward','wrist_left'],false],
   ['amact_mono_b12_100k','AM-ACT · bowl_mono_b12','AM-ACT · bowl_mono_b12（合并）',['forward','wrist_left'],true],
   ['smolvla_stereo_b1_200k','SmolVLA · bowl_stereo_b1','SmolVLA · bowl_stereo_b1（单批）',['forward_left','forward_right','wrist_left'],false],
   ['smolvla_stereo_b12_200k','SmolVLA · bowl_stereo_b12','SmolVLA · bowl_stereo_b12（合并）',['forward_left','forward_right','wrist_left'],true],
  ];
  const L2=268,R2=110,T2=66,W2=1000-R2,max=27.5,bh=12,gap=3;
  let curY=T2;
  let o=t(L2,22,'Left-arm action shift Δ on identical b1 held-out frames (50-step)','左臂动作偏移 Δ（同批 b1 留出帧，50 步窗口）',{size:15,fill:MUTED});
  o+=`<rect x="${L2}" y="34" width="13" height="10" rx="2.5" style="fill:${BLUE}"/>`+t(L2+18,43,'Gray masking Δ','灰屏遮蔽 Δ',{size:13,fill:SOFT});
  o+=`<rect x="${L2+180}" y="34" width="13" height="10" rx="2.5" style="fill:${ALERT}"/>`+t(L2+198,43,'Cross-batch swap Δ (b1→b2)','跨批替换 Δ（b1→b2）',{size:13,fill:SOFT});
  groups.forEach(([mk,en,zh,cams,bold],gi)=>{
   const d=cc?.[mk];if(!d)return;
   const blockH=cams.length*(2*bh+gap+4)+6;
   if(gi>0)o+=`<path d="M24 ${curY-6}H965" class="pk-grid"/>`;
   o+=t(L2-14,curY+blockH/2+2,en,zh,{size:13.6,anchor:'end',weight:bold?600:400});
   cams.forEach((c,ci)=>{
    const gb=d.gray_blank[c],cs=d.cross_swap[c];
    const y0=curY+ci*(2*bh+gap+4);
    const w1=(W2-L2)*gb.d_arm/max,w2=(W2-L2)*cs.d_arm/max;
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} · ${c} gray mask: Δ arm ${gb.d_arm.toFixed(2)}, Δ MAE ${gb.d_mae>=0?'+':''}${gb.d_mae.toFixed(2)}`)}" data-tip-zh="${esc(`${zh} · ${c} 灰屏遮蔽：左臂偏移 ${gb.d_arm.toFixed(2)}，MAE 增量 ${gb.d_mae>=0?'+':''}${gb.d_mae.toFixed(2)}`)}"><rect x="${L2}" y="${y0}" width="${Math.max(2,w1).toFixed(1)}" height="${bh}" rx="2.5" style="fill:${BLUE}" class="pk-abar"/></g>`;
    o+=t(L2+w1+6,y0+bh-1.5,`${c} gray ${gb.d_arm.toFixed(2)}`,`${c} 灰屏 ${gb.d_arm.toFixed(2)}`,{size:11.8,fill:INK});
    o+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(`${en} · ${c} cross-batch swap: Δ arm ${cs.d_arm.toFixed(2)}, Δ MAE ${cs.d_mae>=0?'+':''}${cs.d_mae.toFixed(2)}`)}" data-tip-zh="${esc(`${zh} · ${c} 跨批替换：左臂偏移 ${cs.d_arm.toFixed(2)}，MAE 增量 ${cs.d_mae>=0?'+':''}${cs.d_mae.toFixed(2)}`)}"><rect x="${L2}" y="${y0+bh+gap}" width="${Math.max(2,w2).toFixed(1)}" height="${bh}" rx="2.5" style="fill:${ALERT}" class="pk-abar"/></g>`;
    o+=t(L2+w2+6,y0+2*bh+gap-1.5,`swap ${cs.d_arm.toFixed(2)}`,`跨批替换 ${cs.d_arm.toFixed(2)}`,{size:11.8,fill:cs.d_arm>=15?ALERT:MUTED,weight:cs.d_arm>=15?600:400});
   });
   curY+=blockH+10;
  });
  o+=`<path d="M${L2} ${T2-4}V${curY-8}" class="pk-axis"/>`;
  return svg('levels',curY+8,'Controlled visual reliance ablation',o);
 }
 /* horizon */
 const ser=keys.map(k=>({k,r:run(k),h:run(k).horizon as readonly number[]}));
 const y1=Math.max(...ser.flatMap(s=>[...s.h]))*1.08;
 const X=(i:number)=>L+i/49*(W-L),Y=(v:number)=>B-v/y1*(B-T);
 b+=`<rect x="${L}" y="${T}" width="${(X(14)-L).toFixed(1)}" height="${B-T}" class="pk-band"/>`;
 b+=t(X(14)+8,T+18,'15-step execution window (0.50 s)','15 步执行窗口（0.50 s）',{size:13,fill:SOFT});
 for(const v of niceTicks(0,y1,5)){b+=`<path d="M${L} ${Y(v).toFixed(1)}H${W}" class="pk-grid"/>`+t(L-10,Y(v)+5,fmt(v),undefined,{size:14.5,anchor:'end',fill:SOFT});}
 for(const i of [0,10,20,30,40,49]){b+=t(X(i),B+26,`${(i/30).toFixed(2)} s`,undefined,{size:14.5,anchor:'middle',fill:SOFT});}
 b+=`<path d="M${L} ${B}H${W}" class="pk-axis"/>`;
 b+=t((L+W)/2,B+56,'Time step within 50-step chunk (30 Hz)','动作块内时间步（30 Hz）',{size:15,anchor:'middle',fill:MUTED});
 b+=t(L,T-14,'Left-arm 6-joint physical MAE by horizon (200k, held-out)','按预测步统计的左臂 6 关节物理 MAE（200k，留出回合）',{size:15,fill:MUTED});
 const ends:{y:number;origY:number;k:string}[]=[];
 for(const s of ser){const st=STYLE[s.k];
  b+=`<path d="${s.h.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')}" class="pk-line" style="stroke:${st.color};stroke-width:${st.width??2.6}${st.dash?`;stroke-dasharray:${st.dash}`:''}"/>`;
  ends.push({k:s.k,y:Y(s.h[49]),origY:Y(s.h[49])});}
 ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<22)ends[i].y=ends[i-1].y+22;
 for(const e of ends){const r=run(e.k);
  b+=`<path d="M${W+2} ${e.origY.toFixed(1)} L${W+8} ${e.y.toFixed(1)}" class="pk-leader"/>`;
  b+=t(W+12,e.y+5,r.en,r.zh,{size:14.2,fill:STYLE[e.k].color,weight:500});}
 return svg('levels',H,'Open-loop physical MAE by execution horizon',b);
}

/* ---------- visual-only CoMP OOD warning & cross-rig odd-CA interface ---------- */
export function compInterfaceSVG(){
 const H=448,L1=196,R1=398,L2=542,R2=968;
 let b='';
 /* Panel A: Cross-batch OOD detection AUROC */
 b+=t(24,26,'A. Zero-retrain cross-batch OOD frame AUROC (episode AUROC)','A. 跨批偏移零重训预警帧级 AUROC（括号内为回合 AUROC）',{size:14.2,fill:INK,weight:600});
 b+=t(24,45,'7 checkpoints · bidirectional b1↔b2 (20 ID vs. 20 OOD eps) + merged b12 control','7 份 200k 模型 · 双向 b1↔b2（20 ID 对 20 OOD 回合）与合并 b12 阳性对照',{size:12.2,fill:MUTED});
 const xA=(v:number)=>L1+((v-0.4)/0.6)*(R1-L1);
 const topA=70,rowA=56;
 b+=`<rect x="${(L1-4).toFixed(1)}" y="${topA-4}" width="${(R1-L1+92).toFixed(1)}" height="${2*rowA-2}" rx="5" class="pk-band"/>`;
 for(const v of [0.4,0.6,0.8,1.0]){
  const x=xA(v);
  b+=`<path d="M${x.toFixed(1)} ${topA-6}V${topA+6*rowA-6}" class="${v===0.4?'pk-axis':'pk-grid'}"/>`+t(x,topA+6*rowA+14,v.toFixed(1),v.toFixed(1),{size:12,anchor:'middle',fill:SOFT});
 }
 const x50=xA(0.5);
 b+=`<path d="M${x50.toFixed(1)} ${topA-6}V${topA+6*rowA-6}" style="stroke:${ALERT};stroke-width:1.2;stroke-dasharray:4 3;fill:none;opacity:.7"/>`;
 const oodRows:{en:string;zh:string;subEn:string;subZh:string;v:number;col:string;tagEn:string;tagZh:string;tipEn:string;tipZh:string;bold?:boolean}[]=[
  {en:'Visual-only CoMP',zh:'纯视觉 CoMP',subEn:'3-cam stereo (8v8)',subZh:'双目 3 相机（8v8）',v:0.931,col:GREEN_DEEP,bold:true,
   tagEn:'0.93 (ep 1.00)',tagZh:'0.93（回合 1.00）',
   tipEn:'Visual-only CoMP (φ + primary front view, λ = 10) on 3-cam stereo 8v8: frame AUROC 0.931 [0.876, 0.973], stratified episode AUROC 1.000 (p₁ = 2.04×10⁻⁴); all-camera vis_all reaches 0.947',
   tipZh:'纯视觉 CoMP（φ + 主前视，λ = 10）在双目 3 相机 8v8：帧 AUROC 0.931 [0.876, 0.973]，分层回合 AUROC 1.000（p₁ = 2.04×10⁻⁴）；全相机 vis_all 达 0.947'},
  {en:'Visual-only CoMP',zh:'纯视觉 CoMP',subEn:'all 5 OOD runs (20v20)',subZh:'全 5 组跨批（20v20）',v:0.903,col:GREEN,bold:true,
   tagEn:'0.90 (ep 1.00)',tagZh:'0.90（回合 1.00）',
   tipEn:'Visual-only CoMP (φ + primary front view, λ = 100) across all 20 ID vs. 20 OOD episodes: frame AUROC 0.903 [0.867, 0.932], stratified episode AUROC 1.000 (p₁ = 5.95×10⁻¹⁰), episode Spearman ρ(UQ, MAE₅₀) = +0.800 [+0.67, +0.87]',
   tipZh:'纯视觉 CoMP（φ + 主前视，λ = 100）在全部 20 ID 对 20 OOD 回合：帧 AUROC 0.903 [0.867, 0.932]，分层回合 AUROC 1.000（p₁ = 5.95×10⁻¹⁰），回合 Spearman ρ(UQ, MAE₅₀) = +0.800 [+0.67, +0.87]'},
  {en:'Plain CoMP head (φ)',zh:'朴素末层 CoMP（仅 φ）',subEn:'all 5 OOD runs (20v20)',subZh:'全 5 组跨批（20v20）',v:0.832,col:BLUE,
   tagEn:'0.83 (ep 1.00)',tagZh:'0.83（回合 1.00）',
   tipEn:'Plain last-layer CoMP UKF (φ only, 20v20): frame AUROC 0.832 [0.777, 0.881], episode AUROC 1.000, ρ(UQ, MAE₅₀) = +0.655 [+0.45, +0.80]',
   tipZh:'朴素末层 CoMP UKF（仅 φ，20v20）：帧 AUROC 0.832 [0.777, 0.881]，回合 AUROC 1.000，ρ(UQ, MAE₅₀) = +0.655 [+0.45, +0.80]'},
  {en:'Plain CoMP head (φ)',zh:'朴素末层 CoMP（仅 φ）',subEn:'3-cam stereo collapse',subZh:'双目 3 相机特征坍缩',v:0.746,col:'#6c9ab8',
   tagEn:'0.75 (−0.18)',tagZh:'0.75（低 0.18）',
   tipEn:'Plain last-layer head on 3-cam stereo 8v8 (λ = 100): frame AUROC drops to 0.746 [0.660, 0.832] due to partial visual feature collapse in φ (+0.185 recovered by visual-only CoMP)',
   tipZh:'朴素末层头在双目 3 相机 8v8（λ = 100）：因 φ 存在部分视觉特征坍缩，帧 AUROC 降至 0.746 [0.660, 0.832]（纯视觉 CoMP 可恢复 +0.185）'},
  {en:'Full +state / 16-seed',zh:'含 state 全拼接 / 16 种子',subEn:'state masks visual OOD',subZh:'高本征值掩盖 / 方差不显著',v:0.676,col:ALERT,
   tagEn:'0.68 (ρ=0.26)',tagZh:'0.68（ρ=0.26）',
   tipEn:'Full augmented head (+state, λ = 100): frame AUROC 0.684 [0.631, 0.737] (state eigenvalues ~10³× larger drown visual OOD & cause 4.1–5.8× UKF overshoot). 16-seed noise variance: frame AUROC 0.676 [0.628, 0.721], episode ρ(var, MAE₅₀) = +0.256 [−0.04, +0.52] (not significant)',
   tipZh:'含 state 全拼接头（λ = 100）：帧 AUROC 0.684 [0.631, 0.737]（state 高约 10³ 倍本征值淹没视觉偏移并引发 4.1–5.8× UKF 过冲）。16 种子采样方差：帧 AUROC 0.676 [0.628, 0.721]，回合 ρ = +0.256 [−0.04, +0.52]（不显著）'},
  {en:'Merged b12 control',zh:'合并 b12 阳性对照',subEn:'b1 & b2 both seen (8v8)',subZh:'b1 与 b2 均已见（8v8）',v:0.497,col:'#8a9ea4',
   tagEn:'0.50 (chance)',tagZh:'0.50（随机水平）',
   tipEn:'Merged bowl_mono_b12 + bowl_stereo_b12 positive controls (8 b1 vs. 8 b2 held-out episodes, both in-distribution): visual-only CoMP frame AUROC 0.497 [0.387, 0.606], episode AUROC 0.438 (p₁ = 0.69)',
   tipZh:'合并训练 bowl_mono_b12 + bowl_stereo_b12 阳性对照（8 条 b1 对 8 条 b2 均已见）：纯视觉 CoMP 帧 AUROC 0.497 [0.387, 0.606]，回合 AUROC 0.438（p₁ = 0.69）'},
 ];
 oodRows.forEach((r,i)=>{
  const y=topA+i*rowA,w=Math.max(4,xA(r.v)-L1);
  b+=t(L1-10,y+17,r.en,r.zh,{size:13.2,anchor:'end',fill:r.bold?INK:MUTED,weight:r.bold?600:500});
  b+=t(L1-10,y+33,r.subEn,r.subZh,{size:11.2,anchor:'end',fill:SOFT});
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(r.tipEn)}" data-tip-zh="${esc(r.tipZh)}"><rect x="${L1}" y="${y+10}" width="${w.toFixed(1)}" height="18" rx="3.5" style="fill:${r.col}" class="pk-abar"/></g>`;
  b+=t(L1+w+6,y+23.5,r.tagEn,r.tagZh,{size:11.8,fill:r.bold?GREEN_DEEP:(r.col===ALERT?ALERT:INK),weight:r.bold?600:500});
 });

 /* Divider */
 b+=`<path d="M506 16V430" class="pk-grid"/>`;

 /* Panel B Top: Train-only cross-rig odd-layer CIE */
 b+=t(524,26,'B. Leak-free odd-CA visual CIE & zero-retrain pruning','B. 零泄漏奇数交叉注意力视觉因果效应与零重训剪枝',{size:14.2,fill:INK,weight:600});
 b+=`<rect x="524" y="36" width="12" height="9" rx="2" style="fill:${GREEN_DEEP}"/>`+t(541,44,'Selector A (mono_b1 train)','选择器 A（单目 b1 训练集）',{size:11.8,fill:INK});
 b+=`<rect x="742" y="36" width="12" height="9" rx="2" style="fill:${BLUE}"/>`+t(759,44,'Selector B (stereo_b12 cross-rig)','选择器 B（双目 b12 跨机型训练集）',{size:11.8,fill:INK});
 const oddLayers=[1,3,5,7,9,11,13,15];
 const cieA=[0.2388,0.0336,0.0338,0.0129,0.0375,0.0163,0.0236,0.0106];
 const cieB=[0.1735,0.0588,0.1451,0.0286,0.0676,0.0107,0.0654,0.0200];
 const top4Set=new Set([1,5,9,13]);
 const cTop=66,cBot=198,cL=560,cR=968,slot=(cR-cL)/8;
 for(const v of [0,0.1,0.2,0.25]){
  const y=cBot-(v/0.26)*(cBot-cTop);
  b+=`<path d="M${cL} ${y.toFixed(1)}H${cR}" class="${v===0?'pk-axis':'pk-grid'}"/>`;
  if(v<0.25)b+=t(cL-8,y+4,v.toFixed(1),v.toFixed(1),{size:11.5,anchor:'end',fill:SOFT});
 }
 oddLayers.forEach((ly,i)=>{
  const x0=cL+i*slot,isKeep=top4Set.has(ly);
  if(isKeep)b+=`<rect x="${(x0+3).toFixed(1)}" y="${cTop}" width="${(slot-6).toFixed(1)}" height="${cBot-cTop}" rx="4" class="pk-band"/>`;
  const hA=(cieA[i]/0.26)*(cBot-cTop),hB=(cieB[i]/0.26)*(cBot-cTop);
  const lbl=`L${String(ly).padStart(2,'0')}`;
  const tipEn=`${lbl} train-only visual CIE (50-step): Selector A (bowl_mono_b1) = ${cieA[i].toFixed(3)}, Selector B (bowl_stereo_b12 cross-rig) = ${cieB[i].toFixed(3)}${isKeep?' · shared cross-rig Top-4 interface':''}`;
  const tipZh=`${lbl} 仅训练集视觉因果效应（50 步）：选择器 A（bowl_mono_b1）= ${cieA[i].toFixed(3)}，选择器 B（bowl_stereo_b12 跨机型）= ${cieB[i].toFixed(3)}${isKeep?' · 跨机型 Top-4 核心层':''}`;
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(tipEn)}" data-tip-zh="${esc(tipZh)}">`;
  b+=`<rect x="${(x0+9).toFixed(1)}" y="${(cBot-hA).toFixed(1)}" width="14" height="${Math.max(2,hA).toFixed(1)}" rx="2.5" style="fill:${GREEN_DEEP}"/>`;
  b+=`<rect x="${(x0+26).toFixed(1)}" y="${(cBot-hB).toFixed(1)}" width="14" height="${Math.max(2,hB).toFixed(1)}" rx="2.5" style="fill:${BLUE}"/>`;
  b+=`</g>`;
  b+=t(x0+slot/2,cBot+17,lbl,lbl,{size:12,anchor:'middle',fill:isKeep?GREEN_DEEP:SOFT,weight:isKeep?600:400});
 });
 b+=t(cR,cTop+12,'shaded: Top-4 {L01, L05, L09, L13} (odd CA = 85%–95% CIE)','浅绿底：跨机型 Top-4 {L01, L05, L09, L13}（奇数层占 85%–95%）',{size:11.3,anchor:'end',fill:GREEN_DEEP,weight:500});

 /* Panel B Bottom: Zero-retrain pruning MAE on bowl_mono_b12 */
 b+=t(524,244,'Zero-retrain cross-attention pruning · bowl_mono_b12 50-step MAE','零重训跨注意力剪枝 · bowl_mono_b12 留出 8 回合 50 步 MAE',{size:13,fill:INK,weight:600});
 const pL=700,pR=912,pTop=262,pRow=40;
 const xP=(v:number)=>pL+(v/10.0)*(pR-pL);
 for(const v of [0,3,6,9]){
  const x=xP(v);
  b+=`<path d="M${x.toFixed(1)} ${pTop-4}V${pTop+4*pRow-4}" class="${v===0?'pk-axis':'pk-grid'}"/>`+t(x,pTop+4*pRow+13,String(v),String(v),{size:11.5,anchor:'middle',fill:SOFT});
 }
 const pRows:{en:string;zh:string;v:number;col:string;tagEn:string;tagZh:string;tipEn:string;tipZh:string;bold?:boolean}[]=[
  {en:'All 8 odd CA layers',zh:'全 8 个奇数层（基线）',v:4.445,col:BLUE,tagEn:'4.45',tagZh:'4.45',
   tipEn:'Unpruned 8 odd cross-attention layers on bowl_mono_b12 (8 held-out eps): 50-step MAE 4.445',
   tipZh:'未剪枝全 8 个奇数交叉注意力层（bowl_mono_b12 留出 8 回合）：50 步 MAE 4.445'},
  {en:'Top-4 {L1,5,9,13}',zh:'跨机型 Top-4 {1,5,9,13}',v:4.414,col:GREEN_DEEP,bold:true,tagEn:'4.41 (−14% lat.)',tagZh:'4.41（−14% 延迟）',
   tipEn:'Zero-retrain pruning keeping {L1, L5, L9, L13} (50% fewer CA layers, 13.2%–14.6% lower latency): MAE 4.414, Δ = −0.031 [−0.202, +0.177] (statistically non-inferior); Top-6 {1,3,5,7,9,13} reaches 4.295 (Δ = −0.150 [−0.288, −0.004])',
   tipZh:'零重训仅保留 {L1, L5, L9, L13}（砍半 CA 层，延迟降低 13.2%–14.6%）：MAE 4.414，Δ = −0.031 [−0.202, +0.177]（统计非劣效）；Top-6 {1,3,5,7,9,13} 达 4.295（Δ = −0.150 [−0.288, −0.004]）'},
  {en:'Bottom-4 {L3,7,11,15}',zh:'末位 4 层 {3,7,11,15}',v:8.881,col:ALERT,tagEn:'8.88 (+4.44)',tagZh:'8.88（+4.44）',
   tipEn:'Keeping bottom-ranked 4 odd layers {L3, L7, L11, L15}: MAE 8.881, Δ = +4.436 [+3.519, +5.257]',
   tipZh:'保留排名靠后的 4 个奇数层 {L3, L7, L11, L15}：MAE 8.881，恶化 +4.436 [+3.519, +5.257]'},
  {en:'Late-4 {L9,11,13,15}',zh:'后半 4 层 {9,11,13,15}',v:9.016,col:ALERT,tagEn:'9.02 (+4.57)',tagZh:'9.02（+4.57）',
   tipEn:'Keeping only late odd layers {L9, L11, L13, L15}: MAE 9.016, Δ = +4.571 [+3.892, +5.259]',
   tipZh:'仅保留后半段 4 个奇数层 {L9, L11, L13, L15}：MAE 9.016，恶化 +4.571 [+3.892, +5.259]'},
 ];
 pRows.forEach((r,i)=>{
  const y=pTop+i*pRow,w=(r.v/10.0)*(pR-pL);
  b+=t(pL-10,y+21,r.en,r.zh,{size:12.4,anchor:'end',fill:r.bold?GREEN_DEEP:INK,weight:r.bold?600:500});
  b+=`<g class="sv-svg-tip" tabindex="0" data-tip-en="${esc(r.tipEn)}" data-tip-zh="${esc(r.tipZh)}"><rect x="${pL}" y="${y+8}" width="${w.toFixed(1)}" height="16" rx="3" style="fill:${r.col}" class="pk-abar"/></g>`;
  b+=t(pL+w+6,y+20.5,r.tagEn,r.tagZh,{size:11.6,fill:r.bold?GREEN_DEEP:(r.col===ALERT?ALERT:INK),weight:r.bold?600:500});
 });
 return svg('comp_interface',H,'Visual-only CoMP OOD warning and sparse odd-CA visual interface',b);
}

/* ---------- static server-side figure markup ---------- */
const seg=(attr:string,items:[string,string,string][],active:string)=>`<div class="pk-seg" role="group" data-${attr}>${items.map(([v,en,zh])=>`<button type="button" data-value="${v}" aria-pressed="${v===active}">${bi(en,zh)}</button>`).join('')}</div>`;
const cap=(en:string,zh:string)=>`<figcaption><span class="figure-title">${bi(en,zh)}</span></figcaption>`;
export const DEFAULT_CURVES:CurveState={preset:'merged',metric:'val',x:'epochs',log:false};

export function renderPickupFigure(id:string){
 if(id==='curves'||id==='curves_merged')return `<figure class="sv-figure pk-figure" data-pk-figure="curves">
<div class="pk-toolbar">${seg('pk-preset',[['merged','Single vs. Merged','单批与合并'],['algo','SmolVLA vs. AM-ACT','算法对照'],['views','Mono vs. Stereo','单双目对照'],['precision','BF16 vs. FP32','混合精度']],'merged')}
${seg('pk-metric',[['val','Validation','验证损失'],['train','Training','训练损失'],['gap','Gap','差值']],'val')}
${seg('pk-x',[['epochs','Epochs','轮数'],['steps','Steps','步数']],'epochs')}<button type="button" class="pk-play" data-pk-play aria-pressed="false">${bi('Play','回放')}</button><label class="pk-check"><input type="checkbox" data-pk-log> ${bi('Log','对数')}</label></div>
<div class="sv-diagram-scroll pk-plot" tabindex="0">${curvesSVG(DEFAULT_CURVES)}</div>
<p class="sv-readout" data-pk-readout="curves" aria-live="polite">${bi('Toggle Epochs vs. Steps or switch presets above; hover to compare runs at the same point or click a label to solo.','切换“轮数 / 步数”或上方对照分组；悬停可同步对比数值，点击右侧标签可单条高亮。')}</p>
${cap('Fig. 1. Controlled training and validation curves (default: single-batch vs. merged-batch on epoch axis)','图 1. 受控对照训练与验证曲线（默认：单批与合并训练按轮数对齐）')}</figure>`;

 if(id==='curves_algo')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${curvesSVG({preset:'algo',metric:'val',x:'epochs',log:false})}</div>
${cap('Fig. 2. Validation loss curves on identical datasets: SmolVLA (MSE) vs. AM-ACT (L1 + KL)','图 2. 同数据集上的验证损失曲线对照：SmolVLA（MSE）与 AM-ACT（L1 + KL）')}</figure>`;

 if(id==='curves_views')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${curvesSVG({preset:'views',metric:'val',x:'epochs',log:false})}</div>
${cap('Fig. 3. Mono-front (2-cam) vs. stereo-front (3-cam) validation loss within each algorithm','图 3. 单目 2 相机与双目 3 相机验证损失对照（各算法内部）')}</figure>`;

 if(id==='curves_precision')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${curvesSVG({preset:'precision',metric:'val',x:'epochs',log:false})}</div>
${cap('Fig. 4. BF16 AMP (FP32 master weights) vs. strict FP32 on bowl_v0_4cam_7d','图 4. BF16 混合精度与严格 FP32 对照（bowl_v0_4cam_7d）')}</figure>`;

 if(id==='perjoint')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${perJointSVG()}</div>
${cap('Fig. 5. Per-joint physical MAE vs. normalized (RMSE/σ)² on bowl_mono_b1 and bowl_mono_b2','图 5. 分关节物理 MAE 与归一化平方误差对照')}</figure>`;

 if(id==='cross')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${levelsSVG('cross')}</div>
${cap('Fig. 6. Aligned 50-step cross-batch physical MAE across SmolVLA and AM-ACT','图 6. 统一 50 步执行窗口的跨批物理 MAE')}</figure>`;

 if(id==='cameras')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${levelsSVG('cameras')}</div>
${cap('Fig. 7. Left-arm action shift Δ under gray masking and cross-batch swap on identical b1 frames','图 7. 同批 b1 留出帧上的灰屏遮蔽与跨批替换左臂偏移')}</figure>`;

 if(id==='ablation')return `<figure class="sv-figure pk-figure" data-pk-figure="ablation">
<div class="pk-toolbar">${seg('pk-factor',[['step','Checkpoint','训练步数'],['solver','Euler steps','积分步数'],['noise','Noise σ','噪声尺度'],['data','Dataset','数据集'],['state','State input','状态输入']],'step')}
${seg('pk-amet',[['chunk','Chunk OOR','动作块越界'],['gripper','Gripper','夹爪'],['elbow','Elbow','肘关节'],['shoulder','Shoulder','肩关节'],['mae','MAE','MAE']],'chunk')}
${seg('pk-arun',[['p08','bowl_stereo_b1','bowl_stereo_b1'],['p09','bowl_mono_b1','bowl_mono_b1']],'p08')}</div>
<div class="sv-diagram-scroll" tabindex="0">${ablationSVG('step','chunk','p08')}</div>
<p class="sv-readout" data-pk-readout="ablation" aria-live="polite">${bi('Deeper fitting raises out-of-range chunk share from 46.3% to 80.7% on held-out episodes and 73.9% to 96.2% on training episodes.','拟合越深，含越界动作块占比在留出回合从 46.3% 升至 80.7%，在训练回合从 73.9% 升至 96.2%。')}</p>
${cap('Fig. 8. Controlled out-of-range ablations (default: training vs. held-out across checkpoints)','图 8. 越界成因受控消融（默认：随训练步数变化的越界块占比）')}</figure>`;

 if(id==='clamp')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${ablationSVG('clamp','chunk','p08')}</div>
${cap('Fig. 9. Held-out chunk acceptance vs. soft-clamp tolerance','图 9. 留出动作块通过率随软限幅容差变化')}</figure>`;

 if(id==='horizon')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${levelsSVG('horizon')}</div>
${cap('Fig. 10. Open-loop physical MAE across the 50-step execution window','图 10. 50 步动作块内的开环物理 MAE 曲线')}</figure>`;

 if(id==='comp_interface')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${compInterfaceSVG()}</div>
${cap('Fig. 11. Zero-retrain cross-batch OOD warning via visual-only CoMP (left) and leak-free odd cross-attention visual interface with zero-retrain pruning (right)','图 11. 纯视觉 CoMP 跨批偏移零重训预警（左）与零泄漏奇数交叉注意力视觉接口及剪枝对照（右）')}</figure>`;

 if(id==='lift')return `<figure class="sv-figure pk-figure">
<div class="sv-diagram-scroll" tabindex="0">${ablationSVG('lift','chunk','p08')}</div>
${cap('Fig. 12. Left-arm deflection under +0.05 mm and +0.25 mm lift-state offsets','图 12. 升降读数微偏引起的左臂动作偏移')}</figure>`;

 if(id==='datasets')return `<figure class="sv-figure pk-figure" data-pk-figure="datasets">
<div class="pk-toolbar">${seg('pk-dmetric',[['secMedian','Duration','时长'],['boundShoulder','shoulder_lift at −100','shoulder_lift 位于 −100'],['boundElbow','elbow_flex at +100','elbow_flex 位于 +100'],['boundGripper','Gripper at 0 %','夹爪位于 0%'],['gapShoulder','Gap at limit','限位处差值'],['waitMedian','Idle start','起始静止']],'boundGripper')}</div>
<div class="sv-diagram-scroll" tabindex="0">${datasetsSVG('boundGripper')}</div>
${cap('Demonstration statistics across pickup datasets','抓取示教数据集统计')}</figure>`;

 if(id==='bound'){
  const h=histogram('p08','gripper','1')!;
  return `<figure class="sv-figure pk-figure" data-pk-figure="bound">
<div class="pk-toolbar">${seg('pk-joint',[['gripper','Gripper','夹爪'],['elbow_flex','elbow_flex','elbow_flex'],['shoulder_lift','shoulder_lift','shoulder_lift']],'gripper')}
${seg('pk-hrun',[['p08','bowl_stereo_b1','bowl_stereo_b1'],['p09','bowl_mono_b1','bowl_mono_b1']],'p08')}
${seg('pk-noise',[['1','Noise σ = 1','噪声 σ = 1'],['0','Noise σ = 0','噪声 σ = 0']],'1')}</div>
<div class="sv-diagram-scroll" tabindex="0">${boundSVG('p08','gripper','1')}</div>
<p class="sv-readout" data-pk-readout="bound" aria-live="polite">${bi(`gripper: ${(h.beyond*100).toFixed(1)}% beyond 0% limit; median offset +${h.median.toFixed(2)}.`,`gripper：${(h.beyond*100).toFixed(1)}% 越过 0% 限位，中位偏差 +${h.median.toFixed(2)}。`)}</p>
${cap('Predicted targets around the calibrated joint limit','标定限位附近的预测目标分布')}</figure>`;
 }

 if(id==='levels')return `<figure class="sv-figure pk-figure" data-pk-figure="levels">
<div class="pk-toolbar">${seg('pk-lview',[['norm','Per-joint split','分关节拆解'],['cross','Cross-batch','跨批迁移'],['cameras','Camera ablation','相机消融'],['horizon','Execution window','执行窗口']],'norm')}</div>
<div class="sv-diagram-scroll" tabindex="0">${levelsSVG('norm')}</div>
${cap('Metric decomposition, cross-batch transfer, and visual reliance','指标拆解、跨批迁移与视觉依赖')}</figure>`;

 return '';
}
