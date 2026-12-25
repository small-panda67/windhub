# -*- coding: utf-8 -*-
from pathlib import Path
import re
import shutil

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent
WORK = ROOT.parent
SRC = Path(r"D:\Desktop\本科毕业设计（论文）初稿.docx")
OUT = Path(r"D:\Desktop\本科毕业设计（论文）初稿_基于Three.js.docx")

SONG = "宋体"
HEI = "黑体"
KAI = "楷体"
LATIN = "Times New Roman"


def set_run_font(run, east=SONG, latin=LATIN, size=12, bold=None, italic=None, color=None):
    run.font.name = latin
    run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color is not None:
        run.font.color.rgb = color
    rpr = run._element.get_or_add_rPr()
    rpr.rFonts.set(qn("w:eastAsia"), east)


def set_style_font(style, east=SONG, latin=LATIN, size=12, bold=False, color=None):
    style.font.name = latin
    style.font.size = Pt(size)
    style.font.bold = bold
    if color is not None:
        style.font.color.rgb = color
    rpr = style.element.get_or_add_rPr()
    rpr.rFonts.set(qn("w:eastAsia"), east)


def add_bottom_border(paragraph, sz="6", color="808080"):
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = ppr.find(qn("w:pBdr"))
    if pbdr is None:
        pbdr = OxmlElement("w:pBdr")
        ppr.append(pbdr)
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), sz)
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), color)
    pbdr.append(bottom)


def add_field(paragraph, instr, placeholder=""):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    run._r.append(begin)

    run = paragraph.add_run()
    instr_el = OxmlElement("w:instrText")
    instr_el.set(qn("xml:space"), "preserve")
    instr_el.text = f" {instr} "
    run._r.append(instr_el)

    run = paragraph.add_run()
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    run._r.append(separate)

    run = paragraph.add_run(placeholder)
    set_run_font(run, size=9)

    run = paragraph.add_run()
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(end)


def set_cell_border(cell, **kwargs):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_borders = tc_pr.first_child_found_in("w:tcBorders")
    if tc_borders is None:
        tc_borders = OxmlElement("w:tcBorders")
        tc_pr.append(tc_borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        if edge in kwargs:
            edge_data = kwargs.get(edge)
            tag = "w:{}".format(edge)
            element = tc_borders.find(qn(tag))
            if element is None:
                element = OxmlElement(tag)
                tc_borders.append(element)
            for key in ["sz", "val", "color", "space"]:
                if key in edge_data:
                    element.set(qn("w:{}".format(key)), str(edge_data[key]))


def set_table_three_line(table, header_rows=1):
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.find(qn("w:tblBorders"))
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        element = borders.find(qn("w:{}".format(edge)))
        if element is None:
            element = OxmlElement("w:{}".format(edge))
            borders.append(element)
        element.set(qn("w:val"), "nil")
    top = borders.find(qn("w:top"))
    top.set(qn("w:val"), "single")
    top.set(qn("w:sz"), "12")
    top.set(qn("w:space"), "0")
    top.set(qn("w:color"), "000000")
    bottom = borders.find(qn("w:bottom"))
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "12")
    bottom.set(qn("w:space"), "0")
    bottom.set(qn("w:color"), "000000")
    for cell in table.rows[header_rows - 1].cells:
        set_cell_border(cell, bottom={"val": "single", "sz": 6, "space": 0, "color": "000000"})


