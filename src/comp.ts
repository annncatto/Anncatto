import { language, onLanguageChange, setLanguage } from './language.js';

const requested = new URLSearchParams(location.search).get('lang');
if (requested === 'en' || requested === 'zh') setLanguage(requested);

// 1. Slide 2: Measured Figure 1 step-count variance explorer (BayesDiff vs CoMP-UKF).
interface DecayPoint {
  t: number;
  markerX: number;
  bdPct: number;
  ukfPct: number;
  empNoteEn: string;
  empNoteZh: string;
}

const DECAY_POINTS: DecayPoint[] = [
  {
    t: 10,
    markerX: 1180,
    bdPct: 21.72,
    ukfPct: 100.33,
    empNoteEn: 'Coarse grid (π₀.₅ / SmolVLA default): BayesDiff already loses 78% of posterior variance (3.90×10⁻³ vs 1.80×10⁻²), while CoMP-UKF matches reference.',
    empNoteZh: '粗网格（π₀.₅ / SmolVLA 默认步数）：BayesDiff 已丢失 78% 后验方差（3.90×10⁻³ 对 1.80×10⁻²），CoMP-UKF 完整还原。',
  },
  {
    t: 25,
    markerX: 1278.5,
    bdPct: 8.68,
    ukfPct: 99.81,
    empNoteEn: 'Refining 10 → 25 shrinks BayesDiff 2.5× further; on LIBERO-10 data selection (Table 6), BayesDiff gain drops from +2.7 to +0.5 pp.',
    empNoteZh: '从 10 加密到 25 步，BayesDiff 再缩 2.5 倍；LIBERO-10 微调选数增益（表 6）从 +2.7 跌至 +0.5 pp。',
  },
  {
    t: 50,
    markerX: 1353,
    bdPct: 4.34,
    ukfPct: 99.64,
    empNoteEn: 'Robomimic default grid: BayesDiff drops to 4.34% on 2D flow (6%–23% on robomimic) and turns negative (−2.9 pp) on LIBERO-10 selection.',
    empNoteZh: 'robomimic 默认网格：二维流上仅剩真值的 4.34%（robomimic 仅 6%–23%），LIBERO-10 选数增益跌穿至 −2.9 pp。',
  },
  {
    t: 100,
    markerX: 1427.5,
    bdPct: 2.16,
    ukfPct: 99.55,
    empNoteEn: 'Fig. 1(a–c) slice: BayesDiff collapses to 3.95×10⁻⁴ (1/46 of reference 1.83×10⁻²); CoMP-EKF and CoMP-UKF recover 99.4%–99.6%.',
    empNoteZh: '图 1(a–c) 对应切片：BayesDiff 缩至 3.95×10⁻⁴（仅真值 1.83×10⁻² 的 1/46）；CoMP-EKF 与 UKF 稳定还原 99.4%–99.6%。',
  },
  {
    t: 200,
    markerX: 1502,
    bdPct: 1.08,
    ukfPct: 99.51,
    empNoteEn: 'Doubling T halves BayesDiff again as ODE integration error shrinks; robomimic ranking accuracy drops to 37% (Fig. 7).',
    empNoteZh: '步数再翻倍，ODE 轨迹更准但 BayesDiff 方差再减半；robomimic 高风险样本排序准确率跌至 37%（图 7）。',
  },
  {
    t: 400,
    markerX: 1577,
    bdPct: 0.54,
    ukfPct: 99.49,
    empNoteEn: 'Finest grid: BayesDiff retains 0.54% (1/185 of reference; ranking accuracy 23%), while CoMP remains step-invariant at O(1).',
    empNoteZh: '最细网格：BayesDiff 仅剩真值的 0.54%（1/185，图 7 排序准确率仅 23%），CoMP 保持 O(1) 步长无关。',
  },
];

