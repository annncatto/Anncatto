#!/usr/bin/env python3
"""Export compact SmolVLA pickup data for the interactive article figures.

Inputs (private experiment workspace, not published):
  curves.json    -- remote summary of metrics.jsonl / validation-metrics.jsonl per run
  datasets.json  -- per-dataset action/state statistics
  oor/*.npz      -- offline ablation predictions (see scripts/oor.py in the workspace)
Output:
  src/smolvla-pickup-data.ts (generated; do not edit by hand)
"""
import argparse, glob, hashlib, json, os
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
DEFAULT = Path.home() / 'Alohamini_workspace/reports/smolvla_pickup_blog_20261203'

RUNS = [
    # key, dataset key(s), en label, zh label, group
    ('p06_full', 'pickup06', 'pickup06 · 18-D', 'pickup06 · 18 维', 'earlier'),
    ('p06_trim', 'pickup06_trim_left_fixed_20261130', 'pickup06 left-only · BF16', 'pickup06 仅左臂 · BF16', 'precision'),
    ('p06_trim_fp32', 'pickup06_trim_left_fixed_20261130', 'pickup06 left-only · FP32', 'pickup06 仅左臂 · FP32', 'precision'),
    ('p07_full', 'pickup07', 'pickup07 · 18-D', 'pickup07 · 18 维', 'earlier'),
    ('p08', 'pickup_08', 'pickup_08', 'pickup_08', 'split'),
    ('p08_02', 'pickup_08_02', 'pickup_08_02', 'pickup_08_02', 'split'),
    ('p09', 'pickup_09', 'pickup_09', 'pickup_09', 'split'),
    ('p09_02', 'pickup_09_02', 'pickup_09_02', 'pickup_09_02', 'split'),
    ('p08_merged', ('pickup_08', 'pickup_08_02', 41), 'pickup_08 merged', 'pickup_08 合并', 'merged'),
    ('p09_merged', ('pickup_09', 'pickup_09_02', 40), 'pickup_09 merged', 'pickup_09 合并', 'merged'),
]
BOUND = {1: (-100.0, 'low'), 2: (100.0, 'high'), 6: (0.0, 'low')}  # shoulder_lift, elbow_flex, gripper
LO = np.array([-100] * 6 + [0], float); HI = np.array([100] * 7, float)
TOL = 0.5  # label counts as 'on the limit' within 0.5 calibrated units
JOINTS = ['shoulder_pan', 'shoulder_lift', 'elbow_flex', 'wrist_flex', 'wrist_yaw', 'wrist_roll', 'gripper']


def r(x, n=4):
    return None if x is None or (isinstance(x, float) and not np.isfinite(x)) else round(float(x), n)


def frames(D, ds, eps):
    if isinstance(ds, tuple):
        a, b, off = ds
        return sum(frames(D, a, [e]) if e < off else frames(D, b, [e - off]) for e in eps)
    pe = {p['episode']: p['frames'] for p in D[ds]['per_episode']}
    return sum(pe[e] for e in eps)


def curves(C, D):
    out = []
    for key, ds, en, zh, group in RUNS:
        c = C[key]; cfg = c['config']
        tf = frames(D, ds, cfg['train_episodes'])
        bins = c['bins']
        val = [[v['step'], r(v['loss'], 5), r(v['train500'], 5)] for v in c['validation']]
        off = c.get('offline')
        left = r(np.mean([off['mae_by_action'][n] for n in list(off['mae_by_action'])[:6]]), 3) if off else None
        grip = r(off['mae_by_action']['arm_left_gripper.pos'], 3) if off else None
        hz = [r(np.mean([h['mae_by_action'][n] for n in list(h['mae_by_action'])[:6]]), 3) for h in off['by_horizon']] if off else None
        names7 = list(off['mae_by_action'])[:7] if off else []
        rmse = [r(off['rmse_by_action'][n], 3) for n in names7] if off else None
        std = [r(v, 3) for v in c['stats']['stats']['action']['std'][:7]] if c.get('stats') else None
        steps = [b[0] for b in bins]
        early = c['early']
        out.append({
            'key': key, 'en': en, 'zh': zh, 'group': group,
            'robot': 'Pro' if ('09' in key or '07' in key) else 'EDU',
            'cameras': len(cfg['cameras']), 'trainEpisodes': len(cfg['train_episodes']), 'valEpisodes': len(cfg['val_episodes']),
            'trainFrames': tf, 'batch': cfg['batch_size'], 'precision': 'FP32' if cfg['mixed_precision'] == 'none' else 'BF16 AMP',
            'lossDims': 7 if c.get('model_fixed') else 18,
            'maxStep': c['max_step'], 'complete': c['max_step'] >= 200000,
            'hours': r(c['elapsed_s'] / 3600, 2) if c['elapsed_s'] else None,
            'train': [[b[0], r(b[1], 5)] for b in bins[::2]],  # 1k-step resolution
            'clip': [[b[0], r(b[5], 3)] for b in bins[::2]],
            'early': [[e[0], r(e[1], 4), r(e[5], 3)] for e in early],
            'val': val, 'offlineLeft': left, 'offlineGrip': grip, 'horizon': hz, 'rmse': rmse, 'std': std,
        })
    return out