TABLES = {
    "table2_1": {
        "caption": "表2-1 三维可视化模块与职责",
        "widths": [3.9, 6.0, 6.1],
        "header": ["模块", "主要输入", "渲染与交互职责"],
        "rows": [
            ["风场总览", "机位、机型、仿真尾流、风向风速、选中编码", "九机位、地形、粒子、尾流与标签；射线选择；昼夜切换；轨道相机"],
            ["首页主视觉", "机组几何、风场数据摘要", "三机近景、光照与风粒子、视口暂停、入场渐显"],
            ["流程教学", "七阶段、二十六部件、流程内容、实时工况", "单机内部结构、拆解与透视、阶段镜头、标签与能量流"],
            ["机组解剖", "十组教学部件、部件说明与参数", "部件选择、半透明、包围盒聚焦、列表与三维联动"],
            ["公共渲染与交互", "参数化几何、材质、拾取、标签与释放工具", "共享几何与材质、CSS2D样式、对象拾取、资源回收"],
        ],
        "align": ["center", "left", "left"],
    },
    "table3_1": {
        "caption": "表3-1 叶片参数化几何的主要参数",
        "widths": [4.0, 5.0, 7.0],
        "header": ["参数", "取值或表达式", "作用"],
        "rows": [
            ["叶片根半径", "4 m", "连接轮毂"],
            ["叶尖半径", "62 m", "决定叶尖位置与扫风范围"],
            ["叶根弦长", "6.2 m", "叶根处截面宽度"],
            ["弦长衰减", "0.68", "使弦长沿展向逐渐收窄"],
            ["厚度比", "0.13", "控制截面厚度"],
            ["扭角", "(1-t)×0.58 rad", "控制叶片展向扭转"],
            ["环数与周向分段", "8×10", "控制曲面平滑度与三角面数"],
        ],
        "align": ["center", "center", "left"],
    },
    "table5_1": {
        "caption": "表5-1 系统测试项目与结果",
        "widths": [4.2, 8.0, 3.8],
        "header": ["测试项", "方法与范围", "结果"],
        "rows": [
            ["仿真内核单元测试", "Vitest，覆盖风速、功率、尾流、线路、故障等9项", "9项通过"],
            ["接口集成自检", "登录、用户、机型、机位、展项、知识、记录等7组", "全部通过"],
            ["页面路由巡检", "无头浏览器访问28个路由，检查标题、内容与错误", "28个通过"],
            ["三维场景渲染", "1440×1000下巡检九机位、流程、解剖与首页", "渲染正常"],
            ["三维交互", "拾取、标签、尾流、拆解透视与部件聚焦", "功能通过"],
            ["降级与资源释放", "WebGL不可用提示；路由切换后销毁资源", "通过"],
        ],
        "align": ["center", "left", "center"],
    },
}


def ensure_heading_style(doc, name, level):
    try:
        return doc.styles[name]
    except KeyError:
        style = doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH, builtin=True)
        style.base_style = doc.styles["Normal"]
        style.paragraph_format.keep_with_next = True
        ppr = style.element.get_or_add_pPr()
        outline = OxmlElement("w:outlineLvl")
        outline.set(qn("w:val"), str(level - 1))
        ppr.append(outline)
        return style


def ensure_paragraph_style(doc, name):
    try:
        return doc.styles[name]
    except KeyError:
        return doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)


def add_table(doc, key):
    spec = TABLES[key]
    cap = doc.add_paragraph(style="表题")
    cap.add_run(spec["caption"])
    table = doc.add_table(rows=1 + len(spec["rows"]), cols=len(spec["header"]))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.allow_autofit = False
    for idx, width in enumerate(spec["widths"]):
        table.columns[idx].width = Cm(width)
    for row_idx, values in enumerate([spec["header"]] + spec["rows"]):
        row = table.rows[row_idx]
        tr_pr = row._tr.get_or_add_trPr()
        cant = OxmlElement("w:cantSplit")
        tr_pr.append(cant)
        if row_idx == 0:
            header = OxmlElement("w:tblHeader")
            tr_pr.append(header)
        for col_idx, value in enumerate(values):
            cell = row.cells[col_idx]
            cell.width = Cm(spec["widths"][col_idx])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.0
            p.alignment = (
                WD_ALIGN_PARAGRAPH.CENTER
                if spec["align"][col_idx] == "center"
                else WD_ALIGN_PARAGRAPH.LEFT
            )
            run = p.add_run(str(value))
            set_run_font(run, east=SONG, latin=LATIN, size=10.5, bold=(row_idx == 0))
    set_table_three_line(table)
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(0)
    spacer.paragraph_format.line_spacing = Pt(6)


