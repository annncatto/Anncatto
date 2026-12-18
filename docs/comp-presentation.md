# CoMP 网页 PPT · 来源与编排（12 页组会分享版）

## 版本与范围

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方项目页](https://comp-uq.github.io/comp-uq/)。
- 许可证：arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），全部 15 幅原图在工具栏「原图 / Figures」与验证卡片链接中保留完整归属。

## 组会分享设计原则（参考 OpenWAM）

- **第 2 页用大白话建立故事地图**：不在开场提前抛出未定义的数学符号（$C_i$、$B_i$、$c(o)$、KFAC、sigma 点），先让听众无障碍看懂问题与三步脉络。
- **把流匹配当默认常识一笔带过**：不再为流匹配单开一页，合并入第 3 页作为 1 行背景设定，直奔“为何多采 $x_0$ 不算认知不确定性”与三条估计路线对照。
- **理论拆开 + 直觉台阶 + 高频追问**：第 3–10 页按 `4 + 4` 节奏拆清末层 Laplace、BayesDiff 漏洞、Theorem 1 与扩散 SDE 掩盖机制、联合线性化、1D 标量直觉与 Theorem 2、EKF/UKF 与观测增强头。
- **验证极简速览**：第 11–12 页去大结果图、去冗杂小数，用 3 秒可读的四项核心结论卡与工程边界收尾（原图随时一键查看）。

| 页 | 锚点（兼容别名） | 所属章节 | 核心任务 / 组会钩子 |
| :-: | :--- | :--- | :--- |
| 1 | `c-title` | 标题页 | 封面与图 1 全局现象剧透 |
| 2 | `c-overview` | 总览页 | 大白话版核心问题、三步脉络与三条直觉解答（零前置符号堆砌） |
| 3 | `c-epistemic` (`c-flow-policy`, `c-setup`) | 背景与问题（1/4） | 一行交代流匹配符号设定，直击“多采 $x_0$ 为何不算认知不确定性”并对比三条路线 |
| 4 | `c-laplace` | 背景与问题（2/4） | 左右分栏：冻结主干线性末层 KFAC 后验与“单次 $\delta\theta$ 贯穿全程”约束 |
| 5 | `c-bayesdiff` | 背景与问题（3/4） | 上下对照图直戳 BayesDiff 每步边缘化隐含令 $C_i \equiv 0$ |
| 6 | `c-collapse` (`c-problem`) | 背景与问题（4/4） | Theorem 1 $O(1/T)$ 上界、推论 2 解答“为何扩散 SDE 没露馅” + 图 1(d) 步数切换 |
| 7 | `c-comp` (`c-approach`) | CoMP 方法（1/4） | 联合块线性化（单位块 $I$）与闭式 $(m_i, P_i, C_i)$ 递推 |
| 8 | `c-coherent` | CoMP 方法（2/4） | 5 秒 1D 标量直觉（$T\Delta t^2$ vs $(T\Delta t)^2$）+ 矩阵展开对照 + 图 1(a–c) |
| 9 | `c-ekf-ukf` | CoMP 方法（3/4） | 零重复对比 EKF（反传）vs UKF（单批前向 sigma 点）+ $U_{\mathrm{endpoint}}$ |
| 10 | `c-aughead` | CoMP 方法（4/4） | 直击“只修传播为何不够”→ 特征坍缩、对比 LULA 与复用 $c(o)$ 方差保证 |
| 11 | `c-validation` (`c-q1-calib` 等) | 验证与总结（1/2） | 3 秒速览 Q1–Q4 核心结论（含“分位数救不了排序”等关键发现 + 原图入口） |
| 12 | `c-takeaways` (`c-cost`) | 验证与总结（2/2） | 三条结构/计算边界、两类即插即用场景与一句话收束 |
