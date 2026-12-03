# SmolVLA & 抓取数据集 — 来源覆盖与复现记录

本文件记录《SmolVLA & 抓取数据集》（`content/SmolVLA & 抓取数据集.html`、`content/smolvla-pickup/*.html`、`src/smolvla-pickup-figures.ts`、`src/smolvla-pickup.ts`、`src/smolvla-pickup-data.ts`）所使用的数据集、训练日志、离线消融与复现方式。原始数据、模型权重与未公开中间文件保存在本地实验工作区，不随站点仓库发布。

## 1. 数据集与训练运行清单

- **数据集审计（`datasets.json`）**：覆盖 `pickup04`（EDU，5 相机，50 回合，28,379 帧）、`pickup06`（EDU，4 相机，60 回合，28,276 帧）、`pickup06_trim_left_fixed_20261130`（删去 1,157 帧起步等待，27,119 帧）、`pickup07`（Pro，3 相机，50 回合，23,187 帧）、`pickup_08`（EDU，3 相机，41 回合，8,323 帧，含静止回合 ep. 20）、`pickup_08_02`（EDU，3 相机，40 回合，8,131 帧）、`pickup_09`（Pro，2 相机，40 回合，7,994 帧）、`pickup_09_02`（Pro，2 相机，40 回合，8,732 帧），以及合并集 `pickup_08_merged`（81 回合，16,454 帧）与 `pickup_09_merged`（80 回合，16,726 帧）。
- **十组训练日志（`curves.json`）**：`pickup06 · 18-D`、`pickup06 left-only · BF16`、`pickup06 left-only · FP32`、`pickup07 · 18-D`、`pickup_08`、`pickup_08_02`、`pickup_09`、`pickup_09_02`（各 200k 步），以及合并训练 `pickup_08 merged`（停于 103,196 步，存 50k/100k 检查点）与 `pickup_09 merged`（停于 106,391 步，存 50k/100k 检查点）；另同步核对 `pickup04` 与 `pickup05`。
- **历史真机故障与代码核对**：
  - `pickup06` 两段 2 秒 RTC 崩溃记录（`wrist_flex` 下压至 −73.0，`near_stall_current` 达 4.45 A / 5.48 A），以及主线修复提交 `786f11d` 与配对离线回放（越界 36–37 步降至 0–1 步）。
  - `pickup06` 同步模式左夹爪 `−0.05485%` 整块拦截与首发位差超限记录；Host 端标定限幅主线提交 `8c19bd54`；OpenWAM（91/915 帧）与 π0.5（547/1,423 帧）历史分拣记录对照。

## 2. 受控离线消融与跨批次评测

- **五因素越界消融（90 份 `.npz` 预测记录）**：覆盖检查点（50k/100k/150k/200k）、Euler 步数（5/10/20/50）、初始噪声尺度（σ = 0.0/0.5/1.0）、数据集与状态扰动（底盘速度置 0/打乱、夹爪 +1）。
- **深层因果消融（`deep_ablations.json` 与 `clamp_horizon.json`）**：
  - **升降高度偏移**：在 `pickup06 full`、`pickup07 full`、`pickup06 left-only`、`pickup_08` 200k 留出集上仅对升降状态叠加 +0.05 / +0.25 / +1.0 mm。
  - **同本体相机视角替换与灰帧屏蔽**：在 EDU 4 相机（`pickup06`）、EDU 3 相机（`08` 与 `08 合并`）及 Pro 2 相机（`09` 与 `09 合并`）上跨回合替换单路视角，量化主视、腕视与 `forward_right` 的因果贡献，并测得合并训练将主前视响应提升 2.1–2.8 倍。
  - **Episode 20 起步停滞探针**：在留出回合前 3 帧（20 种子，共 240/480 次采样）与 ep. 20 自身前 3 帧（60 次采样）上统计位移 < 5/10/20 单位的比例。
  - **软限幅容差与执行时域扫描**：按容差 τ ∈ {0, 0.5, 1, 2, 3, 5} 统计有效块通过率与裁剪后 MAE，并比较 10 / 15 / 25 / 50 步执行前缀误差。
- **24 组跨批次迁移矩阵（`cross_session.json`）**：在 EDU 3 相机与 Pro 2 相机族内评测单批与合并检查点的跨批 MAE、越界块占比与首步跳变率。

## 3. 图表与数据导出复现

- 生成脚本：[scripts/figures/smolvla-pickup-analysis.py](../scripts/figures/smolvla-pickup-analysis.py)
- 导出数据：`src/smolvla-pickup-data.ts`（`sourceDigest = 3d8e2434b07e4604`）
- 渲染与交互：`src/smolvla-pickup-figures.ts`（纯 SVG 构建期输出）与 `src/smolvla-pickup.ts`（曲线回放/单线高亮/步数与轮数切换、损失与视角六视图、数据集审计、限位直方图、七维度受控消融）。
- 2026-12-03：补齐升降偏移、同本体相机视角替换、Episode 20 起步停滞、软限幅容差与执行时域消融，精简正文为英文先行的技术报告论述并移除计划表。
