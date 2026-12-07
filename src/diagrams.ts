import { localizeSVG, type Language } from "./i18n.js";
import { C, FONT } from "./theme.js";
export { C } from "./theme.js";
import {
  gaussian,
  gaussianKL,
  entropy,
  crossEntropy,
  discreteKL,
  losses,
} from "./math.js";
import { informationDiagram, temporalDiagram, trainingDiagram } from "./teaching.js";

export const SIZE = { width: 800, height: 360 };
export const PLOT = {
  left: 64,
  right: 752,
  top: 88,
  bottom: 296,
  width: 688,
  height: 208,
};
export type Mode = "train" | "infer";
export type LossMode = "single" | "bimodal";
export type DiagramId =
  | "information"
  | "entropy"
  | "l1"
  | "gaussian"
  | "network"
  | "temporal"
  | "training"
  | "ablationArm"
  | "ablationKl"
  | "ablationStd";
export type State = {
  mode?: Mode;
  lossMode?: LossMode;
  mu?: number;
  sigma?: number;
  r0?: number;
  r1?: number;
  prediction?: number;
  probability?: number;
  coefficient?: number;
  ablationStep?: "all" | "20k" | "50k" | "100k";
  ablationWindow?: "full" | "early";
  ablationFocus?: "all" | "drift" | "fixed" | "freebits";
};
export const defaults: Record<DiagramId, State> = {
  information: { probability: 0.25 },
  entropy: { r0: 1 / 3, r1: 0.5 },
  l1: { lossMode: "single", prediction: 1 },
  gaussian: { mu: 0, sigma: 0.7 },
  network: { mode: "train" },
  temporal: { coefficient: 0.01 },
  training: {},
  ablationArm: { ablationStep: "all" },
  ablationKl: { ablationWindow: "full" },
  ablationStd: { ablationFocus: "all" },
};
const text = (
  x: number,
  y: number,
  value: string | number,
  color = C.ink,
  size = 17,
  anchor = "start",
) =>
  `<text x="${x}" y="${y}" fill="${color === C.accent || color === C.target ? C.ink : color}" font-size="${size}" text-anchor="${anchor}">${value}</text>`;
const line = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = C.grid,
  width = 1,
  dash = "",
) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
const path = (d: string, color = C.accent, width = 3, dash = "", gpu = false) =>
  `<path ${gpu ? 'data-gpu-ink=""' : ""} d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
const svg = (
  id: string,
  title: string,
  description: string,
  body: string,
  height = SIZE.height,
  width = SIZE.width,
) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-title ${id}-desc" style="font-family:${FONT}"><title id="${id}-title">${title}</title><desc id="${id}-desc">${description}</desc><rect width="${width}" height="${height}" fill="white"/>${body}</svg>`;
const X = (value: number, lo: number, hi: number) =>
  PLOT.left + ((value - lo) / (hi - lo)) * PLOT.width;
const Y = (value: number, max: number) =>
  PLOT.bottom - (value / max) * PLOT.height;
