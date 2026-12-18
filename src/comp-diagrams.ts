// Minimalist geometric SVG illustrations for the CoMP reading-group presentation,
// harmonized with the official CoMP technical report's visual language (Saavedra-Ruiz et al.).

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';
const FONT = "font-family=\"'IBM Plex Sans','Noto Sans SC',sans-serif\"";
const SERIF = "font-family=\"Georgia,'Times New Roman',serif\"";

function biText(
  x: number,
  y: number,
  en: string,
  zh: string,
  size: number,
  fill = '#17312f',
  weight = 500,
  anchor: 'start' | 'middle' | 'end' = 'middle',
): string {
  const attrs = `x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" ${FONT}`;
  return `<text ${attrs} lang="en">${en}</text><text ${attrs} lang="zh-CN">${zh}</text>`;
}

/**
 * Slide 04: Last-layer Laplace posterior (left) & True single weight draw vs. BayesDiff per-step marginalization (right).
 * Clean geometric style matching the CoMP technical report: Gaussian bell + ODE step chains.
 */
function renderLaplaceBayesDiff(): string {
  return `<svg viewBox="0 0 1160 315" role="img" aria-label="Last-layer Laplace posterior feeding the ODE chain, contrasting one shared weight draw against BayesDiff per-step marginalization" ${SVG_NS}>
  <defs>
    <marker id="cd-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#007a69"/>
    </marker>
    <marker id="cd-arr-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#b96742"/>
    </marker>
    <marker id="cd-arr-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#64736d"/>
    </marker>
  </defs>

  <!-- Left column: Last-layer Laplace posterior -->
  <rect x="8" y="8" width="356" height="299" rx="14" fill="#f7faf7" stroke="#d5e1da" stroke-width="1.2"/>
  ${biText(28, 36, '1 · Last-layer Laplace posterior', '1 · 末层 Laplace 后验', 14.5, '#007a69', 700, 'start')}
  ${biText(28, 56, 'Backbone frozen · curvature fit on linear head', '冻结主干 · 仅在线性速度头上拟合曲率', 12, '#64736d', 500, 'start')}

  <!-- Gaussian bell (from official report motif) -->
  <path d="M44 176 H328" stroke="#b9c9bc" stroke-width="1.3"/>
  <path d="M44 175 C98 175 112 173 132 132 C152 88 164 72 186 72 C208 72 220 88 240 132 C260 173 274 175 328 175"
        fill="#007a6918" stroke="#007a69" stroke-width="2.4"/>
  <path d="M186 72 V176" stroke="#8ab6a5" stroke-width="1.3" stroke-dasharray="4 4"/>
  <circle cx="186" cy="176" r="5" fill="#007a69"/>
  <text x="186" y="198" text-anchor="middle" font-size="14" fill="#17312f" ${SERIF}>θ<tspan baseline-shift="sub" font-size="10">MAP</tspan></text>
  <text x="278" y="102" text-anchor="middle" font-size="22" fill="#007a69" ${SERIF}>Σ<tspan baseline-shift="sub" font-size="13">θ</tspan></text>

  <!-- Width indicator -->
  <path d="M138 144 H234" stroke="#007a69" stroke-width="1.4" stroke-dasharray="3 3"/>
  <circle cx="138" cy="144" r="3" fill="#007a69"/>
  <circle cx="234" cy="144" r="3" fill="#007a69"/>
  <rect x="148" y="121" width="76" height="19" rx="5" fill="#f7faf7"/>
  <text x="186" y="135" text-anchor="middle" font-size="11.5" fill="#007a69" ${SERIF}>δθ = θ − θ<tspan baseline-shift="sub" font-size="8.5">MAP</tspan></text>

  <!-- Linear head note strip -->
  <line x1="28" y1="224" x2="344" y2="224" stroke="#dce6df" stroke-width="1"/>
  <text x="186" y="252" text-anchor="middle" font-size="16" fill="#17312f" ${SERIF}>u<tspan baseline-shift="sub" font-size="11">θ</tspan>(x, t) = θ φ(x, t)</text>
  ${biText(186, 278, 'Linear head ⇒ analytic weight Jacobian Jᶿ', '线性末层 ⇒ 权重雅可比 Jᶿ 解析可得', 12.5, '#4c625b', 500, 'middle')}

  <!-- Connector arrow -->
  <line x1="369" y1="158" x2="405" y2="158" stroke="#64736d" stroke-width="2" marker-end="url(#cd-arr-g)"/>

  <!-- Right column: True posterior chain vs. BayesDiff per-step marginalization -->
  <rect x="414" y="8" width="738" height="299" rx="14" fill="#ffffff" stroke="#d5e1da" stroke-width="1.2"/>

  <!-- Top band: True posterior trajectory -->
  <rect x="430" y="22" width="706" height="126" rx="10" fill="#f3faf6" stroke="#c7dfd2" stroke-width="1"/>
  ${biText(448, 45, 'True posterior rollout · ONE fixed δθ across all T steps', '真实后验轨迹 · 同一组固定 δθ 贯穿全部 T 步', 14, '#007a69', 700, 'start')}

  <!-- Shared single δθ rail -->
  <rect x="448" y="57" width="104" height="28" rx="14" fill="#007a69"/>
  <text x="500" y="76" text-anchor="middle" font-size="13.5" fill="#ffffff" font-weight="600" ${SERIF}>δθ ~ N(0, Σ<tspan baseline-shift="sub" font-size="9.5">θ</tspan>)</text>
  <path d="M552 71 H1018" stroke="#007a69" stroke-width="1.8"/>
  <line x1="652" y1="71" x2="652" y2="104" stroke="#007a69" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>
  <line x1="806" y1="71" x2="806" y2="104" stroke="#007a69" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>
  <line x1="992" y1="71" x2="992" y2="104" stroke="#007a69" stroke-width="1.6" marker-end="url(#cd-arr-t)"/>

  <!-- State chain -->
  <circle cx="516" cy="122" r="14" fill="#ffffff" stroke="#007a69" stroke-width="1.8"/>
  <text x="516" y="127" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">0</tspan></text>
  <line x1="532" y1="122" x2="634" y2="122" stroke="#007a69" stroke-width="1.8" marker-end="url(#cd-arr-t)"/>
  <circle cx="652" cy="122" r="14" fill="#ffffff" stroke="#007a69" stroke-width="1.8"/>
  <text x="652" y="127" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">1</tspan></text>
  <line x1="668" y1="122" x2="788" y2="122" stroke="#007a69" stroke-width="1.8" marker-end="url(#cd-arr-t)"/>
  <circle cx="806" cy="122" r="14" fill="#ffffff" stroke="#007a69" stroke-width="1.8"/>
  <text x="806" y="127" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">2</tspan></text>
  <line x1="822" y1="122" x2="892" y2="122" stroke="#007a69" stroke-width="1.8" stroke-dasharray="4 4"/>
  <text x="907" y="126" text-anchor="middle" font-size="16" fill="#007a69">…</text>
  <line x1="922" y1="122" x2="974" y2="122" stroke="#007a69" stroke-width="1.8" marker-end="url(#cd-arr-t)"/>
  <circle cx="992" cy="122" r="14" fill="#007a6918" stroke="#007a69" stroke-width="2.1"/>
  <text x="992" y="127" text-anchor="middle" font-size="13.5" fill="#007a69" font-weight="700" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">T</tspan></text>
  ${biText(1078, 118, 'Cov(xᵢ, δθ) ≠ 0', 'Cov(xᵢ, δθ) ≠ 0', 13, '#007a69', 700, 'middle')}
  ${biText(1078, 136, 'coherent drift', '同向相干累积', 11.5, '#43695c', 500, 'middle')}

  <!-- Bottom band: BayesDiff per-step marginalization -->
  <rect x="430" y="164" width="706" height="128" rx="10" fill="#fdf6f1" stroke="#e8cfc0" stroke-width="1"/>
  ${biText(448, 187, 'BayesDiff · integrates θ out at every step → independent per-step noise', 'BayesDiff · 每步先边缘化积分 θ → 等效每步独立重抽噪声', 14, '#b96742', 700, 'start')}

  <!-- Separate marginalized bubbles -->
  <g fill="#ffffff" stroke="#b96742" stroke-width="1.3">
    <rect x="615" y="198" width="74" height="24" rx="12"/>
    <rect x="769" y="198" width="74" height="24" rx="12"/>
    <rect x="955" y="198" width="74" height="24" rx="12"/>
  </g>
  <text x="652" y="214" text-anchor="middle" font-size="11.5" fill="#b96742" ${SERIF}>∫ dθ  (i=0)</text>
  <text x="806" y="214" text-anchor="middle" font-size="11.5" fill="#b96742" ${SERIF}>∫ dθ  (i=1)</text>
  <text x="992" y="214" text-anchor="middle" font-size="11.5" fill="#b96742" ${SERIF}>∫ dθ  (i=T−1)</text>
  <!-- Broken cross-links -->
  <line x1="696" y1="210" x2="762" y2="210" stroke="#dfb9a3" stroke-width="1.5" stroke-dasharray="3 4"/>
  <text x="729" y="214" text-anchor="middle" font-size="13" fill="#b96742" font-weight="700">×</text>
  <line x1="850" y1="210" x2="948" y2="210" stroke="#dfb9a3" stroke-width="1.5" stroke-dasharray="3 4"/>
  <text x="899" y="214" text-anchor="middle" font-size="13" fill="#b96742" font-weight="700">×</text>

  <line x1="652" y1="222" x2="652" y2="246" stroke="#b96742" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>
  <line x1="806" y1="222" x2="806" y2="246" stroke="#b96742" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>
  <line x1="992" y1="222" x2="992" y2="246" stroke="#b96742" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#cd-arr-c)"/>

  <!-- State chain -->
  <circle cx="516" cy="264" r="14" fill="#ffffff" stroke="#b96742" stroke-width="1.7"/>
  <text x="516" y="269" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">0</tspan></text>
  <line x1="532" y1="264" x2="634" y2="264" stroke="#b96742" stroke-width="1.7" marker-end="url(#cd-arr-c)"/>
  <circle cx="652" cy="264" r="14" fill="#ffffff" stroke="#b96742" stroke-width="1.7"/>
  <text x="652" y="269" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">1</tspan></text>
  <line x1="668" y1="264" x2="788" y2="264" stroke="#b96742" stroke-width="1.7" marker-end="url(#cd-arr-c)"/>
  <circle cx="806" cy="264" r="14" fill="#ffffff" stroke="#b96742" stroke-width="1.7"/>
  <text x="806" y="269" text-anchor="middle" font-size="13.5" fill="#17312f" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">2</tspan></text>
  <line x1="822" y1="264" x2="892" y2="264" stroke="#b96742" stroke-width="1.7" stroke-dasharray="4 4"/>
  <text x="907" y="268" text-anchor="middle" font-size="16" fill="#b96742">…</text>
  <line x1="922" y1="264" x2="974" y2="264" stroke="#b96742" stroke-width="1.7" marker-end="url(#cd-arr-c)"/>
  <circle cx="992" cy="264" r="14" fill="#b9674218" stroke="#b96742" stroke-width="2"/>
  <text x="992" y="269" text-anchor="middle" font-size="13.5" fill="#b96742" font-weight="700" ${SERIF}>x<tspan baseline-shift="sub" font-size="9.5">T</tspan></text>
  ${biText(1078, 260, 'Cov(xᵢ, δθ) ≡ 0', 'Cov(xᵢ, δθ) ≡ 0', 13, '#b96742', 700, 'middle')}
  ${biText(1078, 278, 'O(1/T) collapse', '方差 O(1/T) 坍缩', 11.5, '#7c4c34', 500, 'middle')}
</svg>`;
}

