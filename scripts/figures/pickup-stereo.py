"""Bilingual article figures from paired measurements. The SVG documents embed their own source frames."""

import argparse
import base64
import html
import io
import json
import pathlib
import shutil
import zlib

import numpy as np
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "--input", required=True, type=pathlib.Path, help="Local Pickup paired-run report directory"
)
parser.add_argument("--output", type=pathlib.Path, default=pathlib.Path("content/images/pickup-stereo"))
parser.add_argument("--note-output", type=pathlib.Path)
args = parser.parse_args()
D = args.input
audit = json.loads((D / "audit.json").read_text())
FIG = args.output
FIG.mkdir(exist_ok=True, parents=True)
if args.note_output:
    args.note_output.mkdir(parents=True, exist_ok=True)
ink = "#273b43"
muted = "#61747b"
slate = "#556b73"
blue = "#237ab2"
green = "#4b9c80"
red = "#b55d4c"
line = "#dce9e9"
pale = "#f8fbfa"
en = lambda english, chinese: chinese if zh else english


def esc(s):
    return html.escape(str(s), quote=True)


class SVG:
    def __init__(self, name, h, title):
        self.name = name
        self.h = h
        self.n = 0
        self.parts = [
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 680 {h}" width="680" height="{h}" role="img"><title>{esc(title)}</title>',
            """<defs><marker id="ar" viewBox="0 0 10 10" refX="8.3" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path fill="#556b73" d="M 0 0 L 10 5 L 0 10 Z"/></marker></defs>""",
            """<style>text{font-family:Inter,"Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif;font-variant-numeric:tabular-nums}</style>""",
        ]
        self.rect(0, 0, 680, h, pale, 11)
        self.txt(18, 29, title, 17, ink, 650)

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, c, r=0, stroke="none", extras=""):
        self.add(
            f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{r}" fill="{c}" stroke="{stroke}" {extras}/>'
        )

    def dot(self, x, y, r, c, stroke="none"):
        self.add(
            f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" fill="{c}" stroke="{stroke}" stroke-width="1.5"/>'
        )

    def txt(self, x, y, s, n=13, c=ink, w=400, align="start"):
        self.add(
            f'<text x="{x:.2f}" y="{y:.2f}" font-size="{n}" font-weight="{w}" fill="{c}" text-anchor="{align}">{esc(s)}</text>'
        )

    def seg(self, x, y, a, b, c=line, w=1, dash="", tip=False):
        self.add(
            f'<path d="M{x:.2f},{y:.2f} L{a:.2f},{b:.2f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round"'
            + (f' stroke-dasharray="{dash}"' if dash else "")
            + (' marker-end="url(#ar)"' if tip else "")
            + "/>"
        )

    def arrow(self, x, y, a, b):
        self.seg(x, y, a, b, slate, 1.35, tip=True)

    def image(self, im, x, y, width):
        if isinstance(im, pathlib.Path):
            raw = im.read_bytes()
        else:
            buf = io.BytesIO()
            Image.fromarray(im).save(buf, format="PNG")
            raw = buf.getvalue()
        self.n += 1
        id = "cut" + str(self.n)
        self.add(
            f'<clipPath id="{id}"><rect x="{x}" y="{y}" width="{width}" height="{width * 0.75}" rx="6"/></clipPath>'
        )
        self.add(
            f'<image x="{x}" y="{y}" width="{width}" height="{width * 0.75}" clip-path="url(#{id})" xlink:href="data:image/png;base64,{base64.b64encode(raw).decode()}"/>'
        )

    def save(self):
        name = self.name + ("-zh.svg" if zh else ".svg")
        path = FIG / name
        path.write_text("\n".join(self.parts + ["</svg>"]))
        if zh and args.note_output:
            shutil.copy(path, args.note_output / name)

    def legend(self, x, y, c, s):
        self.dot(x, y - 4, 4, c)
        self.txt(x + 10, y, s, 13, slate, 500)

    def box(self, x, y, w, h, s, color, sub=None, size=14):
        self.rect(x, y, w, h, "white", 6, color)
        self.txt(x + w / 2, y + h / 2 + 5 - (10 if sub else 0), s, size, ink, 600, "middle")
        if sub:
            self.txt(x + w / 2, y + h / 2 + 15, sub, 12, slate, 400, "middle")


def j(n):
    return json.loads((D / n).read_text())


ms = j("mechanisms.json")
stats = j("stage_summary.json")
pilot = j("pilot_summary.json")["summary"]


