import { language, onLanguageChange, setLanguage } from './language.js';

const requested = new URLSearchParams(location.search).get('lang');
if (requested === 'en' || requested === 'zh') setLanguage(requested);

// 1. Slide 7 (Theorem 1): Step-count marker synced with Figure 1(d)
interface StepPoint {
  t: number;
  markerX: number;
  noteEn: string;
  noteZh: string;
}

const STEP_POINTS: StepPoint[] = [
  {
    t: 10,
    markerX: 1180,
    noteEn: 'Coarse grid (typical VLA default): even at T = 10, BayesDiff already sits far below the true posterior spread while CoMP matches the reference.',
    noteZh: '粗网格（常见 VLA 默认步数）：即便只有 T = 10 步，BayesDiff 也已明显低估真实后验方差，而 CoMP 与参考真值重合。',
  },
  {
    t: 25,
    markerX: 1278.5,
    noteEn: 'Refining 10 → 25 shrinks Δt and drops BayesDiff’s bound proportionally as 1/T, while CoMP stays invariant.',
    noteZh: '从 10 加密到 25 步：步长 Δt 缩小，BayesDiff 按 1/T 直线下坠，CoMP 仍稳定贴合真值。',
  },
  {
    t: 50,
    markerX: 1353,
    noteEn: 'Mid-resolution grid: ODE discretization error improves, yet BayesDiff discards another half of its remaining spread.',
    noteZh: '中等步数网格：ODE 轨迹精度继续提高，但 BayesDiff 报出的方差又腰斩一半。',
  },
  {
    t: 100,
    markerX: 1427.5,
    noteEn: 'Slice shown in Fig. 1(a–c): BayesDiff collapses to a tiny dot inside the true 2σ ellipse, whereas CoMP-EKF and CoMP-UKF trace the reference.',
    noteZh: '对应图 1(a–c) 切片：BayesDiff 坍缩为真实 2σ 椭圆内的一个小点，而 CoMP-EKF 与 CoMP-UKF 完整还原真值椭圆。',
  },
  {
    t: 200,
    markerX: 1502,
    noteEn: 'Fine grid: every doubling of T halves BayesDiff’s total variance along the −1 log–log slope predicted by Theorem 1.',
    noteZh: '细网格：步数每翻倍，BayesDiff 总方差就沿定理 1 预言的 −1 对数斜率再减半。',
  },
  {
    t: 400,
    markerX: 1577,
    noteEn: 'Finest grid: the ODE trajectory is most accurate, yet BayesDiff’s epistemic variance approaches zero while CoMP stays O(1).',
    noteZh: '最细网格：此时 ODE 数值积分最精确，BayesDiff 的认知方差却趋向零，而 CoMP 始终保持 O(1) 不变。',
  },
];

const stepBox = document.querySelector<HTMLElement>('[data-comp-steps]');
if (stepBox) {
  let activeT = 100;
  const pills = [...stepBox.querySelectorAll<HTMLButtonElement>('[data-step-t]')];
  const note = stepBox.querySelector<HTMLElement>('[data-step-note]');
  const marker = document.querySelector<SVGLineElement>('[data-step-marker]');

  const updateStep = () => {
    const pt = STEP_POINTS.find(p => p.t === activeT) || STEP_POINTS[3];
    for (const b of pills) b.setAttribute('aria-pressed', String(Number(b.dataset.stepT) === activeT));
    if (marker) {
      marker.setAttribute('x1', String(pt.markerX));
      marker.setAttribute('x2', String(pt.markerX));
    }
    if (note) note.textContent = language === 'zh' ? pt.noteZh : pt.noteEn;
  };

  for (const b of pills) {
    b.addEventListener('click', () => {
      activeT = Number(b.dataset.stepT);
      updateStep();
    });
  }
  onLanguageChange(updateStep);
  updateStep();
}

// 2. Slide 10 (EKF vs UKF): Interactive branch focus on SVG + panels
const modeBox = document.querySelector<HTMLElement>('[data-comp-mode]');
if (modeBox) {
  let activeMode: 'ekf' | 'ukf' = 'ukf';
  const buttons = [...modeBox.querySelectorAll<HTMLButtonElement>('[data-mode-choice]')];
  const branches = [...document.querySelectorAll<SVGGElement>('[data-comp-branch]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-mode-panel]')];
  const readout = modeBox.querySelector<HTMLElement>('[data-mode-readout]');

  const updateMode = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.modeChoice === activeMode));
    for (const g of branches) g.setAttribute('data-active', String(g.dataset.compBranch === activeMode));
    for (const p of panels) p.setAttribute('data-active', String(p.dataset.modePanel === activeMode));
    if (readout) {
      readout.textContent =
        activeMode === 'ekf'
          ? language === 'zh'
            ? 'CoMP-EKF：在均值处反传求精确雅可比 Jᵢˣ。光滑小模型上表现精准，但在深层非线性 VLA 上局部线性化误差累积且反传成本高。'
            : 'CoMP-EKF: differentiates at the mean mᵢ to obtain exact Jᵢˣ. Accurate on smooth small models, but accumulates linearization error and backward cost on deep VLAs.'
          : language === 'zh'
            ? 'CoMP-UKF：单批前向传播 2D+1 个确定性 sigma 点，无需反向传播即可保留非线性曲率 Σᵢʸʸ，并借助线性末层解析计算 Bᵢ——是深层 VLA 的首选。'
            : 'CoMP-UKF: batches 2D+1 deterministic sigma points through a single forward pass—no backward passes, preserves nonlinear curvature Σᵢʸʸ, and keeps Bᵢ analytic. Preferred on deep VLAs.';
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
