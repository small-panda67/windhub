"""Generate clean architecture and stage-flow figures for the thesis."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"D:\Desktop\23虚拟1班-熊飞-239970432-毕业设计\bf\docs\thesis-figures")
OUT.mkdir(parents=True, exist_ok=True)

FONT = r"C:\Windows\Fonts\msyh.ttc"
FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"

INK = (24, 39, 33)
MUTED = (91, 112, 103)
BRAND = (23, 106, 78)
BRAND_DARK = (11, 58, 46)
MINT = (98, 224, 189)
PAPER = (247, 249, 245)
LINE = (198, 216, 206)
WHITE = (255, 255, 255)


def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT, size)


def text(draw, xy, value, size=24, color=INK, bold=False, anchor="la"):
    draw.text(xy, value, font=font(size, bold), fill=color, anchor=anchor)


def box(draw, rect, fill=WHITE, outline=LINE, width=2, radius=14):
    draw.rounded_rectangle(rect, radius=radius, fill=fill, outline=outline, width=width)


def arrow(draw, start, end, color=BRAND, width=4):
    draw.line([start, end], fill=color, width=width)
    x, y = end
    draw.polygon([(x, y), (x - 14, y - 8), (x - 14, y + 8)], fill=color)


def architecture():
    w, h = 1600, 1040
    image = Image.new("RGB", (w, h), PAPER)
    draw = ImageDraw.Draw(image)

    text(draw, (70, 46), "风力电场仿真系统总体架构", 40, INK, True)
    text(draw, (72, 104), "B/S 分层结构：表现层、三维层、接口层与数据层共用同一套机型与环节参数", 22, MUTED)

    layers = [
        ("用户层", 170, 150, 250, (232, 243, 236)),
        ("表现层", 170, 330, 250, (232, 243, 236)),
        ("三维层", 170, 510, 250, (232, 243, 236)),
        ("接口层", 170, 690, 250, (232, 243, 236)),
        ("数据层", 170, 850, 110, (232, 243, 236)),
    ]
    for label, x, y, height, fill in layers:
        draw.rounded_rectangle((x, y, x + 120, y + height), radius=10, fill=BRAND_DARK)
        text(draw, (x + 60, y + height / 2), label, 22, WHITE, True, "mm")

    # user layer
    box(draw, (350, 150, 810, 250), WHITE)
    text(draw, (380, 172), "访客", 26, INK, True)
    text(draw, (380, 208), "浏览展项 / 调节工况 / 观察三维", 20, MUTED)
    box(draw, (850, 150, 1450, 250), WHITE)
    text(draw, (880, 172), "管理员", 26, INK, True)
    text(draw, (880, 208), "登录 / 维护展项与环节内容 / 发布", 20, MUTED)

    # presentation
    box(draw, (350, 310, 1450, 470), WHITE)
    text(draw, (380, 330), "Vue 3 + Vite 单页应用", 25, BRAND, True)
    items = [
        ("首页与展项", "wind path / exhibit"),
        ("全流程舞台", "7 stages / 26 parts"),
        ("七环节仿真台", "controls / readouts"),
        ("内容管理后台", "exhibits / flow"),
    ]
    for i, (title, subtitle) in enumerate(items):
        x = 380 + i * 262
        box(draw, (x, 370, x + 238, 442), (240, 248, 243), (180, 209, 193))
        text(draw, (x + 18, 384), title, 21, INK, True)
        text(draw, (x + 18, 414), subtitle, 16, MUTED)

    # three
    box(draw, (350, 490, 1450, 650), WHITE)
    text(draw, (380, 510), "Three.js 场景层", 25, BRAND, True)
    three = [
        ("场景与地形", "天空 / 地形 / 风场"),
        ("机组与设备", "塔筒 / 机舱 / 传动 / 电气"),
        ("交互与动画", "CSS2D / 拾取 / 拆解"),
    ]
    for i, (title, subtitle) in enumerate(three):
        x = 380 + i * 350
        box(draw, (x, 550, x + 320, 622), (240, 248, 243), (180, 209, 193))
        text(draw, (x + 18, 562), title, 21, INK, True)
        text(draw, (x + 18, 594), subtitle, 17, MUTED)

    # api
    box(draw, (350, 670, 1450, 790), WHITE)
    text(draw, (380, 690), "Express REST API", 25, BRAND, True)
    api = [("内容查询", "/api/wind-flow"), ("仿真计算", "power / yaw / gear"), ("权限校验", "JWT / admin")]
    for i, (title, subtitle) in enumerate(api):
        x = 380 + i * 350
        box(draw, (x, 728, x + 320, 778), (240, 248, 243), (180, 209, 193))
        text(draw, (x + 18, 738), title, 19, INK, True)
        text(draw, (x + 128, 740), subtitle, 16, MUTED)

    # db
    box(draw, (350, 830, 1450, 960), WHITE)
    text(draw, (380, 850), "MySQL 8 数据层", 25, BRAND, True)
    db = [("展项与分类", "expo_categories / exhibits"), ("全流程内容", "wind_flow_stages / parts"), ("部件说明", "exhibit_components / specs")]
    for i, (title, subtitle) in enumerate(db):
        x = 380 + i * 350
        box(draw, (x, 892, x + 320, 940), (240, 248, 243), (180, 209, 193))
        text(draw, (x + 18, 900), title, 18, INK, True)
        text(draw, (x + 18, 922), subtitle, 14, MUTED)

    # arrows between layers
    for y1, y2 in [(250, 310), (470, 490), (650, 670), (790, 830)]:
        arrow(draw, (900, y1), (900, y2), BRAND, 3)
    # return arrows on the side
    for y1, y2 in [(830, 790), (670, 650), (490, 470)]:
        draw.line([(1480, y1), (1520, y1), (1520, y2), (1480, y2)], fill=(147, 184, 166), width=3)
        draw.polygon([(1480, y2), (1492, y2 - 7), (1492, y2 + 7)], fill=(147, 184, 166))

    text(draw, (72, 995), "说明：仿真输入、三维状态与读数来自同一份环节/部件参数；浏览器端无需安装插件。", 18, MUTED)
    image.save(OUT / "architecture.png")


def stage_flow():
    w, h = 1600, 560
    image = Image.new("RGB", (w, h), PAPER)
    draw = ImageDraw.Draw(image)
    text(draw, (60, 40), "风力发电全流程七环节", 40, INK, True)
    text(draw, (62, 98), "从风能捕获到并网送电：七个环节、二十六类部件，全部可在三维舞台中逐段观察", 21, MUTED)

    stages = [
        ("01", "风能捕获", "测风与偏航", "3.0 m/s"),
        ("02", "叶轮与变桨", "翼型与桨距", "120 m"),
        ("03", "传动链", "主轴与齿轮箱", "1:100"),
        ("04", "发电", "电磁感应", "5.0 MW"),
        ("05", "变流与箱变", "AC-DC-AC", "35 kV"),
        ("06", "集电与升压", "主变与开关", "220 kV"),
        ("07", "并网送电", "频率与功率", "50.00 Hz"),
    ]
    colors = ["#2a9d8f", "#3a8fbf", "#c98b2e", "#4f8f5a", "#7a6fb0", "#b06a55", "#2f7f6a"]
    start_x, y, width, gap = 48, 160, 200, 18
    for i, (num, title, subtitle, metric) in enumerate(stages):
        x = start_x + i * (width + gap)
        outline = colors[i]
        box(draw, (x, y, x + width, y + 220), WHITE, outline, 3)
        draw.rectangle((x, y, x + width, y + 8), fill=outline)
        text(draw, (x + 18, y + 26), num, 20, MUTED, True)
        text(draw, (x + 18, y + 58), title, 25, INK, True)
        text(draw, (x + 18, y + 98), subtitle, 17, MUTED)
        draw.line((x + 18, y + 132, x + width - 18, y + 132), fill=LINE, width=2)
        text(draw, (x + 18, y + 150), metric, 22, outline, True)
        if i < 6:
            arrow(draw, (x + width + 2, y + 110), (x + width + gap - 2, y + 110), (150, 177, 163), 3)

    # bottom chain
    y2 = 430
    draw.rounded_rectangle((48, y2, 1552, y2 + 74), radius=14, fill=BRAND_DARK)
    text(draw, (80, y2 + 37), "机械能", 24, WHITE, True, "lm")
    text(draw, (250, y2 + 37), "→  电能（690 V）", 24, MINT, False, "lm")
    text(draw, (610, y2 + 37), "→  集电（35 kV）", 24, MINT, False, "lm")
    text(draw, (950, y2 + 37), "→  送出（220 kV）", 24, MINT, False, "lm")
    text(draw, (1340, y2 + 37), "→  电网", 24, WHITE, True, "lm")
    image.save(OUT / "stage-flow.png")


if __name__ == "__main__":
    architecture()
    stage_flow()
    print("figures written to", OUT)
