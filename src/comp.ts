import { language, onLanguageChange, setLanguage } from './language.js';
import {
  COMP_SOLVER_DATA,
  COMP_LANGUAGE_TASKS,
  COMP_FAILURE_TASKS,
  type FailureMethodKey,
} from './comp-data.js';

const requested = new URLSearchParams(location.search).get('lang');
if (requested === 'en' || requested === 'zh') setLanguage(requested);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isSlideActive = (el: Element | null): boolean => {
  const slide = el?.closest<HTMLElement>('[data-slide]');
  return !slide || slide.classList.contains('is-active');
};

// ============================================================================
// 1. Slide 1: Live Animated ODE Epistemic Trajectory Canvas
// ============================================================================
const intuitionBox = document.querySelector<HTMLElement>('[data-intuition-box]');
const intuitionCanvas = document.querySelector<HTMLCanvasElement>('[data-intuition-canvas]');
if (intuitionBox && intuitionCanvas) {
  const ctx = intuitionCanvas.getContext('2d')!;
  const slider = intuitionBox.querySelector<HTMLInputElement>('[data-support-slider]')!;
  const output = intuitionBox.querySelector<HTMLOutputElement>('[data-support-output]')!;
  const toggleBtn = intuitionBox.querySelector<HTMLButtonElement>('[data-intuition-toggle]')!;

  let paused = reducedMotion.matches;
  let support = Number(slider.value) / 100;
  let supportTarget = support;
  let animTime = 0;
  let lastTs = 0;
  let cw = 0;
  let ch = 0;

  const weights: [number, number][] = Array.from({ length: 24 }, (_, j) => {
    const r = 0.88 * Math.sqrt((j + 0.5) / 24);
    const ang = j * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(ang), r * Math.sin(ang)];
  });

  const geom = (w: number, h: number, q: number, t: number, th: [number, number] = [0, 0]) => {
    const cx = w * 0.13 + w * 0.72 * t;
    const cy = h * 0.54 - Math.sin(Math.PI * t) * h * 0.13;
    const rx = (8 + q * 18) * t;
    const ry = (11 + q * h * 0.27) * t;
    return { cx, cy, rx, ry, x: cx + rx * th[0], y: cy + ry * th[1] };
  };

  const updateSupportLabel = () => {
    const q = supportTarget;
    if (language === 'zh') {
      output.textContent = q < 0.35 ? '熟悉场景（低不确定性）' : q < 0.7 ? '边界模糊（中等发散）' : '分布外失配（高不确定性）';
    } else {
      output.textContent = q < 0.35 ? 'Familiar (low spread)' : q < 0.7 ? 'Ambiguous (moderate)' : 'Out-of-distribution (high)';
    }
    toggleBtn.setAttribute('aria-pressed', String(paused));
    toggleBtn.innerHTML = paused
      ? (language === 'zh' ? '▶ 播放' : '▶ Play')
      : (language === 'zh' ? '⏸ 暂停' : '⏸ Pause');
  };

  const drawIntuition = () => {
    if (!cw || !ch) return;
    ctx.clearRect(0, 0, cw, ch);
    const q = support;
    const phase = paused ? 0.82 : (animTime * 0.16 + 0.35) % 1;
    const at = Math.min(1, phase / 0.78);
    const fade = paused ? 1 : phase > 0.93 ? (1 - phase) / 0.07 : Math.min(1, phase / 0.07);

    const rgb = q < 0.55
      ? [118, 218, 178]
      : [
          Math.round(118 + 124 * (q - 0.55) / 0.45),
          Math.round(218 - 96 * (q - 0.55) / 0.45),
          Math.round(178 - 76 * (q - 0.55) / 0.45),
        ];
    const col = (a: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;

    // Subtle coordinate grid dots
    ctx.fillStyle = 'rgba(130, 172, 160, 0.22)';
    for (let x = 24; x < cw - 12; x += 26) {
      for (let y = 18; y < ch - 22; y += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Target terminal 2-sigma reference contour
    const end = geom(cw, ch, q, 1);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = col(0.35);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(end.cx, end.cy, Math.max(end.rx, 1), Math.max(end.ry, 1), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = fade;
    weights.forEach((th, j) => {
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const p = geom(cw, ch, q, (at * k) / 64, th);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = col(j % 4 === 0 ? 0.68 : 0.26);
      ctx.lineWidth = j % 4 === 0 ? 1.35 : 0.85;
      ctx.stroke();
    });

    const cur = geom(cw, ch, q, at);
    ctx.beginPath();
    ctx.ellipse(cur.cx, cur.cy, Math.max(cur.rx, 0.8), Math.max(cur.ry, 0.8), 0, 0, Math.PI * 2);
    ctx.fillStyle = col(0.09);
    ctx.fill();
    ctx.strokeStyle = col(0.95);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    weights.forEach((th, j) => {
      const p = geom(cw, ch, q, at, th);
      ctx.beginPath();
      ctx.arc(p.x, p.y, j % 4 === 0 ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fillStyle = col(j % 4 === 0 ? 1 : 0.72);
      ctx.fill();
    });

    // Mean MAP trajectory
    ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const p = geom(cw, ch, q, (at * k) / 64);
      if (k === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = '#eefbf3';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cur.cx, cur.cy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    const start = geom(cw, ch, q, 0);
    ctx.beginPath();
    ctx.arc(start.x, start.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e7faec';
    ctx.fill();

    ctx.font = '500 11.5px "IBM Plex Sans", "Noto Sans SC", sans-serif';
    ctx.fillStyle = '#b4d3c5';
    ctx.textAlign = 'left';
    ctx.fillText(language === 'zh' ? '固定初始噪声 x₀' : 'Fixed noise x₀', Math.max(10, start.x - 16), ch - 12);
    ctx.textAlign = 'right';
    ctx.fillText(language === 'zh' ? '可能动作轨迹分布' : 'Possible action spread', Math.min(cw - 10, end.cx + 36), ch - 12);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cce6da';
    ctx.fillText(
      language === 'zh'
        ? '每条轨迹全程保持同一次后验权重抽样 θ⁽ᵏ⁾'
        : 'Each trajectory keeps one fixed posterior weight draw θ⁽ᵏ⁾ across all steps',
      cw / 2,
      20,
    );
  };

  const resizeIntuition = () => {
    const r = intuitionCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cw = r.width;
    ch = r.height;
    intuitionCanvas.width = Math.round(cw * dpr);
    intuitionCanvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawIntuition();
  };

  new ResizeObserver(resizeIntuition).observe(intuitionCanvas);
  slider.addEventListener('input', () => {
    supportTarget = Number(slider.value) / 100;
    updateSupportLabel();
    if (paused) {
      support = supportTarget;
      drawIntuition();
    }
  });
  toggleBtn.addEventListener('click', () => {
    paused = !paused;
    updateSupportLabel();
    drawIntuition();
  });

  const tickIntuition = (now: number) => {
    const dt = lastTs ? Math.min((now - lastTs) / 1000, 0.1) : 0;
    lastTs = now;
    if (isSlideActive(intuitionBox) && !document.hidden) {
      if (!paused) animTime += dt;
      support += (supportTarget - support) * (paused ? 1 : Math.min(1, dt * 8));
      if (!paused || Math.abs(support - supportTarget) > 0.001) drawIntuition();
    }
    requestAnimationFrame(tickIntuition);
  };
  updateSupportLabel();
  onLanguageChange(() => {
    updateSupportLabel();
    drawIntuition();
  });
  window.addEventListener('slidechange', () => {
    resizeIntuition();
    drawIntuition();
  });
  requestAnimationFrame(tickIntuition);
}

// ============================================================================
// 2. Slide 2: Measured 2D Flow Solver & Variance Collapse Canvas
// ============================================================================
const solverBox = document.querySelector<HTMLElement>('[data-solver-box]');
const collapseCanvas = document.querySelector<HTMLCanvasElement>('[data-collapse-canvas]');
if (solverBox && collapseCanvas) {
  const ctx = collapseCanvas.getContext('2d')!;
  const stepsSlider = solverBox.querySelector<HTMLInputElement>('[data-steps-slider]')!;
  const gridButtons = [...solverBox.querySelectorAll<HTMLButtonElement>('[data-grid-idx]')];
  const playBtn = solverBox.querySelector<HTMLButtonElement>('[data-solver-play]')!;
  const stepsVal = solverBox.querySelector<HTMLElement>('[data-steps-val]')!;
  const bdVar = solverBox.querySelector<HTMLElement>('[data-bd-var]')!;
  const bdRatio = solverBox.querySelector<HTMLElement>('[data-bd-ratio]')!;
  const ukfVar = solverBox.querySelector<HTMLElement>('[data-ukf-var]')!;
  const ukfRatio = solverBox.querySelector<HTMLElement>('[data-ukf-ratio]')!;
  const refVar = solverBox.querySelector<HTMLElement>('[data-ref-var]');
  const refVarZh = solverBox.querySelector<HTMLElement>('[data-ref-var-zh]');

  let solverPos = Number(stepsSlider.value); // 0..5 across [10,25,50,100,200,400]
  let sweeping = false;
  let sweepDir = 1;
  let lastSweepTs = 0;
  let sw = 0;
  let sh = 0;

  const mixNum = (a: number, b: number, f: number) => a + (b - a) * f;
  const mixTuples = <T extends number[]>(a: T[], b: T[], f: number): T[] =>
    a.map((row, i) => row.map((v, j) => mixNum(v, b[i][j], f)) as T);

  const interpSolver = () => {
    const grids = COMP_SOLVER_DATA.grids;
    const idx = Math.min(Math.floor(solverPos), grids.length - 2);
    const a = grids[idx];
    const b = grids[idx + 1];
    const f = solverPos - idx;
    const measured = Math.abs(solverPos - Math.round(solverPos)) < 1e-4;
    return {
      steps: mixNum(a.steps, b.steps, f),
      measured,
      cloud: mixTuples(a.cloud, b.cloud, f),
      truth: {
        trace: mixNum(a.methods.truth.trace, b.methods.truth.trace, f),
        mean: mixTuples(a.methods.truth.mean, b.methods.truth.mean, f),
        contours: mixTuples(a.methods.truth.contours, b.methods.truth.contours, f),
      },
      bayesdiff: {
        trace: mixNum(a.methods.bayesdiff.trace, b.methods.bayesdiff.trace, f),
        mean: mixTuples(a.methods.bayesdiff.mean, b.methods.bayesdiff.mean, f),
        contours: mixTuples(a.methods.bayesdiff.contours, b.methods.bayesdiff.contours, f),
      },
      ukf: {
        trace: mixNum(a.methods.ukf.trace, b.methods.ukf.trace, f),
        mean: mixTuples(a.methods.ukf.mean, b.methods.ukf.mean, f),
        contours: mixTuples(a.methods.ukf.contours, b.methods.ukf.contours, f),
      },
    };
  };

  const drawCollapse = () => {
    if (!sw || !sh) return;
    const st = interpSolver();
    ctx.clearRect(0, 0, sw, sh);

    const gap = sw < 560 ? 18 : 34;
    const pw = (sw - gap) / 2;
    const [lo, hi] = COMP_SOLVER_DATA.bounds;
    const padX = 24;
    const padY = 22;
    const scale = Math.min((pw - padX * 2) / (hi[0] - lo[0]), (sh - padY * 2) / (hi[1] - lo[1]));

    // Divider line
    ctx.strokeStyle = '#d7e4e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sw / 2, 10);
    ctx.lineTo(sw / 2, sh - 10);
    ctx.stroke();

    for (let side = 0; side < 2; side++) {
      const isUkf = side === 1;
      const m = isUkf ? st.ukf : st.bayesdiff;
      const color = isUkf ? '#167c64' : '#c05c3b';
      const offset = side * (pw + gap);
      const cx = offset + pw / 2;
      const cy = sh / 2 + 4;
      const xy = (p: [number, number]): [number, number] => [
        cx + (p[0] - (lo[0] + hi[0]) / 2) * scale,
        cy - (p[1] - (lo[1] + hi[1]) / 2) * scale,
      ];

      // Subtle background grid
      ctx.fillStyle = '#d8e3e2';
      for (let gx = offset + 16; gx < offset + pw - 8; gx += 26) {
        for (let gy = 16; gy < sh - 10; gy += 26) {
          ctx.beginPath();
          ctx.arc(gx, gy, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Posterior sample cloud
      ctx.fillStyle = 'rgba(88, 114, 110, 0.19)';
      for (const pt of st.cloud) {
        const [px, py] = xy(pt);
        ctx.beginPath();
        ctx.arc(px, py, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawCovEllipse = (cRow: [number, number, number, number, number], stroke: string, fill: string | null, lw = 1.4) => {
        const [mx, my, a, b, d] = cRow;
        const r = Math.hypot(a - d, 2 * b);
        const [px, py] = xy([mx, my]);
        const angle = -Math.atan2(2 * b, a - d) / 2;
        const rx = COMP_SOLVER_DATA.sigma * Math.sqrt(Math.max(0, (a + d + r) / 2)) * scale;
        const ry = COMP_SOLVER_DATA.sigma * Math.sqrt(Math.max(0, (a + d - r) / 2)) * scale;
        ctx.beginPath();
        ctx.ellipse(px, py, Math.max(rx, 0.6), Math.max(ry, 0.6), angle, 0, Math.PI * 2);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      };

      // Intermediate 2-sigma contours (stations 10..70)
      for (let j = 0; j < m.contours.length - 1; j++) {
        drawCovEllipse(m.contours[j], `${color}44`, `${color}08`, 1.1);
      }

      // Mean ODE trajectory
      ctx.beginPath();
      m.mean.forEach((pt, j) => {
        const [px, py] = xy(pt);
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Ground-truth terminal reference contour (dashed)
      const refEnd = st.truth.contours[st.truth.contours.length - 1];
      ctx.save();
      ctx.setLineDash([5, 4]);
      drawCovEllipse(refEnd, '#526866', null, 1.6);
      ctx.restore();

      // Estimator terminal contour (solid)
      const estEnd = m.contours[m.contours.length - 1];
      drawCovEllipse(estEnd, color, `${color}1f`, 2.2);
      const [ex, ey] = xy([estEnd[0], estEnd[1]]);
      ctx.beginPath();
      ctx.arc(ex, ey, 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Initial noise marker
      const [sx, sy] = xy(m.mean[0]);
      ctx.beginPath();
      ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#365258';
      ctx.fill();
      ctx.font = '500 11.5px "IBM Plex Sans", "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#526b70';
      ctx.textAlign = 'left';
      ctx.fillText(language === 'zh' ? '初始噪声 x₀' : 'Initial noise x₀', sx + 8, sy + 4);

      // Panel title overlay
      ctx.font = '700 13px "IBM Plex Sans", "Noto Sans SC", sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(
        isUkf
          ? (language === 'zh' ? 'CoMP-UKF · 始终贴合真实后验椭圆' : 'CoMP-UKF · Matches posterior reference')
          : (language === 'zh' ? 'BayesDiff · 步数加密时椭圆坍缩为点' : 'BayesDiff · Contour collapses as T grows'),
        offset + 14,
        20,
      );
    }

    // Update readouts
    const stepStr = st.measured ? String(Math.round(st.steps)) : `≈ ${Math.round(st.steps)}`;
    stepsVal.textContent = stepStr;
    bdVar.textContent = st.bayesdiff.trace.toFixed(6);
    ukfVar.textContent = st.ukf.trace.toFixed(6);
    const bdPct = ((100 * st.bayesdiff.trace) / st.truth.trace).toFixed(2);
    const ukfPct = ((100 * st.ukf.trace) / st.truth.trace).toFixed(2);
    bdRatio.textContent = language === 'zh' ? `仅剩真值的 ${bdPct}%` : `${bdPct}% of reference`;
    ukfRatio.textContent = language === 'zh' ? `还原真值的 ${ukfPct}%` : `${ukfPct}% of reference`;
    if (refVar) refVar.textContent = st.truth.trace.toFixed(6);
    if (refVarZh) refVarZh.textContent = st.truth.trace.toFixed(6);

    for (const b of gridButtons) {
      b.setAttribute('aria-pressed', String(Math.abs(Number(b.dataset.gridIdx) - solverPos) < 0.04));
    }
    playBtn.setAttribute('aria-pressed', String(sweeping));
    playBtn.innerHTML = sweeping
      ? (language === 'zh' ? '⏸ 停止扫描' : '⏸ Pause sweep')
      : (language === 'zh' ? '▶ 自动扫描 T' : '▶ Sweep T');
  };

  const resizeCollapse = () => {
    const r = collapseCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    sw = r.width;
    sh = r.height;
    collapseCanvas.width = Math.round(sw * dpr);
    collapseCanvas.height = Math.round(sh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCollapse();
  };

  new ResizeObserver(resizeCollapse).observe(collapseCanvas);
  stepsSlider.addEventListener('input', () => {
    sweeping = false;
    solverPos = Number(stepsSlider.value);
    drawCollapse();
  });
  for (const b of gridButtons) {
    b.addEventListener('click', () => {
      sweeping = false;
      solverPos = Number(b.dataset.gridIdx);
      stepsSlider.value = String(solverPos);
      drawCollapse();
    });
  }
  playBtn.addEventListener('click', () => {
    sweeping = !sweeping;
    lastSweepTs = 0;
    drawCollapse();
  });

  const tickSolver = (now: number) => {
    if (sweeping && isSlideActive(solverBox) && !document.hidden) {
      const dt = lastSweepTs ? Math.min((now - lastSweepTs) / 1000, 0.1) : 0;
      lastSweepTs = now;
      solverPos += sweepDir * dt * 1.15;
      if (solverPos >= 5) {
        solverPos = 5;
        sweepDir = -1;
      } else if (solverPos <= 0) {
        solverPos = 0;
        sweepDir = 1;
      }
      stepsSlider.value = solverPos.toFixed(3);
      drawCollapse();
    } else {
      lastSweepTs = 0;
    }
    requestAnimationFrame(tickSolver);
  };
  onLanguageChange(drawCollapse);
  window.addEventListener('slidechange', () => {
    resizeCollapse();
    drawCollapse();
  });
  requestAnimationFrame(tickSolver);
}

// ============================================================================
// 3. Slide 3: Interactive 4-Step Method Pipeline
// ============================================================================
const methodBox = document.querySelector<HTMLElement>('[data-method-box]');
if (methodBox) {
  const stepCards = [...methodBox.querySelectorAll<HTMLButtonElement>('[data-method-step]')];
  const cycleBtn = methodBox.querySelector<HTMLButtonElement>('[data-method-cycle]')!;
  const tagEl = methodBox.querySelector<HTMLElement>('[data-method-tag]')!;
  const titleEl = methodBox.querySelector<HTMLElement>('[data-method-title]')!;
  const copyEl = methodBox.querySelector<HTMLElement>('[data-method-copy]')!;
  const eqEl = methodBox.querySelector<HTMLElement>('[data-method-eq]')!;
  const noteEl = methodBox.querySelector<HTMLElement>('[data-method-note]')!;

  const STEPS = [
    {
      tagEn: '1 · Fit Laplace posterior',
      tagZh: '1 · 拟合末层 Laplace 后验',
      titleEn: 'Fit weight curvature once on the pre-trained linear head',
      titleZh: '冻结全部主干，仅在末层线性投影拟合一次权重曲率',
      copyEn: 'Approximate weight uncertainty around pre-trained weights θ<sub>MAP</sub> via KFAC curvature Σ<sub>θ</sub>—requiring zero policy retraining and preserving exact MAP actions.',
      copyZh: '利用 KFAC 在预训练权重 θ<sub>MAP</sub> 附近构建高斯权重后验 Σ<sub>θ</sub>；完全不修改或重训主干网络，保持原动作输出严格不变。',
      eq: 'θ ~ N(θ<sub>MAP</sub>, Σ<sub>θ</sub>), &nbsp; Σ<sub>θ</sub> = (G<sub>KFAC</sub> + λI)<sup>−1</sup>',
      noteEn: 'Plain head uses velocity features φ(x,t); augmented head appends VLM embeddings c(o) with zero weights.',
      noteZh: '朴素头仅用速度特征 φ(x,t)；增强头直接拼接 VLM 观测嵌入 c(o) 并对新增权重置零。',
    },
    {
      tagEn: '2 · Fix initial noise',
      tagZh: '2 · 固定单一初始噪声',
      titleEn: 'Start from one fixed noise sample x₀ to isolate epistemic spread',
      titleZh: '从同一个固定初始噪声 x₀ 出发，剥离随机采样偶然性',
      copyEn: 'Because x₀ is fixed, initial state covariance and cross-covariance are zero. Every bit of terminal spread comes purely from uncertainty in the policy weights θ.',
      copyZh: '固定 x₀ 后初始协方差与互协方差均为零，积分终点的全部轨迹散布纯粹来自模型权重后验 θ 的认知不确定性。',
      eq: 'm<sub>0</sub> = x<sub>0</sub>, &nbsp; P<sub>0</sub> = 0, &nbsp; C<sub>0</sub> = Cov(x<sub>0</sub>, θ) = 0',
      noteEn: 'Dimension D = H · d<sub>a</sub> is the flattened action chunk (e.g., D = 70 on π<sub>0.5</sub>, D = 350 on SmolVLA).',
      noteZh: '状态维度 D = H · d<sub>a</sub> 为展平动作块大小（例如 π<sub>0.5</sub> 为 D = 70，SmolVLA 为 D = 350）。',
    },
    {
      tagEn: '3 · Propagate moments',
      tagZh: '3 · 联合传播互协方差',
      titleEn: 'Carry Cᵢ so the same weight offset acts coherently at every step',
      titleZh: '携带互协方差 Cᵢ，让同一权重偏离在全部 T 步相干叠加',
      copyEn: 'At step i, affine state map Aᵢ transports existing cross-covariance Cᵢ while weight Jacobian Bᵢ = Δt J<sub>i</sub><sup>θ</sup> adds new coupling. The highlighted cross-terms prevent O(1/T) collapse.',
      copyZh: '第 i 步中，状态映射 Aᵢ 传输已有互协方差 Cᵢ，权重雅可比 Bᵢ = Δt J<sub>i</sub><sup>θ</sup> 注入当前步耦合；高亮交叉项使振幅先相加再平方，消除 O(1/T) 坍缩。',
      eq: 'C<sub>i+1</sub> = A<sub>i</sub> C<sub>i</sub> + B<sub>i</sub> Σ<sub>θ</sub><br/>P<sub>i+1</sub> = A<sub>i</sub> P<sub>i</sub> A<sub>i</sub><sup>⊤</sup> <mark>+ A<sub>i</sub> C<sub>i</sub> B<sub>i</sub><sup>⊤</sup> + B<sub>i</sub> C<sub>i</sub><sup>⊤</sup> A<sub>i</sub><sup>⊤</sup></mark> + B<sub>i</sub> Σ<sub>θ</sub> B<sub>i</sub><sup>⊤</sup>',
      noteEn: 'BayesDiff sets Cᵢ ≡ 0 (dropping highlighted terms → T·Δt² = 1/T). CoMP retains Cᵢ → (T·Δt)² = O(1).',
      noteZh: 'BayesDiff 令 Cᵢ ≡ 0（丢弃高亮交叉项 → T·Δt² = 1/T）；CoMP 保留 Cᵢ → (T·Δt)² = O(1)。',
    },
    {
      tagEn: '4 · Final action covariance',
      tagZh: '4 · 提取动作块不确定性分值',
      titleEn: 'Summarize chunk covariance into a runtime alarm or selection score',
      titleZh: '将末端动作协方差汇总为在线故障预警或微调选数分值',
      copyEn: 'After T Euler steps, P<sub>T</sub> captures both per-step variance and temporal cross-step correlations across the action chunk, summarized via endpoint variance U<sub>endpoint</sub>.',
      copyZh: '完成 T 步积分后，P<sub>T</sub> 完整刻画整个动作块的方差与跨时间步相关性；实际部署采用累积末端协方差迹 U<sub>endpoint</sub> 作为不确定性指标。',
      eq: 'U<sub>chunk</sub> = (1/D) tr P<sub>T</sub>, &nbsp; U<sub>endpoint</sub> = (1/d<sub>a</sub>) tr Cov(∑<sub>h=0</sub><sup>H−1</sup> a<sub>h</sub>)',
      noteEn: 'U<sub>endpoint</sub> includes off-diagonal temporal covariances across the H-step horizon for manipulation tasks.',
      noteZh: 'U<sub>endpoint</sub> 同时纳入动作块内跨时间步的非对角协方差，在语言歧义、故障检测与选数中表现最优。',
    },
  ];

  let activeStep = 2;
  let cycleTimer: ReturnType<typeof setInterval> | null = null;

  const renderMethod = () => {
    const s = STEPS[activeStep];
    for (const c of stepCards) {
      c.setAttribute('aria-pressed', String(Number(c.dataset.methodStep) === activeStep));
    }
    tagEl.textContent = language === 'zh' ? s.tagZh : s.tagEn;
    titleEl.textContent = language === 'zh' ? s.titleZh : s.titleEn;
    copyEl.innerHTML = language === 'zh' ? s.copyZh : s.copyEn;
    eqEl.innerHTML = s.eq;
    noteEl.innerHTML = language === 'zh' ? s.noteZh : s.noteEn;
    cycleBtn.setAttribute('aria-pressed', String(cycleTimer !== null));
    cycleBtn.innerHTML = cycleTimer !== null
      ? (language === 'zh' ? '⏸ 停止轮播' : '⏸ Stop')
      : (language === 'zh' ? '▶ 轮播步骤' : '▶ Cycle steps');
  };

  for (const c of stepCards) {
    c.addEventListener('click', () => {
      if (cycleTimer) {
        clearInterval(cycleTimer);
        cycleTimer = null;
      }
      activeStep = Number(c.dataset.methodStep);
      renderMethod();
    });
  }
  cycleBtn.addEventListener('click', () => {
    if (cycleTimer) {
      clearInterval(cycleTimer);
      cycleTimer = null;
    } else {
      activeStep = (activeStep + 1) % STEPS.length;
      cycleTimer = setInterval(() => {
        if (isSlideActive(methodBox)) {
          activeStep = (activeStep + 1) % STEPS.length;
          renderMethod();
        }
      }, 2800);
    }
    renderMethod();
  });
  onLanguageChange(renderMethod);
  renderMethod();
}

// ============================================================================
// 4. Slide 4: CoMP-UKF vs CoMP-EKF Interactive Mechanism Toggle
// ============================================================================
const modeBox = document.querySelector<HTMLElement>('[data-comp-mode]');
if (modeBox) {
  let activeMode: 'ukf' | 'ekf' = 'ukf';
  const buttons = [...modeBox.querySelectorAll<HTMLButtonElement>('[data-mode-choice]')];
  const svgGroups = [...modeBox.querySelectorAll<SVGGElement>('[data-svg-mode]')];
  const readout = modeBox.querySelector<HTMLElement>('[data-mode-readout]');

  const updateMode = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.modeChoice === activeMode));
    for (const g of svgGroups) {
      const match = g.dataset.svgMode === activeMode;
      g.style.opacity = match ? '1' : '0.14';
    }
    if (readout) {
      readout.innerHTML = activeMode === 'ukf'
        ? (language === 'zh'
          ? '<strong>CoMP-UKF（主力推荐）：</strong>将 2D+1 个确定性 sigma 点单批前向穿过非线性欧拉步 hᵢ，保留二阶曲率并反解仿射代理 Aᵢ；无需对权重采样。<strong>LIBERO-90 三项指标全拿第一（TWA 0.643），SmolVLA 仅需 3.38 s（比 EKF 快 3.2 倍）。</strong>'
          : '<strong>CoMP-UKF (Recommended):</strong> Batches 2D+1 deterministic sigma points through nonlinear hᵢ in one forward pass, capturing curvature while keeping Bᵢ analytic (no weight sigma points). <strong>Ranks #1 across all LIBERO-90 metrics (TWA 0.643) and runs 3.2× faster than EKF on SmolVLA (3.38 s).</strong>')
        : (language === 'zh'
          ? '<strong>CoMP-EKF（一阶雅可比基线）：</strong>在均值轨迹 mᵢ 处通过 D 次反向自动微分求精确状态雅可比 Jᵢˣ。在二维流与 robomimic 上还原达 99.8%，但在深层非线性 VLA 上局部线性化误差累积（LIBERO-90 TWA 0.575；SmolVLA 耗时 10.98 s）。'
          : '<strong>CoMP-EKF (Local Jacobian):</strong> Computes exact state Jacobian Jᵢˣ at mᵢ via D backward passes per step. Recovers 99.8% variance on robomimic, but accumulates local linearization error on deep nonlinear VLAs (LIBERO-90 TWA 0.575; SmolVLA 10.98 s).');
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

// ============================================================================
// 5. Slide 5: Interactive RoboLab Language Ambiguity Explorer
// ============================================================================
const langDemo = document.querySelector<HTMLElement>('[data-lang-demo]');
if (langDemo) {
  const taskSelect = langDemo.querySelector<HTMLSelectElement>('[data-lang-task]')!;
  const wordingBtns = [...langDemo.querySelectorAll<HTMLButtonElement>('[data-lang-wording]')];
  const quoteEl = langDemo.querySelector<HTMLElement>('[data-lang-quote]')!;
  const plainVal = langDemo.querySelector<HTMLOutputElement>('[data-plain-val]')!;
  const augVal = langDemo.querySelector<HTMLOutputElement>('[data-aug-val]')!;
  const plainSvg = langDemo.querySelector<SVGSVGElement>('[data-plain-svg]')!;
  const augSvg = langDemo.querySelector<SVGSVGElement>('[data-aug-svg]')!;
  const succFill = langDemo.querySelector<HTMLElement>('[data-succ-fill]')!;
  const succVal = langDemo.querySelector<HTMLElement>('[data-succ-val]')!;

  let taskIdx = 0;
  let wordingIdx = 0;

  const populateLangTasks = () => {
    taskSelect.replaceChildren();
    COMP_LANGUAGE_TASKS.forEach((t, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = language === 'zh' ? t.labelZh : t.labelEn;
      taskSelect.append(opt);
    });
    taskSelect.value = String(taskIdx);
  };

  const renderResponseSvg = (svg: SVGSVGElement, vals: [number, number, number], active: number, color: string) => {
    const xs = [60, 210, 360];
    const yy = (v: number) => 56 - Math.max(0, Math.min(1, v)) * 42;
    const labels = language === 'zh' ? ['具体', '默认', '模糊'] : ['Specific', 'Default', 'Vague'];
    const pts = vals.map((v, i) => `${xs[i]},${yy(v).toFixed(1)}`).join(' ');
    let html = `<line x1="28" y1="56" x2="392" y2="56" stroke="#d9e5e5" stroke-width="1.2"/>`;
    html += `<line x1="28" y1="14" x2="392" y2="14" stroke="#edf3f3" stroke-dasharray="3 3" stroke-width="1"/>`;
    html += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    vals.forEach((v, i) => {
      const isAct = i === active;
      const cy = yy(v).toFixed(1);
      if (isAct) {
        html += `<circle cx="${xs[i]}" cy="${cy}" r="9" fill="${color}" fill-opacity="0.18"/>`;
      }
      html += `<circle cx="${xs[i]}" cy="${cy}" r="${isAct ? 5.2 : 3.6}" fill="${isAct ? color : '#ffffff'}" stroke="${color}" stroke-width="2.2"/>`;
      html += `<text x="${xs[i]}" y="72" text-anchor="middle" font-size="11.5" font-weight="${isAct ? '700' : '500'}" fill="${isAct ? '#1f3f49' : '#667d84'}">${labels[i]} (${v.toFixed(2)})</text>`;
    });
    svg.innerHTML = html;
  };

  const renderLang = () => {
    const task = COMP_LANGUAGE_TASKS[taskIdx];
    for (const b of wordingBtns) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.langWording) === wordingIdx));
    }
    const inst = language === 'zh' ? task.instructionsZh[wordingIdx] : task.instructionsEn[wordingIdx];
    quoteEl.textContent = `“${inst}”`;
    plainVal.textContent = task.plain[wordingIdx].toFixed(2);
    augVal.textContent = task.augmented[wordingIdx].toFixed(2);
    renderResponseSvg(plainSvg, task.plain, wordingIdx, '#956a5a');
    renderResponseSvg(augSvg, task.augmented, wordingIdx, '#1b8266');
    const succ = task.success[wordingIdx];
    succFill.style.width = `${Math.max(2, succ)}%`;
    succVal.textContent = `${succ.toFixed(1)}%`;
  };

  populateLangTasks();
  renderLang();
  taskSelect.addEventListener('change', () => {
    taskIdx = Number(taskSelect.value);
    renderLang();
  });
  for (const b of wordingBtns) {
    b.addEventListener('click', () => {
      wordingIdx = Number(b.dataset.langWording);
      renderLang();
    });
  }
  onLanguageChange(() => {
    populateLangTasks();
    renderLang();
  });
}

// ============================================================================
// 6. Slide 6: Interactive Animated Rollout Failure Alarm Demo
// ============================================================================
const failDemo = document.querySelector<HTMLElement>('[data-failure-demo]');
if (failDemo) {
  const taskSelect = failDemo.querySelector<HTMLSelectElement>('[data-fail-task]')!;
  const outcomeBtns = [...failDemo.querySelectorAll<HTMLButtonElement>('[data-fail-outcome]')];
  const baseSelect = failDemo.querySelector<HTMLSelectElement>('[data-fail-baseline]')!;
  const playBtn = failDemo.querySelector<HTMLButtonElement>('[data-fail-play]')!;
  const scrub = failDemo.querySelector<HTMLInputElement>('[data-fail-scrub]')!;
  const stepLabel = failDemo.querySelector<HTMLElement>('[data-fail-step]')!;

  const oursCanvas = failDemo.querySelector<HTMLCanvasElement>('[data-fail-ours]')!;
  const baseCanvas = failDemo.querySelector<HTMLCanvasElement>('[data-fail-base]')!;
  const oursScore = failDemo.querySelector<HTMLOutputElement>('[data-ours-score]')!;
  const baseScore = failDemo.querySelector<HTMLOutputElement>('[data-base-score]')!;
  const oursAlarm = failDemo.querySelector<HTMLElement>('[data-ours-alarm]')!;
  const baseAlarm = failDemo.querySelector<HTMLElement>('[data-base-alarm]')!;
  const baseName = failDemo.querySelector<HTMLElement>('[data-base-name]')!;
  const baseDot = failDemo.querySelector<HTMLElement>('[data-base-dot]')!;

  const METHOD_NAMES: Record<FailureMethodKey, string> = {
    comp_ukf: 'CoMP-UKF',
    bayesdiff: 'BayesDiff',
    vfd: 'VFD',
    comp_ekf: 'CoMP-EKF',
    deua: 'DEUA',
  };
  const METHOD_COLORS: Record<FailureMethodKey, string> = {
    comp_ukf: '#167c64',
    bayesdiff: '#c05c3b',
    vfd: '#6b8e4e',
    comp_ekf: '#2c7fb8',
    deua: '#7c71a8',
  };

  let taskIdx = 0;
  let outcome: 'failure' | 'success' = 'failure';
  let baseline: FailureMethodKey = 'bayesdiff';
  let stepIdx = 30;
  let playing = false;
  let playAccum = 0;
  let lastFailTs = 0;

  const charts = [
    { el: oursCanvas, ctx: oursCanvas.getContext('2d')!, w: 0, h: 0 },
    { el: baseCanvas, ctx: baseCanvas.getContext('2d')!, w: 0, h: 0 },
  ];

  const populateFailTasks = () => {
    taskSelect.replaceChildren();
    COMP_FAILURE_TASKS.forEach((t, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = language === 'zh' ? t.labelZh : t.labelEn;
      taskSelect.append(opt);
    });
    taskSelect.value = String(taskIdx);
  };

  const currentClip = () => COMP_FAILURE_TASKS[taskIdx].clips[outcome];

  const syncScrubRange = (jumpDefault = false) => {
    const len = currentClip().methods.comp_ukf.norm.length;
    scrub.max = String(len - 1);
    if (jumpDefault) {
      stepIdx = Math.min(len - 1, Math.round(len * 0.62));
    } else {
      stepIdx = Math.min(len - 1, Math.max(0, stepIdx));
    }
    scrub.value = String(stepIdx);
  };

  const drawTrace = (
    chart: { el: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number },
    method: FailureMethodKey,
    scoreEl: HTMLOutputElement,
    alarmEl: HTMLElement,
  ) => {
    const { ctx, w, h } = chart;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const clip = currentClip();
    const ser = clip.methods[method];
    const scores = ser.norm;
    const n = scores.length;
    const cur = Math.min(n - 1, stepIdx);
    const color = METHOD_COLORS[method];
    const secPerStep = clip.actionsPerDecision / clip.fps;
    const totalSec = (clip.frames / clip.fps).toFixed(1);

    const l = 38;
    const r = w - 12;
    const t = 12;
    const b = h - 22;
    const xx = (i: number) => l + ((r - l) * i) / Math.max(1, n - 1);
    const yy = (v: number) => b - Math.max(0, Math.min(1, v)) * (b - t);

    // Horizontal grid lines (0, 0.5, 1.0)
    ctx.font = '500 10px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'right';
    [0, 0.5, 1].forEach(val => {
      const y = yy(val);
      ctx.strokeStyle = val === 0.5 ? '#c27a4f' : '#e3eceb';
      ctx.lineWidth = val === 0.5 ? 1.5 : 1;
      if (val === 0.5) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(l, y);
      ctx.lineTo(r, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = val === 0.5 ? '#9c5631' : '#73878a';
      ctx.fillText(val.toFixed(1), l - 6, y + 3.5);
    });

    // Shaded alarm zone after first crossing
    const alarmIdx = ser.alarmDecision;
    if (alarmIdx !== null && cur >= alarmIdx) {
      const ax = xx(alarmIdx);
      const cx = xx(cur);
      ctx.fillStyle = outcome === 'failure' ? 'rgba(22, 124, 100, 0.09)' : 'rgba(192, 92, 59, 0.10)';
      ctx.fillRect(ax, t, Math.max(2, cx - ax), b - t);
    }

    const drawStepCurve = (endIdx: number, stroke: string, lw: number) => {
      ctx.beginPath();
      for (let i = 0; i <= endIdx; i++) {
        const x = xx(i);
        const y = yy(scores[i]);
        if (i === 0) ctx.moveTo(x, y);
        else {
          ctx.lineTo(x, yy(scores[i - 1]));
          ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    // Ghost full trajectory + solid active trajectory
    drawStepCurve(n - 1, `${color}35`, 1.4);
    drawStepCurve(cur, color, 2.3);

    // First-alarm marker pin
    if (alarmIdx !== null && alarmIdx < n) {
      const ax = xx(alarmIdx);
      const ay = yy(scores[alarmIdx]);
      ctx.beginPath();
      ctx.arc(ax, ay, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Current time cursor
    const nowX = xx(cur);
    const nowY = yy(scores[cur]);
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = '#8aa1a4';
    ctx.beginPath();
    ctx.moveTo(nowX, t);
    ctx.lineTo(nowX, b);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(nowX, nowY, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Threshold label & x-axis endpoints
    ctx.font = '600 10px "IBM Plex Sans", "Noto Sans SC", sans-serif';
    ctx.fillStyle = '#9c5631';
    ctx.textAlign = 'right';
    ctx.fillText(language === 'zh' ? '校准阈值 0.5' : 'Threshold 0.5', r - 2, yy(0.5) - 5);
    ctx.fillStyle = '#6f8488';
    ctx.font = '500 10px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('0 s', l, h - 5);
    ctx.textAlign = 'right';
    ctx.fillText(`${totalSec} s`, r, h - 5);

    scoreEl.textContent = scores[cur].toFixed(3);
    const flagged = alarmIdx !== null && cur >= alarmIdx;
    alarmEl.className = 'c-alarm-pill';
    if (flagged) {
      const alarmSec = (alarmIdx * secPerStep).toFixed(1);
      if (outcome === 'failure') {
        alarmEl.classList.add('is-good');
        alarmEl.textContent = language === 'zh' ? `提前预警 @ ${alarmSec}s` : `Early alarm @ ${alarmSec}s`;
      } else {
        alarmEl.classList.add('is-bad');
        alarmEl.textContent = language === 'zh' ? `误报 @ ${alarmSec}s` : `False alarm @ ${alarmSec}s`;
      }
    } else if (cur === n - 1 && outcome === 'failure' && alarmIdx === null) {
      alarmEl.classList.add('is-bad');
      alarmEl.textContent = language === 'zh' ? '漏报失败' : 'Missed failure';
    } else {
      alarmEl.textContent = language === 'zh' ? '无报警' : 'No alarm';
    }
  };

  const renderFailure = () => {
    const clip = currentClip();
    const n = clip.methods.comp_ukf.norm.length;
    for (const b of outcomeBtns) {
      b.setAttribute('aria-pressed', String(b.dataset.failOutcome === outcome));
    }
    baseName.textContent = METHOD_NAMES[baseline];
    baseDot.style.background = METHOD_COLORS[baseline];
    stepLabel.textContent = language === 'zh' ? `决策步 ${stepIdx + 1} / ${n}` : `Step ${stepIdx + 1} / ${n}`;
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.innerHTML = playing
      ? (language === 'zh' ? '⏸ 暂停' : '⏸ Pause')
      : (language === 'zh' ? '▶ 播放轨迹' : '▶ Play');
    drawTrace(charts[0], 'comp_ukf', oursScore, oursAlarm);
    drawTrace(charts[1], baseline, baseScore, baseAlarm);
  };

  const resizeFailure = () => {
    for (const ch of charts) {
      const r = ch.el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      ch.w = r.width;
      ch.h = r.height;
      ch.el.width = Math.round(ch.w * dpr);
      ch.el.height = Math.round(ch.h * dpr);
      ch.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    renderFailure();
  };

  for (const ch of charts) new ResizeObserver(resizeFailure).observe(ch.el);
  populateFailTasks();
  syncScrubRange(true);
  renderFailure();

  taskSelect.addEventListener('change', () => {
    taskIdx = Number(taskSelect.value);
    playing = false;
    syncScrubRange(true);
    renderFailure();
  });
  for (const b of outcomeBtns) {
    b.addEventListener('click', () => {
      outcome = b.dataset.failOutcome === 'success' ? 'success' : 'failure';
      playing = false;
      syncScrubRange(true);
      renderFailure();
    });
  }
  baseSelect.addEventListener('change', () => {
    baseline = baseSelect.value as FailureMethodKey;
    renderFailure();
  });
  scrub.addEventListener('input', () => {
    playing = false;
    stepIdx = Number(scrub.value);
    renderFailure();
  });
  playBtn.addEventListener('click', () => {
    const n = currentClip().methods.comp_ukf.norm.length;
    if (!playing && stepIdx >= n - 1) stepIdx = 0;
    playing = !playing;
    lastFailTs = 0;
    renderFailure();
  });

  const tickFail = (now: number) => {
    if (playing && isSlideActive(failDemo) && !document.hidden) {
      const dt = lastFailTs ? Math.min((now - lastFailTs) / 1000, 0.1) : 0;
      lastFailTs = now;
      playAccum += dt * 14; // 14 decisions per second smooth playback
      if (playAccum >= 1) {
        const inc = Math.floor(playAccum);
        playAccum -= inc;
        const n = currentClip().methods.comp_ukf.norm.length;
        stepIdx = Math.min(n - 1, stepIdx + inc);
        scrub.value = String(stepIdx);
        if (stepIdx >= n - 1) playing = false;
        renderFailure();
      }
    } else {
      lastFailTs = 0;
    }
    requestAnimationFrame(tickFail);
  };
  onLanguageChange(() => {
    populateFailTasks();
    renderFailure();
  });
  window.addEventListener('slidechange', () => {
    resizeFailure();
    renderFailure();
  });
  requestAnimationFrame(tickFail);
}

// ============================================================================
// 7. Slide 7: Interactive Fine-Tuning Data Selection vs Euler Steps T
// ============================================================================
const selectDemo = document.querySelector<HTMLElement>('[data-select-demo]');
if (selectDemo) {
  const btns = [...selectDemo.querySelectorAll<HTMLButtonElement>('[data-sel-t]')];
  const svg = selectDemo.querySelector<SVGSVGElement>('[data-sel-svg]')!;
  const cap = selectDemo.querySelector<HTMLElement>('[data-sel-caption]')!;

  const TABLE6: Record<number, {
    rows: { labelEn: string; labelZh: string; gain: number; demos: number; color: string }[];
    noteEn: string;
    noteZh: string;
  }> = {
    10: {
      rows: [
        { labelEn: 'CoMP-UKF (Aug.)', labelZh: 'CoMP-UKF（增强头）', gain: 3.5, demos: 78, color: '#1b8266' },
        { labelEn: '2-Policy VFD Ens.', labelZh: '双模型 VFD 集成参照', gain: 2.5, demos: 89, color: '#6b7d99' },
        { labelEn: 'BayesDiff (Aug.)', labelZh: 'BayesDiff（增强头）', gain: 2.7, demos: 95, color: '#c05c3b' },
        { labelEn: 'CoMP-EKF (Aug.)', labelZh: 'CoMP-EKF（增强头）', gain: -0.5, demos: 132, color: '#3b82b6' },
      ],
      noteEn: 'At coarse T = 10 (SmolVLA default), CoMP-UKF leads at +3.5 pp (78 demos vs Random’s 134 demos), while BayesDiff collapse is still partly masked (+2.7 pp).',
      noteZh: '在粗步长 T = 10（SmolVLA 默认值）下，CoMP-UKF 以 +3.5 pp（78 条对随机 134 条）领先，此时 BayesDiff 的坍缩尚被部分掩盖（+2.7 pp）。',
    },
    25: {
      rows: [
        { labelEn: 'CoMP-UKF (Aug.)', labelZh: 'CoMP-UKF（增强头）', gain: 3.3, demos: 74, color: '#1b8266' },
        { labelEn: '2-Policy VFD Ens.', labelZh: '双模型 VFD 集成参照', gain: 2.5, demos: 89, color: '#6b7d99' },
        { labelEn: 'BayesDiff (Aug.)', labelZh: 'BayesDiff（增强头）', gain: 0.5, demos: 118, color: '#c05c3b' },
        { labelEn: 'CoMP-EKF (Aug.)', labelZh: 'CoMP-EKF（增强头）', gain: 2.5, demos: 102, color: '#3b82b6' },
      ],
      noteEn: 'At T = 25, BayesDiff drops from +2.7 → +0.5 pp (needing 118 demos), whereas CoMP-UKF holds +3.3 pp with just 74 demos.',
      noteZh: '加密至 T = 25 时，BayesDiff 增益从 +2.7 骤降至 +0.5 pp（需 118 条示教），而 CoMP-UKF 稳定在 +3.3 pp（仅需 74 条）。',
    },
    50: {
      rows: [
        { labelEn: 'CoMP-UKF (Aug.)', labelZh: 'CoMP-UKF（增强头）', gain: 3.7, demos: 84, color: '#1b8266' },
        { labelEn: '2-Policy VFD Ens.', labelZh: '双模型 VFD 集成参照', gain: 2.5, demos: 89, color: '#6b7d99' },
        { labelEn: 'BayesDiff (Aug.)', labelZh: 'BayesDiff（增强头）', gain: -2.9, demos: 150, color: '#c05c3b' },
        { labelEn: 'CoMP-EKF (Aug.)', labelZh: 'CoMP-EKF（增强头）', gain: 1.7, demos: 108, color: '#3b82b6' },
      ],
      noteEn: 'At T = 50, BayesDiff collapses to −2.9 pp (150 demos—worse than random selection!), while CoMP-UKF stays invariant at +3.7 pp (84 demos).',
      noteZh: '在 T = 50 下，BayesDiff 坍缩至 −2.9 pp（需 150 条，反不如随机采样！），而 CoMP-UKF 依然稳定维持 +3.7 pp（84 条）。',
    },
  };

  let activeT = 10;
  const renderSelection = () => {
    for (const b of btns) b.setAttribute('aria-pressed', String(Number(b.dataset.selT) === activeT));
    const entry = TABLE6[activeT];
    const zeroX = 276;
    const scaleGain = 20.5; // 1 pp = 20.5 px
    const demoStart = 416;
    const scaleDemo = 0.85;

    let html = `
      <text x="156" y="20" font-size="12.5" font-weight="700" fill="#2c535d">${language === 'zh' ? '相对随机选数的平均增益 (pp ↑)' : 'Mean gain over random (pp ↑)'}</text>
      <text x="${demoStart}" y="20" font-size="12.5" font-weight="700" fill="#2c535d">${language === 'zh' ? '达标所需示教数 (↓ 越少越好)' : 'Demos to hit 90% target (↓)'}</text>
      <line x1="${zeroX}" y1="34" x2="${zeroX}" y2="226" stroke="#8aa3a8" stroke-dasharray="4 3" stroke-width="1.4"/>
      <text x="${zeroX}" y="242" text-anchor="middle" font-size="11" fill="#60787e">${language === 'zh' ? '0 pp（随机基线）' : '0 pp (Random)'}</text>
    `;

    entry.rows.forEach((r, idx) => {
      const y = 46 + idx * 46;
      const label = language === 'zh' ? r.labelZh : r.labelEn;
      html += `<text x="148" y="${y + 18}" text-anchor="end" font-size="12.5" font-weight="${idx === 0 ? '700' : '600'}" fill="#24454e">${label}</text>`;

      const w = Math.abs(r.gain) * scaleGain;
      const bx = r.gain >= 0 ? zeroX : zeroX - w;
      html += `<rect x="${bx.toFixed(1)}" y="${y + 3}" width="${Math.max(2, w).toFixed(1)}" height="22" rx="4" fill="${r.color}" fill-opacity="${r.gain < 0 ? '0.82' : '0.92'}"/>`;
      const gx = r.gain >= 0 ? bx + w + 6 : bx - 6;
      const anchor = r.gain >= 0 ? 'start' : 'end';
      const sign = r.gain > 0 ? '+' : '';
      html += `<text x="${gx.toFixed(1)}" y="${y + 18}" text-anchor="${anchor}" font-size="12.5" font-weight="700" fill="${r.gain < 0 ? '#a94228' : '#1d463a'}">${sign}${r.gain.toFixed(1)} pp</text>`;

      // Demos bar on right
      const dw = r.demos * scaleDemo;
      html += `<rect x="${demoStart}" y="${y + 4}" width="${dw.toFixed(1)}" height="20" rx="4" fill="${r.color}" fill-opacity="0.24" stroke="${r.color}" stroke-width="1.4"/>`;
      html += `<text x="${(demoStart + dw + 7).toFixed(1)}" y="${y + 18}" font-size="12" font-weight="700" fill="#294850">${r.demos}</text>`;
    });

    // Random 134 demo dashed reference on right
    const randX = demoStart + 134 * scaleDemo;
    html += `<line x1="${randX.toFixed(1)}" y1="34" x2="${randX.toFixed(1)}" y2="226" stroke="#8aa3a8" stroke-dasharray="4 3" stroke-width="1.3"/>`;
    html += `<text x="${randX.toFixed(1)}" y="242" text-anchor="middle" font-size="11" fill="#60787e">${language === 'zh' ? '随机 134 条' : 'Random (134)'}</text>`;

    svg.innerHTML = html;
    cap.textContent = language === 'zh' ? entry.noteZh : entry.noteEn;
  };

  for (const b of btns) {
    b.addEventListener('click', () => {
      activeT = Number(b.dataset.selT);
      renderSelection();
    });
  }
  onLanguageChange(renderSelection);
  renderSelection();
}

// ============================================================================
// 8. Slide 8: Interactive Latency & VRAM Scaling Chart
// ============================================================================
const costDemo = document.querySelector<HTMLElement>('[data-cost-demo]');
if (costDemo) {
  const btns = [...costDemo.querySelectorAll<HTMLButtonElement>('[data-cost-policy]')];
  const svg = costDemo.querySelector<SVGSVGElement>('[data-cost-svg]')!;
  const cap = costDemo.querySelector<HTMLElement>('[data-cost-caption]')!;

  const COST_DATA = {
    pi05: {
      maxSec: 2.6,
      rows: [
        { nameEn: 'CoMP-UKF ★', nameZh: 'CoMP-UKF ★', sec: 1.85, mem: 10.8, color: '#1b8266', bold: true },
        { nameEn: 'CoMP-EKF', nameZh: 'CoMP-EKF', sec: 2.13, mem: 8.3, color: '#2b7bb4', bold: false },
        { nameEn: 'VFD', nameZh: 'VFD', sec: 1.80, mem: 10.5, color: '#698354', bold: false },
        { nameEn: 'BayesDiff', nameZh: 'BayesDiff', sec: 0.91, mem: 7.8, color: '#b86346', bold: false },
        { nameEn: 'DEUA (fastest)', nameZh: 'DEUA（最快基线）', sec: 0.50, mem: 7.7, color: '#7c8a91', bold: false },
      ],
      noteEn: 'Short action chunk (π₀.₅: H = 10, D = 70 → 141 sigma points): CoMP-UKF takes 1.85 s / 10.8 GB—matching VFD (1.80 s / 10.5 GB).',
      noteZh: '短动作块（π₀.₅：H = 10, D = 70 → 141 个 sigma 点）：CoMP-UKF 单次决策 1.85 s / 10.8 GB，与强基线 VFD（1.80 s / 10.5 GB）几乎持平。',
    },
    smolvla: {
      maxSec: 11.8,
      rows: [
        { nameEn: 'CoMP-UKF ★', nameZh: 'CoMP-UKF ★', sec: 3.38, mem: 4.6, color: '#1b8266', bold: true },
        { nameEn: 'CoMP-EKF', nameZh: 'CoMP-EKF', sec: 10.98, mem: 1.9, color: '#c05c3b', bold: false },
        { nameEn: 'VFD', nameZh: 'VFD', sec: 1.11, mem: 1.9, color: '#698354', bold: false },
        { nameEn: 'BayesDiff', nameZh: 'BayesDiff', sec: 0.98, mem: 1.4, color: '#b86346', bold: false },
        { nameEn: 'DEUA (fastest)', nameZh: 'DEUA（最快基线）', sec: 0.54, mem: 1.3, color: '#7c8a91', bold: false },
      ],
      noteEn: '5× larger chunk (SmolVLA: H = 50, D = 350 → 701 sigma points): batched CoMP-UKF (3.38 s) is 3.2× faster than 350-backward-pass CoMP-EKF (10.98 s).',
      noteZh: '5 倍大动作块（SmolVLA：H = 50, D = 350 → 701 个 sigma 点）：单批前向的 CoMP-UKF（3.38 s）比需 350 次反传的 CoMP-EKF（10.98 s）快 3.2 倍。',
    },
  };

  let policy: 'pi05' | 'smolvla' = 'pi05';
  const renderCost = () => {
    for (const b of btns) b.setAttribute('aria-pressed', String(b.dataset.costPolicy === policy));
    const d = COST_DATA[policy];
    const x0 = 128;
    const maxW = 290;
    let html = `
      <text x="${x0}" y="18" font-size="12" font-weight="700" fill="#2d535c">${language === 'zh' ? '单次决策耗时 (秒 ↓)' : 'Wall time per decision (s ↓)'}</text>
      <text x="546" y="18" text-anchor="end" font-size="12" font-weight="700" fill="#2d535c">${language === 'zh' ? '峰值显存' : 'Peak VRAM'}</text>
    `;
    d.rows.forEach((r, idx) => {
      const y = 34 + idx * 39;
      const w = (r.sec / d.maxSec) * maxW;
      const rName = language === 'zh' ? r.nameZh : r.nameEn;
      html += `<text x="${x0 - 10}" y="${y + 17}" text-anchor="end" font-size="12.5" font-weight="${r.bold ? '700' : '500'}" fill="#22444d">${rName}</text>`;
      html += `<rect x="${x0}" y="${y + 2}" width="${Math.max(4, w).toFixed(1)}" height="22" rx="4" fill="${r.color}" fill-opacity="${r.bold ? '0.95' : '0.78'}"/>`;
      html += `<text x="${(x0 + w + 8).toFixed(1)}" y="${y + 17}" font-size="12.5" font-weight="700" fill="#1e3e46">${r.sec.toFixed(2)} s</text>`;
      html += `<rect x="484" y="${y + 3}" width="62" height="20" rx="4" fill="#eef4f5" stroke="#cde0e2"/>`;
      html += `<text x="515" y="${y + 17}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#375963">${r.mem.toFixed(1)} GB</text>`;
    });
    svg.innerHTML = html;
    cap.textContent = language === 'zh' ? d.noteZh : d.noteEn;
  };

  for (const b of btns) {
    b.addEventListener('click', () => {
      policy = b.dataset.costPolicy === 'smolvla' ? 'smolvla' : 'pi05';
      renderCost();
    });
  }
  onLanguageChange(renderCost);
  renderCost();
}
