// Minimalist geometric SVG illustrations for CoMP, styled natively in Anncatto's
// restrained blue-green / dashed-divider visual system.

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';
const FONT = "font-family=\"'IBM Plex Sans','Noto Sans SC',sans-serif\"";
const SERIF = "font-family=\"Georgia,'Times New Roman',serif\"";

function biText(
  x: number,
  y: number,
  en: string,
  zh: string,
  size: number,
  fill = '#1e3238',
  weight = 500,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): string {
  const attrs = `x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" ${FONT}`;
  return `<text ${attrs} lang="en">${en}</text><text ${attrs} lang="zh-CN">${zh}</text>`;
}

/**
 * Slide 04: Last-layer Laplace posterior (left) & True single weight draw vs. BayesDiff per-step marginalization (right).
 */
function renderLaplaceBayesDiff(): string {
  return `<svg viewBox="0 0 1160 310" role="img" aria-label="Last-layer Laplace posterior feeding the ODE chain, contrasting one shared weight draw against BayesDiff per-step marginalization" ${SVG_NS}>
  <defs>
    <marker id="cd-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#2e856e"/>
    </marker>
    <marker id="cd-arr-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#be6a43"/>
    </marker>
    <marker id="cd-arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#5e7880"/>
    </marker>
  </defs>

  <!-- Left panel: Last-layer Laplace posterior -->
  <rect x="6" y="6" width="358" height="298" rx="6" fill="#f5f9f9" stroke="#cfdddf" stroke-width="1.2"/>
  ${biText(24, 34, 'Last-layer Laplace posterior', '末层 Laplace 后验', 14.5, '#28645b', 650, 'start')}
  ${biText(24, 54, 'Frozen backbone · linear velocity head', '冻结主干 · 仅拟合线性速度头曲率', 12, '#5e7880', 500, 'start')}

  <path d="M40 174 H330" stroke="#b9cccd" stroke-width="1.3"/>
  <path d="M40 173 C95 173 110 171 130 130 C150 86 163 70 185 70 C207 70 220 86 240 130 C260 171 275 173 330 173"
        fill="#4b9c801c" stroke="#2e856e" stroke-width="2.2"/>
  <path d="M185 70 V174" stroke="#8eb9aa" stroke-width="1.2" stroke-dasharray="4 4"/>
  <circle cx="185" cy="174" r="4.8" fill="#2e856e"/>
  <text x="185" y="196" text-anchor="middle" font-size="14" fill="#1e3238" ${SERIF}>θ<tspan baseline-shift="sub" font-size="10">MAP</tspan></text>
  <text x="278" y="100" text-anchor="middle" font-size="22" fill="#28645b" ${SERIF}>Σ<tspan baseline-shift="sub" font-size="13">θ</tspan></text>

  <path d="M136 142 H234" stroke="#2e856e" stroke-width="1.4" stroke-dasharray="3 3"/>
  <circle cx="136" cy="142" r="2.8" fill="#2e856e"/>
  <circle cx="234" cy="142" r="2.8" fill="#2e856e"/>
  <rect x="146" y="119" width="78" height="19" rx="4" fill="#f5f9f9"/>
  <text x="185" y="133" text-anchor="middle" font-size="11.5" fill="#28645b" ${SERIF}>δθ = θ − θ<tspan baseline-shift="sub" font-size="8.5">MAP</tspan></text>

  <line x1="24" y1="220" x2="346" y2="220" stroke="#cfdddf" stroke-width="1" stroke-dasharray="4 4"/>
  <text x="185" y="250" text-anchor="middle" font-size="16" fill="#1e3238" ${SERIF}>u<tspan baseline-shift="sub" font-size="11">θ</tspan>(x, t) = θ φ(x, t)</text>
  ${biText(185, 276, 'Linear head ⇒ analytic weight Jacobian Jᶿ', '线性末层 ⇒ 权重雅可比 Jᶿ 解析可得', 12.5, '#4c676e', 500, 'middle')}

  <!-- Connector arrow -->
  <line x1="370" y1="155" x2="404" y2="155" stroke="#5e7880" stroke-width="1.9" marker-end="url(#cd-arr-g)"/>

  <!-- Right container -->
  <rect x="412" y="6" width="742" height="298" rx="6" fill="#ffffff" stroke="#cfdddf" stroke-width="1.2"/>

  <!-- Top band: True posterior trajectory -->
  <rect x="428" y="20" width="710" height="126" rx="5" fill="#edf6f2" stroke="#b9d6c8" stroke-width="1"/>
  ${biText(446, 43, 'True posterior rollout · ONE fixed δθ across all T steps', '真实后验轨迹 · 同一组固定 δθ 贯穿全部 T 步', 14, '#28645b', 650, 'start')}

  <rect x="446" y="55" width="104" height="27" rx="4" fill="#2e856e"/>
  <text x="498" y="73" text-anchor="middle" font-size="13.5" fill="#ffffff" font-weight="600" ${SERIF}>δθ ~ N(0, Σ<tspan baseline-shift="sub" font-size="9.5">θ</tspan>)</text>
  <path d="M550 68 H1018" stroke="#2e856e" stroke-width="1.8"/>
  <line x1="652" y1="68" x2="652" y2="102" stroke="#2e856e" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>
  <line x1="806" y1="68" x2="806" y2="102" stroke="#2e856e" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>
  <line x1="992" y1="68" x2="992" y2="102" stroke="#2e856e" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>

  <circle cx="516" cy="120" r="14" fill="#ffffff" stroke="#2e856e" stroke-width="1.7"/>
  <text x="516" y="125" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">0</tspan></text>
  <line x1="532" y1="120" x2="634" y2="120" stroke="#2e856e" stroke-width="1.7" marker-end="url(#cd-arr-t)"/>
  <circle cx="652" cy="120" r="14" fill="#ffffff" stroke="#2e856e" stroke-width="1.7"/>
  <text x="652" y="125" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">1</tspan></text>
  <line x1="668" y1="120" x2="788" y2="120" stroke="#2e856e" stroke-width="1.7" marker-end="url(#cd-arr-t)"/>
  <circle cx="806" cy="120" r="14" fill="#ffffff" stroke="#2e856e" stroke-width="1.7"/>
  <text x="806" y="125" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">2</tspan></text>
  <line x1="822" y1="120" x2="892" y2="120" stroke="#2e856e" stroke-width="1.7" stroke-dasharray="4 4"/>
  <text x="907" y="124" text-anchor="middle" font-size="16" fill="#2e856e">…</text>
  <line x1="922" y1="120" x2="974" y2="120" stroke="#2e856e" stroke-width="1.7" marker-end="url(#cd-arr-t)"/>
  <circle cx="992" cy="120" r="14" fill="#2e856e18" stroke="#2e856e" stroke-width="2"/>
  <text x="992" y="125" text-anchor="middle" font-size="13.5" fill="#28645b" font-weight="700" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">T</tspan></text>
  ${biText(1078, 116, 'Cov(xᵢ, δθ) ≠ 0', 'Cov(xᵢ, δθ) ≠ 0', 13, '#28645b', 700, 'middle')}
  ${biText(1078, 134, 'coherent drift', '同向相干累积', 11.5, '#466a60', 500, 'middle')}

  <!-- Bottom band: BayesDiff -->
  <rect x="428" y="162" width="710" height="128" rx="5" fill="#fcf5f1" stroke="#e4c9ba" stroke-width="1"/>
  ${biText(446, 185, 'BayesDiff · integrates θ out at every step → independent per-step noise', 'BayesDiff · 每步先边缘化积分 θ → 等效每步独立重抽噪声', 14, '#a65532', 650, 'start')}

  <g fill="#ffffff" stroke="#be6a43" stroke-width="1.2">
    <rect x="615" y="196" width="74" height="24" rx="4"/>
    <rect x="769" y="196" width="74" height="24" rx="4"/>
    <rect x="955" y="196" width="74" height="24" rx="4"/>
  </g>
  <text x="652" y="212" text-anchor="middle" font-size="11.5" fill="#a65532" ${SERIF}>∫ dθ  (i=0)</text>
  <text x="806" y="212" text-anchor="middle" font-size="11.5" fill="#a65532" ${SERIF}>∫ dθ  (i=1)</text>
  <text x="992" y="212" text-anchor="middle" font-size="11.5" fill="#a65532" ${SERIF}>∫ dθ  (i=T−1)</text>
  <line x1="696" y1="208" x2="762" y2="208" stroke="#dfb9a3" stroke-width="1.4" stroke-dasharray="3 4"/>
  <text x="729" y="212" text-anchor="middle" font-size="13" fill="#be6a43" font-weight="700">×</text>
  <line x1="850" y1="208" x2="948" y2="208" stroke="#dfb9a3" stroke-width="1.4" stroke-dasharray="3 4"/>
  <text x="899" y="212" text-anchor="middle" font-size="13" fill="#be6a43" font-weight="700">×</text>

  <line x1="652" y1="220" x2="652" y2="244" stroke="#be6a43" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>
  <line x1="806" y1="220" x2="806" y2="244" stroke="#be6a43" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>
  <line x1="992" y1="220" x2="992" y2="244" stroke="#be6a43" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>

  <circle cx="516" cy="262" r="14" fill="#ffffff" stroke="#be6a43" stroke-width="1.6"/>
  <text x="516" y="267" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">0</tspan></text>
  <line x1="532" y1="262" x2="634" y2="262" stroke="#be6a43" stroke-width="1.6" marker-end="url(#cd-arr-c)"/>
  <circle cx="652" cy="262" r="14" fill="#ffffff" stroke="#be6a43" stroke-width="1.6"/>
  <text x="652" y="267" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">1</tspan></text>
  <line x1="668" y1="262" x2="788" y2="262" stroke="#be6a43" stroke-width="1.6" marker-end="url(#cd-arr-c)"/>
  <circle cx="806" cy="262" r="14" fill="#ffffff" stroke="#be6a43" stroke-width="1.6"/>
  <text x="806" y="267" text-anchor="middle" font-size="13.5" fill="#1e3238" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">2</tspan></text>
  <line x1="822" y1="262" x2="892" y2="262" stroke="#be6a43" stroke-width="1.6" stroke-dasharray="4 4"/>
  <text x="907" y="266" text-anchor="middle" font-size="16" fill="#be6a43">…</text>
  <line x1="922" y1="262" x2="974" y2="262" stroke="#be6a43" stroke-width="1.6" marker-end="url(#cd-arr-c)"/>
  <circle cx="992" cy="262" r="14" fill="#be6a4318" stroke="#be6a43" stroke-width="1.9"/>
  <text x="992" y="267" text-anchor="middle" font-size="13.5" fill="#a65532" font-weight="700" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">T</tspan></text>
  ${biText(1078, 258, 'Cov(xᵢ, δθ) ≡ 0', 'Cov(xᵢ, δθ) ≡ 0', 13, '#a65532', 700, 'middle')}
  ${biText(1078, 276, 'O(1/T) collapse', '方差 O(1/T) 坍缩', 11.5, '#7c4c34', 500, 'middle')}
</svg>`;
}

