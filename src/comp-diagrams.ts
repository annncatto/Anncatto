const ink = '#273b43';
const muted = '#58717a';
const blue = '#237ab2';
const green = '#4b9c80';
const amber = '#b86b35';

type Tone = 'blue' | 'green' | 'gray' | 'amber';

const PALETTE: Record<Tone, { fill: string; stroke: string; text: string }> = {
  blue: { fill: '#edf5fa', stroke: '#a7cadd', text: ink },
  green: { fill: '#edf6f2', stroke: '#a7cdbd', text: ink },
  gray: { fill: '#f1f4f4', stroke: '#c4d2d4', text: ink },
  amber: { fill: '#fdf5ee', stroke: '#deb896', text: '#5c3c24' },
};

const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function formatMathLine(raw: string): string {
  return esc(raw)
    .replace(/_\{([^}]+)\}/g, '<tspan baseline-shift="sub" font-size="72%">$1</tspan>')
    .replace(/\^\{([^}]+)\}/g, '<tspan baseline-shift="super" font-size="72%">$1</tspan>');
}

function label(
  x: number,
  y: number,
  en: string,
  zh: string,
  size = 20,
  color = ink,
  weight = 500,
  anchor: 'start' | 'middle' | 'end' = 'middle',
) {
  const renderLines = (s: string) =>
    s
      .split('|')
      .map(
        (line, i, arr) =>
          `<tspan x="${x}" dy="${i ? size * 1.34 : -(arr.length - 1) * size * 0.67}">${formatMathLine(line)}</tspan>`,
      )
      .join('');
  return (
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle" lang="en">${renderLines(en)}</text>` +
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle" lang="zh-CN">${renderLines(zh)}</text>`
  );
}

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  en: string,
  zh: string,
  tone: Tone = 'blue',
  size = 19.5,
) {
  const p = PALETTE[tone];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${p.fill}" stroke="${p.stroke}" stroke-width="1.5"/>${label(x + w / 2, y + h / 2, en, zh, size, p.text)}`;
}