def dataset_table(D):
    keys = ['pickup04', 'pickup06', 'pickup07', 'pickup_08', 'pickup_08_02', 'pickup_09', 'pickup_09_02']
    rows = []
    for k in keys:
        d = D[k]; pe = d['per_episode']
        sec = np.array([p['seconds'] for p in pe]); wait = np.array([p['wait_s'] for p in pe])
        lift = np.array([p['lift_mean'] for p in pe])
        dims = d['dims']; n = d['names']
        sl, el, gr = dims[n[1]], dims[n[2]], dims[n[6]]
        static = [p['episode'] for p in pe if p['grip_max'] < 1 and p['wait_s'] >= p['seconds'] - 1e-6]
        rows.append({
            'key': k, 'robot': 'Pro' if d['robot'] == 'alohamini2pro' else 'EDU', 'episodes': d['episodes'], 'frames': d['frames'],
            'cameras': len(d['cameras']), 'task': d['task'][0],
            'secMedian': r(np.median(sec), 2), 'waitMedian': r(np.median(wait), 2), 'longWait': int((wait >= 50 / 30).sum()),
            'liftStd': r(dims['lift_axis.height_mm']['state_std'], 4), 'liftBetween': r(lift.std(), 4),
            'baseThetaStateStd': r(dims['theta.vel']['state_std'], 3),
            'boundShoulder': r(sl['at_low'], 3), 'boundElbow': r(el['at_high'], 3), 'boundGripper': r(gr['at_low'], 3),
            'gapShoulder': r(sl['state_gap_at_bound'], 2), 'gapElbow': r(el['state_gap_at_bound'], 2), 'gapGripper': r(gr['state_gap_at_bound'], 2),
            'trackShoulder': r(sl['track_abs'], 2), 'trackElbow': r(el['track_abs'], 2),
            'gripMaxMedian': r(np.median([p['grip_max'] for p in pe]), 1),
            'startShoulderAtBound': d['start_shoulder_lift_at_m100'], 'startElbowAtBound': d['start_elbow_at_100'],
            'staticEpisodes': static,
        })
    return rows


def load(f):
    z = np.load(f)
    return z['pred'][:, :, :7].astype(np.float64), z['target'][:, :, :7].astype(np.float64), z['mask'].astype(bool)


def oor_stats(files):
    P, T, M = zip(*[load(f) for f in files])
    P = np.concatenate(P); T = np.concatenate(T); M = np.concatenate(M)
    out_lo = P < LO; out_hi = P > HI; oor = (out_lo | out_hi) & M[..., None]
    chunk = oor.any((1, 2))
    res = {'chunks': int(len(P)), 'chunkOOR': r(chunk.mean(), 3),
           'jointChunk': r((oor[..., :6]).any((1, 2)).mean(), 3), 'gripChunk': r(oor[..., 6].any(1).mean(), 3),
           'maeLeft': r(np.abs(P - T)[..., :6][M].mean(), 3), 'maeGrip': r(np.abs(P - T)[..., 6][M].mean(), 3)}
    Pc = np.clip(P, LO, HI)
    res['maeLeftClipped'] = r(np.abs(Pc - T)[..., :6][M].mean(), 3)
    res['maeGripClipped'] = r(np.abs(Pc - T)[..., 6][M].mean(), 3)
    per = {}
    for j, (b, side) in BOUND.items():
        p = P[..., j][M]; t = T[..., j][M]
        atb = np.abs(t - b) <= TOL
        o = (p < LO[j]) | (p > HI[j])
        over = (b - p) if side == 'low' else (p - b)
        per[JOINTS[j]] = {'labelAtBound': r(atb.mean(), 3), 'oorGivenBound': r(o[atb].mean(), 3) if atb.any() else None,
                          'oorGivenInterior': r(o[~atb].mean(), 4), 'oorShare': r((o & atb).sum() / max(o.sum(), 1), 3),
                          'overP95': r(np.percentile(over[o], 95), 2) if o.any() else 0.0, 'overMax': r(over.max(), 2)}
    res['joints'] = per
    return res


def oor_hist(files, j, lo=-8, hi=4, width=0.25):
    P, T, M = zip(*[load(f) for f in files])
    P = np.concatenate(P); T = np.concatenate(T); M = np.concatenate(M)
    b, side = BOUND[j]
    p = P[..., j][M]; t = T[..., j][M]
    atb = np.abs(t - b) <= TOL
    over = (p[atb] - b) if side == 'high' else (b - p[atb])  # >0 means beyond the limit
    edges = np.arange(lo, hi + 1e-9, width)
    h, _ = np.histogram(np.clip(over, lo, hi - 1e-9), bins=edges)
    return {'joint': JOINTS[j], 'lo': lo, 'width': width, 'counts': h.tolist(), 'n': int(atb.sum()),
            'beyond': r((over > 0).mean(), 3), 'median': r(np.median(over), 2)}