def fig_feature():
    f = SVG(
        "feature",
        423,
        en("One image location, 128 feature channels", "同一位置的 128 个通道，组成一条局部特征向量"),
    )
    m = np.load(D / "match.npz")
    for i, side in enumerate("LR"):
        x = 18 + 328 * i
        y = 65
        w = 316
        pt = m["query8" if i == 0 else "peaks8"][9]
        f.txt(
            x,
            53,
            en(
                "Left · query" if not i else "Right · best match",
                "左图 · 查询位置" if not i else "右图 · 最相似位置",
            ),
            14,
            slate,
            550,
        )
        label = f"({int(pt[0])}, {int(pt[1])})"
        f.txt(x + w, 53, label, 14, ink, 550, "end")
        f.image(D / f"example_{side}.png", x, y, w)
        a, b = x + w * pt[0] / 640, y + w * pt[1] / 640
        color = "#94ffe0" if not i else "#ffd17b"
        if not i:
            size = 99 * w / 640
            f.rect(
                a - size / 2,
                b - size / 2,
                size,
                size,
                "none",
                0,
                color,
                'stroke-width="1.25" stroke-dasharray="4 3"',
            )
        f.dot(a, b, 6, "none", color)
        f.seg(a - 10, b, a + 10, b, color, 1.4)
        f.seg(a, b - 10, a, b + 10, color, 1.4)
    f.txt(
        18,
        325,
        "F[0, :, 31, 21]    =    [0.119, 0.983, 0.152, 0.268, 0.088, 0, 0, 0.120, …]",
        13,
        ink,
        550,
    )
    v = m["feature8"]
    f.seg(18, 383, 662, 383, line)
    for i, b in enumerate(v):
        ht = b / v.max() * 47
        f.rect(18 + i * 644 / 128, 383 - ht, 3.7, ht, green if i < 8 else blue, 0.6)
    f.txt(
        18,
        406,
        en(
            "Dashed box · theoretical receptive field, 99 × 99 px",
            "虚线框为最大感受野，覆盖 99 × 99 像素。",
        ),
        12.5,
        slate,
    )
    f.txt(662, 406, en("Peak cosine similarity 0.888", "最高余弦相似度 0.888"), 12.5, blue, 600, "end")
    f.save()


def fig_swap():
    f = SVG(
        "plate",
        390,
        en("Moving the plate while keeping the observed arm and bowl", "同一帧画面，改变白盘的位置"),
    )
    z = np.load(D / "plate0_forward_left.npz")
    for i, k in enumerate(["input", "swapped"]):
        x = 18 + 328 * i
        f.txt(
            x,
            53,
            [
                en("Recorded image · near", "原始左前视 · 近盘"),
                en("Edited region · far", "局部替换 · 远盘"),
            ][i],
            14,
            slate,
            550,
        )
        f.image(z[k], x, 64, 316)
    f.txt(
        18,
        327,
        en(
            "Plate center in the first left frame · 80 episodes",
            "80 个回合首帧中，左图盘心所在的像素行",
        ),
        14,
        ink,
        600,
    )
    e = [x for x in audit["episodes"] if x["rig"] == "08" and len(x["events"]) == 4]
    pos = lambda y: 28 + (y - 245) / 105 * 618
    f.seg(27, 348, 646, 348, line, 2)
    for r, c in enumerate([blue, green]):
        v = np.array([x["plate"][0][1] for x in e if x["far"] == r])
        a, b = v.min(), v.max()
        for t in v:
            f.dot(pos(t), 348, 3.3, c)
        f.txt(
            pos((a + b) / 2),
            373,
            (en("Near", "近盘") if r == 0 else en("Far", "远盘")) + f"  {a:.1f}–{b:.1f}",
            13,
            slate,
            550,
            "middle",
        )
    f.save()