function axes(max: number, ticks: number[], label: string) {
  let body = text(PLOT.left, 68, label, C.muted, 16);
  for (const v of ticks)
    body +=
      line(PLOT.left, Y(v, max), PLOT.right, Y(v, max)) +
      text(PLOT.left - 12, Y(v, max) + 6, v, C.muted, 16, "end");
  return body;
}
function curve(fn: (x: number) => number, lo: number, hi: number, max: number) {
  return Array.from({ length: 689 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / 688;
    return `${i ? "L" : "M"}${X(x, lo, hi).toFixed(3)},${Y(fn(x), max).toFixed(3)}`;
  }).join(" ");
}
function legend(x: number, label: string, color: string, dashed = false) {
  return (
    line(x, 24, x + 38, 24, color, 3, dashed ? "8 5" : "") +
    text(x + 48, 30, label, color, 18)
  );
}
export function gaussianDiagram(mu = 0, sigma = 1) {
  let body =
    legend(64, "先验 p", C.accent) +
    legend(424, "后验 q", C.target, true) +
    axes(1, [0, 0.5, 1], "概率密度");
  for (const x of [-4, -2, 0, 2, 4])
    body += text(X(x, -5, 5), 324, x, C.muted, 16, "middle");
  body += text(752, 349, "潜变量 z", C.muted, 16, "end");
  body += path(
    curve((x) => gaussian(x, mu, sigma), -5, 5, 1),
    C.accent,
    3,
    "",
    true,
  );
  body += path(
    curve((x) => gaussian(x, 1.4, 0.7), -5, 5, 1),
    C.target,
    3,
    "8 5",
    true,
  );
  body += line(
    X(mu, -5, 5),
    296,
    X(mu, -5, 5),
    Y(gaussian(mu, mu, sigma), 1),
    C.accent,
    1.5,
    "3 5",
  );
  body += `<circle cx="${X(mu, -5, 5)}" cy="${Y(gaussian(mu, mu, sigma), 1)}" r="7" fill="${C.accent}" stroke="white" stroke-width="2"/>`;
  return svg(
    "gaussian",
    "KL 衡量后验与先验的失配",
    "蓝色实线和圆点表示可调先验；绿色虚线表示固定后验。两者均值和标准差都相同时 KL 为零。",
    body,
  );
}
export function entropyDiagram(r0 = 0.25, r1 = 0.5) {
  const p = [0.15, 0.7, 0.15],
    r = [r0, (1 - r0) * r1, (1 - r0) * (1 - r1)];
  let body =
    `<rect x="64" y="14" width="24" height="18" fill="#eff9f4" stroke="${C.target}" stroke-width="2"/>` + text(102, 30, "目标分布 P", C.ink, 18) +
    `<rect x="424" y="14" width="24" height="18" fill="${C.accent}"/>` + text(462, 30, "预测分布 R", C.ink, 18) +
    axes(1, [0, 0.5, 1], "类别概率");
  for (let i = 0; i < 3; i++) {
    const x = PLOT.left + (PLOT.width * (i + 0.5)) / 3;
    for (const [j, values] of [p, r].entries()) {
      const left = x + (j ? 10 : -46),
        value = values[i],
        color = j ? C.accent : C.target;
      body += `<rect x="${left}" y="${Y(value, 1)}" width="36" height="${value * PLOT.height}" fill="${j ? C.accent : "#eff9f4"}" stroke="${color}" stroke-width="2"/>`;
      body += text(
        left + 18,
        Y(value, 1) - 10,
        value.toFixed(2),
        color,
        16,
        "middle",
      );
    }
    body += text(x, 324, ["负向", "停止", "正向"][i], C.ink, 18, "middle");
  }
  return svg(
    "entropy",
    "交叉熵等于目标熵加预测失配",
    "每类左侧绿色空心柱为目标，右侧蓝色实心柱为预测。匹配目标后 KL 为零，交叉熵仍等于非零的目标熵。",
    body,
  );
}
export function l1Diagram(mode: LossMode = "single", prediction = 1) {
  const targets = mode === "single" ? [0] : [-1, 1];
  const current = losses(prediction, targets).l1;
  let body = legend(64, "L1 损失", C.accent) + legend(424, "示范值", C.target, true);
  body += axes(2, [0, 0.5, 1, 1.5, 2], "绝对误差");
  for (const value of [-2, -1, 0, 1, 2])
    body += text(X(value, -2, 2), 324, value, C.muted, 16, "middle");
  for (const target of targets)
    body += line(X(target, -2, 2), PLOT.top, X(target, -2, 2), PLOT.bottom, C.target, 2, "5 5");
  body += path(curve((x) => losses(x, targets).l1, -2, 2, 2), C.accent, 3, "", true);
  body += line(X(prediction, -2, 2), Y(current, 2), X(prediction, -2, 2), PLOT.bottom, C.muted, 1, "3 5");
  body += `<circle cx="${X(prediction, -2, 2)}" cy="${Y(current, 2)}" r="6" fill="${C.accent}" stroke="white" stroke-width="2"/>`;
  if (mode === "single") {
    body += `<defs><marker id="l1-direction" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${C.target}"/></marker></defs>`;
    for (const sign of [-1, 1]) {
      body += `<path d="M${X(sign*1.3,-2,2)},${Y(1.3,2)-24} L${X(sign*0.6,-2,2)},${Y(0.6,2)-24}" fill="none" stroke="${C.target}" stroke-width="2.5" marker-end="url(#l1-direction)"/>`;
      body += text(X(sign*1.05,-2,2), Y(1.05,2)-52, sign < 0 ? "预测增大" : "预测减小", C.ink, 17, "middle");
    }
  }
  body += text(752, 349, "动作预测值", C.muted, 16, "end");
  return svg("l1", "L1：预测与示范的距离", `蓝色曲线为 L1，绿色虚线标出示范值。当前预测 ${prediction.toFixed(2)}，损失 ${current.toFixed(2)}。`, body);
}
export function networkDiagram(_mode: Mode = "train") {
  const colors = { blue: C.accent, green: C.target };
  let body = `<defs>${Object.entries(colors).map(([name, color]) => `<marker id="network-arrow-${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${color}"/></marker>`).join("")}</defs>`;
  const node = (x: number, y: number, width: number, label: string, color = C.grid) =>
    `<rect x="${x}" y="${y}" width="${width}" height="40" rx="4" fill="white" stroke="${color}" stroke-width="1.5"/>` + text(x+width/2, y+26, label, C.ink, 16, "middle");
  const arrow = (d: string, color: keyof typeof colors = "blue", dashed = false) =>
    `<path d="${d}" fill="none" stroke="${colors[color]}" stroke-width="1.8" ${dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#network-arrow-${color})"/>`;
  body += text(24,26,"TRAIN · image and demonstration",C.ink,18);
  body += node(24,52,132,"Image + demo") + node(196,52,160,"Posterior q",C.target) + node(396,52,88,"z ∼ q",C.target) + node(524,52,116,"ACT(I, z)") + node(680,52,96,"Actions");
  body += arrow("M156 72H196","green") + arrow("M356 72H396","green") + arrow("M484 72H524","green") + arrow("M640 72H680","green");
  body += node(24,130,132,"Image") + node(196,130,160,"Prior p",C.accent) + node(396,130,88,"KL(q ‖ p)");
  body += arrow("M156 150H196") + arrow("M356 150H396","blue",true);
  body += arrow("M276 92V110H440V130","green",true);
  body += text(524,147,"Match p to q",C.ink,16) + text(524,169,"for the same image",C.muted,15);
  body += line(24,198,776,198);
  body += text(24,232,"ROLLOUT · image only",C.ink,18);
  body += node(24,258,132,"Image") + node(196,258,160,"Prior p",C.accent) + node(396,258,88,"z ∼ p",C.accent) + node(524,258,116,"ACT(I, z)") + node(680,258,96,"Actions");
  body += arrow("M156 278H196") + arrow("M356 278H396") + arrow("M484 278H524") + arrow("M640 278H680");
  body += text(440,324,"or use the prior mean",C.muted,15,"middle");
  return svg("network", "Posterior in training, prior in rollout", "Top: image and demonstration produce posterior q; z sampled from q enters ACT with image features. KL matches the image-conditioned prior p to q. Bottom: only the image is available, so z comes from p. Both paths feed image features directly to ACT, represented by I in ACT(I,z).", body, 340);
}
const ABLATION_STEPS = [0, 1, 5, 10, 25, 50, 100, 200, 500, 1000, 1500, 2500];
const ABLATION_KL = {
  cond1: [10.22499, 7.8913, 3.16608, 1.59408, 0.50868, 0.19851, 0.07856, 0.03885, 0.01818, 0.01099, 0.00838, 0.00681],
  std1: [9.68789, 7.93367, 3.7183, 1.66549, 0.55617, 0.20053, 0.08288, 0.04479, 0.0285, 0.01003, 0.01154, 0.00786],
  std005: [9.68789, 9.58834, 7.8422, 3.80862, 1.22552, 0.28893, 0.10156, 0.04933, 0.0305, 0.01197, 0.01596, 0.01893],
  fb: [9.64981, 8.88302, 6.20994, 3.02264, 1.43907, 0.48035, 0.2733, 0.24915, 3.79318, 11.55206, 12.11544, 13.01933],
};
const ABLATION_STD = {
  condP: [0.9893, 0.9937, 1.0079, 1.0203, 1.0503, 1.1073, 1.1986, 1.3543, 1.7071, 2.0009, 2.1563, 2.3254],
  condQ: [0.9793, 0.9782, 0.9758, 0.9863, 1.0436, 1.0948, 1.1938, 1.3593, 1.7122, 2.013, 2.1641, 2.3391],
  fixedQ: [0.9793, 0.98, 0.9791, 0.9799, 1.0012, 0.9931, 0.9957, 1.0012, 1.001, 1.0003, 1.0001, 0.9986],
  fbQ: [0.9793, 0.9825, 0.9892, 0.9829, 0.9893, 0.9939, 0.9923, 0.9927, 0.9912, 0.7811, 0.7526, 0.7624],
};