def delta(base_files, mod_files):
    Pb, _, M = zip(*[load(f) for f in base_files]); Pm, _, _ = zip(*[load(f) for f in mod_files])
    Pb = np.concatenate(Pb); Pm = np.concatenate(Pm); M = np.concatenate(M)
    return r(np.abs(Pm - Pb)[..., :6][M].mean(), 3)


def ablations(src):
    def F(pattern):
        fs = sorted(glob.glob(str(src / 'oor' / pattern)))
        return fs
    rows = {}
    def add(name, pattern):
        fs = F(pattern)
        if fs:
            rows[name] = oor_stats(fs)
    for run in ['p08', 'p09', 'p08_02', 'p09_02', 'p06_full', 'p08_merged', 'p09_merged']:
        for step in [50, 100, 150, 200]:
            for split in ['val', 'train']:
                add(f'{run}_{step}k_{split}', f'{run}_{step}k_{split}_n10_s1.0_r[01].npz')
    for run in ['p08', 'p09']:
        for split in ['val', 'train']:
            for ns in [5, 20, 50]:
                add(f'{run}_200k_{split}_n{ns}', f'{run}_200k_{split}_n{ns}_s1.0_r0.npz')
            for sc in ['0.0', '0.5']:
                add(f'{run}_200k_{split}_s{sc}', f'{run}_200k_{split}_n10_s{sc}_r0.npz')
            add(f'{run}_200k_{split}_seed0', f'{run}_200k_{split}_n10_s1.0_r0.npz')
    deltas = {}
    for run in ['p08', 'p09']:
        for step in [50, 200]:
            for split in ['val', 'train']:
                base = F(f'{run}_{step}k_{split}_n10_s1.0_r0.npz')
                seed1 = F(f'{run}_{step}k_{split}_n10_s1.0_r1.npz')
                for mode in ['base0', 'baseperm', 'grip_shift']:
                    mod = F(f'{run}_{step}k_{split}_n10_s1.0_r0_{mode}.npz')
                    if base and mod:
                        deltas[f'{run}_{step}k_{split}_{mode}'] = delta(base, mod)
                        rows[f'{run}_{step}k_{split}_{mode}'] = oor_stats(mod)
                if base and seed1:
                    deltas[f'{run}_{step}k_{split}_seed'] = delta(base, seed1)
    hist = {}
    for run in ['p08', 'p09']:
        fs = F(f'{run}_200k_val_n10_s1.0_r[01].npz') + F(f'{run}_200k_train_n10_s1.0_r[01].npz')
        if fs:
            hist[run] = [oor_hist(fs, j) for j in (6, 2, 1)]
        fs0 = F(f'{run}_200k_val_n10_s0.0_r0.npz') + F(f'{run}_200k_train_n10_s0.0_r0.npz')
        if fs0:
            hist[run + '_s0'] = [oor_hist(fs0, j) for j in (6, 2, 1)]
    return rows, deltas, hist


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', type=Path, default=DEFAULT)
    ap.add_argument('--output', type=Path, default=ROOT / 'src/smolvla-pickup-data.ts')
    a = ap.parse_args()
    C = json.loads((a.source / 'curves.json').read_text()); D = json.loads((a.source / 'datasets.json').read_text())
    cross_path = a.source / 'cross_session.json'
    cross = json.loads(cross_path.read_text()) if cross_path.exists() else {}
    deep_path = a.source / 'deep_ablations.json'
    deep = json.loads(deep_path.read_text()) if deep_path.exists() else {}
    clamp_path = a.source / 'clamp_horizon.json'
    clamp = json.loads(clamp_path.read_text()) if clamp_path.exists() else {}
    rows, deltas, hist = ablations(a.source)
    data = {
        'runs': curves(C, D), 'datasets': dataset_table(D), 'ablation': rows,
        'deltas': deltas, 'hist': hist, 'cross': cross, 'deep': deep, 'clamp': clamp,
    }
    digest = hashlib.sha256()
    extra = [p.name for p in (cross_path, deep_path, clamp_path) if p.exists()]
    for f in ['curves.json', 'datasets.json'] + extra + sorted(os.path.relpath(p, a.source) for p in glob.glob(str(a.source / 'oor/*.npz'))):
        digest.update((a.source / f).read_bytes())
    data['sourceDigest'] = digest.hexdigest()[:16]
    text = ('// Generated by scripts/figures/smolvla-pickup-analysis.py; do not edit by hand.\n'
            f'export const PK = {json.dumps(data, ensure_ascii=False, separators=(",", ":"))};\n')
    a.output.write_text(text)
    print(a.output, len(text), 'bytes', 'digest', data['sourceDigest'])
    json.dump({k: v for k, v in data.items() if k != 'runs'}, open(a.source / 'pickup-export-summary.json', 'w'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
