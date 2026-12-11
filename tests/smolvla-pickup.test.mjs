import test from 'node:test';
import assert from 'node:assert/strict';
import {PK} from '../.build/smolvla-pickup-data.js';
import {
 curvesSVG,perJointSVG,compInterfaceSVG,datasetsSVG,boundSVG,ablationSVG,levelsSVG,renderPickupFigure,epochOf,run,
} from '../.build/smolvla-pickup-figures.js';

const RAW_LEAK=/\bpickup(?:0[4-9]|_0[89](?:_02|_merged)?|_09_13_merged)\b/i;

test('pickup dataset summary preserves 14-run invariants, rank inversion, and aligned comparisons',()=>{
 assert.equal(PK.runs.length,14);
 assert.equal(PK.datasets.length,7);
 const p06=run('p06_full'),p08=run('p08'),p09=run('p09'),p092=run('p09_02');
 const p09m=run('p09_merged'),amMono=run('amact_mono_b12'),amStereo=run('amact_stereo_b12');
 assert.ok(Math.abs(epochOf(p06,200000)-15.77)<.1);
 assert.ok(Math.abs(epochOf(p08,200000)-52.82)<.1);
 assert.ok(Math.abs(epochOf(p09m,200000)-26.65)<.1);
 assert.ok(Math.abs(epochOf(amMono,100000)-53.29)<.2);
 assert.ok(Math.abs(epochOf(amStereo,100000)-53.81)<.2);
 // bowl_mono_b1 has higher 200k validation loss than bowl_mono_b2, yet lower physical joint MAE
 assert.ok(p09.val.at(-1)[1]>p092.val.at(-1)[1]);
 assert.ok(p09.offlineLeft<p092.offlineLeft);
 // training episodes exceed bounds more often than held-out, and cross-session drops further
 const ab=PK.ablation;
 assert.ok(ab.p08_200k_train.chunkOOR>ab.p08_200k_val.chunkOOR);
 assert.ok(ab.p09_200k_train.chunkOOR>ab.p09_200k_val.chunkOOR);
 const cr=PK.cross;
 assert.ok(cr.pro.p09_200k.pickup_09_02.chunkOOR<cr.pro.p09_200k.pickup_09.chunkOOR);
 // horizon-aligned cross-batch & negative control invariants
 assert.ok(PK.aligned.smolvla_mono_b12_200k.evals.pickup_09_02.mae50<cr.pro.p09_200k.pickup_09_02.maeLeft*0.5);
 assert.ok(PK.aligned.smolvla_mono_b13_200k.evals.pickup_09_02.mae50>12);
 assert.ok(PK.aligned.amact_mono_b12_100k.evals.pickup_09_02.mae50<PK.aligned.amact_mono_b1_100k.evals.pickup_09_02.mae50*0.65);
 assert.equal(PK.aligned.amact_mono_b12_100k.evals.pickup_09.pass50_tol3_pct,100);
 assert.equal(PK.aligned.amact_stereo_b12_100k.evals.pickup_08.pass50_tol3_pct,100);
 // confounder-free camera ablation invariants (gray masking & cross-batch swap on identical b1 frames)
 assert.ok(PK.cleanCam.smolvla_mono_b12_200k.gray_blank.forward.d_mae>PK.cleanCam.smolvla_mono_b1_200k.gray_blank.forward.d_mae*1.3);
 assert.ok(PK.cleanCam.smolvla_mono_b12_200k.cross_swap.forward.d_arm>PK.cleanCam.smolvla_mono_b1_200k.cross_swap.forward.d_arm*3.0);
 assert.ok(PK.cleanCam.smolvla_stereo_b12_200k.gray_blank.forward_right.d_mae<=0);
 // lift sensitivity, Ep. 20 freeze, and soft-clamp invariants
 assert.ok(PK.deep.lift.p06_full.shifts['0.05'].deltaArm>5.5);
 assert.equal(PK.deep.lift.p08.shifts['0.05'].deltaArm,0);
 assert.equal(PK.deep.start_stall.p08_200k.stallLt10,0);
 assert.equal(PK.deep.start_stall.p08_200k_on_ep20.stallLt10,1);
 assert.ok(PK.clamp.p09_200k_val.clampPass['3.0']>0.99);
});

test('all interactive pickup SVG renderers emit valid bilingual SVG without NaN or raw local names',()=>{
 for(const preset of ['merged','algo','views','precision'])
  for(const metric of ['val','train','gap'])
   for(const x of ['steps','epochs']){
    const s=curvesSVG({preset,metric,x,log:metric==='train'});
    assert.ok(s.startsWith('<svg ')&&s.endsWith('</svg>'));
    assert.ok(!s.includes('NaN')&&!s.includes('undefined'),`invalid curvesSVG ${preset}/${metric}/${x}`);
    assert.ok(!RAW_LEAK.test(s),`raw dataset name leaked in curvesSVG ${preset}/${metric}/${x}`);
   }
 {
  const s=perJointSVG();
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s));
 }
 {
  const s=compInterfaceSVG();
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s));
 }
 for(const dm of ['secMedian','boundShoulder','boundElbow','boundGripper','gapShoulder','waitMedian']){
  const s=datasetsSVG(dm);
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s));
 }
 for(const j of ['gripper','elbow_flex','shoulder_lift'])
  for(const r of ['p08','p09'])
   for(const n of ['1','0']){
    const s=boundSVG(r,j,n);
    assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s));
   }
 for(const f of ['step','clamp','solver','noise','data','state','lift'])
  for(const m of ['chunk','gripper','elbow','shoulder','mae'])
   for(const r of ['p08','p09']){
    const s=ablationSVG(f,m,r);
    assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s),`invalid ablationSVG ${f}/${m}/${r}`);
   }
 for(const v of ['norm','cross','cameras','horizon']){
  const s=levelsSVG(v);
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined')&&!RAW_LEAK.test(s),`invalid levelsSVG ${v}`);
 }
 for(const id of ['curves','curves_algo','curves_views','curves_precision','perjoint','cross','cameras','ablation','clamp','horizon','comp_interface','lift','datasets','bound','levels']){
  const html=renderPickupFigure(id);
  assert.ok(html.includes('<figure ')&&html.includes('lang="en"')&&html.includes('lang="zh-CN"'),`missing figure markup for ${id}`);
  assert.ok(!html.includes('NaN')&&!html.includes('undefined')&&!RAW_LEAK.test(html),`invalid or leaked figure markup for ${id}`);
 }
});
