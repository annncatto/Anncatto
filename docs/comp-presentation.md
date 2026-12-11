# CoMP 网页 PPT · 来源与编排（精简 8 页动态版）

## 版本与范围

- 正式标题：*Coherent Moment Propagation: Epistemic Uncertainty for Pre-trained Robot Policies*。
- 作者：Miguel Saavedra-Ruiz（NVIDIA / Université de Montréal / Mila）、Anqi Li、Claudia D'Arpino、Alperen Degirmenci、Tucker Hermans（NVIDIA / University of Utah）、Fabio Ramos（NVIDIA / University of Sydney）。
- 版本与日期：`arXiv:2611.26855v1`，2026 年 11 月 19 日提交（PDF 共 33 页）。
- 主来源：[arXiv 页面](https://arxiv.org/abs/2611.26855)、[arXiv PDF](https://arxiv.org/pdf/2611.26855)、[官方技术报告页](https://comp-uq.github.io/comp-uq/)。
- 许可证：arXiv 非排他分发许可（[arXiv non-exclusive license 1.0](http://arxiv.org/licenses/nonexclusive-distrib/1.0/)），工具栏「原图 / Figures」完整保留全部 15 幅论文原图归属。

## 设计原则

参考 `https://comp-uq.github.io/comp-uq/` 技术报告风格，将原 14 页高密度论文推演精简为 **8 页高对比、少文字、强动态交互**的演讲幻灯片，同时通过 `data-slide-aliases` 保持旧锚点 100% 兼容。

## 逐页提纲（8 页）

| 页 | 锚点（兼容别名） | 核心信息 | 动态 / 交互组件 |
| :-: | :--- | :--- | :--- |
| 1 | `c-title` | 单策略零重训提取流匹配认知不确定性 + 四大速览指标 | **动态 ODE 轨迹分叉画布**：同一初始噪声 $x_0$ 下 24 条固定权重轨迹积分动画 + 场景熟悉度滑块 |
| 2 | `c-problem` (`c-collapse`) | BayesDiff 丢弃状态—权重耦合（$C_i\equiv 0$），总方差按 $O(1/T)$ 坍缩 | **实测二维流匹配双联动态画布**：支持 $T\in[10,400]$ 连续拖动与自动扫描，直观对比 BayesDiff 椭圆坍缩（21.7%→0.54%）与 CoMP-UKF 贴合真值（~100%） |
| 3 | `c-comp` (`c-setup`) | 携带互协方差 $C_i=\operatorname{Cov}(x_i,\theta)$ 实现相干振幅叠加（$O(1)$） | **可点击四步方法流水线**：拟合 Laplace 后验 → 固定初始噪声 → 联合传播 $(P_i,C_i)$ → 汇总动作块协方差 $P_T$（同步切换高亮公式） |
| 4 | `c-ekf-ukf` (`c-q1-calib`, `c-q1-ranking`) | CoMP-EKF vs CoMP-UKF 机制对比 + robomimic 方差与排序校准 | **EKF / UKF 交互图示切换器** + 后验方差还原度（100% vs 6%–23%）与 $T=400$ 排序准确率对比条（93% vs 23%） |
| 5 | `c-aughead` (`c-q2-lang`) | 零重训拼接 VLM 观测嵌入 $c(o)$ 消除特征坍缩 | **RoboLab 10 任务语言模糊度交互探索器**：切换任务与「具体 / 默认 / 模糊」指令，实时对比朴素头平线与增强头单调上升曲线及成功率 |
| 6 | `c-q3-fiper` | 运行期故障提前预警（FIPER 保形阈值）与 LIBERO-90 全面第一 | **闭环轨迹预警动态播放器**：支持 4 项真实任务、失败/成功切换、多基线对比、自动播放与步进拖动 |
| 7 | `c-q4-save` | 微调数据筛选（+3.5 pp，78 条达标，单策略 + 75 MB 胜双模型集成） | **步数消融交互柱状图（$T=10/25/50$）**：动态展示 BayesDiff 从 +2.7 跌至 −2.9 pp 而 CoMP-UKF 稳守 +3.3–+3.7 pp |
| 8 | `c-takeaways` (`c-cost`) | 推理耗时 / 显存边界（$D=Hd_a$）与三条工程落地建议 | **$\pi_{0.5}$（$D=70$）vs SmolVLA（$D=350$）延迟与显存交互对比图** |