def main():
    if not SRC.exists():
        raise FileNotFoundError(SRC)
    shutil.copy2(SRC, OUT)
    doc = Document(OUT)
    # 模板封面标题带有直接大纲级别，会被 TOC 域收入；只清除该隐藏属性，不改版式。
    for _p in doc.paragraphs:
        for _ol in _p._p.xpath("./w:pPr/w:outlineLvl"):
            _ol.getparent().remove(_ol)

    # 原稿已经把封面和正文放在两个节中。保留封面节，清除第二节中旧的正文、表格和旧目录，
    # 然后在现有第二节写入修订内容，避免追加生成导致正文重复。
    body_el = doc._element.body
    children = list(body_el)
    cover_break_index = None
    for idx, child in enumerate(children):
        if child.tag == qn("w:p"):
            ppr = child.find(qn("w:pPr"))
            if ppr is not None and ppr.find(qn("w:sectPr")) is not None:
                cover_break_index = idx
                break
    if cover_break_index is None:
        raise RuntimeError("无法定位封面节与正文节的分节符")
    # 保留封面分节符及文档末尾的第二节属性，删除其间全部旧正文节点。
    for child in list(body_el)[cover_break_index + 1:]:
        if child.tag != qn("w:sectPr"):
            body_el.remove(child)
    section = doc.sections[-1]
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False

    # 页码从正文重新开始。
    sect_pr = section._sectPr
    pg_num = OxmlElement("w:pgNumType")
    pg_num.set(qn("w:start"), "1")
    cols = sect_pr.find(qn("w:cols"))
    if cols is not None:
        cols.addprevious(pg_num)
    else:
        sect_pr.append(pg_num)

    # 页眉
    header = section.header
    hp = header.paragraphs[0]
    hp.text = ""
    hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    hp.paragraph_format.space_after = Pt(0)
    run = hp.add_run("重庆工程学院本科毕业设计（论文）")
    set_run_font(run, east=SONG, latin=LATIN, size=9, color=RGBColor(0x66, 0x66, 0x66))
    add_bottom_border(hp)

    # 页脚
    footer = section.footer
    fp = footer.paragraphs[0]
    fp.text = ""
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(0)
    run = fp.add_run("第 ")
    set_run_font(run, size=9)
    add_field(fp, "PAGE", "1")
    run = fp.add_run(" 页")
    set_run_font(run, size=9)

    # 样式
    for _level in (1, 2, 3):
        ensure_heading_style(doc, f"Heading {_level}", _level)
    set_style_font(doc.styles["Heading 1"], east=HEI, latin=LATIN, size=16, bold=True,
                   color=RGBColor(0, 0, 0))
    doc.styles["Heading 1"].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.styles["Heading 1"].paragraph_format.space_before = Pt(0)
    doc.styles["Heading 1"].paragraph_format.space_after = Pt(18)
    doc.styles["Heading 1"].paragraph_format.keep_with_next = True
    doc.styles["Heading 1"].paragraph_format.line_spacing = 1.25

    set_style_font(doc.styles["Heading 2"], east=HEI, latin=LATIN, size=14, bold=True,
                   color=RGBColor(0, 0, 0))
    doc.styles["Heading 2"].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    doc.styles["Heading 2"].paragraph_format.space_before = Pt(12)
    doc.styles["Heading 2"].paragraph_format.space_after = Pt(6)
    doc.styles["Heading 2"].paragraph_format.keep_with_next = True
    doc.styles["Heading 2"].paragraph_format.line_spacing = 1.25

    set_style_font(doc.styles["Heading 3"], east=HEI, latin=LATIN, size=12, bold=True,
                   color=RGBColor(0, 0, 0))
    doc.styles["Heading 3"].paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    doc.styles["Heading 3"].paragraph_format.space_before = Pt(6)
    doc.styles["Heading 3"].paragraph_format.space_after = Pt(3)
    doc.styles["Heading 3"].paragraph_format.keep_with_next = True
    doc.styles["Heading 3"].paragraph_format.line_spacing = 1.25

    body = ensure_paragraph_style(doc, "论文正文")
    body.base_style = doc.styles["Normal"]
    set_style_font(body, east=SONG, latin=LATIN, size=12, bold=False, color=RGBColor(0, 0, 0))
    body.paragraph_format.first_line_indent = Pt(24)
    body.paragraph_format.line_spacing = 1.5
    body.paragraph_format.space_before = Pt(0)
    body.paragraph_format.space_after = Pt(0)
    body.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    en_body = ensure_paragraph_style(doc, "英文正文")
    en_body.base_style = doc.styles["Normal"]
    set_style_font(en_body, east=SONG, latin=LATIN, size=12, bold=False, color=RGBColor(0, 0, 0))
    en_body.paragraph_format.first_line_indent = Pt(24)
    en_body.paragraph_format.line_spacing = 1.5
    en_body.paragraph_format.space_before = Pt(0)
    en_body.paragraph_format.space_after = Pt(0)
    en_body.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    fig_style = ensure_paragraph_style(doc, "图片")
    fig_style.base_style = doc.styles["Normal"]
    fig_style.paragraph_format.first_line_indent = Pt(0)
    fig_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fig_style.paragraph_format.space_before = Pt(6)
    fig_style.paragraph_format.space_after = Pt(2)
    fig_style.paragraph_format.keep_with_next = True

    cap_style = ensure_paragraph_style(doc, "图题")
    cap_style.base_style = doc.styles["Normal"]
    set_style_font(cap_style, east=SONG, latin=LATIN, size=10.5, bold=False,
                   color=RGBColor(0, 0, 0))
    cap_style.paragraph_format.first_line_indent = Pt(0)
    cap_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap_style.paragraph_format.space_before = Pt(0)
    cap_style.paragraph_format.space_after = Pt(8)
    cap_style.paragraph_format.keep_with_next = False

    tbl_cap_style = ensure_paragraph_style(doc, "表题")
    tbl_cap_style.base_style = doc.styles["Normal"]
    set_style_font(tbl_cap_style, east=SONG, latin=LATIN, size=10.5, bold=False,
                   color=RGBColor(0, 0, 0))
    tbl_cap_style.paragraph_format.first_line_indent = Pt(0)
    tbl_cap_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    tbl_cap_style.paragraph_format.space_before = Pt(8)
    tbl_cap_style.paragraph_format.space_after = Pt(4)
    tbl_cap_style.paragraph_format.keep_with_next = True

    formula_style = ensure_paragraph_style(doc, "公式")
    formula_style.base_style = doc.styles["Normal"]
    formula_style.paragraph_format.first_line_indent = Pt(0)
    formula_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    formula_style.paragraph_format.space_before = Pt(3)
    formula_style.paragraph_format.space_after = Pt(3)
    formula_style.paragraph_format.line_spacing = 1.15

    ref_style = ensure_paragraph_style(doc, "参考文献条目")
    ref_style.base_style = doc.styles["Normal"]
    set_style_font(ref_style, east=SONG, latin=LATIN, size=10.5, bold=False,
                   color=RGBColor(0, 0, 0))
    ref_style.paragraph_format.left_indent = Cm(0.74)
    ref_style.paragraph_format.first_line_indent = Cm(-0.74)
    ref_style.paragraph_format.line_spacing = 1.25
    ref_style.paragraph_format.space_before = Pt(0)
    ref_style.paragraph_format.space_after = Pt(2)
    ref_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    abstract_style = ensure_paragraph_style(doc, "摘要正文")
    abstract_style.base_style = body
    abstract_style.paragraph_format.first_line_indent = Pt(24)

    keyword_style = ensure_paragraph_style(doc, "关键词")
    keyword_style.base_style = doc.styles["Normal"]
    keyword_style.paragraph_format.first_line_indent = Pt(0)
    keyword_style.paragraph_format.line_spacing = 1.5
    keyword_style.paragraph_format.space_before = Pt(12)
    keyword_style.paragraph_format.space_after = Pt(0)
    keyword_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    content = (
        (ROOT / "thesis_content.txt").read_text(encoding="utf-8-sig")
        + "\n"
        + (ROOT / "thesis_content_part2.txt").read_text(encoding="utf-8-sig")
    )
    lines = content.splitlines()

    pending_page_break = False

    def new_paragraph(style=None, page_break=False):
        nonlocal pending_page_break
        p = doc.add_paragraph(style=style)
        if page_break or pending_page_break:
            p.paragraph_format.page_break_before = True
            pending_page_break = False
        return p

    def add_body(text, style="论文正文"):
        p = new_paragraph(style)
        _add_text_with_superscript_citations(p, text)
        return p

    for line in lines:
        if not line.strip():
            continue
        if line == "PAGEBREAK":
            pending_page_break = True
            continue
        if line == "ABSTRACT_EN":
            pending_page_break = True
            p = doc.add_paragraph()
            if pending_page_break:
                p.paragraph_format.page_break_before = True
                pending_page_break = False
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(12)
            run = p.add_run("Abstract")
            set_run_font(run, east=LATIN, latin=LATIN, size=16, bold=True)
            continue
        if line.startswith("TITLE "):
            p = doc.add_paragraph()
            if pending_page_break:
                p.paragraph_format.page_break_before = True
                pending_page_break = False
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.line_spacing = 1.25
            for idx, part in enumerate(line[6:].strip().split("|")):
                if idx > 0:
                    p.runs[-1].add_break()
                run = p.add_run(part)
                set_run_font(run, east=HEI, latin=LATIN, size=20, bold=True)
            continue
        if line.startswith("SUBTITLE "):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(10)
            run = p.add_run(line[9:].strip())
            set_run_font(run, east=KAI, latin=LATIN, size=14)
            continue
        if line == "ABSTRACT":
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(18)
            p.paragraph_format.space_after = Pt(12)
            run = p.add_run("摘  要")
            set_run_font(run, east=HEI, latin=LATIN, size=16, bold=True)
            continue
        if line.startswith("KEYWORDS "):
            p = new_paragraph("关键词")
            run = p.add_run("关键词：")
            set_run_font(run, east=HEI, latin=LATIN, size=12, bold=True)
            run = p.add_run(line[9:].strip())
            set_run_font(run, size=12)
            continue
        if line.startswith("KEYWORDS_EN "):
            p = new_paragraph("关键词")
            run = p.add_run("Key words: ")
            set_run_font(run, east=LATIN, latin=LATIN, size=12, bold=True)
            run = p.add_run(line[12:].strip())
            set_run_font(run, east=LATIN, latin=LATIN, size=12)
            continue
        if line.startswith("# "):
            p = new_paragraph("Heading 1", page_break=True)
            p.add_run(line[2:].strip())
            continue
        if line.startswith("## "):
            p = new_paragraph("Heading 2")
            p.add_run(line[3:].strip())
            continue
        if line.startswith("### "):
            p = new_paragraph("Heading 3")
            p.add_run(line[4:].strip())
            continue
        if line.startswith("P "):
            add_body(line[2:].strip())
            continue
        if line.startswith("FIG "):
            rest = line[4:]
            path, caption, width = rest.split("|")
            p = new_paragraph("图片")
            run = p.add_run()
            run.add_picture(str(WORK / path), width=Cm(float(width)))
            p = new_paragraph("图题")
            run = p.add_run(caption.strip())
            set_run_font(run, size=10.5)
            continue
        if line.startswith("TABLE "):
            add_table(doc, line[6:].strip())
            continue
        if line.startswith("FORMULA "):
            rest = line[8:]
            formula, number = rest.split("|")
            p = new_paragraph("公式")
            p.paragraph_format.tab_stops.add_tab_stop(Cm(7.75), WD_TAB_ALIGNMENT.CENTER)
            p.paragraph_format.tab_stops.add_tab_stop(Cm(15.65), WD_TAB_ALIGNMENT.RIGHT)
            run = p.add_run("\t" + formula.strip() + "\t" + number.strip())
            set_run_font(run, east=SONG, latin=LATIN, size=11.5, italic=True)
            continue
        if line.startswith("R "):
            p = new_paragraph("参考文献条目")
            run = p.add_run(line[2:].strip())
            set_run_font(run, size=10.5)
            continue
        if line == "TOC":
            p = doc.add_paragraph()
            if pending_page_break:
                p.paragraph_format.page_break_before = True
                pending_page_break = False
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(12)
            run = p.add_run("目  录")
            set_run_font(run, east=HEI, latin=LATIN, size=16, bold=True)

            toc_p = doc.add_paragraph()
            toc_p.paragraph_format.first_line_indent = Pt(0)
            toc_p.paragraph_format.line_spacing = 1.25
            add_field(toc_p, r'TOC \o "1-3" \h \z \u', "目录将在打开文档后自动更新")
            # 让 TOC 域从新段落开始
            continue
        raise ValueError(f"Unrecognized line: {line[:80]}")

    # 更新域设置；Word 打开时自动刷新目录页码。
    settings = doc.settings.element
    update = OxmlElement("w:updateFields")
    update.set(qn("w:val"), "true")
    settings.append(update)

    # 文档属性
    doc.core_properties.title = "基于Three.js的风力电场仿真系统可视化设计与实现"
    doc.core_properties.subject = "本科毕业设计（论文）初稿"

    doc.save(OUT)
    print(f"Saved: {OUT}")
    print(f"Body CJK: {len(re.findall(r'[一-鿿]', content.split('# 参考文献')[0]))}")
    print(f"All CJK: {len(re.findall(r'[一-鿿]', content))}")
    print(f"References: {sum(1 for l in lines if l.startswith('R ['))}")


def _add_text_with_superscript_citations(paragraph, text):
    # 正文中的 [1]、[7][8] 等引用标记设置为上标。
    pattern = re.compile(r"(\[[0-9]+(?:\]\[[0-9]+\])*\])")
    pos = 0
    for match in pattern.finditer(text):
        if match.start() > pos:
            run = paragraph.add_run(text[pos:match.start()])
            set_run_font(run, size=12)
        run = paragraph.add_run(match.group(1))
        set_run_font(run, size=12)
        run.font.superscript = True
        pos = match.end()
    if pos < len(text):
        run = paragraph.add_run(text[pos:])
        set_run_font(run, size=12)


if __name__ == "__main__":
    main()
