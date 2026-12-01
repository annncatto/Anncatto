import {language,onLanguageChange} from './language.js';
import {latencyBudget,roundingSeries,type FloatFormat} from './smolvla-math.js';
import {fastWeightsSVG,handoffSVG,latencySVG,roundingSVG} from './smolvla-figures.js';
import {mountAnchorReveal,mountTooltips} from './sv-tooltip.js';

const root=document.querySelector<HTMLElement>('.sv-article');
if(root){
 const zh=()=>language==='zh';
 const chapterDetails=()=>[...root.querySelectorAll<HTMLDetailsElement>('details.sv-chapter')];
 mountAnchorReveal(root);
 for(const detail of chapterDetails())detail.addEventListener('toggle',()=>{
  for(const video of detail.querySelectorAll<HTMLVideoElement>('video'))if(!detail.open)video.pause();
 });

 const rounding=root.querySelector<HTMLElement>('[data-sv-figure="rounding"]');
 function updateRounding(){
  if(!rounding)return;
  const format=rounding.querySelector<HTMLSelectElement>('[data-round-format]')!.value as FloatFormat;
  const weight=Number(rounding.querySelector<HTMLSelectElement>('[data-round-weight]')!.value),delta=10**Number(rounding.querySelector<HTMLInputElement>('[data-round-delta]')!.value);
  rounding.querySelector('.sv-diagram-scroll')!.innerHTML=roundingSVG(format,weight,delta);
  const p=roundingSeries(weight,delta,format),last=p.at(-1)!;
  const unchanged=p.slice(1).filter((v,i)=>v.direct===p[i].direct).length;
  rounding.querySelector('[data-round-readout]')!.textContent=zh()?`每步减去 ${delta.toExponential(2)} · ${unchanged}/100 次直接写回未改变值。最终：直接写回 ${last.direct.toPrecision(7)}；FP32 累计 ${last.master.toPrecision(7)}。`:`Decrement ${delta.toExponential(2)} · ${unchanged}/100 direct writes unchanged. Final: direct ${last.direct.toPrecision(7)}; FP32 accumulation ${last.master.toPrecision(7)}.`;
 }
 rounding?.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',updateRounding));
 const latency=root.querySelector<HTMLElement>('[data-sv-figure="latency"]');
 function updateLatency(){
  if(!latency)return;
  const ms=Number(latency.querySelector<HTMLInputElement>('[data-latency-ms]')!.value),g=Number(latency.querySelector<HTMLInputElement>('[data-latency-g]')!.value),b=latencyBudget(50,30,g,ms);
  latency.querySelector('.sv-diagram-scroll')!.innerHTML=latencySVG(50,30,g,ms);
  latency.querySelector('[data-latency-readout]')!.textContent=zh()?`延迟 ${ms} ms · g=${g.toFixed(2)} · 缓冲 ${(b.buffer*1000).toFixed(0)} ms · 已过去 ${b.elapsedSteps} 步 · 队列等待 ${(b.idle*1000).toFixed(0)} ms。`:`Latency ${ms} ms · g=${g.toFixed(2)} · buffer ${(b.buffer*1000).toFixed(0)} ms · ${b.elapsedSteps} elapsed steps · queue wait ${(b.idle*1000).toFixed(0)} ms.`;
 }
 latency?.querySelectorAll('input').forEach(el=>el.addEventListener('input',updateLatency));
 const fw=root.querySelector<HTMLElement>('[data-sv-figure="fastweights"]');
 if(fw){
  let fwStep=0,fwTimer=0;
  const fwNotes:[string,string][]=[
   ['Full cross-attention keeps all 280 valid observation tokens active across 10 Euler steps (state receives 20.4% of attention mass; wrist_right receives 25.2%).','全量交叉注意力在 10 步 Euler 去噪中保持全部 280 个有效观测 token 激活（state 占 20.4% 注意力权重，wrist_right 占 25.2%）。'],
   ['Hard Top-16 routing discards over 94% of prefix tokens, truncating broad deep-layer context at L15 (effective width 53.7) and raising flow loss by 18.4%.','硬 Top-16 路由丢弃超过 94% 的前缀 token，截断深层 L15 的宽背景信息（有效宽度 53.7），使 flow loss 上升 18.4%。'],
   ['Four temporal landmarks compress the 305-token prefix into four summaries, retaining 98.5% of full-attention accuracy without retraining (+1.5% flow loss).','四个时序地标将 305 个前缀 token 压缩为四个摘要，免重训即可保留全量注意力 98.5% 的精度（flow loss 仅上升 1.5%）。'],
   ['MiTA combines four shared summaries with twelve routed raw key-value pairs within one softmax (budget 16), reducing flow loss to 0.0126 (-0.9% vs. full attention).','MiTA 在同一 softmax 内组合四个共享摘要与十二个路由原始键值对（总预算 16），将 flow loss 降至 0.0126（较全量注意力低 0.9%）。'],
  ];
  const playBtn=fw.querySelector<HTMLButtonElement>('[data-fw-play]')!;
  const stepBtns=[...fw.querySelectorAll<HTMLButtonElement>('[data-fw-step]')];
  const setPlay=(on:boolean)=>{
   if(fwTimer){window.clearInterval(fwTimer);fwTimer=0;}
   playBtn.setAttribute('aria-pressed',String(on));
   playBtn.innerHTML=on?'<span lang="en">Pause</span><span lang="zh-CN">暂停</span>':'<span lang="en">Play</span><span lang="zh-CN">播放</span>';
   if(on)fwTimer=window.setInterval(()=>renderFw((fwStep+1)%4),3400);
  };
  const renderFw=(idx:number)=>{
   fwStep=idx;
   fw.querySelector('.sv-diagram-scroll')!.innerHTML=fastWeightsSVG(fwStep);
   stepBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===fwStep)));
   const [en,z]=fwNotes[fwStep];
   fw.querySelector('[data-fw-readout]')!.textContent=zh()?z:en;
  };
  stepBtns.forEach((b,i)=>b.addEventListener('click',()=>{setPlay(false);renderFw(i);}));
  playBtn.addEventListener('click',()=>setPlay(playBtn.getAttribute('aria-pressed')!=='true'));
  onLanguageChange(()=>renderFw(fwStep));
  renderFw(0);
 }
 const ho=root.querySelector<HTMLElement>('[data-sv-figure="handoff"]');
 if(ho){
  let hoMode:'sync'|'blend'='sync';
  const hoBtns=[...ho.querySelectorAll<HTMLButtonElement>('[data-ho-mode]')];
  const renderHo=(mode:'sync'|'blend')=>{
   hoMode=mode;
   ho.querySelector('.sv-diagram-scroll')!.innerHTML=handoffSVG(hoMode);
   hoBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-ho-mode')===hoMode)));
   const en=hoMode==='sync'
    ?'Executing steps 0-24 of the previous chunk (reaching -11) and then switching abruptly to a newly replanned chunk starting near -79 produces the ~0.9 s sawtooth drop while the physical arm lags out of phase.'
    :'Conditioning the new chunk on the committed prefix (RTC) or blending overlapping timesteps removes the step-25 discontinuity and enables continuous physical tracking.';
   const z=hoMode==='sync'
    ?'执行旧动作块第 0–24 步（升至 −11）后硬切入起点约 −79 的新规划动作块，产生约 0.9 s 周期的锯齿骤降，并使物理臂滞后于指令反相摆动。'
    :'将旧块已确定前缀作为新块条件（RTC）或对重叠步进行平滑融合，可消除第 25 步的阶跃断层，使物理臂实现连续跟踪。';
   ho.querySelector('[data-ho-readout]')!.textContent=zh()?z:en;
  };
  hoBtns.forEach(b=>b.addEventListener('click',()=>renderHo(b.getAttribute('data-ho-mode') as 'sync'|'blend')));
  onLanguageChange(()=>renderHo(hoMode));
  renderHo('sync');
 }
 onLanguageChange(()=>{updateRounding();updateLatency();});
 updateRounding();updateLatency();

 // Only visible clips loop; user pauses and reduced-motion/data preferences win.
 const videos=[...root.querySelectorAll<HTMLVideoElement>('[data-sv-video]')];
 const userPaused=new WeakSet<HTMLVideoElement>(),automaticPause=new WeakSet<HTMLVideoElement>();
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const saveData=Boolean((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData);
 const pause=(video:HTMLVideoElement)=>{if(!video.paused){automaticPause.add(video);video.pause();}};
 const visibility=new IntersectionObserver(entries=>entries.forEach(entry=>{
  const video=entry.target as HTMLVideoElement;
  if(entry.isIntersecting&&entry.intersectionRatio>.25&&!document.hidden&&!reduceMotion.matches&&!saveData&&!userPaused.has(video)){
   video.muted=true;void video.play().catch(()=>{});
  }else if(!entry.isIntersecting)pause(video);
 }),{threshold:[0,.25]});
 for(const video of videos){visibility.observe(video);
  video.addEventListener('pause',()=>{if(automaticPause.has(video))automaticPause.delete(video);else userPaused.add(video);});
  video.addEventListener('play',()=>{userPaused.delete(video);for(const other of videos)if(other!==video&&other.closest('.sv-media-grid')!==video.closest('.sv-media-grid'))pause(other);});
 }
 reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)videos.forEach(pause);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)videos.forEach(pause);});

 mountTooltips();
}