def fig_stages():
    f = SVG(
        "stages",
        326,
        en(
            "A plate swap changes the next 15 targets most during transport",
            "更换盘位后，搬运阶段的左臂误差增幅最大",
        ),
    )
    f.txt(
        18,
        54,
        en("Change in six-joint MAE · 15 steps", "左臂六关节 MAE 的变化 · 未来 15 帧"),
        13,
        slate,
    )
    f.legend(443, 54, blue, "SmolVLA")
    f.legend(551, 54, green, "AM-ACT")
    x = lambda i: 77 + 91.5 * i
    y = lambda t: 229 - t * 27
    f.rect(x(4) - 42, 66, 84, 184, "#e8f1f4", 6)
    for a in [0, 2, 4]:
        f.seg(42, y(a), 662, y(a), line if a else muted, 1.3 if not a else 1)
        f.txt(32, y(a) + 4, str(a), 12, muted, 500, "end")
    txts = [
        en("Start", "起始"),
        en("−0.5 s", "合拢前"),
        en("Grasp", "合拢"),
        en("+8 frames", "合拢后"),
        en("−1.0 s", "释放前"),
        en("−0.5 s", "释放前"),
        en("Release", "释放"),
    ]
    zhs = ["", "0.5 s", "", "8 帧", "1.0 s", "0.5 s", ""]
    for i in range(7):
        for j, (m, c) in enumerate([("08smol", blue), ("08act", green)]):
            a = stats[m]["details"]["plate_F"]["maeDiff"]["mean_ci"][i][0]
            xx = x(i) + (j - 0.5) * 29
            f.rect(xx - 11, min(y(0), y(a)), 22, abs(y(a) - y(0)), c, 2)
            f.txt(
                xx,
                y(a) - 6 if a > 0.01 else y(0) + 15,
                f"{a:.2f}" if i == 4 else f"{a:.1f}",
                12,
                ink,
                550,
                "middle",
            )
        f.txt(x(i), 263, txts[i], 13, ink, 550, "middle")
        if i in [1, 3, 4, 5]:
            f.txt(
                x(i),
                281,
                zhs[i] if zh else ("to grasp" if i == 1 else ("after grasp" if i == 3 else "to release")),
                12,
                muted,
                400,
                "middle",
            )
    f.txt(
        18,
        310,
        en(
            "8 held-out episodes · Four noise draws per window · Times from gripper commands",
            "8 个留出回合，每个窗口 4 次配对采样。阶段按夹爪指令划分。",
        ),
        12.5,
        slate,
    )
    f.save()


def fig_pull():
    f = SVG(
        "response",
        287,
        en(
            "How far the predicted release pose moves toward the new target",
            "更换盘位后，预测的放碗姿态向新位置移动了多少",
        ),
    )
    f.txt(
        18,
        53,
        en("100% = the near-to-far demonstration gap", "100% 对应近盘和远盘的示教姿态间距"),
        13,
        slate,
    )
    f.legend(443, 53, blue, "SmolVLA")
    f.legend(551, 53, green, "AM-ACT")
    x0 = 149
    w = 453
    for z in range(5):
        x = x0 + z * 113.25
        f.seg(x, 77, x, 255, line)
        f.txt(x, 74, f"{z * 25}%", 11.8, muted, 400, "middle")
    for i, (key, label) in enumerate(
        [
            ("plate_L", en("Left only", "只换左图")),
            ("plate_R", en("Right only", "只换右图")),
            ("plate_F", en("Both fronts", "左右图一起换")),
        ]
    ):
        y = 101 + 61 * i
        f.txt(18, y + 9, label, 14, ink, 550)
        for k, (n, c) in enumerate([("08smol", blue), ("08act", green)]):
            b = stats[n]["details"][key]["endDirection"]["mean_ci"][0][0] / np.linalg.norm(
                stats[n]["axis"]
            )
            yy = y + k * 21 - 6
            f.rect(x0, yy - 7, b * w, 14, c, 2)
            f.txt(x0 + b * w + 7, yy + 4.5, f"{b * 100:.1f}%", 13, ink, 600)
    f.txt(
        18,
        272,
        en(
            "Single-view swaps deliberately put the two front views in conflict.",
            "只换一侧会让左右图给出相互矛盾的盘位，用来比较模型更依赖哪一路。",
        ),
        12.5,
        slate,
    )
    f.save()


