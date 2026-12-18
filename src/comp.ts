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
    noteEn: 'T = 10 (coarse VLA default): BayesDiff already drops well below ground truth while CoMP tracks it.',
    noteZh: 'T = 10（常见 VLA 默认）：BayesDiff 已明显低于真值，CoMP 与真值重合。',
  },
  {
    t: 25,
    markerX: 1278.5,
    noteEn: 'T = 25: halving Δt pushes BayesDiff straight down along the 1/T slope.',
    noteZh: 'T = 25：步长加密后，BayesDiff 沿 1/T 斜率直线下坠。',
  },
  {
    t: 50,
    markerX: 1353,
    noteEn: 'T = 50: ODE accuracy improves, yet BayesDiff halves its spread again.',
    noteZh: 'T = 50：ODE 积分更准，BayesDiff 报告方差却再腰斩。',
  },
  {
    t: 100,
    markerX: 1427.5,
    noteEn: 'T = 100 (Fig. 1a–c slice): BayesDiff shrinks to a dot inside the true 2σ ellipse; CoMP recovers it.',
    noteZh: 'T = 100（图 1a–c 切片）：BayesDiff 缩成真实 2σ 椭圆内的一个小点，CoMP 完整还原。',
  },
  {
    t: 200,
    markerX: 1502,
    noteEn: 'T = 200: every doubling of T halves BayesDiff’s bound along Theorem 1’s −1 slope.',
    noteZh: 'T = 200：步数每翻倍，BayesDiff 严格按定理 1 预言减半。',
  },
  {
    t: 400,
    markerX: 1577,
    noteEn: 'T = 400: highest ODE accuracy, yet BayesDiff approaches zero while CoMP stays O(1).',
    noteZh: 'T = 400：轨迹最精确，BayesDiff 方差却趋近于零，CoMP 始终 O(1)。',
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

// 2. Slide 10 (EKF vs UKF): Interactive focus switcher (no duplicate text box)
const modeBox = document.querySelector<HTMLElement>('[data-comp-mode]');
if (modeBox) {
  let activeMode: 'both' | 'ekf' | 'ukf' = 'both';
  const buttons = [...modeBox.querySelectorAll<HTMLButtonElement>('[data-mode-choice]')];
  const branches = [...document.querySelectorAll<SVGGElement>('[data-comp-branch]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-mode-panel]')];

  const updateMode = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.modeChoice === activeMode));
    for (const g of branches) {
      const on = activeMode === 'both' || g.dataset.compBranch === activeMode;
      g.setAttribute('data-active', String(on));
    }
    for (const p of panels) {
      const on = activeMode === 'both' ? 'neutral' : String(p.dataset.modePanel === activeMode);
      p.setAttribute('data-active', on);
    }
  };

  for (const b of buttons) {
    b.addEventListener('click', () => {
      const c = b.dataset.modeChoice;
      activeMode = c === 'ekf' || c === 'ukf' ? c : 'both';
      updateMode();
    });
  }
  updateMode();
}
