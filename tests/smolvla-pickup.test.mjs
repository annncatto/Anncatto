import test from 'node:test';
import assert from 'node:assert/strict';
import {PK} from '../.build/smolvla-pickup-data.js';
import {
 curvesSVG,datasetsSVG,boundSVG,ablationSVG,levelsSVG,renderPickupFigure,epochOf,run,
} from '../.build/smolvla-pickup-figures.js';

test('pickup dataset summary preserves epoch scaling and rank-inversion invariants',()=>{
 assert.equal(PK.runs.length,10);
 assert.equal(PK.datasets.length,7);
 const p06=run('p06_full'),p08=run('p08'),p09=run('p09'),p092=run('p09_02');
 assert.ok(Math.abs(epochOf(p06,200000)-15.77)<.1);
 assert.ok(Math.abs(epochOf(p08,200000)-52.82)<.1);
 // pickup_09 has higher 200k validation loss than pickup_09_02, yet lower physical joint MAE
 assert.ok(p09.val.at(-1)[1]>p092.val.at(-1)[1]);
 assert.ok(p09.offlineLeft<p092.offlineLeft);
 // training episodes exceed bounds more often than held-out, and cross-session drops further
 const ab=PK.ablation;
 assert.ok(ab.p08_200k_train.chunkOOR>ab.p08_200k_val.chunkOOR);
 assert.ok(ab.p09_200k_train.chunkOOR>ab.p09_200k_val.chunkOOR);
 const cr=PK.cross;
 assert.ok(cr.pro.p09_200k.pickup_09_02.chunkOOR<cr.pro.p09_200k.pickup_09.chunkOOR);
 assert.ok(cr.pro.p09_merged_100k.pickup_09_02.maeLeft<cr.pro.p09_200k.pickup_09_02.maeLeft*0.5);
 // lift sensitivity, camera visual grounding, Ep. 20 freeze, and soft-clamp invariants
 assert.ok(PK.deep.lift.p06_full.shifts['0.05'].deltaArm>5.5);
 assert.equal(PK.deep.lift.p08.shifts['0.05'].deltaArm,0);
 assert.ok(PK.deep.cameras.p09_merged_100k.swap.forward.deltaArm>PK.deep.cameras.p09_200k.swap.forward.deltaArm*2);
 assert.equal(PK.deep.start_stall.p08_200k.stallLt10,0);
 assert.equal(PK.deep.start_stall.p08_200k_on_ep20.stallLt10,1);
 assert.ok(PK.clamp.p09_200k_val.clampPass['3.0']>0.99);
});

test('all interactive pickup SVG renderers emit valid bilingual SVG without NaN',()=>{
 for(const preset of ['split','merged','earlier','precision'])
  for(const metric of ['val','train','gap','clip'])
   for(const x of ['steps','epochs']){
    const s=curvesSVG({preset,metric,x,log:metric==='train'});
    assert.ok(s.startsWith('<svg ')&&s.endsWith('</svg>'));
    assert.ok(!s.includes('NaN')&&!s.includes('undefined'),`invalid curvesSVG ${preset}/${metric}/${x}`);
   }
 for(const dm of ['secMedian','boundShoulder','boundElbow','boundGripper','gapShoulder','waitMedian']){
  const s=datasetsSVG(dm);
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined'));
 }
 for(const j of ['gripper','elbow_flex','shoulder_lift'])
  for(const r of ['p08','p09'])
   for(const n of ['1','0']){
    const s=boundSVG(r,j,n);
    assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined'));
   }
 for(const f of ['step','clamp','solver','noise','data','state','lift'])
  for(const m of ['chunk','gripper','elbow','shoulder','mae'])
   for(const r of ['p08','p09']){
    const s=ablationSVG(f,m,r);
    assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined'));
   }
 for(const v of ['scatter','norm','phys','cross','cameras','horizon']){
  const s=levelsSVG(v);
  assert.ok(s.startsWith('<svg ')&&!s.includes('NaN')&&!s.includes('undefined'));
 }
 for(const id of ['curves','datasets','bound','ablation','levels']){
  const html=renderPickupFigure(id);
  assert.ok(html.includes('<figure ')&&html.includes('lang="en"')&&html.includes('lang="zh-CN"'));
  assert.ok(!html.includes('NaN')&&!html.includes('undefined'));
 }
});