def fig_network():
    f = SVG(
        "routes",
        440,
        en(
            "SmolVLA · tracing the plate cue into the action expert",
            "SmolVLA 如何把盘位信息传给动作专家",
        ),
    )
    f.txt(
        18,
        52,
        en(
            "Run both observations through the same frozen network. Intervene at one location at a time.",
            "原图和换盘图各计算一次。在相同的一组动作噪声下，分别做两种干预。",
        ),
        12.6,
        slate,
    )
    f.box(18, 64, 160, 32, en("Left · 64 tokens", "左图 · 64 tokens"), blue, size=13)
    f.box(18, 108, 160, 32, en("Right · 64 tokens", "右图 · 64 tokens"), green, size=13)
    f.seg(97, 96, 97, 108, slate, 1.6)
    for dx in [-1, 1]:
        f.seg(97 - 5, 102 - 4 * dx, 97 + 5, 102 + 4 * dx, red, 2.4)
    f.box(230, 74, 183, 56, en("K/V cache", "K/V 缓存"), slate, en("16 layers", "16 层"))
    f.box(465, 74, 197, 56, en("Action expert", "动作专家"), slate, en("10 denoising steps", "10 步去噪"))
    f.arrow(180, 80, 226, 87)
    f.arrow(180, 124, 226, 117)
    f.arrow(414, 102, 461, 102)
    f.txt(
        18,
        163,
        en(
            "1  Block direct left–right attention during prefix encoding.",
            "1　编码观测时，屏蔽左右前视 token 之间的直接注意力。",
        ),
        14,
        ink,
        550,
    )
    f.txt(
        37,
        182,
        en(
            "Response before / after masking   83.37% / 83.36%",
            "屏蔽前后，放碗姿态沿示教方向分别移动 83.37% 和 83.36%。",
        ),
        13,
        slate,
    )
    f.txt(
        18,
        207,
        en(
            "2  Supply edited keys and values to one layer of the action expert.",
            "2　动作专家去噪时，只把指定层的 K、V 换成换盘图对应的值。",
        ),
        14,
        ink,
        550,
    )
    f.txt(
        37,
        227,
        en(
            "All other layers retain the original observations. Layer indices start at 0.",
            "其余层继续用原图缓存。下图按代码从第 0 层开始编号。",
        ),
        13,
        slate,
    )
    vals = [ms["routes"]["4"]["layer_L" + str(i)]["response"] for i in range(16)]
    for y in [0, 15, 30]:
        t = 350 - y * 3.33
        f.seg(52, t, 660, t, line)
        f.txt(43, t + 4, str(y) + "%", 12, muted, 400, "end")
    for i, v in enumerate(vals):
        x = 71 + i * 37.95
        c = blue if i % 2 else green
        f.rect(x - 10, 350 - max(0, v) * 3.33, 20, max(abs(v) * 3.33, 0.9), c, 1.5)
        if v > 3:
            f.txt(x, 343 - v * 3.33, f"{v:.1f}", 12, ink, 550, "middle")
        f.txt(x, 370, str(i), 12, slate, 500, "middle")
    f.legend(58, 396, blue, en("Cross-attention", "Cross-attention"))
    f.legend(253, 396, green, en("Joint self-attention", "联合 self-attention"))
    f.txt(
        18,
        422,
        en(
            "Each bar is a separate intervention. The responses are not additive.",
            "每根柱子都来自一次单层替换。多层共同作用时，响应可能互相影响。",
        ),
        12.3,
        muted,
    )
    f.save()


def fig_design():
    f = SVG(
        "design",
        355,
        en("Diffusion Policy · where the two views meet", "Diffusion Policy 在哪里融合左右图"),
    )
    f.txt(
        18,
        54,
        en(
            "One encoder per image, with shared weights. Keep spatial positions until fusion.",
            "两路前视共用编码器权重，在融合前保留每个位置的特征。",
        ),
        13,
        slate,
    )
    f.box(18, 70, 110, 56, en("Inputs", "前视输入"), slate, "L,L  /  L,R")
    f.box(163, 70, 220, 56, "ResNet-18 + DINOv2", blue, en("48 tokens per image", "每张图 6 × 8 个位置"))
    f.box(
        421,
        70,
        241,
        56,
        en("Two Transformer blocks", "两层 Transformer"),
        blue,
        en("8 heads · 2D RoPE", "8 个头 · 2D RoPE"),
    )
    f.arrow(130, 98, 159, 98)
    f.arrow(385, 98, 417, 98)
    for i, (t, left, right) in enumerate(
        [
            (
                en("Independent", "独立编码"),
                en("L → L     R → R", "各图内部交互"),
                en("L → L     R → R", "仍在各图内部交互"),
            ),
            (
                "Joint attention",
                en("L + R, one sequence", "左右拼成一个序列"),
                en("L + R, one sequence", "左右共同做注意力"),
            ),
            (
                "Stereo Transformer",
                en("L → L     R → R", "各图内部交互"),
                en("L → R     R → L", "左右图互相读取"),
            ),
        ]
    ):
        y = 146 + i * 40
        f.rect(18, y, 644, 34, "#e6f2ee" if i == 2 else "white", 5, line)
        f.txt(30, y + 22, t, 13.3, ink, 600)
        f.txt(297, y + 22, left, 13, slate, 500, "middle")
        f.arrow(407, y + 17, 445, y + 17)
        f.txt(550, y + 22, right, 13, ink, 550, "middle")
    f.box(18, 281, 162, 54, en("Front pair", "前视融合向量"), green, en("128 features", "128 维"))
    f.txt(197, 313, "+", 18, slate, 500, "middle")
    f.box(
        216,
        281,
        205,
        54,
        en("Wrist + robot state", "腕部图像与机器人状态"),
        slate,
        en("128 + 7 features", "128 + 7 维"),
    )
    f.arrow(426, 308, 466, 308)
    f.box(470, 281, 192, 54, "U-Net", blue, en("2 inputs · 16 actions", "2 帧观测 · 16 步动作"))
    f.save()