const decayBox = document.querySelector<HTMLElement>('[data-comp-decay]');
if (decayBox) {
  let activeT = 100;
  const pills = [...decayBox.querySelectorAll<HTMLButtonElement>('[data-decay-t]')];
  const bdFill = decayBox.querySelector<HTMLElement>('[data-decay-bd-fill]');
  const bdVal = decayBox.querySelector<HTMLElement>('[data-decay-bd-val]');
  const compFill = decayBox.querySelector<HTMLElement>('[data-decay-comp-fill]');
  const compVal = decayBox.querySelector<HTMLElement>('[data-decay-comp-val]');
  const summary = decayBox.querySelector<HTMLElement>('[data-decay-summary]');
  const marker = document.querySelector<SVGLineElement>('[data-decay-marker]');

  const updateDecay = () => {
    const pt = DECAY_POINTS.find(p => p.t === activeT) || DECAY_POINTS[3];
    for (const b of pills) b.setAttribute('aria-pressed', String(Number(b.dataset.decayT) === activeT));
    if (bdFill) bdFill.style.width = `${Math.max(1.0, Math.min(100, pt.bdPct)).toFixed(2)}%`;
    if (compFill) compFill.style.width = `${Math.min(100, pt.ukfPct).toFixed(2)}%`;
    const invRatio = Math.round(100 / pt.bdPct);
    if (bdVal) bdVal.textContent = `${pt.bdPct.toFixed(2)}% (1 / ${invRatio})`;
    if (compVal) compVal.textContent = `${pt.ukfPct.toFixed(2)}%`;
    if (summary) {
      const dtStr = (1 / pt.t).toFixed(pt.t >= 200 ? 4 : 3);
      summary.textContent = language === 'zh'
        ? `T = ${pt.t}（Δt = ${dtStr}）：${pt.empNoteZh}`
        : `T = ${pt.t} (Δt = ${dtStr}): ${pt.empNoteEn}`;
    }
    if (marker) {
      marker.setAttribute('x1', String(pt.markerX));
      marker.setAttribute('x2', String(pt.markerX));
    }
  };

  for (const b of pills) {
    b.addEventListener('click', () => {
      activeT = Number(b.dataset.decayT);
      updateDecay();
    });
  }
  onLanguageChange(updateDecay);
  updateDecay();
}

// 2. Slide 4: CoMP-EKF vs CoMP-UKF mechanism & VLA scaling comparison
const modeBox = document.querySelector<HTMLElement>('[data-comp-mode]');
if (modeBox) {
  let activeMode: 'ekf' | 'ukf' = 'ukf';
  const buttons = [...modeBox.querySelectorAll<HTMLButtonElement>('[data-mode-choice]')];
  const cards = [...document.querySelectorAll<HTMLElement>('[data-mode-panel]')];
  const readout = modeBox.querySelector<HTMLElement>('[data-mode-readout]');

  const updateMode = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.modeChoice === activeMode));
    for (const c of cards) c.setAttribute('data-active', String(c.dataset.modePanel === activeMode));
    if (readout) {
      readout.textContent = activeMode === 'ekf'
        ? (language === 'zh'
          ? 'CoMP-EKF：在均值轨迹 mᵢ 处经 D 次反向传播求状态雅可比 Jᵢˣ。二维流与 robomimic 校准精确（误差 < 0.2%），但在深层非线性 VLA 上局部线性化误差累积（LIBERO-90 TWA 0.575；SmolVLA 单次决策 10.98 s）。'
          : 'CoMP-EKF: computes state Jacobian Jᵢˣ via D backward passes at mᵢ per Euler step. Calibrated on 2D/robomimic (<0.2% error), but accumulates linearization error on deep VLAs (LIBERO-90 TWA 0.575; SmolVLA 10.98 s/decision).')
        : (language === 'zh'
          ? 'CoMP-UKF：以 2D+1 个确定性 sigma 点单批前向穿过非线性欧拉步 hᵢ，保留二阶曲率 Σᵢʸʸ 并由最小二乘反解 Aᵢ。LIBERO-90 三项指标全拿第一（TWA 0.643 / Acc 0.794 / DT 0.474），SmolVLA 仅需 3.38 s（快于 EKF 3.2 倍）。'
          : 'CoMP-UKF: batches 2D+1 deterministic sigma points through nonlinear hᵢ, keeping curvature Σᵢʸʸ and surrogate Aᵢ. Leads all LIBERO-90 metrics (TWA 0.643 / Acc 0.794 / DT 0.474) and runs 3.2× faster than EKF on SmolVLA (3.38 s).');
    }
  };

  for (const b of buttons) {
    b.addEventListener('click', () => {
      activeMode = b.dataset.modeChoice === 'ekf' ? 'ekf' : 'ukf';
      updateMode();
    });
  }
  onLanguageChange(updateMode);
  updateMode();
}