export function ablationArmDiagram(step: "all" | "20k" | "50k" | "100k" = "all") {
  let body =
    `<rect x="64" y="14" width="24" height="18" fill="#eff9f4" stroke="${C.target}" stroke-width="2"/>` +
    text(98, 30, "单臂正确", C.ink, 17) +
    `<rect x="274" y="14" width="24" height="18" fill="${C.accent}"/>` +
    text(308, 30, "双臂折中", C.ink, 17) +
    `<rect x="484" y="14" width="24" height="18" fill="#f0f5f3" stroke="${C.muted}" stroke-width="1.5"/>` +
    text(518, 30, "错臂 / 停滞", C.ink, 17);
  body += text(PLOT.left, 68, "留出帧占比", C.muted, 16);
  for (const [pct, lbl] of [[0, "0%"], [50, "50%"], [100, "100%"]] as const) {
    const gy = Y(pct, 100);
    body += line(PLOT.left, gy, PLOT.right, gy) + text(PLOT.left - 12, gy + 6, lbl, C.muted, 16, "end");
  }
  const groups: { key: "20k" | "50k" | "100k"; label: string; values: [number, number, number] }[] = [
    { key: "20k", label: "20k 步", values: [73.4, 8.6, 18.0] },
    { key: "50k", label: "50k 步", values: [71.9, 8.6, 19.5] },
    { key: "100k", label: "100k 步", values: [51.6, 42.2, 6.2] },
  ];
  const bw = 42, gap = 12;
  for (const [i, g] of groups.entries()) {
    const cx = PLOT.left + (PLOT.width * (i + 0.5)) / 3;
    const opacity = step === "all" || step === g.key ? 1 : 0.28;
    const specs: [number, number, string, string, number][] = [
      [cx - bw - gap - bw / 2, g.values[0], "#eff9f4", C.target, 2],
      [cx - bw / 2, g.values[1], C.accent, C.accent, 2],
      [cx + bw / 2 + gap, g.values[2], "#f0f5f3", C.muted, 1.5],
    ];
    body += `<g opacity="${opacity}">`;
    for (const [bx, val, fill, stroke, sw] of specs) {
      const h = (val / 100) * PLOT.height;
      const by = PLOT.bottom - h;
      body += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      body += text(bx + bw / 2, by - 10, `${val.toFixed(1)}%`, C.ink, 15, "middle");
    }
    body += text(cx, 326, g.label, C.ink, 17, "middle");
    body += "</g>";
  }
  body += text(752, 350, "训练步数", C.muted, 15, "end");
  return svg(
    "ablationArm",
    "留出集抬臂前选臂分布",
    "比较 20k、50k 与 100k 步在留出集抬臂前窗口上的单臂正确、双臂折中与错臂停滞占比。",
    body,
  );
}