def fig_dp():
    f = SVG(
        "pilot",
        302,
        en("What does the real right image add?", "把第二张左图换成真实右图，误差如何变化"),
    )
    f.txt(
        18,
        54,
        en(
            "Change in 15-step arm MAE, real pair minus duplicated left",
            "左臂 15 帧 MAE 的差值，真实双图减去复制左图",
        ),
        13,
        slate,
    )
    x = lambda a: 308 + a * 599
    for g in np.arange(-0.2, 0.51, 0.1):
        a = x(g)
        f.seg(a, 90, a, 250, slate if abs(g) < 0.001 else line, 1.4 if abs(g) < 0.001 else 1)
        f.txt(a, 84, "0" if abs(g) < 0.001 else f"{g:+.1f}", 12, slate, 500, "middle")
    for i, (name, label) in enumerate(
        [
            ("independent", en("Independent", "独立编码")),
            ("joint", "Joint attention"),
            ("stereo", "Stereo Transformer"),
        ]
    ):
        m = pilot[name]
        d = np.array(m["LR"]["arm"]["seeds"]) - np.array(m["LL"]["arm"]["seeds"])
        y = 115 + 56 * i
        f.txt(18, y + 4, label, 13.5, ink, 600)
        f.seg(x(d.min()), y, x(d.max()), y, line, 2.5)
        for k, v in enumerate(d):
            f.dot(x(v), y + [-6, 0, 6][k], 4.1, blue, "white")
        b = x(d.mean())
        f.seg(b, y - 11, b, y + 11, red, 2.6)
        f.txt(661, y + 4, f"{np.mean(d):+.2f}", 14, red, 600, "end")
    f.txt(661, 84, en("Mean", "平均"), 12, slate, 550, "end")
    f.txt(
        18,
        275,
        en(
            "Each dot pairs two runs with the same seed. Lower is better.",
            "每个圆点比较同一种子的两次训练。差值小于 0，说明真实双图的误差更低。",
        ),
        12.6,
        slate,
    )
    f.txt(
        18,
        293,
        en(
            "12 epochs · 3 seeds per row · 8 held-out episodes",
            "12 轮训练 · 每行 3 个种子 · 8 个留出回合",
        ),
        12,
        muted,
    )
    f.save()


