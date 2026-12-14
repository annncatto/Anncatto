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

## 4. Dual-cameras 的论文对照与网络探针

[Dual-cameras](../content/Dual-cameras.html) 以 [StereoPolicy v3](https://arxiv.org/html/2605.09989v3) 的消融设计为主线。AlohaMini 的 Diffusion Policy 对照沿用 EDU 留出回合，历史 SmolVLA、AM-ACT 的相机干预放在补充实验。原有永久链接 `pickup-stereo` 保持不变。

[图 2 和附录 C.1](https://arxiv.org/html/2605.09989v3#S2.F2) 用于结构示意。真机多视角对照取自表 1，视觉组件对照取自表 5。表 7 提供三项任务的仿真成功率，图中的增幅按同一结构下 L,R 减 L,L 计算。表 8 记录相对深度探针，表 9 记录 VLA 原生双图和融合对照。

数据根目录为本地报告 `pickup-depth-20261214`。离线脚本、模型权重和逐帧预测单独保存，网站仅使用中英文 SVG 与交互图所需的中间特征。

| 来源 | 核对范围 |
| --- | --- |
| `audit.json` | 08、08_02、09、09_02 数据指纹前 12 位依次为 `6bc690c4f51d`、`1747e3994e6e`、`bba2672fc6a3`、`8f4c5571cc7a`。每批留出 9、19、29、39。 |
| `stage_summary.json` | 08 的 SmolVLA 200k、AM-ACT 100k 权重指纹为 `974e310a5b18`、`0ce1e6311653`。09 分别为 `0432244f1d19`、`a7ee3540fd69`。两种输入均与原生加载器逐项核对。 |
| `cue_summary.json`、`offset_summary.json` | 4 对跨批盘位，4 个变量的 16 种组合，以及每路移动 4 像素的等幅复测。局部编辑保护运动前景。 |
| `mechanisms.json` | 08 合并 SmolVLA 的 16 层 K/V 缓存替换、直接注意力屏蔽和线性探针。每次干预均固定采样噪声，原缓存重放与原模型输出一致。 |
| `pilot_summary.json`、`extended_summary.json` | 独立离线 DP 原型，去除 08 第 20 回合。12 轮 3 种融合 × 2 种输入 × 3 个种子，另做 60 轮的 Stereo Transformer 六次复测。相同种子配对核对初始参数和批次顺序。 |
| `query_summary.json` | 8 个验证回合首帧各取两个左图查询位置。用 `match.npz` 和 `probe.npz` 定位碗沿与盘心，先平均 8 个头，再对固定右图目标按 48 个位置排序。第二层查询对应物体与另一物体时，碗沿平均排名为 2.04 和 5.125，盘心为 4.96 和 10.21。使用 `causal.npz` 区分每种干预相对原预测的平均绝对变化、相对示教的 MAE。 |
| `pixel-summary.json` | 第 9 回合 7 个画面、种子 41。CUDA 标量除法与原 CPU 转换的逐目标最大差 0.52682，来自第 123 帧预测的第 41 步左肘。使用原转换后 2,450 个值逐项相同。两套一致的预处理下只换右图的 ΔMAE 分别为 0.14045 和 0.14050。 |

近远互换实验使用原释放时刻前 30 帧的输入。左臂 MAE 取偏移 0 至 14，方向投影取偏移 28 至 32。方向基准由训练回合两种盘位的释放动作中位数确定。训练对照在全部 1,466 个完整验证窗口上按回合等权，另列释放前 1 秒子集。60 轮 Stereo Transformer 的 L,L 和 L,R 误差为 4.64、4.70。仅在推理时将 L,R 改成 L,L 得到 4.85。

### 复算插图

使用 Python、NumPy 和 Pillow。先在本地报告目录用实验归档中的 `query_stats.py` 汇总首帧和动作干预数据。然后在网站仓库根目录运行图表脚本。脚本同时生成 12 组中英文 SVG 和交互图所需的 3 份 FP32 特征，`--note-output` 只同步中文图。

```bash
python scripts/figures/pickup-stereo.py --input "$REPORT" --note-output "$NOTE_IMAGES"
```

交互演示取自第 9 回合首帧，使用 ImageNet ResNet-18 和原始分辨率。交互图按层读取压缩的双视角特征，排列为相机、行、列、通道。默认第 31 行、第 21 列，右图峰值坐标 (128, 232)，余弦相似度 0.88838。6 × 8 的训练注意力图单独取自 DP 的第一层跨图注意力。

参考 [StereoPolicy 附录 C.1](https://arxiv.org/html/2605.09989v3#A3.SS1)、[表 7](https://arxiv.org/html/2605.09989v3#A4.T7) 与 [表 8](https://arxiv.org/html/2605.09989v3#A4.T8)。本次有两档已见布局。连续几何误差和闭环成功率需要另采带双目标定、曝光时间与实际落点的未见布局。
