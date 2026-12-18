import { language, onLanguageChange, setLanguage } from './language.js';
import { COMP_LANGUAGE, COMP_SOLVER, type Mat2, type Vec2 } from './comp-data.js';

const requested = new URLSearchParams(location.search).get('lang');
if (requested === 'en' || requested === 'zh') setLanguage(requested);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isZh = () => language === 'zh';

function isSlideActive(el: Element | null): boolean {
  const slide = el?.closest<HTMLElement>('[data-slide]');
  return !slide || slide.classList.contains('is-active');
}

function sizeCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): { w: number; h: number } {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(0, rect.width);
  const h = Math.max(0, rect.height);
  if (!w || !h) return { w: 0, h: 0 };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const tw = Math.round(w * dpr);
  const th = Math.round(h * dpr);
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  stroke: string,
  fill: string | null,
  angle = 0,
  lineWidth = 1.25,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.25), Math.max(ry, 0.25), angle, 0, 2 * Math.PI);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  txt: string,
  x: number,
  y: number,
  color = '#708078',
  size = 11,
  align: CanvasTextAlign = 'left',
  weight = 500,
) {
  ctx.font = `${weight} ${size}px 'IBM Plex Sans', 'Noto Sans SC', sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(txt, x, y);
}

// Track all active canvas redraw hooks so slidechange/resize/lang keep everything crisp.
const resizeHooks: Array<() => void> = [];
const slideHooks: Array<() => void> = [];

// ============================================================================
// 1. Slide 03 — Epistemic Uncertainty Intuition Canvas (from CoMP project page)
//    Controlled variable: training support / familiarity slider (0..100).
//    Conceptual illustration of 24 posterior weight draws from one fixed x_0.
// ============================================================================
const intuitionRoot = document.querySelector<HTMLElement>('[data-comp-intuition]');
if (intuitionRoot) {
  const canvas = intuitionRoot.querySelector<HTMLCanvasElement>('[data-intuition-canvas]');
  const slider = intuitionRoot.querySelector<HTMLInputElement>('[data-support-slider]');
  const outLabel = intuitionRoot.querySelector<HTMLElement>('[data-support-label]');
  const toggleBtn = intuitionRoot.querySelector<HTMLButtonElement>('[data-intuition-toggle]');
  const ctx = canvas?.getContext('2d');

  if (canvas && slider && outLabel && toggleBtn && ctx) {
    const weights: Vec2[] = Array.from({ length: 24 }, (_, j) => {
      const r = 0.86 * Math.sqrt((j + 0.5) / 24);
      const ang = j * Math.PI * (3 - Math.sqrt(5));
      return [r * Math.cos(ang), r * Math.sin(ang)];
    });

    let support = Number(slider.value) / 100;
    let supportTarget = support;
    let paused = reducedMotion.matches;
    let time = 0;
    let lastFrame = 0;
    let rafId = 0;

    const geometry = (w: number, h: number, q: number, t: number, theta: Vec2 = [0, 0]) => {
      const cx = w * 0.12 + w * 0.72 * t;
      const cy = h * 0.54 - Math.sin(Math.PI * t) * h * 0.12;
      const rx = (10 + q * 16) * t;
      const ry = (13 + q * h * 0.24) * t;
      return { cx, cy, rx, ry, x: cx + rx * theta[0], y: cy + ry * theta[1] };
    };

    const updateLabels = () => {
      const q = supportTarget;
      if (isZh()) {
        outLabel.textContent = q < 0.34 ? '较熟悉（训练覆盖充分）' : q < 0.7 ? '部分陌生' : '高度陌生（覆盖稀缺）';
        toggleBtn.textContent = paused ? '▶ 播放' : '❚❚ 暂停';
      } else {
        outLabel.textContent = q < 0.34 ? 'Mostly familiar' : q < 0.7 ? 'Less familiar' : 'Weakly supported';
        toggleBtn.textContent = paused ? '▶ Play' : '❚❚ Pause';
      }
      toggleBtn.setAttribute('aria-pressed', String(paused));
    };

    const renderIntuition = () => {
      const { w, h } = sizeCanvas(canvas, ctx);
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const q = support;
      // When paused or reduced motion, display full completed fan cleanly.
      const phase = paused ? 0.80 : (time * 0.14 + 0.44) % 1;
      const at = Math.min(1, phase / 0.80);
      const fade = paused ? 1 : phase > 0.94 ? (1 - phase) / 0.06 : Math.min(1, phase / 0.06);

      // Light Anncatto palette: transitions smoothly from cool teal (#2e856e) to muted terracotta (#be6a43)
      const rgb =
        q < 0.55
          ? [46, 133, 110]
          : [
              Math.round(46 + (144 * (q - 0.55)) / 0.45),
              Math.round(133 - (27 * (q - 0.55)) / 0.45),
              Math.round(110 - (43 * (q - 0.55)) / 0.45),
            ];
      const rgba = (a: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;

      // Subtle light dot matrix background matching Anncatto white/cool-slate theme
      for (let x = 24; x < w - 10; x += 26) {
        for (let y = 24; y < h - 22; y += 26) {
          drawDot(ctx, x, y, 0.75, '#d3e1e1');
        }
      }

      // Dashed target terminal 2-sigma contour
      const end = geometry(w, h, q, 1);
      ctx.setLineDash([4, 4]);
      drawEllipse(ctx, end.cx, end.cy, end.rx, end.ry, rgba(0.42), null, 0, 1.2);
      ctx.setLineDash([]);

      // Advancing trajectories + moving contour
      ctx.save();
      ctx.globalAlpha = fade;
      weights.forEach((theta, j) => {
        ctx.beginPath();
        for (let k = 0; k <= 64; k++) {
          const p = geometry(w, h, q, (at * k) / 64, theta);
          if (!k) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = rgba(j % 4 === 0 ? 0.62 : 0.25);
        ctx.lineWidth = j % 4 === 0 ? 1.35 : 0.9;
        ctx.stroke();
      });

      const cur = geometry(w, h, q, at);
      drawEllipse(ctx, cur.cx, cur.cy, cur.rx, cur.ry, rgba(0.95), rgba(0.1), 0, 1.6);
      weights.forEach((theta, j) => {
        const p = geometry(w, h, q, at, theta);
        drawDot(ctx, p.x, p.y, j % 4 === 0 ? 2.5 : 1.75, rgba(j % 4 === 0 ? 0.95 : 0.65));
      });

      // MAP trajectory in crisp deep ink
      ctx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const p = geometry(w, h, q, (at * k) / 64);
        if (!k) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = '#1f3a42';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      drawDot(ctx, cur.cx, cur.cy, 3.3, '#1f3a42');
      ctx.restore();

      // Fixed initial noise origin + legible dark labels
      const start = geometry(w, h, q, 0);
      drawDot(ctx, start.x, start.y, 4.5, '#28645b');
      const small = w < 420 ? 10 : 11.5;
      drawText(
        ctx,
        isZh() ? '同一初始噪声 x₀' : 'One initial noise x₀',
        Math.max(58, start.x),
        h - 12,
        '#4c676e',
        small,
        'center',
        600,
      );
      drawText(
        ctx,
        isZh() ? '不同权重生成的动作轨迹' : 'Possible actions x_T',
        Math.min(w - 78, end.cx),
        h - 12,
        '#4c676e',
        small,
        'center',
        600,
      );
      drawText(
        ctx,
        isZh() ? '每条路径在 ODE 全程保持同一组后验权重抽样' : 'Each path keeps one fixed weight draw through ODE integration',
        w / 2,
        20,
        '#36555c',
        w < 440 ? 10 : 12,
        'center',
        600,
      );
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastFrame = 0;
    };

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden || !isSlideActive(intuitionRoot)) {
        lastFrame = 0;
        return;
      }
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, 0.08) : 0;
      lastFrame = now;
      if (!paused) time += dt;
      support += (supportTarget - support) * (paused ? 1 : Math.min(1, dt * 10));
      renderIntuition();
      if (!paused || Math.abs(support - supportTarget) > 0.002) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const syncLoop = () => {
      if (document.hidden || !isSlideActive(intuitionRoot)) {
        stopLoop();
        return;
      }
      renderIntuition();
      if (!paused && !rafId) {
        lastFrame = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    slider.addEventListener('input', () => {
      supportTarget = Number(slider.value) / 100;
      updateLabels();
      if (paused) {
        support = supportTarget;
        renderIntuition();
      } else if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    });

    toggleBtn.addEventListener('click', () => {
      paused = !paused;
      updateLabels();
      if (paused) {
        stopLoop();
        support = supportTarget;
        renderIntuition();
      } else {
        syncLoop();
      }
    });

    reducedMotion.addEventListener('change', (e) => {
      if (e.matches) {
        paused = true;
        stopLoop();
        support = supportTarget;
      }
      updateLabels();
      renderIntuition();
    });

    onLanguageChange(() => {
      updateLabels();
      renderIntuition();
    });

    resizeHooks.push(renderIntuition);
    slideHooks.push(syncLoop);
    updateLabels();
    syncLoop();
  }
}

// ============================================================================
// 2. Slide 05 — Measured 2D Variance Collapse Simulator (Paper Fig. 1 data)
//    Controlled variable: number of Euler integration steps T (10..400).
// ============================================================================
const collapseRoot = document.querySelector<HTMLElement>('[data-comp-collapse]');
if (collapseRoot) {
  const canvas = collapseRoot.querySelector<HTMLCanvasElement>('[data-collapse-canvas]');
  const slider = collapseRoot.querySelector<HTMLInputElement>('[data-steps-slider]');
  const stepOut = collapseRoot.querySelector<HTMLElement>('[data-steps-value]');
  const bdVarOut = collapseRoot.querySelector<HTMLElement>('[data-bd-var]');
  const bdRatioOut = collapseRoot.querySelector<HTMLElement>('[data-bd-ratio]');
  const ukfVarOut = collapseRoot.querySelector<HTMLElement>('[data-ukf-var]');
  const ukfRatioOut = collapseRoot.querySelector<HTMLElement>('[data-ukf-ratio]');
  const refVarOut = collapseRoot.querySelector<HTMLElement>('[data-ref-var]');
  const sweepBtn = collapseRoot.querySelector<HTMLButtonElement>('[data-collapse-sweep]');
  const ticks = [...collapseRoot.querySelectorAll<HTMLButtonElement>('[data-grid]')];
  const ctx = canvas?.getContext('2d');

  if (canvas && slider && stepOut && bdVarOut && bdRatioOut && ukfVarOut && ukfRatioOut && refVarOut && sweepBtn && ctx) {
    let pos = Number(slider.value) || 0; // 0..5 across [10, 25, 50, 100, 200, 400]
    let sweeping = false;
    let sweepRaf = 0;
    let sweepLast = 0;

    const mixNum = (a: number, b: number, f: number) => a + (b - a) * f;
    const mixVec = (a: Vec2, b: Vec2, f: number): Vec2 => [mixNum(a[0], b[0], f), mixNum(a[1], b[1], f)];
    const mixMat = (a: Mat2, b: Mat2, f: number): Mat2 => [
      [mixNum(a[0][0], b[0][0], f), mixNum(a[0][1], b[0][1], f)],
      [mixNum(a[1][0], b[1][0], f), mixNum(a[1][1], b[1][1], f)],
    ];

    const getState = () => {
      const grids = COMP_SOLVER.grids;
      const i = Math.min(Math.floor(pos), grids.length - 2);
      const a = grids[i];
      const b = grids[i + 1];
      const f = pos - i;
      const measured = Math.abs(pos - Math.round(pos)) < 1e-6;
      const exact = grids[Math.round(pos)];
      if (measured && exact) {
        return {
          steps: exact.steps,
          measured: true,
          cloud: exact.cloud,
          truth: exact.truth,
          bayesdiff: exact.bayesdiff,
          ukf: exact.ukf,
        };
      }
      return {
        steps: mixNum(a.steps, b.steps, f),
        measured: false,
        cloud: a.cloud.map((p, k) => mixVec(p, b.cloud[k], f)),
        truth: {
          mean: mixVec(a.truth.mean, b.truth.mean, f),
          cov: mixMat(a.truth.cov, b.truth.cov, f),
          trace: mixNum(a.truth.trace, b.truth.trace, f),
        },
        bayesdiff: {
          mean: a.bayesdiff.mean.map((p, k) => mixVec(p, b.bayesdiff.mean[k], f)),
          cov: a.bayesdiff.cov.map((m, k) => mixMat(m, b.bayesdiff.cov[k], f)),
          trace: mixNum(a.bayesdiff.trace, b.bayesdiff.trace, f),
        },
        ukf: {
          mean: a.ukf.mean.map((p, k) => mixVec(p, b.ukf.mean[k], f)),
          cov: a.ukf.cov.map((m, k) => mixMat(m, b.ukf.cov[k], f)),
          trace: mixNum(a.ukf.trace, b.ukf.trace, f),
        },
      };
    };

    const updateSweepButton = () => {
      if (isZh()) {
        sweepBtn.textContent = sweeping ? '❚❚ 停止演示' : '▶ 演示加密步数';
      } else {
        sweepBtn.textContent = sweeping ? '❚❚ Stop' : '▶ Sweep T';
      }
      sweepBtn.setAttribute('aria-pressed', String(sweeping));
    };

    const stopSweep = () => {
      sweeping = false;
      if (sweepRaf) {
        cancelAnimationFrame(sweepRaf);
        sweepRaf = 0;
      }
      sweepLast = 0;
      updateSweepButton();
    };

    const renderCollapse = () => {
      const state = getState();
      const [lo, hi] = COMP_SOLVER.bounds;
      const { w, h } = sizeCanvas(canvas, ctx);

      // Always update text readouts even before canvas resize
      const stepLabel = state.measured ? String(Math.round(state.steps)) : `≈ ${Math.round(state.steps)}`;
      stepOut.textContent = stepLabel;
      slider.setAttribute(
        'aria-valuetext',
        isZh()
          ? `${stepLabel} 步欧拉积分（${state.measured ? '实测值' : '插值过渡'}）`
          : `${stepLabel} Euler steps (${state.measured ? 'measured' : 'interpolated'})`,
      );
      const bdPct = (100 * state.bayesdiff.trace) / state.truth.trace;
      const ukfPct = (100 * state.ukf.trace) / state.truth.trace;
      bdVarOut.textContent = state.bayesdiff.trace.toFixed(5);
      ukfVarOut.textContent = state.ukf.trace.toFixed(5);
      refVarOut.textContent = state.truth.trace.toFixed(5);
      bdRatioOut.textContent = isZh() ? `仅为真值的 ${bdPct.toFixed(1)}%` : `${bdPct.toFixed(1)}% of reference`;
      ukfRatioOut.textContent = isZh() ? `还原真值的 ${ukfPct.toFixed(1)}%` : `${ukfPct.toFixed(1)}% of reference`;
      ticks.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(Math.abs(Number(btn.dataset.grid) - pos) < 1e-5));
      });

      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const gap = w < 520 ? 18 : 38;
      const pw = (w - gap) / 2;
      const scale = Math.min((pw - 18) / (hi[0] - lo[0]), (h - 24) / (hi[1] - lo[1]));
      const midX = (lo[0] + hi[0]) / 2;
      const midY = (lo[1] + hi[1]) / 2;

      // Subtle center dashed divider matching Anncatto paper-divided style
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(pw + gap / 2, 10);
      ctx.lineTo(pw + gap / 2, h - 10);
      ctx.strokeStyle = '#c8d9d9';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.setLineDash([]);

      for (let side = 0; side < 2; side++) {
        const m = side === 0 ? state.bayesdiff : state.ukf;
        const color = side === 0 ? '#be6a43' : '#2e856e';
        const offset = side * (pw + gap);
        const cx = offset + pw / 2;
        const cy = h / 2;
        const xy = (p: Vec2): Vec2 => [cx + (p[0] - midX) * scale, cy - (p[1] - midY) * scale];

        const contour = (mean: Vec2, cov: Mat2, stroke: string, fill: string | null, lw = 1.4) => {
          const a = cov[0][0];
          const d = cov[1][1];
          const b = (cov[0][1] + cov[1][0]) / 2;
          const r = Math.hypot(a - d, 2 * b);
          const p = xy(mean);
          const ang = -Math.atan2(2 * b, a - d) / 2;
          const rx = COMP_SOLVER.sigma * Math.sqrt(Math.max(0, (a + d + r) / 2)) * scale;
          const ry = COMP_SOLVER.sigma * Math.sqrt(Math.max(0, (a + d - r) / 2)) * scale;
          drawEllipse(ctx, p[0], p[1], rx, ry, stroke, fill, ang, lw);
        };

        // Dot grid
        for (let x = offset + 14; x < offset + pw - 6; x += 26) {
          for (let y = 16; y < h - 8; y += 26) {
            drawDot(ctx, x, y, 0.65, '#dce5df');
          }
        }

        // Measured posterior cloud (M = 4000 draws subsample)
        state.cloud.forEach((p) => {
          const pt = xy(p);
          drawDot(ctx, pt[0], pt[1], w < 520 ? 0.9 : 1.15, '#6479722d');
        });

        // Intermediate 2-sigma contours (indices 1..7 -> j = 10..70)
        for (let idx = 1; idx < m.cov.length - 1; idx++) {
          const meanIdx = idx * 5; // 41 points -> every 5 corresponds to j = 10*idx
          if (m.mean[meanIdx]) {
            contour(m.mean[meanIdx], m.cov[idx], `${color}4a`, `${color}08`, 1.0);
          }
        }

        // Mean trajectory
        ctx.beginPath();
        m.mean.forEach((p, j) => {
          const q = xy(p);
          if (j === 0) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Dashed ground-truth 2-sigma reference ellipse
        ctx.setLineDash([4, 4]);
        contour(state.truth.mean, state.truth.cov, '#5f746d', null, 1.5);
        ctx.setLineDash([]);

        // Final estimated 2-sigma contour
        const endMean = m.mean[m.mean.length - 1];
        const endCov = m.cov[m.cov.length - 1];
        contour(endMean, endCov, color, `${color}1a`, 2.0);
        const endPt = xy(endMean);
        drawDot(ctx, endPt[0], endPt[1], 3.0, color);

        // Initial noise marker
        const startPt = xy(m.mean[0]);
        drawDot(ctx, startPt[0], startPt[1], 3.4, '#4c6359');
        drawText(
          ctx,
          isZh() ? '初始噪声 x₀' : 'Initial noise x₀',
          startPt[0] + 8,
          startPt[1] + 4,
          '#5e716a',
          w < 520 ? 9.5 : 10.5,
          'left',
        );
      }
    };

    const stepSweep = (now: number) => {
      sweepRaf = 0;
      if (!sweeping || document.hidden || !isSlideActive(collapseRoot)) {
        stopSweep();
        return;
      }
      const dt = sweepLast ? Math.min((now - sweepLast) / 1000, 0.08) : 0;
      sweepLast = now;
      pos = Math.min(5, pos + dt * 1.05);
      slider.value = String(pos);
      renderCollapse();
      if (pos >= 5) {
        pos = 5;
        slider.value = '5';
        renderCollapse();
        stopSweep();
      } else {
        sweepRaf = requestAnimationFrame(stepSweep);
      }
    };

    slider.addEventListener('input', () => {
      stopSweep();
      pos = Number(slider.value);
      renderCollapse();
    });

    ticks.forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSweep();
        pos = Number(btn.dataset.grid);
        slider.value = String(pos);
        renderCollapse();
      });
    });

    sweepBtn.addEventListener('click', () => {
      if (sweeping) {
        stopSweep();
        return;
      }
      if (reducedMotion.matches) {
        // Jump cleanly across measured endpoints under reduced motion
        pos = pos >= 4.9 ? 0 : 5;
        slider.value = String(pos);
        renderCollapse();
        return;
      }
      if (pos >= 4.95) {
        pos = 0;
        slider.value = '0';
      }
      sweeping = true;
      sweepLast = 0;
      updateSweepButton();
      sweepRaf = requestAnimationFrame(stepSweep);
    });

    onLanguageChange(() => {
      updateSweepButton();
      renderCollapse();
    });

    resizeHooks.push(renderCollapse);
    slideHooks.push(() => {
      if (!isSlideActive(collapseRoot)) stopSweep();
      else renderCollapse();
    });
    updateSweepButton();
    renderCollapse();
  }
}

// ============================================================================
// 3. Slide 07 — Interactive 4-Step "How CoMP Works" Selector
//    Controlled variable: step index 0..3 (Fit -> Initialize -> Propagate -> Final).
// ============================================================================
const methodRoot = document.querySelector<HTMLElement>('[data-comp-method]');
if (methodRoot) {
  const buttons = [...methodRoot.querySelectorAll<HTMLButtonElement>('[data-method-step]')];
  const panels = [...methodRoot.querySelectorAll<HTMLElement>('[data-method-detail]')];

  const selectStep = (idx: number) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.methodStep) === idx)));
    panels.forEach((p) => {
      p.hidden = Number(p.dataset.methodDetail) !== idx;
    });
  };

  buttons.forEach((b) => {
    b.addEventListener('click', () => selectStep(Number(b.dataset.methodStep)));
  });
  selectStep(2); // Default: Step 3 (Propagate — C_{i+1} = A_i C_i + B_i \Sigma_\theta)
}

// ============================================================================
// 4. Slide 09 — Interactive Nonlinear Transport Visualizer (CoMP-EKF vs. CoMP-UKF)
//    Controlled variables: focus mode (both/ekf/ukf) and flow curvature (0..1).
//    Exact 2D unscented transform (2D+1 = 5 sigma points) vs. 1st-order tangent EKF.
// ============================================================================
const ukfRoot = document.querySelector<HTMLElement>('[data-comp-ukf-demo]');
if (ukfRoot) {
  const canvas = ukfRoot.querySelector<HTMLCanvasElement>('[data-ukf-canvas]');
  const curveSlider = ukfRoot.querySelector<HTMLInputElement>('[data-curve-slider]');
  const curveLabel = ukfRoot.querySelector<HTMLElement>('[data-curve-label]');
  const modeBtns = [...ukfRoot.querySelectorAll<HTMLButtonElement>('[data-ukf-mode]')];
  const modePanels = [...ukfRoot.querySelectorAll<HTMLElement>('[data-mode-panel]')];
  const ctx = canvas?.getContext('2d');

  if (canvas && curveSlider && curveLabel && ctx) {
    let mode: 'both' | 'ekf' | 'ukf' = 'both';
    let kappa = Number(curveSlider.value) / 100;

    // Input belief at step i: m_i = (0, 0), P_i = [[0.34, 0.10], [0.10, 0.16]]
    const P0: Mat2 = [
      [0.34, 0.10],
      [0.10, 0.16],
    ];
    // Lower Cholesky L of P0: L00 = sqrt(0.34), L10 = 0.10/L00, L11 = sqrt(0.16 - L10^2)
    const L00 = Math.sqrt(P0[0][0]);
    const L10 = P0[1][0] / L00;
    const L11 = Math.sqrt(P0[1][1] - L10 * L10);

    // Deterministic Gaussian cloud from N(0, P0) via Box-Muller on Halton-like sequence
    const sampleCloud: Vec2[] = Array.from({ length: 220 }, (_, i) => {
      const u1 = ((i + 0.5) / 220) * 0.992 + 0.004;
      const u2 = ((i * 0.61803398875) % 1);
      const r = Math.sqrt(-2 * Math.log(u1));
      const z0 = r * Math.cos(2 * Math.PI * u2);
      const z1 = r * Math.sin(2 * Math.PI * u2);
      return [L00 * z0, L10 * z0 + L11 * z1];
    });

    // Smooth curved 1-step Euler map h_k(x); quadratic terms vanish in J^x at m_i = (0, 0)
    const mapH = (x: Vec2, k: number): Vec2 => [
      2.35 + 0.88 * x[0] + 0.22 * x[1] - 0.52 * k * x[1] * x[1],
      0.06 + 0.16 * x[0] + 0.84 * x[1] + 0.78 * k * x[0] * x[0],
    ];

    // Exact tangent Jacobian at m_i = (0, 0)
    const Aekf: Mat2 = [
      [0.88, 0.22],
      [0.16, 0.84],
    ];
    const mul2 = (X: Mat2, Y: Mat2): Mat2 => [
      [X[0][0] * Y[0][0] + X[0][1] * Y[1][0], X[0][0] * Y[0][1] + X[0][1] * Y[1][1]],
      [X[1][0] * Y[0][0] + X[1][1] * Y[1][0], X[1][0] * Y[0][1] + X[1][1] * Y[1][1]],
    ];
    const trans2 = (X: Mat2): Mat2 => [
      [X[0][0], X[1][0]],
      [X[0][1], X[1][1]],
    ];
    const Pekf: Mat2 = mul2(mul2(Aekf, P0), trans2(Aekf));

    // 2D+1 = 5 deterministic sigma points (standard UKF scaling gamma = sqrt(D + lambda), lambda = 0.5)
    const D = 2;
    const lam = 0.5;
    const scaleS = Math.sqrt(D + lam);
    const sigmas: Vec2[] = [
      [0, 0],
      [scaleS * L00, scaleS * L10],
      [-scaleS * L00, -scaleS * L10],
      [0, scaleS * L11],
      [0, -scaleS * L11],
    ];
    const wm = [lam / (D + lam), 0.5 / (D + lam), 0.5 / (D + lam), 0.5 / (D + lam), 0.5 / (D + lam)];
    const wc = [...wm];

    const updateCurveLabel = () => {
      if (isZh()) {
        curveLabel.textContent = kappa < 0.2 ? '近似线性' : kappa < 0.65 ? '中等弯曲' : '强非线性（深层 VLA）';
      } else {
        curveLabel.textContent = kappa < 0.2 ? 'Nearly linear' : kappa < 0.65 ? 'Moderate curvature' : 'Strong nonlinearity (deep VLA)';
      }
    };

    const renderUkf = () => {
      const { w, h } = sizeCanvas(canvas, ctx);
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      // World coordinate window: x in [-1.55, 4.15], y in [-1.35, 1.85]
      const xMin = -1.55;
      const xMax = 4.15;
      const yMin = -1.35;
      const yMax = 1.85;
      const sc = Math.min((w - 28) / (xMax - xMin), (h - 32) / (yMax - yMin));
      const ox = (w - (xMax - xMin) * sc) / 2 - xMin * sc;
      const oy = (h + (yMax + yMin) * sc) / 2;
      const xy = (p: Vec2): Vec2 => [ox + p[0] * sc, oy - p[1] * sc];

      const covEllipse = (mean: Vec2, cov: Mat2, stroke: string, fill: string | null, lw = 1.8, dash: number[] = []) => {
        const a = cov[0][0];
        const d = cov[1][1];
        const b = (cov[0][1] + cov[1][0]) / 2;
        const r = Math.hypot(a - d, 2 * b);
        const p = xy(mean);
        const ang = -Math.atan2(2 * b, a - d) / 2;
        const rx = 2 * Math.sqrt(Math.max(0, (a + d + r) / 2)) * sc;
        const ry = 2 * Math.sqrt(Math.max(0, (a + d - r) / 2)) * sc;
        ctx.setLineDash(dash);
        drawEllipse(ctx, p[0], p[1], rx, ry, stroke, fill, ang, lw);
        ctx.setLineDash([]);
      };

      // Subtle background dot grid
      for (let gx = 18; gx < w - 10; gx += 26) {
        for (let gy = 18; gy < h - 10; gy += 26) {
          drawDot(ctx, gx, gy, 0.65, '#dce5df');
        }
      }

      // Compute UKF propagated sigma points, mean and covariance
      const ySig = sigmas.map((s) => mapH(s, kappa));
      const yBar: Vec2 = [0, 0];
      ySig.forEach((y, j) => {
        yBar[0] += wm[j] * y[0];
        yBar[1] += wm[j] * y[1];
      });
      const Syy: Mat2 = [
        [0, 0],
        [0, 0],
      ];
      ySig.forEach((y, j) => {
        const dx = y[0] - yBar[0];
        const dy = y[1] - yBar[1];
        Syy[0][0] += wc[j] * dx * dx;
        Syy[0][1] += wc[j] * dx * dy;
        Syy[1][0] += wc[j] * dy * dx;
        Syy[1][1] += wc[j] * dy * dy;
      });
      const mEkf = mapH([0, 0], kappa);

      // Left side: Input state belief (m_i, P_i)
      covEllipse([0, 0], P0, '#5a726a', '#5a726a12', 1.6);
      const originPt = xy([0, 0]);
      drawDot(ctx, originPt[0], originPt[1], 3.5, '#17312f');

      // Right side: True nonlinear transformed cloud (exact h_k on 220 samples)
      sampleCloud.forEach((p) => {
        const tp = xy(mapH(p, kappa));
        drawDot(ctx, tp[0], tp[1], 1.5, '#596e6836');
      });

      // Connecting curved flow arrows from left to right
      const showUkf = mode === 'both' || mode === 'ukf';
      const showEkf = mode === 'both' || mode === 'ekf';

      if (showUkf) {
        sigmas.forEach((s, j) => {
          const p0 = xy(s);
          const p1 = xy(ySig[j]);
          const ctrlX = (p0[0] + p1[0]) / 2;
          const ctrlY = (p0[1] + p1[1]) / 2 - (10 + kappa * 26) * (j === 0 ? 0.5 : 1);
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.quadraticCurveTo(ctrlX, ctrlY, p1[0], p1[1]);
          ctx.strokeStyle = j === 0 ? '#2e856e66' : '#2e856e48';
          ctx.lineWidth = j === 0 ? 1.5 : 1.15;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      } else {
        const p0 = xy([0, 0]);
        const p1 = xy(mEkf);
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.strokeStyle = '#237ab288';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // EKF local-linearized ellipse
      if (showEkf) {
        covEllipse(
          mEkf,
          Pekf,
          mode === 'ekf' ? '#237ab2' : '#237ab2cc',
          mode === 'ekf' ? '#237ab21c' : '#237ab20f',
          mode === 'ekf' ? 2.2 : 1.7,
          [6, 4],
        );
        const pt = xy(mEkf);
        drawDot(ctx, pt[0], pt[1], 3.3, '#237ab2');
      }

      // UKF unscented ellipse + 5 deterministic sigma points
      if (showUkf) {
        covEllipse(
          yBar,
          Syy,
          '#2e856e',
          mode === 'ukf' ? '#2e856e1e' : '#2e856e12',
          mode === 'ukf' ? 2.4 : 2.0,
        );
        sigmas.forEach((s, j) => {
          const p0 = xy(s);
          const p1 = xy(ySig[j]);
          drawDot(ctx, p0[0], p0[1], j === 0 ? 3.8 : 3.2, '#2e856e');
          drawDot(ctx, p1[0], p1[1], j === 0 ? 3.8 : 3.4, '#2e856e');
        });
      }

      // Crisp clean captions inside the stage
      const fs = w < 520 ? 10 : 11.5;
      drawText(
        ctx,
        isZh() ? '第 i 步状态分布 (mᵢ, Pᵢ)' : 'Step i belief (mᵢ, Pᵢ)',
        xy([0, -1.02])[0],
        h - 12,
        '#4c625b',
        fs,
        'center',
        600,
      );
      drawText(
        ctx,
        isZh() ? '穿过非线性欧拉步 hᵢ(x)' : 'Nonlinear Euler map hᵢ(x)',
        xy([1.18, 1.55])[0],
        20,
        '#5d726b',
        fs,
        'center',
        600,
      );
      drawText(
        ctx,
        isZh() ? '传播后分布（灰点 = 真实变换）' : 'Transported spread (dots = true map)',
        xy([2.55, -1.02])[0],
        h - 12,
        '#4c625b',
        fs,
        'center',
        600,
      );
      if (showEkf) {
        const lbl = xy([mEkf[0] + 0.92, mEkf[1] - 0.72]);
        drawText(ctx, isZh() ? 'EKF 切线近似' : 'EKF tangent', Math.min(w - 14, lbl[0]), lbl[1], '#237ab2', fs, 'right', 600);
      }
      if (showUkf) {
        const lbl = xy([yBar[0] + 0.1, yBar[1] + 1.08]);
        drawText(ctx, isZh() ? 'UKF 无迹传播 (2D+1 点)' : 'UKF unscented (2D+1 pts)', lbl[0], Math.max(36, lbl[1]), '#28645b', fs, 'center', 600);
      }
    };

    const syncMode = () => {
      modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ukfMode === mode)));
      modePanels.forEach((p) => {
        p.dataset.active = mode === 'both' ? 'neutral' : String(p.dataset.modePanel === mode);
      });
      renderUkf();
    };

    modeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const c = b.dataset.ukfMode;
        mode = c === 'ekf' || c === 'ukf' ? c : 'both';
        syncMode();
      });
    });

    curveSlider.addEventListener('input', () => {
      kappa = Number(curveSlider.value) / 100;
      updateCurveLabel();
      renderUkf();
    });

    onLanguageChange(() => {
      updateCurveLabel();
      renderUkf();
    });

    resizeHooks.push(renderUkf);
    slideHooks.push(() => {
      if (isSlideActive(ukfRoot)) renderUkf();
    });
    updateCurveLabel();
    syncMode();
  }
}

// ============================================================================
// 5. Slide 10 — Interactive Language-Ambiguity Response (Paper §4.2 RoboLab data)
//    Controlled variables: RoboLab task & wording specificity (Specific/Default/Vague).
// ============================================================================
const langRoot = document.querySelector<HTMLElement>('[data-comp-language]');
if (langRoot) {
  const select = langRoot.querySelector<HTMLSelectElement>('[data-lang-task]');
  const wordingBtns = [...langRoot.querySelectorAll<HTMLButtonElement>('[data-lang-wording]')];
  const quoteEl = langRoot.querySelector<HTMLElement>('[data-lang-instruction]');
  const plainSvg = langRoot.querySelector<SVGSVGElement>('[data-plain-spark]');
  const augSvg = langRoot.querySelector<SVGSVGElement>('[data-aug-spark]');
  const trendEl = langRoot.querySelector<HTMLElement>('[data-lang-trend]');

  if (select && quoteEl && plainSvg && augSvg && trendEl) {
    let taskIdx = 0;
    let wordingIdx = 2; // Start on Vague so the contrast between Plain (flat) and Augmented (high) is immediately visible!

    const rebuildOptions = () => {
      const prev = taskIdx;
      select.replaceChildren();
      COMP_LANGUAGE.forEach((t, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = isZh() ? `${t.labelZh} (${t.labelEn})` : t.labelEn;
        select.append(opt);
      });
      select.value = String(prev);
    };

    const drawSpark = (svg: SVGSVGElement, vals: [number, number, number], color: string) => {
      const xs = [26, 270, 514];
      const ys = vals.map((v) => 48 - v * 38);
      const labels = isZh() ? ['具体', '默认', '模糊'] : ['Specific', 'Default', 'Vague'];
      svg.innerHTML =
        `<path d="M16 48 H524" stroke="#dce5df" stroke-width="1.1" fill="none"/>` +
        `<path d="M16 10 H524" stroke="#eef3ef" stroke-width="1" stroke-dasharray="3 4" fill="none"/>` +
        `<path d="M${xs.map((x, i) => `${x},${ys[i].toFixed(1)}`).join(' L')}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        xs
          .map(
            (x, i) =>
              `<circle cx="${x}" cy="${ys[i].toFixed(1)}" r="${i === wordingIdx ? 5.2 : 3}" fill="${color}" stroke="#fff" stroke-width="1.3"/>` +
              `<text x="${x}" y="66" text-anchor="${i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}" fill="${i === wordingIdx ? color : '#7a8c83'}" font-size="12.5" font-weight="${i === wordingIdx ? 700 : 500}">${labels[i]}</text>`,
          )
          .join('');
    };

    const renderLang = () => {
      const task = COMP_LANGUAGE[taskIdx] || COMP_LANGUAGE[0];
      quoteEl.textContent = `“${task.instructions[wordingIdx]}”`;
      drawSpark(plainSvg, task.plain, '#7f939a');
      drawSpark(augSvg, task.augmented, '#2e856e');

      const drop = task.success[0] - task.success[2];
      if (isZh()) {
        trendEl.textContent =
          drop > 15
            ? '指令变模糊后任务成功率显著下降：仅用 φ 的原末层几乎不变，拼接 c(o) 的增强末层明显上升。'
            : '固定图像与本体状态，仅改变指令表述：拼接 c(o) 的增强末层比仅用 φ 的原末层响应更清晰。';
      } else {
        trendEl.textContent =
          drop > 15
            ? 'As wording becomes vague, success drops sharply: the plain head (φ only) stays nearly flat while the augmented head rises clearly.'
            : 'With images and proprioception fixed, the augmented head [φ, c(o)] responds far more clearly to vague wording than the plain head.';
      }

      wordingBtns.forEach((b) => {
        b.setAttribute('aria-pressed', String(Number(b.dataset.langWording) === wordingIdx));
      });
    };

    select.addEventListener('change', () => {
      taskIdx = Number(select.value);
      renderLang();
    });

    wordingBtns.forEach((b) => {
      b.addEventListener('click', () => {
        wordingIdx = Number(b.dataset.langWording);
        renderLang();
      });
    });

    onLanguageChange(() => {
      rebuildOptions();
      renderLang();
    });

    rebuildOptions();
    renderLang();
  }
}

// ============================================================================
// Global lifecycle hooks: slide changes, resizes, visibility changes
// ============================================================================
const onSlideOrVis = () => {
  requestAnimationFrame(() => {
    slideHooks.forEach((fn) => fn());
  });
};

window.addEventListener('slidechange', onSlideOrVis);
document.addEventListener('visibilitychange', onSlideOrVis);

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    resizeHooks.forEach((fn) => fn());
  }, 60);
});

const deck = document.querySelector<HTMLElement>('[data-deck]');
if (deck && typeof ResizeObserver !== 'undefined') {
  const ro = new ResizeObserver(() => {
    resizeHooks.forEach((fn) => fn());
  });
  ro.observe(deck);
}