def fig_attn():
    f = SVG(
        "attention",
        334,
        en("Where the left plate token looks in the right image", "左图盘心所在的 token 在右图里看哪里"),
    )
    f.txt(
        18,
        52,
        en(
            "Episode 9 · First cross-attention block · 8 heads and 3 seeds averaged",
            "第 9 回合首帧 · 第一层 cross-attention · 8 个头和 3 个训练种子的平均值",
        ),
        12.8,
        slate,
    )
    w = ms["weights"]
    data = np.mean([[ep["maps"][0] for ep in a] for a in w], 0).reshape(2, 6, 8)
    xx, yy = w[0][0]["xy"][0][1]
    v0, v1 = data.min(), data.max()

    def mix(col1, col2, alpha):
        u = [int(col1[i : i + 2], 16) for i in [1, 3, 5]]
        v = [int(col2[i : i + 2], 16) for i in [1, 3, 5]]
        return "#" + "".join(f"{int((1 - alpha) * a + alpha * b):02x}" for a, b in zip(u, v))

    for i in range(2):
        ox = 25 + i * 329
        oy = 88
        size = 28
        f.txt(
            ox,
            76,
            [en("At initialization", "训练前"), en("After 12 epochs", "训练 12 轮后")][i],
            14,
            ink,
            600,
        )
        for y in range(6):
            for x in range(8):
                b = data[i, y, x]
                c = mix("#edf3f4", blue, (b - v0) / (v1 - v0))
                f.rect(ox + size * x, oy + size * y, size - 1, size - 1, c, 2)
        f.rect(
            ox + size * xx - 1,
            oy + size * yy - 1,
            size + 1,
            size + 1,
            "none",
            2,
            red,
            'stroke-width="2.8"',
        )
        f.txt(ox + 234, oy + size * yy + 8, en("Plate", "盘心"), 12.5, slate, 500)
        f.txt(ox + 234, oy + size * yy + 27, f"{100 * data[i, yy, xx]:.2f}%", 14, red, 600)
    f.txt(
        18,
        279,
        en(
            "Outlined cell · estimated right plate center. Darker blue means higher attention.",
            "红框标出右图盘心落入的格子。蓝色越深，注意力权重越高。",
        ),
        12.5,
        slate,
    )
    f.txt(
        18,
        301,
        en(
            "All 48 weights add to 100%. A uniform read gives 2.08% per position.",
            "48 个位置的权重加起来为 100%。如果均匀读取，每个位置会分到 2.08%。",
        ),
        12.5,
        slate,
    )
    f.txt(18, 322, en("Shared scale across both maps", "两图使用同一色标"), 12.5, muted)
    for i in range(72):
        f.rect(333 + i * 3, 312, 3.1, 9, mix("#edf3f4", blue, i / 71))
    f.txt(323, 321, f"{v0 * 100:.2f}%", 11.5, slate, 400, "end")
    f.txt(558, 321, f"{v1 * 100:.2f}%", 11.5, slate)
    f.save()


def fig_cues():
    f = SVG("cues", 374, en("Separating the changes in the plate image", "逐项改变白盘在两张图里的样子"))
    f.txt(
        18,
        55,
        en(
            "Observed changes · release shift as a fraction of the pose gap",
            "按两批实测差值替换 · 动作变化占示教间距的比例",
        ),
        13,
        slate,
    )
    f.legend(447, 55, blue, "SmolVLA")
    f.legend(550, 55, green, "AM-ACT")
    cond = j("cue_summary.json")
    for i, (key, t) in enumerate(
        [
            ("0100", en("Vertical position", "整体上下移动")),
            ("1000", en("Horizontal position", "整体左右移动")),
            ("0010", en("Apparent size", "只改盘子大小")),
            ("0001", en("L–R separation", "只改左右横向间距")),
        ]
    ):
        base = 84 + 45 * i
        f.txt(18, base + 8, t, 13.5, ink, 550)
        for u, (k, c) in enumerate([("smol", blue), ("act", green)]):
            y = base - 5 + 17 * u
            a = cond[k][key]["score"]
            w = a * 6.72
            f.rect(174, y - 6, w, 12, c, 2)
            f.txt(180 + w, y + 4.5, f"{a:.1f}%", 12.5, ink, 550)
    f.seg(18, 247, 662, 247, line)
    f.txt(
        18,
        272,
        en(
            "Matched 4-pixel movements per eye · mean absolute change in joint targets",
            "每张图都移动 4 像素 · 放碗时六关节目标值的平均绝对变化",
        ),
        14,
        ink,
        600,
    )
    z = j("offset_summary.json")
    for i, k in enumerate(["x", "y", "sep"]):
        label = [
            en("Both horizontal", "同向左右"),
            en("Both vertical", "同向上下"),
            en("Opposite horizontal", "反向水平"),
        ][i]
        x = 214 + i * 171
        f.txt(x, 297, label, 12.5, slate, 500, "middle")
        for u, key in enumerate(["smol", "act"]):
            f.txt(x, 323 + 27 * u, format(z[key][k]["release_shift"], ".2f"), 14, ink, 600, "middle")
    for u, (key, c) in enumerate([("SmolVLA", blue), ("AM-ACT", green)]):
        f.legend(24, 323 + 27 * u, c, key)
    f.save()


