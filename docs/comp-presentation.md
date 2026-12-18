# CoMP 网页 PPT · 来源与编排（12 页原论文 / 技术报告风格版）

## 版本与来源

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方项目页 / 交互技术报告](https://comp-uq.github.io/comp-uq/)。
- 许可证与数据归属：
  - 全部 15 幅论文原图遵循 arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），保留于工具栏「原图 / Figures」与正文原图入口。
  - 二维流匹配步数坍缩实测网格（`T = 10..400`，seed 0，$M=4000$ 抽样）与 RoboLab 10 任务首帧语言模糊实测曲线提取自官方项目页（`solver-data.js`、`data.js`），网站设计遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)；所有概念示意画布均显式标注“机理示意图 / Conceptual illustration”，与实测数据清晰区分。

## 编排与视觉风格原则

- **忠实采用原论文与官方技术报告的措辞与动态图，同时严格统一至 Anncatto 平台浅色蓝绿视觉规范**：与 OpenWAM / GR00T 2 共用纯白底色、克制青绿与学术蓝层级（`#28645b` / `#4b9c80` / `#237ab2`）、虚线分栏（`.paper-divided`）、浅蓝原文引语条与浅绿结论条（`.paper-highlight`），无深色异质卡片或阴影套框。
- **五个紧扣机理的交互组件**：（1）第 3 页认知不确定性直觉动态画布（训练覆盖滑块 + 播放/暂停）；（2）第 5 页论文图 1 实测二维方差坍缩动态模拟器（$T=10\to 400$ 滑块、分档按钮与一键演示）；（3）第 7 页官方四步方法交互工作流；（4）第 9 页 EKF vs. UKF 非线性欧拉步传播交互画布（流场弯曲度滑块 + 模式切换）；（5）第 10 页 RoboLab 实测语言模糊交互对比（任务下拉 + 具体/默认/模糊切换）。所有动画遵循切页即停、后台暂停与 `prefers-reduced-motion` 静态回退。
- **理论充分拆解，实验验证简洁收束**：流匹配合并入第 3 页简明交代；第 2 页零未定义符号堆砌；第 11–12 页不放巨大结果柱状图与冗杂数值表，仅提炼 Q1–Q4 核心结论与工程边界，所有原图一键可查。

| 页 | 锚点（兼容别名） | 所属章节 | 页面任务与核心视觉 |
| :-: | :--- | :--- | :--- |
| 1 | `c-title` | 标题页 | 封面、论文一句话定位与原图 1 全局现象 |
| 2 | `c-overview` | 概览页 | 技术报告 “CoMP at a glance” 四支柱 + 三段阅读路标（零前置符号） |
| 3 | `c-epistemic` (`c-flow-policy`, `c-setup`) | 背景与问题（1/4） | **动态画布 1**（同一初始噪声、不同权重轨迹 + 训练覆盖滑块）+ 流匹配简述与认知/偶然区分 |
| 4 | `c-laplace` (`c-bayesdiff`) | 背景与问题（2/4） | 高斯后验钟形图 + 真实单次 $\delta\theta$ 轨迹 vs. BayesDiff 每步边缘化对照（Eq. 4, 6–8） |
| 5 | `c-collapse-demo` (`c-problem`) | 背景与问题（3/4） | **动态画布 2**（论文图 1 实测 2D 数据，$T=10\to 400$ 同尺度对比）+ 核心观察色带 |
| 6 | `c-collapse` | 背景与问题（4/4） | Theorem 1 $O(1/T)$ 证明（Eq. 9–10）、推论 1–2（满协方差与扩散 SDE）+ 论文图 1(d) |
| 7 | `c-comp` (`c-approach`) | CoMP 方法（1/4） | **交互四步流**（拟合后验 → 固定噪声 → 块协方差联合传播 → 终点得分，Eq. 11–14） |
| 8 | `c-coherent` | CoMP 方法（2/4） | 高亮交叉项公式 + 1D 振幅/方差叠加几何对照 + Prop. 2 与 Theorem 2 矩阵展开 |
| 9 | `c-ekf-ukf` | CoMP 方法（3/4） | **交互画布 4**（弯曲流场下 EKF 切线 vs. UKF $2D+1$ sigma 点传播）+ Alg. 1–2 对比 |
| 10 | `c-aughead` | CoMP 方法（4/4） | 特征坍缩与补零复用 $c(o)$（Eq. 5、方差不减）+ **RoboLab 实测语言模糊交互面板** |
| 11 | `c-validation` (`c-q1-calib` 等) | 验证与总结（1/2） | 2×2 编辑式四问核心结论（Q1–Q4，无巨幅结果图/小数表，原图一键弹出） |
| 12 | `c-takeaways` (`c-cost`) | 验证与总结（2/2） | 三项适用边界、两类当前落地场景与全篇一句话总结 |