export function ablationKlDiagram(windowMode: "full" | "early" = "full") {
  const early = windowMode === "early";
  const maxStep = early ? 100 : 2500;
  const fmax = Math.log1p(maxStep / (early ? 10 : 25));
  const mx = (s: number) => PLOT.left + (Math.log1p(s / (early ? 10 : 25)) / fmax) * PLOT.width;
  const lmin = Math.log10(early ? 0.04 : 0.004);
  const lmax = Math.log10(20);
  const my = (kl: number) => PLOT.bottom - ((Math.log10(Math.max(kl, early ? 0.04 : 0.004)) - lmin) / (lmax - lmin)) * PLOT.height;

  const legItems: [number, string, string, number, string][] = [
    [64, "固定 σ=1 + free-bits", C.target, 3, ""],
    [276, "条件先验 β=1", C.accent, 3, ""],
    [446, "标准正态 β=0.005", C.accent, 2.5, "8 5"],
    [632, "标准正态 β=1", C.muted, 2.5, "3 4"],
  ];
  let body = "";
  for (const [lx, lbl, col, sw, dash] of legItems) {
    body += line(lx, 24, lx + 24, 24, col, sw, dash) + text(lx + 30, 29, lbl, C.ink, 14);
  }
  body += text(PLOT.left, 68, "评估 KL / nat（对数）", C.muted, 16);
  const yTicks = early ? [[0.1, "0.1"], [1, "1"], [10, "10"]] as const : [[0.01, "0.01"], [0.1, "0.1"], [1, "1"], [10, "10"]] as const;
  for (const [yv, lbl] of yTicks) {
    const gy = my(yv);
    body += line(PLOT.left, gy, PLOT.right, gy) + text(PLOT.left - 12, gy + 5, lbl, C.muted, 16, "end");
  }
  const xTicks = early
    ? [[0, "0"], [5, "5"], [10, "10"], [25, "25"], [50, "50"], [100, "100"]] as const
    : [[0, "0"], [10, "10"], [50, "50"], [100, "100"], [500, "500"], [2500, "2.5k"]] as const;
  for (const [sv, lbl] of xTicks)
    body += text(mx(sv), 324, lbl, C.muted, 16, "middle");
  body += text(752, 349, early ? "前 100 步（对数压缩）" : "训练步数（对数压缩）", C.muted, 15, "end");

  const idxLimit = early ? 7 : ABLATION_STEPS.length;
  const drawSeries = (vals: number[], col: string, sw: number, dash: string) => {
    const d = vals.slice(0, idxLimit).map((v, i) => `${i ? "L" : "M"}${mx(ABLATION_STEPS[i]!).toFixed(2)},${my(v).toFixed(2)}`).join(" ");
    return path(d, col, sw, dash);
  };
  body += drawSeries(ABLATION_KL.std1, C.muted, 2.5, "3 4");
  body += drawSeries(ABLATION_KL.std005, C.accent, 2.5, "8 5");
  body += drawSeries(ABLATION_KL.cond1, C.accent, 3, "");
  body += drawSeries(ABLATION_KL.fb, C.target, 3, "");

  const lastIdx = idxLimit - 1;
  const endPts: [number, string, number, string][] = [
    [ABLATION_KL.fb[lastIdx]!, C.target, early ? -12 : 24, early ? "0.27" : "13.0"],
    [ABLATION_KL.std005[lastIdx]!, C.accent, -12, early ? "0.10" : "0.019"],
    [ABLATION_KL.cond1[lastIdx]!, C.accent, 20, early ? "0.079" : "0.007"],
  ];
  for (const [val, col, dy, lbl] of endPts) {
    const ex = mx(ABLATION_STEPS[lastIdx]!);
    const ey = my(val);
    body += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="6" fill="${col}" stroke="white" stroke-width="2"/>`;
    body += `<text x="${(ex - 14).toFixed(1)}" y="${(ey + dy).toFixed(1)}" fill="${col}" font-size="15" text-anchor="end">${lbl}</text>`;
  }
  return svg(
    "ablationKl",
    "受控消融下的评估 KL 演化",
    "无 free-bits 时条件先验与标准正态先验的 KL 均在前 100 步骤降；加入 free-bits 后 KL 托底并回升。",
    body,
  );
}

export function ablationStdDiagram(focus: "all" | "drift" | "fixed" | "freebits" = "all") {
  const fmax = Math.log1p(2500 / 25);
  const mx = (s: number) => PLOT.left + (Math.log1p(s / 25) / fmax) * PLOT.width;
  const my = (v: number) => PLOT.bottom - ((v - 0.5) / 2.0) * PLOT.height;

  const legItems: [number, string, string, number, string][] = [
    [64, "无约束 σ(p)/σ(q)", C.accent, 3, ""],
    [320, "固定 σ=1 后验", C.muted, 2.5, "8 5"],
    [560, "free-bits 后验", C.target, 3, ""],
  ];
  let body = "";
  for (const [lx, lbl, col, sw, dash] of legItems) {
    body += line(lx, 24, lx + 28, 24, col, sw, dash) + text(lx + 35, 30, lbl, C.ink, 15);
  }
  body += text(PLOT.left, 68, "标准差 σ", C.muted, 16);
  for (const yv of [0.5, 1.0, 1.5, 2.0, 2.5]) {
    const gy = my(yv);
    body += line(PLOT.left, gy, PLOT.right, gy) + text(PLOT.left - 12, gy + 5, yv.toFixed(1), C.muted, 16, "end");
  }
  for (const [sv, lbl] of [[0, "0"], [10, "10"], [50, "50"], [100, "100"], [500, "500"], [2500, "2.5k"]] as const)
    body += text(mx(sv), 324, lbl, C.muted, 16, "middle");
  body += text(752, 349, "训练步数（对数压缩）", C.muted, 15, "end");

  const mkPath = (vals: number[]) =>
    vals.map((v, i) => `${i ? "L" : "M"}${mx(ABLATION_STEPS[i]!).toFixed(2)},${my(v).toFixed(2)}`).join(" ");
  const op = (key: "drift" | "fixed" | "freebits") => (focus === "all" || focus === key ? 1 : 0.2);

  body += `<g opacity="${op("drift")}">${path(mkPath(ABLATION_STD.condP), C.accent, 3)}${path(mkPath(ABLATION_STD.condQ), C.accent, 2, "5 4")}<circle cx="${mx(2500).toFixed(1)}" cy="${my(2.3254).toFixed(1)}" r="6" fill="${C.accent}" stroke="white" stroke-width="2"/><text x="730" y="${(my(2.3254) - 10).toFixed(1)}" fill="${C.accent}" font-size="16" text-anchor="end">2.33 / 2.34</text></g>`;
  body += `<g opacity="${op("fixed")}">${path(mkPath(ABLATION_STD.fixedQ), C.muted, 2.5, "8 5")}<circle cx="${mx(2500).toFixed(1)}" cy="${my(0.9986).toFixed(1)}" r="6" fill="${C.muted}" stroke="white" stroke-width="2"/><text x="738" y="${(my(0.9986) - 12).toFixed(1)}" fill="${C.muted}" font-size="16" text-anchor="end">1.00</text></g>`;
  body += `<g opacity="${op("freebits")}">${path(mkPath(ABLATION_STD.fbQ), C.target, 3)}<circle cx="${mx(2500).toFixed(1)}" cy="${my(0.7624).toFixed(1)}" r="6" fill="${C.target}" stroke="white" stroke-width="2"/><text x="738" y="${(my(0.7624) + 22).toFixed(1)}" fill="${C.target}" font-size="16" text-anchor="end">0.76</text></g>`;
  return svg(
    "ablationStd",
    "先验与后验标准差漂移",
    "无约束条件先验使标准差从 0.99 膨胀至 2.33/2.34；固定先验标准差为 1 后漂移消失；加入 free-bits 后后验标准差收缩至 0.76。",
    body,
  );
}

function rawDiagram(id: DiagramId, state: State = defaults[id]) {
  switch (id) {
    case "information":
      return informationDiagram(state.probability);
    case "entropy":
      return entropyDiagram(state.r0, state.r1);
    case "l1":
      return l1Diagram(state.lossMode, state.prediction);
    case "gaussian":
      return gaussianDiagram(state.mu, state.sigma);
    case "network":
      return networkDiagram(state.mode);
    case "temporal":
      return temporalDiagram(state.coefficient);
    case "training":
      return trainingDiagram();
    case "ablationArm":
      return ablationArmDiagram(state.ablationStep);
    case "ablationKl":
      return ablationKlDiagram(state.ablationWindow);
    case "ablationStd":
      return ablationStdDiagram(state.ablationFocus);
  }
}

export function renderDiagram(id: DiagramId, state: State = defaults[id], language: Language = "en") {
  return localizeSVG(rawDiagram(id, state), id, language);
}

export const examples: Partial<Record<DiagramId, { label: string; state: State }[]>> = {
  information: [
    { label: "一次正面", state: { probability: 0.5 } },
    { label: "连续两次正面", state: { probability: 0.25 } },
    { label: "连续五次正面", state: { probability: 1 / 32 } },
  ],
  entropy: [
    { label: "三类均匀", state: { r0: 1 / 3, r1: 0.5 } },
    { label: "偏向负向", state: { r0: 0.7, r1: 0.5 } },
    { label: "匹配目标", state: { r0: 0.15, r1: 0.7 / 0.85 } },
  ],
  l1: [
    { label: "预测 −1", state: { prediction: -1 } },
    { label: "预测 0", state: { prediction: 0 } },
    { label: "预测 +1", state: { prediction: 1 } },
  ],
  gaussian: [
    { label: "均值不同", state: { mu: 0, sigma: 0.7 } },
    { label: "宽度不同", state: { mu: 1.4, sigma: 1.4 } },
    { label: "完全匹配", state: { mu: 1.4, sigma: 0.7 } },
  ],
  temporal: [
    { label: "等权 · 0", state: { coefficient: 0 } },
    { label: "轻微偏旧 · 0.01", state: { coefficient: 0.01 } },
    { label: "明显偏旧 · 0.5", state: { coefficient: 0.5 } },
  ],
  ablationArm: [
    { label: "全部步数", state: { ablationStep: "all" } },
    { label: "20k 步", state: { ablationStep: "20k" } },
    { label: "50k 步", state: { ablationStep: "50k" } },
    { label: "100k 步", state: { ablationStep: "100k" } },
  ],
  ablationKl: [
    { label: "全段 2.5k 步", state: { ablationWindow: "full" } },
    { label: "放大前 100 步", state: { ablationWindow: "early" } },
  ],
  ablationStd: [
    { label: "全部对比", state: { ablationFocus: "all" } },
    { label: "无约束膨胀", state: { ablationFocus: "drift" } },
    { label: "固定 σ=1", state: { ablationFocus: "fixed" } },
    { label: "free-bits 收缩", state: { ablationFocus: "freebits" } },
  ],
};

function chineseReadout(id: DiagramId, state: State = defaults[id]): string {
  if (id === "information") {
    const p = state.probability ?? 0.25;
    return `概率 1/${Math.round(1 / p)} · 信息量 ${(-Math.log2(p)).toFixed(0)} bit`;
  }
  if (id === "entropy") {
    const p = [0.15, 0.7, 0.15], r0 = state.r0 ?? 1 / 3, r1 = state.r1 ?? 0.5;
    const r = [r0, (1-r0)*r1, (1-r0)*(1-r1)];
    return `交叉熵 ${crossEntropy(p,r).toFixed(3)} = 目标熵 ${entropy(p).toFixed(3)} + KL ${discreteKL(p,r).toFixed(3)}（bit）`;
  }
  if (id === "l1") return `预测 ${(state.prediction ?? 1).toFixed(2)} → 绝对误差 ${Math.abs(state.prediction ?? 1).toFixed(2)}`;
  if (id === "gaussian") return `先验均值 ${(state.mu ?? 0).toFixed(1)}，标准差 ${(state.sigma ?? 0.7).toFixed(1)} · KL ${gaussianKL(1.4,0.7,state.mu ?? 0,state.sigma ?? 0.7).toFixed(3)} nat`;
  if (id === "ablationArm") {
    if (state.ablationStep === "20k") return "20k 步：单臂正确 73.4% · 双臂折中 8.6% · 验证 L1 4.55° / 底盘 CE 0.143";
    if (state.ablationStep === "50k") return "50k 步：单臂正确 71.9% · 双臂折中 8.6% · 验证 L1 4.32° / 底盘 CE 0.176";
    if (state.ablationStep === "100k") return "100k 步：单臂正确 51.6% · 双臂折中 42.2% · 验证 L1 4.27° / CE 0.218 · 先验换臂 0/128";
    return "20k → 100k：单臂正确 73.4% → 51.6%，双臂折中 8.6% → 42.2%";
  }
  if (id === "ablationKl") {
    return state.ablationWindow === "early"
      ? "前 100 步：条件先验与标准正态先验均降至 0.08–0.10 nat，仅 free-bits 托底在 0.27 nat"
      : "2.5k 步：无 free-bits 组均落至 ≤0.019 nat（0/32 活跃）；free-bits 激活至 13.0 nat（31/32 活跃）";
  }
  if (id === "ablationStd") {
    if (state.ablationFocus === "drift") return "无约束条件先验：σ 从 0.99 同步膨胀至 2.33 / 2.34，将均值差惩罚压缩 5 倍以上";
    if (state.ablationFocus === "fixed") return "固定 σ=1：后验标准差稳定在 1.00，零方差漂移";
    if (state.ablationFocus === "freebits") return "free-bits：500 步后后验标准差收缩至 0.76，开始编码动作信息";
    return "初始化 σ ≈ 0.99 · 2.5k 步对比：无约束 2.33/2.34 · 固定 1.00 · free-bits 0.76";
  }
  return "";
}

export function diagramReadout(id: DiagramId, state: State = defaults[id], language: Language = "en"): string {
  if (language === "zh") return chineseReadout(id, state);
  if (id === "information") {
    const p = state.probability ?? 0.25;
    return `Probability 1/${Math.round(1/p)} · Information ${(-Math.log2(p)).toFixed(0)} bit`;
  }
  if (id === "entropy") {
    const p = [0.15,0.7,0.15], r0 = state.r0 ?? 1/3, r1 = state.r1 ?? 0.5;
    const r = [r0,(1-r0)*r1,(1-r0)*(1-r1)];
    return `Cross-entropy ${crossEntropy(p,r).toFixed(3)} = Entropy ${entropy(p).toFixed(3)} + KL ${discreteKL(p,r).toFixed(3)} (bit)`;
  }
  if (id === "l1") return `Prediction ${(state.prediction ?? 1).toFixed(2)} → Absolute error ${Math.abs(state.prediction ?? 1).toFixed(2)}`;
  if (id === "gaussian") return `Prior mean ${(state.mu ?? 0).toFixed(1)}, std ${(state.sigma ?? 0.7).toFixed(1)} · KL ${gaussianKL(1.4,0.7,state.mu ?? 0,state.sigma ?? 0.7).toFixed(3)} nat`;
  if (id === "ablationArm") {
    if (state.ablationStep === "20k") return "20k steps: 73.4% correct · 8.6% both-arm hedge · val L1 4.55° / base CE 0.143";
    if (state.ablationStep === "50k") return "50k steps: 71.9% correct · 8.6% both-arm hedge · val L1 4.32° / base CE 0.176";
    if (state.ablationStep === "100k") return "100k steps: 51.6% correct · 42.2% both-arm hedge · val L1 4.27° / CE 0.218 · prior flips 0/128";
    return "20k → 100k: single-arm accuracy 73.4% → 51.6%, both-arm hedging 8.6% → 42.2%";
  }
  if (id === "ablationKl") {
    return state.ablationWindow === "early"
      ? "First 100 steps: all non-free-bits priors plunge to 0.08–0.10 nats; free-bits holds at 0.27 nats"
      : "At 2.5k steps: non-free-bits runs collapse to ≤0.019 nats (0/32 active); free-bits reaches 13.0 nats (31/32 active)";
  }
  if (id === "ablationStd") {
    if (state.ablationFocus === "drift") return "Unconstrained prior: σ inflates from 0.99 to 2.33 / 2.34, shrinking the mean-gap penalty >5×";
    if (state.ablationFocus === "fixed") return "Fixed σ=1: posterior std stays flat at 1.00 with zero drift";
    if (state.ablationFocus === "freebits") return "Free-bits: posterior std tightens to 0.76 after 500 steps as z encodes action variation";
    return "Init σ ≈ 0.99 · at 2.5k steps: unconstrained 2.33/2.34 · fixed 1.00 · free-bits 0.76";
  }
  return "";
}