def fig_method():
    f = SVG(
        "method",
        389,
        en(
            "StereoPolicy · where the left and right images interact", "StereoPolicy 如何让左右图交换信息"
        ),
    )
    f.txt(
        18,
        52,
        en(
            "Both views use the same encoder weights. Each token retains a 2D position.",
            "两路图像共享编码器权重。每个 token 都保留它在特征图中的二维位置。",
        ),
        13,
        slate,
    )
    cols = [(111, "L", blue), (379, "R", green)]
    for cx, branch, color in cols:
        f.box(
            cx - 91,
            68,
            182,
            43,
            en(branch + " · image tokens", ("左" if branch == "L" else "右") + "图局部特征"),
            color,
        )
        f.arrow(cx, 112, cx, 132)
        f.box(cx - 91, 135, 182, 43, en("Self-attention", "图内 self-attention"), color)
        f.arrow(cx, 180, cx, 232)
        f.box(
            cx - 91,
            235,
            182,
            53,
            en("Cross-attention", "跨图 cross-attention"),
            color,
            ("Q ← " + branch + "     K, V ← " + ("R" if branch == "L" else "L")),
        )
        f.txt(cx - 12, 201, "Q", 13, color, 650, "end")
    f.seg(175, 178, 313, 232, blue, 2, tip=True)
    f.seg(315, 178, 177, 232, "white", 6)
    f.seg(315, 178, 177, 232, green, 2, tip=True)
    f.txt(207, 189, "K, V", 12, blue, 600)
    f.txt(253, 189, "K, V", 12, "#307e68", 600)
    f.rect(483, 69, 179, 219, "#eaf2f3", 7)
    f.txt(498, 95, en("One fusion block", "一个融合层"), 15, ink, 650)
    lines = [
        en("Combine context", "先在每张图内汇总"),
        en("within each image.", "各个位置的信息。"),
        en("Then read keys and", "再用本图的 Q 读取"),
        en("values from the", "另一张图提供的"),
        en("other image.", "K 和 V。"),
    ]
    for row, (y, t) in enumerate(zip([123, 144, 176, 197, 218], lines)):
        f.txt(498, y, t, 13, slate)
    f.seg(499, 235, 644, 235, "#cadcdd")
    f.txt(498, 257, en("DP · 2 blocks", "DP 用 2 层融合"), 13, ink, 600)
    f.txt(498, 276, en("8 heads per block", "每层 8 个注意力头"), 12, slate)
    f.seg(111, 288, 111, 303, slate, 1.4)
    f.seg(379, 288, 379, 303, slate, 1.4)
    f.seg(111, 303, 379, 303, slate, 1.4)
    f.arrow(245, 303, 245, 320)
    f.box(
        20,
        323,
        271,
        49,
        en("Fused view", "融合后的视角特征"),
        blue,
        en("Projection at the end of the stack", "通过各层 MLP 与最终投影"),
    )
    f.arrow(293, 347, 315, 347)
    f.box(
        318,
        323,
        344,
        49,
        en("Policy input", "策略输入"),
        slate,
        en("DP conditioning or VLA visual tokens", "用作 DP 的条件或 VLA 的视觉 token"),
    )
    f.save()


def fig_matched():
    # Matched simulated success rates reported in StereoPolicy, arXiv:2605.09989v3, Table 7.
    # Same camera pair and wrist inputs. Each row compares two separately trained variants.
    rows = [
        ("ToolHang", 100, 64, 82, 62, 94),
        ("Square", 100, 78, 82, 76, 88),
        ("PourWater", 200, 42, 60, 50, 70),
    ]
    f = SVG(
        "matched",
        374,
        en("How much does the right image improve task success?", "加入真实右图，任务成功率提高多少"),
    )
    f.txt(
        18,
        54,
        en(
            "StereoPolicy · Table 7    /    Simulation · three seeds per setting",
            "StereoPolicy 表 7　仿真闭环成功率，每组取 3 个训练种子的均值",
        ),
        13,
        slate,
    )
    f.dot(24, 79, 4.7, "white", slate)
    f.txt(37, 84, en("L,L · duplicate left", "L,L · 复制左图"), 13, ink, 500)
    f.dot(236, 79, 5, slate)
    f.txt(248, 84, en("L,R · left and right", "L,R · 真实左右图"), 13, ink, 500)
    f.txt(659, 84, en("Change (pp)", "变化（百分点）"), 13, ink, 600, "end")
    X = lambda val: 260 + (val - 30) * 4.34
    for v in (30, 50, 70, 90, 100):
        f.txt(X(v), 110, f"{v}%", 12, slate, 400, "middle")
        f.seg(X(v), 116, X(v), 347, line, 1)
    for i, (name, count, a, b, c, d) in enumerate(rows):
        y = 144 + i * 81
        if i > 0:
            f.seg(18, y - 26, 662, y - 26, line)
        f.txt(18, y + 4, name, 14, ink, 650)
        f.txt(18, y + 26, str(count) + en(" demos", " 条示教"), 12, muted)
        for j, (lo, hi, color, lab) in enumerate(
            [(a, b, blue, "Joint attention"), (c, d, "#307e68", "Stereo Transformer")]
        ):
            pos = y + j * 29
            f.txt(117, pos + 4, lab, 12.7, color, 600)
            f.seg(X(lo), pos, X(hi), pos, color, 2.5)
            f.dot(X(lo), pos, 4.5, "white", color)
            f.dot(X(hi), pos, 5, color)
            f.txt(X(lo) - 9, pos + 4, str(lo), 13, color, 600, "end")
            f.txt(X(hi) + 9, pos + 4, str(hi), 13, color, 600)
            f.txt(628, pos + 5, "+" + str(hi - lo), 15, color, 650, "middle")
    f.save()