/**
 * Slide 08: Geometric 1D visual contrast — summing squares (1/T) vs. summing amplitudes then squaring (O(1)).
 */
function renderCoherent1D(): string {
  return `<svg viewBox="0 0 1120 164" role="img" aria-label="Incoherent per-step variance sum scales as 1/T whereas coherent amplitude sum scales as O(1)" ${SVG_NS}>
  <defs>
    <marker id="ch-arr-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#be6a43"/>
    </marker>
    <marker id="ch-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#2e856e"/>
    </marker>
  </defs>

  <rect x="6" y="6" width="540" height="152" rx="6" fill="#fcf5f1" stroke="#e4c9ba" stroke-width="1.1"/>
  ${biText(24, 32, 'Cᵢ ≡ 0 (BayesDiff): add squares as variances', 'Cᵢ ≡ 0（BayesDiff）：先平方再按方差累加', 14.5, '#a65532', 650, 'start')}
  <g stroke="#be6a43" stroke-width="2.3" fill="none">
    <line x1="34" y1="84" x2="70" y2="84" marker-end="url(#ch-arr-c)"/>
    <line x1="86" y1="84" x2="122" y2="84" marker-end="url(#ch-arr-c)"/>
    <line x1="138" y1="84" x2="174" y2="84" marker-end="url(#ch-arr-c)"/>
    <line x1="214" y1="84" x2="250" y2="84" marker-end="url(#ch-arr-c)"/>
  </g>
  <text x="193" y="88" text-anchor="middle" font-size="16" fill="#be6a43">…</text>
  <text x="52" y="71" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="104" y="71" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="156" y="71" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="232" y="71" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="290" y="89" text-anchor="middle" font-size="18" fill="#be6a43" font-weight="700">⇒</text>
  <rect x="320" y="72" width="46" height="24" rx="4" fill="#be6a4320" stroke="#be6a43" stroke-width="1.5"/>
  <text x="343" y="89" text-anchor="middle" font-size="12.5" fill="#a65532" font-weight="700" ${SERIF}>1/T</text>
  <text x="376" y="89" font-size="15" fill="#a65532" font-weight="700" ${SERIF}>T · Δt²σ² = σ² / T → 0</text>
  ${biText(24, 138, 'T independent injections of size Δt² vanish as T grows', 'T 次 Δt² 大小的独立方差注入，步数一多即趋近于零', 12.5, '#6f5243', 500, 'start')}

  <rect x="574" y="6" width="540" height="152" rx="6" fill="#edf6f2" stroke="#b9d6c8" stroke-width="1.1"/>
  ${biText(592, 32, 'Carrying Cᵢ (CoMP): add amplitudes before squaring', '携带 Cᵢ（CoMP）：先沿同向叠加振幅再平方', 14.5, '#28645b', 650, 'start')}
  <g stroke="#2e856e" stroke-width="2.5" fill="none">
    <line x1="602" y1="84" x2="644" y2="84" marker-end="url(#ch-arr-t)"/>
    <line x1="647" y1="84" x2="689" y2="84" marker-end="url(#ch-arr-t)"/>
    <line x1="692" y1="84" x2="734" y2="84" marker-end="url(#ch-arr-t)"/>
    <line x1="737" y1="84" x2="779" y2="84" marker-end="url(#ch-arr-t)"/>
    <line x1="782" y1="84" x2="824" y2="84" marker-end="url(#ch-arr-t)"/>
  </g>
  <text x="623" y="71" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="668" y="71" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="713" y="71" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="758" y="71" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="803" y="71" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <path d="M602 97 V104 H824 V97" fill="none" stroke="#2e856e" stroke-width="1.3"/>
  <text x="713" y="118" text-anchor="middle" font-size="11.5" fill="#28645b" ${SERIF}>T · Δt · δu = 1 · δu</text>
  <text x="860" y="89" text-anchor="middle" font-size="18" fill="#2e856e" font-weight="700">⇒</text>
  <rect x="890" y="72" width="96" height="24" rx="4" fill="#2e856e1c" stroke="#2e856e" stroke-width="1.7"/>
  <text x="938" y="89" text-anchor="middle" font-size="14" fill="#28645b" font-weight="700" ${SERIF}>(TΔt)²σ² = σ²</text>
  <text x="1048" y="89" text-anchor="middle" font-size="15" fill="#28645b" font-weight="700" ${SERIF}>= O(1)</text>
  ${biText(592, 138, 'Same δθ aligns all T steps; cross terms AᵢCᵢBᵢᵀ + BᵢCᵢᵀAᵢᵀ restore O(1)', '同一权重偏离使 T 步对齐叠加；交叉项 AᵢCᵢBᵢᵀ + BᵢCᵢᵀAᵢᵀ 精确补回 O(1)', 12.5, '#2c5c4e', 500, 'start')}
</svg>`;
}

const COMP_DIAGRAMS: Record<string, () => string> = {
  'laplace-bayesdiff': renderLaplaceBayesDiff,
  'coherent-1d': renderCoherent1D,
};

export function renderCompDiagram(id: string): string {
  const fn = COMP_DIAGRAMS[id];
  if (!fn) throw new Error(`Unknown CoMP diagram: ${id}`);
  return fn();
}
