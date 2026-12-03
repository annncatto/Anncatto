# SmolVLA & 抓取数据集 — 来源覆盖与复现记录

本文件记录《SmolVLA & 抓取数据集》（`content/SmolVLA & 抓取数据集.html`、`content/smolvla-pickup/*.html`、`src/smolvla-pickup-figures.ts`、`src/smolvla-pickup.ts`、`src/smolvla-pickup-data.ts`）所使用的数据集、训练日志、离线消融与复现方式。原始数据、模型权重与未公开中间文件保存在本地实验工作区，不随站点仓库发布。

## 1. 数据集与训练运行清单

- **数据集审计（`datasets.json`）**：覆盖 `pickup04`（EDU，5 相机，50 回合，28,379 帧）、`pickup06`（EDU，4 相机，60 回合，28,276 帧）、`pickup06_trim_left_fixed_20261130`（删去 1,157 帧起步等待，27,119 帧）、`pickup07`（Pro，3 相机，50 回合，23,187 帧）、`pickup_08`（EDU，3 相机，41 回合，8,323 帧，含静止回合 ep. 20）、`pickup_08_02`（EDU，3 相机，40 回合，8,131 帧）、`pickup_09`（Pro，2 相机，40 回合，7,994 帧）、`pickup_09_02`（Pro，2 相机，40 回合，8,732 帧），以及合并集 `pickup_08_merged`（81 回合，16,454 帧）与 `pickup_09_merged`（80 回合，16,726 帧）。
- **十组训练日志（`curves.json`）**：
  - `pickup06 · 18-D`（200k，54/6，BF16 AMP）
  - `pickup06 left-only · BF16`（200k，54/6，BF16 AMP，7 维活动动作损失）
  - `pickup06 left-only · FP32`（200k，54/6，严格 FP32、关闭 TF32，与 BF16 版共享同一数据集、划分、统计量与种子）
  - `pickup07 · 18-D`（200k，45/5，BF16 AMP）
  - `pickup_08`、`pickup_08_02`（各 200k，37/4 与 36/4，BF16 AMP，`fixed_state_excluded = true`）
  - `pickup_09`、`pickup_09_02`（各 200k，36/4 与 36/4，BF16 AMP，`fixed_state_excluded = true`）
  - `pickup_08 merged`（停于 103,196 步，73/8，保存 50k/100k 检查点）
  - `pickup_09 merged`（停于 106,391 步，72/8，保存 50k/100k 检查点）
  - 另同步核对 `pickup04`（200k，50/0，batch 2 × 4 = 8，离线回放与升降扰动见工作区报告）与 `pickup05`（200k，53/6，验证最低 0.102 @ 15k → 0.296 @ 200k）。
- **历史真机故障与代码核对**：
  - `pickup06` RTC 固定右夹爪 `18.5% / 1e-8 ≈ 1.85 × 10⁹` 放大事件与离线回放，以及对应主线修复提交 `786f11d`。
  - `pickup06` 同步模式（关闭 RTC）下的左夹爪 `−0.05485%` 整块预检拦截与首发位差超限记录；Host 端标定限幅主线提交 `8c19bd54`；OpenWAM（91/915 帧）与 π0.5（547/1,423 帧）历史分拣记录对比。

## 2. 离线消融与跨批次迁移

- **五因素越界消融（90 份 `.npz` 预测记录）**：按每 5 帧取样覆盖留出回合与等量训练回合，在固定观测与配对高斯噪声种子下改变检查点（50k/100k/150k/200k）、Euler 步数（5/10/20/50）、初始噪声尺度（σ = 0.0/0.5/1.0）、数据集（`06/08/08_02/09/09_02/merged`）及状态输入（底盘速度置 0、独立随机种子打乱、左夹爪 +1 单位）。标签贴限位口径统一为距 −100、+100 或 0% 不超过 0.5 个标定单位。
- **24 组跨批次迁移矩阵（`cross_session.json`）**：在 EDU 3 相机（`pickup_08` ↔ `pickup_08_02`）与 Pro 2 相机（`pickup_09` ↔ `pickup_09_02`）硬件族内，将单批 50k/200k 与合并 50k/100k 检查点分别评测至两批数据的留出回合，统计物理 6 关节 MAE、夹爪 MAE、越界块占比以及首步跳变（`max |a_0 − s_0| > 10`）并与示教真值超前量对照。

## 3. 图表与数据导出复现

- 生成脚本：[scripts/figures/smolvla-pickup-analysis.py](../scripts/figures/smolvla-pickup-analysis.py)
- 导出数据：`src/smolvla-pickup-data.ts`（`sourceDigest = 8661d285a3d83614`，由 `curves.json`、`datasets.json`、`cross_session.json` 及 90 份 `.npz` 汇总生成）
- 渲染与交互：`src/smolvla-pickup-figures.ts`（纯 SVG 渲染器，构建期静态输出默认态）与 `src/smolvla-pickup.ts`（预设切换、步数/轮数轴切换、回放指针、单线高亮、悬停精度提示）。
- 2026-12-03：初版发布；待补充真机启用小幅软限幅后的 `08/09 merged` 早期对后期检查点配对实机成功率与公共层固定动作掩码对照。