def fig_queries():
    # First frame of eight held-out episodes. Both queries come from the same forward pass.
    stats = j("query_summary.json")["summary"]["e60"]
    f = SVG(
        "queries",
        351,
        en(
            "Does the right image respond to a different left query?",
            "左图的查询位置改变后，右图关注的位置会变吗",
        ),
    )
    f.txt(
        18,
        54,
        en(
            "Stereo Transformer · 60 epochs · Mean rank among 48 right positions",
            "Stereo Transformer 训练 60 轮，观察右图目标格子在 48 个位置中的平均排名",
        ),
        13,
        slate,
    )
    f.legend(23, 83, blue, en("Query the same object on the left", "在左图查询同一物体"))
    f.legend(366, 83, "#b55d4c", en("Query the other object", "在左图查询另一物体"))
    f.txt(18, 117, en("Right target", "右图目标"), 13, slate, 550)
    f.txt(133, 117, en("Layer", "层"), 13, slate, 550)
    X = lambda rank: 229 + 41 * (rank - 1)
    for n in (1, 3, 5, 7, 9, 11):
        f.txt(X(n), 117, str(n), 12, slate, 500, "middle")
        f.seg(X(n), 125, X(n), 291, line, 1)
    for row, (key, tag) in enumerate(
        [("bowl", en("Bowl rim", "蓝碗上沿")), ("plate", en("Plate center", "白盘中心"))]
    ):
        y = 148 + 87 * row
        f.txt(18, y + 23, tag, 14, ink, 650)
        if row:
            f.seg(18, y - 27, 660, y - 27, line)
        for h in [0, 1]:
            k = stats[str(h) + "_" + key]
            a, b = k["rank"], k["cross"]
            assert 1 <= a <= b <= 11
            loc = y + 36 * h
            f.txt(145, loc + 5, str(h + 1), 14, ink, 650, "middle")
            f.seg(X(a), loc, X(b), loc, "#bacacc", 2.2)
            f.dot(X(a), loc, 5, blue)
            f.dot(X(b), loc, 5, red)
            f.txt(X(a) - 11, loc + 5, f"{a:.1f}", 13, blue, 600, "end")
            f.txt(X(b) + 11, loc + 5, f"{b:.1f}", 13, red, 600)
    f.txt(
        18,
        314,
        en(
            "A smaller rank means more attention relative to the other positions.",
            "排名越接近 1，目标格子分到的注意力相对越高。",
        ),
        13,
        ink,
        500,
    )
    f.txt(
        18,
        336,
        en(
            "Same frames and weights · eight episodes, three seeds · eight heads averaged before ranking",
            "画面和模型权重固定，先平均 8 个头的注意力，再对 8 个回合和 3 个种子的排名取平均。",
        ),
        12.5,
        slate,
    )
    f.save()


for zh in [False, True]:
    for fn in [
        fig_method,
        fig_matched,
        fig_queries,
        fig_feature,
        fig_swap,
        fig_stages,
        fig_pull,
        fig_network,
        fig_design,
        fig_dp,
        fig_attn,
        fig_cues,
    ]:
        fn()

# The browser fetches one grid on demand. Keep original float32 values for the cosine search.
with np.load(D / "example_features.npz") as maps:
    for stride in (8, 16, 32):
        features = maps["s" + str(stride)]
        assert features.shape == (2, 480 // stride, 640 // stride, 16 * stride)
        (FIG / f"layer{stride}.bin").write_bytes(zlib.compress(features.astype("<f4").tobytes(), 9))
