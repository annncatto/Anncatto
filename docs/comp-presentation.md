# CoMP 网页 PPT · 来源与编排（13 页组会分享版）

## 版本与范围

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方项目页](https://comp-uq.github.io/comp-uq/)。
- 许可证：arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），全部 15 幅原图在工具栏「原图 / Figures」与验证卡片链接中保留完整归属。

## 组会分享设计原则（参考 OpenWAM）

- **看屏抓核心，口述补细节**：正文大幅脱水、杜绝同页重复与大段长句，详细口语化过渡归位到 [CoMP.html](../content/CoMP.html) 提示稿。
- **理论逐页拆开 + 直觉台阶 + 高频追问钩子**：前半段（03–11 页）完整拆开流匹配策略、偶然 vs 认知不确定性、末层 Laplace、BayesDiff 漏洞、Theorem 1 坍缩（含扩散 SDE 掩盖机制）、1D 标量直觉与 Theorem 2、EKF/UKF 与观测增强头。
- **验证极简速览**：第 12–13 页不放占版面的大柱状图与冗杂数值，用 3 秒可读的四项核心结论卡与三条工程边界清晰收尾（原图随时一键打开）。
- **全屏版式自洽**：所有标题控制在 12 中文字以内杜绝 `1920×1080` 单字折行；`.comp-diagram-figure` 紧贴图注消除全屏断层空白；混排左右分栏、双行对照、1D/矩阵双证与四宫格卡片。

| 页 | 锚点（兼容别名） | 所属章节 | 核心任务 / 组会钩子 |
| :-: | :--- | :--- | :--- |
| 1 | `c-title` | 标题页 | 封面与图 1 全局现象剧透 |
| 2 | `c-overview` | 总览页 | 核心问题、三项并列贡献与三条洞见 |
| 3 | `c-flow-policy` (`c-setup`) | 背景与问题（1/5） | 流匹配 VLA 推理链与“平滑动作 ≠ 可靠”的部署盲区 |
| 4 | `c-epistemic` | 背景与问题（2/5） | 直击“多采 $x_0$ 为何不算认知不确定性”，对比三条估计路线 |
| 5 | `c-laplace` | 背景与问题（3/5） | 左右分栏：冻结主干线性末层 KFAC 后验与“单次 $\delta\theta$ 贯穿全程”约束 |
| 6 | `c-bayesdiff` | 背景与问题（4/5） | 上下对照图直戳 BayesDiff 每步边缘化隐含令 $C_i \equiv 0$ |
| 7 | `c-collapse` (`c-problem`) | 背景与问题（5/5） | Theorem 1 $O(1/T)$ 上界、推论 2 解答“为何扩散 SDE 没露馅” + 图 1(d) 步数切换 |
| 8 | `c-comp` (`c-approach`) | CoMP 方法（1/4） | 联合块线性化（单位块 $I$）与闭式 $(m_i, P_i, C_i)$ 递推 |
| 9 | `c-coherent` | CoMP 方法（2/4） | 5 秒 1D 标量直觉（$T\Delta t^2$ vs $(T\Delta t)^2$）+ 矩阵展开对照 + 图 1(a–c) |
| 10 | `c-ekf-ukf` | CoMP 方法（3/4） | 零重复对比 EKF（反传）vs UKF（单批前向 sigma 点）+ $U_{\mathrm{endpoint}}$ |
| 11 | `c-aughead` | CoMP 方法（4/4） | 直击“只修传播为何不够”→ 特征坍缩、对比 LULA 与复用 $c(o)$ 方差保证 |
| 12 | `c-validation` (`c-q1-calib` 等) | 验证与总结（1/2） | 3 秒速览 Q1–Q4 核心结论（含“分位数救不了排序”等关键发现 + 原图入口） |
| 13 | `c-takeaways` (`c-cost`) | 验证与总结（2/2） | 三条结构/计算边界、两类即插即用场景与一句话收束 |