/**
 * Slide 08: Geometric 1D visual contrast — summing squares (incoherent, 1/T) vs. summing amplitudes then squaring (coherent, O(1)).
 */
function renderCoherent1D(): string {
  return `<svg viewBox="0 0 1120 172" role="img" aria-label="Incoherent per-step variance sum scales as 1/T whereas coherent amplitude sum scales as O(1)" ${SVG_NS}>
  <defs>
    <marker id="ch-arr-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#b96742"/>
    </marker>
    <marker id="ch-arr-t" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 1 L9 5 L0 9 Z" fill="#007a69"/>
    </marker>
  </defs>

  <!-- Left: Incoherent (C_i = 0) -->
  <rect x="6" y="6" width="540" height="160" rx="12" fill="#fdf6f1" stroke="#e8cfc0" stroke-width="1.2"/>
  ${biText(26, 33, 'Cᵢ ≡ 0 (BayesDiff): add squares as variances', 'Cᵢ ≡ 0（BayesDiff）：先平方再按方差累加', 14.5, '#b96742', 700, 'start')}
  <!-- Small orthogonal/uncorrelated steps -->
  <g stroke="#b96742" stroke-width="2.4" fill="none">
    <line x1="36" y1="88" x2="72" y2="88" marker-end="url(#ch-arr-c)"/>
    <line x1="88" y1="88" x2="124" y2="88" marker-end="url(#ch-arr-c)"/>
    <line x1="140" y1="88" x2="176" y2="88" marker-end="url(#ch-arr-c)"/>
    <line x1="216" y1="88" x2="252" y2="88" marker-end="url(#ch-arr-c)"/>
  </g>
  <text x="195" y="92" text-anchor="middle" font-size="16" fill="#b96742">…</text>
  <text x="54" y="75" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="106" y="75" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="158" y="75" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="234" y="75" text-anchor="middle" font-size="11.5" fill="#7c4c34" ${SERIF}>Δt²σ²</text>
  <text x="292" y="93" text-anchor="middle" font-size="18" fill="#b96742" font-weight="700">⇒</text>
  <!-- Tiny resulting bar -->
  <rect x="322" y="76" width="46" height="24" rx="5" fill="#b9674224" stroke="#b96742" stroke-width="1.6"/>
  <text x="345" y="93" text-anchor="middle" font-size="12.5" fill="#b96742" font-weight="700" ${SERIF}>1/T</text>
  <text x="378" y="93" font-size="15" fill="#b96742" font-weight="700" ${SERIF}>T · Δt²σ² = σ² / T → 0</text>
  ${biText(26, 144, 'T independent injections of size Δt² vanish as T grows', 'T 次 Δt² 大小的独立方差注入，步数一多即趋近于零', 12.5, '#6f5243', 500, 'start')}

  <!-- Right: Coherent (CoMP) -->
  <rect x="574" y="6" width="540" height="160" rx="12" fill="#f3faf6" stroke="#c3ddd1" stroke-width="1.2"/>
  ${biText(594, 33, 'Carrying Cᵢ (CoMP): add amplitudes before squaring', '携带 Cᵢ（CoMP）：先沿同向叠加振幅再平方', 14.5, '#007a69', 700, 'start')}
  <!-- Head-to-tail coherent chain -->
  <g stroke="#007a69" stroke-width="2.6" fill="none">
    <line x1="604" y1="88" x2="646" y2="88" marker-end="url(#ch-arr-t)"/>
    <line x1="649" y1="88" x2="691" y2="88" marker-end="url(#ch-arr-t)"/>
    <line x1="694" y1="88" x2="736" y2="88" marker-end="url(#ch-arr-t)"/>
    <line x1="739" y1="88" x2="781" y2="88" marker-end="url(#ch-arr-t)"/>
    <line x1="784" y1="88" x2="826" y2="88" marker-end="url(#ch-arr-t)"/>
  </g>
  <text x="625" y="75" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="670" y="75" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="715" y="75" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="760" y="75" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <text x="805" y="75" text-anchor="middle" font-size="11.5" fill="#2c6050" ${SERIF}>Δt·δu</text>
  <!-- Bracket under coherent sum -->
  <path d="M604 101 V108 H826 V101" fill="none" stroke="#007a69" stroke-width="1.3"/>
  <text x="715" y="122" text-anchor="middle" font-size="11.5" fill="#007a69" ${SERIF}>T · Δt · δu = 1 · δu</text>
  <text x="862" y="93" text-anchor="middle" font-size="18" fill="#007a69" font-weight="700">⇒</text>
  <rect x="892" y="76" width="96" height="24" rx="5" fill="#007a6922" stroke="#007a69" stroke-width="1.8"/>
  <text x="940" y="93" text-anchor="middle" font-size="14" fill="#007a69" font-weight="700" ${SERIF}>(TΔt)²σ² = σ²</text>
  <text x="1050" y="93" text-anchor="middle" font-size="15" fill="#007a69" font-weight="700" ${SERIF}>= O(1)</text>
  ${biText(594, 144, 'Same δθ aligns all T steps; cross terms AᵢCᵢBᵢᵀ + BᵢCᵢᵀAᵢᵀ restore O(1)', '同一权重偏离使 T 步对齐叠加；交叉项 AᵢCᵢBᵢᵀ + BᵢCᵢᵀAᵢᵀ 精确补回 O(1)', 12.5, '#2c5c4e', 500, 'start')}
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