function arrow(id: string, d: string, color = blue, dashed = false) {
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4"${dashed ? ' stroke-dasharray="6 5"' : ''} marker-end="url(#${id}-arrow)"/>`;
}

function frame(id: string, title: string, content: string, width = 1260, height = 240) {
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-title"><title id="${id}-title">${esc(title)}</title><defs><marker id="${id}-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>${content}</svg>`;
}

export function renderCompDiagram(name: string): string {
  const id = `comp-${name}`;

  if (name === 'flow-policy') {
    return frame(
      id,
      'Flow-matching robot policy pipeline from observation and noise to action chunk',
      box(12, 10, 276, 80, 'Observation o = (s, I, ℓ)|State · cameras · language', '观测 o = (s, I, ℓ)|本体状态 · 相机 · 语言指令', 'blue', 19) +
        arrow(id, 'M296 50H358', blue) +
        box(368, 10, 326, 80, 'Frozen VLM Backbone|Encodes o once into c(o)', '冻结 VLM 主干|一次编码为条件 c(o)', 'gray', 19) +
        arrow(id, 'M531 90V128', blue) +
        box(12, 136, 276, 80, 'Initial Noise x_{0} ~ N(0, I)|Fixed seed for one rollout', '初始噪声 x_{0} ~ N(0, I)|单次采样起点', 'gray', 19) +
        arrow(id, 'M296 176H358', muted) +
        box(368, 136, 326, 80, 'Action Expert u_{θ}(x_{i}, t_{i}, c(o))|T Euler steps (Δt = 1/T)', '动作专家 u_{θ}(x_{i}, t_{i}, c(o))|T 步欧拉积分（Δt = 1/T）', 'blue', 19) +
        `<path d="M485 216C485 244 577 244 577 218" fill="none" stroke="${blue}" stroke-width="2" marker-end="url(#${id}-arrow)"/>` +
        label(531, 255, 'x_{i+1} = x_{i} + Δt · u_{θ}', 'x_{i+1} = x_{i} + Δt · u_{θ}', 17.5, blue, 600) +
        arrow(id, 'M702 176H812', green) +
        box(822, 128, 426, 96, 'Action Chunk x_{T} = a_{1:H} ∈ R^{D}|Horizon H × action dim d_{a} (D = H d_{a})', '动作块 x_{T} = a_{1:H} ∈ R^{D}|预测步长 H × 单步维数 d_{a}（D = H d_{a}）', 'green', 19) +
        arrow(id, 'M1035 128V96', amber, true) +
        box(822, 10, 426, 80, 'Deployment Blind Spot|Smooth actions even on OOD / vague inputs', '部署盲区|即使面对分布外场景或模糊指令仍输出平滑动作', 'amber', 18.5),
      1260,
      272,
    );
  }

  if (name === 'last-layer-laplace') {
    return frame(
      id,
      'Post-hoc last-layer Laplace approximation on a frozen flow-matching policy',
      box(24, 14, 572, 76, 'Frozen VLM + Action Backbone|Pre-trained weights stay completely untouched', '冻结 VLM + 动作主干|预训练权重完全不变（零重训）', 'gray', 19.5) +
        arrow(id, 'M310 90V124', muted) +
        box(104, 132, 412, 68, 'Last-Layer Features  φ(x, t)', '末层隐藏特征  φ(x, t)', 'blue', 19.5) +
        arrow(id, 'M310 200V234', blue) +
        box(24, 242, 344, 96, 'Linear Velocity Head|θ = θ_{MAP} + δθ|One draw δθ ~ N(0, Σ_{θ})', '线性速度输出头|θ = θ_{MAP} + δθ|单次抽样 δθ ~ N(0, Σ_{θ})', 'green', 19) +
        box(412, 246, 184, 88, 'D_{fit} (1 pass)|KFAC → Σ_{θ}', '拟合集 D_{fit}|单遍 KFAC → Σ_{θ}', 'gray', 18) +
        arrow(id, 'M412 290H376', green, true) +
        arrow(id, 'M196 338V372', green) +
        box(24, 380, 572, 72, 'Velocity  u_{θ}(x, t) = θ · φ(x, t)   ·   Analytic J^{θ}', '预测速度场  u_{θ}(x, t) = θ · φ(x, t)  ·  J^{θ} 解析可得', 'blue', 19),
      620,
      466,
    );
  }

  if (name === 'bayesdiff-vs-true') {
    const laneH = 132;
    const stepBox = (x: number, y: number, txt: string, tone: Tone) =>
      `<rect x="${x}" y="${y}" width="128" height="44" rx="8" fill="${PALETTE[tone].fill}" stroke="${PALETTE[tone].stroke}" stroke-width="1.5"/>` +
      `<text x="${x + 64}" y="${y + 23}" fill="${PALETTE[tone].text}" font-size="18.5" font-weight="600" text-anchor="middle" dominant-baseline="middle">${formatMathLine(txt)}</text>`;

    return frame(
      id,
      'True persistent posterior draw versus BayesDiff independent per-step marginalization',
      // Top lane: True posterior trajectory
      `<rect x="8" y="6" width="1244" height="${laneH}" rx="10" fill="#f5faf7" stroke="#b7d7c8" stroke-width="1.4"/>` +
        label(24, 29, 'True Posterior Rollout · one fixed δθ drives all T Euler steps', '真实后验轨迹 · 同一权重偏离 δθ 贯穿全部 T 步欧拉积分', 19.5, '#1f5a44', 650, 'start') +
        box(24, 56, 206, 60, 'Single draw δθ|~ N(0, Σ_{θ})', '单次抽样 δθ|~ N(0, Σ_{θ})', 'green', 18.5) +
        `<path d="M230 68H748" fill="none" stroke="${green}" stroke-width="2.2"/>` +
        arrow(id, 'M356 68V84', green) +
        arrow(id, 'M544 68V84', green) +
        arrow(id, 'M748 68V84', green) +
        stepBox(292, 86, 'x_{0} → x_{1}', 'green') +
        arrow(id, 'M426 108H472', green) +
        stepBox(480, 86, 'x_{1} → x_{2}', 'green') +
        `<text x="644" y="108" fill="${muted}" font-size="22" text-anchor="middle" dominant-baseline="middle">···</text>` +
        stepBox(684, 86, 'x_{T-1} → x_{T}', 'green') +
        label(1036, 90, 'Persistent bias pushes every step|⇒ Cov(x_{i}, δθ) ≠ 0', '同向偏置沿轨迹持续累积|⇒ 状态与权重强相关 Cov(x_{i}, δθ) ≠ 0', 18.5, '#1f5a44', 600) +
        // Bottom lane: BayesDiff
        `<rect x="8" y="152" width="1244" height="${laneH}" rx="10" fill="#fdf8f3" stroke="#e4c3a4" stroke-width="1.4"/>` +
        label(24, 174, 'BayesDiff · marginalizes θ out at every step (implicitly sets C_{i} ≡ 0)', 'BayesDiff · 每步先对权重独立边缘化（隐含切断互协方差 C_{i} ≡ 0）', 19.5, '#8c4c1e', 650, 'start') +
        label(126, 236, 'Acts like fresh|independent draws', '等效于每步重新|抽取独立权重噪声', 18.5, '#8c4c1e', 500) +
        `<rect x="318" y="188" width="76" height="26" rx="6" fill="#faeadd" stroke="#deb896" stroke-width="1.2"/><text x="356" y="202" fill="#7a4219" font-size="16" font-weight="600" text-anchor="middle" dominant-baseline="middle">${formatMathLine('δθ_{0}')}</text>` +
        `<rect x="506" y="188" width="76" height="26" rx="6" fill="#faeadd" stroke="#deb896" stroke-width="1.2"/><text x="544" y="202" fill="#7a4219" font-size="16" font-weight="600" text-anchor="middle" dominant-baseline="middle">${formatMathLine('δθ_{1}')}</text>` +
        `<rect x="706" y="188" width="84" height="26" rx="6" fill="#faeadd" stroke="#deb896" stroke-width="1.2"/><text x="748" y="202" fill="#7a4219" font-size="16" font-weight="600" text-anchor="middle" dominant-baseline="middle">${formatMathLine('δθ_{T-1}')}</text>` +
        arrow(id, 'M356 214V230', amber) +
        arrow(id, 'M544 214V230', amber) +
        arrow(id, 'M748 214V230', amber) +
        stepBox(292, 232, 'x_{0} → x_{1}', 'amber') +
        arrow(id, 'M426 254H472', amber) +
        stepBox(480, 232, 'x_{1} → x_{2}', 'amber') +
        `<text x="644" y="254" fill="${muted}" font-size="22" text-anchor="middle" dominant-baseline="middle">···</text>` +
        stepBox(684, 232, 'x_{T-1} → x_{T}', 'amber') +
        label(1036, 236, 'Severs state–weight coupling|⇒ independent noise averages out', '丢弃跨步状态—权重耦合|⇒ 独立扰动随步数加密被平均抵消', 18.5, '#8c4c1e', 600),
      1260,
      292,
    );
  }

  if (name === 'comp-block-step') {
    return frame(
      id,
      'One CoMP linearized block propagation step carrying mean, state covariance, and cross-covariance',
      box(12, 16, 294, 82, 'State Belief (m_{i}, P_{i})|Deviation δx_{i} = x_{i} − m_{i}', '状态分布 (m_{i}, P_{i})|状态偏离 δx_{i} = x_{i} − m_{i}', 'blue', 19) +
        box(12, 142, 294, 82, 'Fixed Weight Offset δθ|~ N(0, Σ_{θ})  (constant)', '恒定权重偏离 δθ|~ N(0, Σ_{θ})（全程不变）', 'green', 19) +
        `<path d="M159 98V142" fill="none" stroke="${green}" stroke-width="2" stroke-dasharray="5 4"/>` +
        `<rect x="78" y="106" width="162" height="26" rx="5" fill="#fff" stroke="#a7cdbd" stroke-width="1.2"/>` +
        label(159, 119, 'Cross-cov C_{i}', '互协方差 C_{i}', 16.5, '#235b46', 600) +
        arrow(id, 'M314 57H394', blue) +
        arrow(id, 'M314 183H394', green) +
        box(404, 24, 404, 192, 'Joint Linearized Step F_{i}|δx_{i+1} = A_{i} δx_{i} + B_{i} δθ|δθ_{i+1} = δθ_{i}  (identity block I)|A_{i} = I + Δt J_{i}^{x} · B_{i} = Δt J_{i}^{θ}', '联合线性化递推 F_{i}|δx_{i+1} = A_{i} δx_{i} + B_{i} δθ|δθ_{i+1} = δθ_{i}（单位块 I 保持恒定）|A_{i} = I + Δt J_{i}^{x} · B_{i} = Δt J_{i}^{θ}', 'gray', 19) +
        arrow(id, 'M816 70H876', blue) +
        arrow(id, 'M816 170H876', green) +
        box(886, 16, 362, 92, 'Next State (m_{i+1}, P_{i+1})|Adds A_{i} C_{i} B_{i}^{T} + B_{i} C_{i}^{T} A_{i}^{T}', '更新状态 (m_{i+1}, P_{i+1})|保留交叉项 A_{i} C_{i} B_{i}^{T} + B_{i} C_{i}^{T} A_{i}^{T}', 'blue', 19) +
        box(886, 134, 362, 92, 'Next Cross-Cov C_{i+1}|C_{i+1} = A_{i} C_{i} + B_{i} Σ_{θ}', '更新互协方差 C_{i+1}|C_{i+1} = A_{i} C_{i} + B_{i} Σ_{θ}', 'green', 19),
      1260,
      242,
    );
  }

  if (name === 'ekf-vs-ukf') {
    return frame(
      id,
      'Comparison of CoMP-EKF Jacobian linearization and CoMP-UKF deterministic sigma-point propagation',
      `<g data-comp-branch="ekf" data-active="false">` +
        `<rect x="8" y="8" width="606" height="196" rx="10" fill="#f7fbfd" stroke="#b8d5e5" stroke-width="1.6"/>` +
        label(311, 36, 'CoMP-EKF · Local Jacobian (Alg. 1)', 'CoMP-EKF · 局部雅可比线性化（算法 1）', 20, '#20557a', 650) +
        box(24, 66, 146, 78, 'Mean m_{i}|Single point', '均值轨迹 m_{i}|单点展开', 'blue', 18.5) +
        arrow(id, 'M178 105H210', blue) +
        box(218, 66, 182, 78, 'D backward passes|Exact J_{i}^{x} = ∂u/∂x', 'D 次反向传播|精确雅可比 J_{i}^{x}', 'gray', 18.5) +
        arrow(id, 'M408 105H440', blue) +
        box(448, 66, 150, 78, 'A_{i} = I + Δt J_{i}^{x}|A_{i} P_{i} A_{i}^{T}', 'A_{i} = I + Δt J_{i}^{x}|一阶线性传播', 'blue', 18.5) +
        label(311, 176, 'Differentiates at m_{i} · 1st-order error grows on deep VLAs', '依赖每步反传 · 深层 VLA 上一阶线性化误差累积', 17.5, muted, 500) +
      `</g>` +
      `<g data-comp-branch="ukf" data-active="true">` +
        `<rect x="646" y="8" width="606" height="196" rx="10" fill="#f4faf7" stroke="#9ec9b7" stroke-width="1.8"/>` +
        label(949, 36, 'CoMP-UKF · Deterministic Sigma Points (Alg. 2)', 'CoMP-UKF · 确定性无迹变换传播（算法 2）', 20, '#1e5c45', 650) +
        box(662, 66, 148, 78, '2D + 1 points χ_{j}|Around (m_{i}, P_{i})', '2D + 1 个点 χ_{j}|围绕 (m_{i}, P_{i})', 'green', 18.5) +
        arrow(id, 'M818 105H850', green) +
        box(858, 66, 180, 78, '1 batched forward|y_{j} = h_{i}(χ_{j})', '单批前向传播|穿过真实非线性 h_{i}', 'gray', 18.5) +
        arrow(id, 'M1046 105H1078', green) +
        box(1086, 66, 150, 78, 'Curvature Σ_{i}^{yy}|Surrogate A_{i}', '保留曲率 Σ_{i}^{yy}|反解最小二乘 A_{i}', 'green', 18.5) +
        label(949, 176, 'Zero backward passes · analytic linear-head B_{i} (no weight sigma pts)', '无需反传 · 保留曲率 · 线性末层 B_{i} 解析可得（无需权重采样）', 17.5, '#255844', 550) +
      `</g>`,
      1260,
      214,
    );
  }

  if (name === 'augmented-head') {
    return frame(
      id,
      'Zero-retraining augmented last-layer Laplace head concatenating pre-computed observation embeddings',
      box(12, 14, 314, 84, 'Action-Expert Features φ(x, t)|Velocity-only → feature collapse', '动作末层特征 φ(x, t)|仅拟合速度 → 特征坍缩', 'gray', 19) +
        box(12, 122, 314, 84, 'Pre-computed VLM Embedding c(o)|Vision + language + proprioception', '策略现成观测嵌入 c(o)|视觉 + 语言 + 本体状态', 'blue', 19) +
        arrow(id, 'M334 56H370V92H406', muted) +
        arrow(id, 'M334 164H370V128H406', blue) +
        box(416, 30, 386, 160, 'Zero-Retraining Widened Head|ψ(x, t) = [ φ(x, t) ,  c(o) ]|θ̄_{MAP} = [ θ_{MAP} ,  0 ]|1-pass KFAC refit · no OOD set', '零重训观测增强末层|ψ(x, t) = [ φ(x, t) ,  c(o) ]|θ̄_{MAP} = [ θ_{MAP} ,  0 ]|单遍重算 KFAC · 无需 OOD 集', 'green', 19) +
        arrow(id, 'M810 84H854V56H896', blue) +
        arrow(id, 'M810 136H854V164H896', green) +
        box(906, 14, 342, 84, '1 · Bit-Identical MAP Actions|u = θ̄_{MAP} · ψ = θ_{MAP} · φ', '1 · 动作输出逐位不变|u = θ̄_{MAP} · ψ = θ_{MAP} · φ', 'blue', 19) +
        box(906, 122, 342, 84, '2 · Wider Curvature Posterior|Restores visual & language sensitivity', '2 · 后验方差处处不减|恢复对视觉与语义歧义的敏感度', 'green', 19),
      1260,
      220,
    );
  }

  throw new Error(`Unknown CoMP slide diagram: ${name}`);
}
