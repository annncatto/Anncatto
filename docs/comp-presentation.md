# CoMP 网页 PPT · 来源与编排（9 页四段式精炼版）

## 版本与范围

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方项目页](https://comp-uq.github.io/comp-uq/)。
- 许可证：arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），全部 15 幅论文原图在工具栏「原图 / Figures」完整保留归属。

## 中心论述与编排结构

沿用网站原生浅色纸面主题与 OpenWAM PPT 标题页规范（`.paper-title-page`），正文按**「1 · 提出问题 → 2 · 解决思路 → 3 · 核心创新 → 4 · 评估与结论」**四段式展开，共 9 页（兼容原 14 页全部哈希锚点）：

| 页 | 锚点（兼容别名） | 所属部分 | 页面任务 | 主图 / 有意义交互 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `c-title` | 标题页 | OpenWAM 式简洁标题页、核心副标题与全局概览主图 | 原图 1（`figure-01.webp` 全宽主图） |
| 2 | `c-problem` (`c-setup`, `c-collapse`) | 1 · 提出问题 | 流匹配单模型 UQ 痛点与 BayesDiff 丢弃 $C_i$ 导致的 $O(1/T)$ 方差坍缩 | 原图 1(d) + 欧拉步数 $T\in\{10..400\}$ 实测后验方差还原率联动标尺 |
| 3 | `c-comp` (`c-approach`) | 2 · 解决思路 | 联合线性化携带状态—权重互协方差 $C_i$，由方差累加（$1/T$）转为相干振幅叠加（$O(1)$） | 原生双行振幅/方差展开结构对照 SVG + CoMP 闭式递推式 |
| 4 | `c-ekf-ukf` | 3 · 核心创新（1/2） | 两种状态传播算子（CoMP-EKF 局部雅可比 vs CoMP-UKF 确定性 sigma 点）与跨步末端指标 $U_{\mathrm{endpoint}}$ | 并列算法卡片 + EKF / UKF 机制与大模型开销对比切换 |
| 5 | `c-aughead` | 3 · 核心创新（2/2） | 零重训拼接预计算 VLM 观测嵌入 $c(o)$ 消除末层特征坍缩（动作逐位不变、轻量存储） | 原生零重训特征拓宽架构 SVG + 三类策略后验体积表 |
| 6 | `c-q1-calib` (`c-q1-ranking`) | 4 · 评估与结论（1/4） | robomimic 6,000 样本后验校准精度与跨步数 $T=50..400$ 样本排序稳定性 | 原图 2 + 原图 7 同页并列对照 |
| 7 | `c-q3-fiper` (`c-q2-lang`) | 4 · 评估与结论（2/4） | RoboLab 零样本语言模糊度响应与 FIPER 运行期故障早期预警（LIBERO-90 三项第一） | 原图 3 + 原图 4 同页并列对照 |
| 8 | `c-q4-save` | 4 · 评估与结论（3/4） | LIBERO-10 微调数据筛选（+3.5 pp、78 条达标胜双模型集成）与端到端步数消融 | 原图 14 + 表 6（$T=10\to 50$ 下 BayesDiff 跌至 −2.9 pp vs CoMP 稳定） |
| 9 | `c-takeaways` (`c-cost`) | 4 · 评估与结论（4/4） | A100 推理延迟 / 显存边界（表 1，$D=Hd_a$）与三项核心工程结论 | 表 1 + 三栏机制/落地/演进卡片 |
