# CoMP 网页 PPT · 来源与编排（13 页理论展开版）

## 版本与范围

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方项目页](https://comp-uq.github.io/comp-uq/)。
- 许可证：arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），全部 15 幅论文原图在工具栏「原图 / Figures」与正文验证链接中保留完整归属。

## 中心论述与编排思路（参考 OpenWAM）

沿用 OpenWAM 的 `.paper-slide` / `.paper-compact-header` / `.paper-overview` 视觉体系与原生 SVG 图表规范（`src/comp-diagrams.ts`），把前半段的**背景、动机、前置原理、问题暴露与方法推导**逐概念拆开（第 3–11 页），让未读原文的听众也能顺着因果链一步步推导出核心思路；后半段**实验验证与工程边界**（第 12–13 页）去除占满版面的大实验结果图与冗杂数值，用简洁清晰的结构交代四组验证结论与适用范围（同时保留全部原图一键查看入口）。

| 页 | 锚点（兼容别名） | 所属章节 | 页面任务 | 主图 / 交互 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `c-title` | 标题页 | OpenWAM 式简洁标题页、副标题与核心现象总览 | 原图 1（`figure-01.webp`） |
| 2 | `c-overview` | 总览页 | 核心研究问题、三项并列贡献与三条思路洞见 | OpenWAM `.overview-research-grid` |
| 3 | `c-flow-policy` (`c-setup`) | 背景与问题（1/5） | 流匹配 VLA 的训练目标、条件编码与 $T$ 步欧拉动作块采样 | `{{comp:flow-policy}}` + Eq. 1–3 |
| 4 | `c-epistemic` | 背景与问题（2/5） | 区分偶然与认知不确定性，对比深度集成、事后采样与矩传播三条路线 | 路线对比表（对标 OpenWAM 第 3 页） |
| 5 | `c-laplace` | 背景与问题（3/5） | 冻结主干的末层 Laplace 后验、解析 $J^\theta$ 与“单次抽样 $\delta\theta$ 贯穿全程”的物理约束 | `{{comp:last-layer-laplace}}` + Eq. 4 |
| 6 | `c-bayesdiff` | 背景与问题（4/5） | BayesDiff 逐阶递推及其每步独立边缘化权重（$C_i \equiv 0$）的隐含漏洞 | `{{comp:bayesdiff-vs-true}}` + Eq. 6–8 |
| 7 | `c-collapse` (`c-problem`) | 背景与问题（5/5） | Prop. 1 迹分解、Theorem 1（$O(1/T)$ 方差坍缩）与推论 1–2（满协方差、扩散 SDE） | 原图 1(d) + 步数 $T$ 联动标尺 |
| 8 | `c-comp` (`c-approach`) | CoMP 方法（1/4） | 对 $(x_i,\theta)$ 联合线性化、单位块保持 $\delta\theta$ 恒定与 $(m_i,P_i,C_i)$ 闭式递推 | `{{comp:comp-block-step}}` + Eq. 11–14 |
| 9 | `c-coherent` | CoMP 方法（2/4） | Prop. 2 与 Theorem 2：先平方再求和（$1/T$）vs 先相干叠加振幅再平方（$O(1)$） | `{{comp:coherent-unroll}}` + 原图 1(a–c) |
| 10 | `c-ekf-ukf` | CoMP 方法（3/4） | 非线性传播实现对比（CoMP-EKF 局部雅可比 vs CoMP-UKF 无迹 sigma 点）与 $U_{\mathrm{endpoint}}$ | `{{comp:ekf-vs-ukf}}` + 路径聚焦切换 |
| 11 | `c-aughead` | CoMP 方法（4/4） | 末层特征坍缩、LULA 缺口与零重训复用 $c(o)$（动作不变 + 方差下界保证） | `{{comp:augmented-head}}` + Eq. 5, App. A.3 |
| 12 | `c-validation` (`c-q1-calib` 等) | 验证与总结（1/2） | 无大图、无数值堆砌的 2×2 卡片：简明总结 Q1–Q4 实验设置与结论（附原图入口） | 2×2 `.paper-panel` 卡片 + 原图 2/3/4/5/7/10/14 入口 |
| 13 | `c-takeaways` (`c-cost`) | 验证与总结（2/2） | 三条结构/计算边界、两类当前即插即用场景与回扣主线的总结 | 三栏局限 + 双栏落地 + 总结栏 |
