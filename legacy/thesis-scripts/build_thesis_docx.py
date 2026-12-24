# -*- coding: utf-8 -*-
"""Build the thesis draft DOCX from thesis_content.py."""
from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

from thesis_content import (  # noqa: E402
    BLOCKS, EN_ABSTRACT, EN_KEYWORDS, META, ZH_ABSTRACT, ZH_KEYWORDS,
)

OUT = ROOT / "docs" / "毕业论文初稿-熊飞-239970432.docx"

CITATION_RE = re.compile(r"(\[\d+(?:[-,]\d+)*\])")
BODY_FONT = "宋体"
HEAD_FONT = "黑体"
LATIN = "Times New Roman"


def set_run_font(run, size=12, bold=False, east=BODY_FONT, latin=LATIN, color=None, italic=False):
    run.font.name = latin
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor(*color)
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    rfonts.set(qn("w:ascii"), latin)
    rfonts.set(qn("w:hAnsi"), latin)
    rfonts.set(qn("w:eastAsia"), east)


def add_text(p, text, size=12, bold=False, east=BODY_FONT, latin=LATIN, color=None, citations=True):
    pos = 0
    for m in CITATION_RE.finditer(text):
        if m.start() > pos:
            r = p.add_run(text[pos:m.start()])
            set_run_font(r, size, bold, east, latin, color)
        r = p.add_run(m.group(1))
        set_run_font(r, size - 1.5, bold, east, latin, color)
        r.font.superscript = True
        pos = m.end()
    if pos < len(text):
        r = p.add_run(text[pos:])
        set_run_font(r, size, bold, east, latin, color)


def fmt_para(p, first_line=True, size=12, line=20, before=0, after=0, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    pf = p.paragraph_format
    pf.alignment = align
    pf.line_spacing = Pt(line)
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    if first_line:
        pf.first_line_indent = Pt(size * 2)
    else:
        pf.first_line_indent = Pt(0)
    return p


def add_body_p(text, size=12, first_line=True, after=0, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph()
    fmt_para(p, first_line=first_line, size=size, after=after, align=align)
    add_text(p, text, size=size)
    return p


def add_meta_line(text, size=12, bold=False, align=WD_ALIGN_PARAGRAPH.CENTER, before=0, after=0):
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=size, before=before, after=after, align=align)
    add_text(p, text, size=size, bold=bold)
    return p


def add_page_break():
    doc.add_page_break()


def set_section_numbers(section, fmt="decimal", start=1):
    sect_pr = section._sectPr
    for old in sect_pr.findall(qn("w:pgNumType")):
        sect_pr.remove(old)
    pg = OxmlElement("w:pgNumType")
    pg.set(qn("w:fmt"), fmt)
    pg.set(qn("w:start"), str(start))
    sect_pr.append(pg)


def add_page_field(paragraph):
    run = paragraph.add_run()
    fld1 = OxmlElement("w:fldChar")
    fld1.set(qn("w:fldCharType"), "begin")
    run._r.append(fld1)
    run2 = paragraph.add_run()
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    run2._r.append(instr)
    run3 = paragraph.add_run()
    fld2 = OxmlElement("w:fldChar")
    fld2.set(qn("w:fldCharType"), "separate")
    run3._r.append(fld2)
    run4 = paragraph.add_run("1")
    set_run_font(run4, 10.5, False, BODY_FONT, LATIN)
    run5 = paragraph.add_run()
    fld3 = OxmlElement("w:fldChar")
    fld3.set(qn("w:fldCharType"), "end")
    run5._r.append(fld3)
    for r in (run, run2, run3, run5):
        set_run_font(r, 10.5, False, BODY_FONT, LATIN)


def add_field(paragraph, instr, placeholder="1", size=10.5):
    """Insert a Word field (PAGE, PAGEREF, STYLEREF...)."""
    r1 = paragraph.add_run()
    f1 = OxmlElement("w:fldChar")
    f1.set(qn("w:fldCharType"), "begin")
    r1._r.append(f1)
    r2 = paragraph.add_run()
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = f" {instr} "
    r2._r.append(it)
    r3 = paragraph.add_run()
    f2 = OxmlElement("w:fldChar")
    f2.set(qn("w:fldCharType"), "separate")
    r3._r.append(f2)
    r4 = paragraph.add_run(placeholder)
    set_run_font(r4, size, False, BODY_FONT, LATIN)
    r5 = paragraph.add_run()
    f3 = OxmlElement("w:fldChar")
    f3.set(qn("w:fldCharType"), "end")
    r5._r.append(f3)
    for r in (r1, r2, r3, r5):
        set_run_font(r, size, False, BODY_FONT, LATIN)


_bookmark_seq = 1000


def add_bookmark(paragraph, name):
    global _bookmark_seq
    start = OxmlElement("w:bookmarkStart")
    start.set(qn("w:id"), str(_bookmark_seq))
    start.set(qn("w:name"), name)
    end = OxmlElement("w:bookmarkEnd")
    end.set(qn("w:id"), str(_bookmark_seq))
    _bookmark_seq += 1
    paragraph._p.insert(0, start)
    paragraph._p.append(end)


def add_header_border(paragraph):
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "000000")
    pbdr.append(bottom)
    ppr.append(pbdr)


def add_header_footer(section):
    """Front matter header: centered school line, Roman page number."""
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    hp = section.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    hp.paragraph_format.space_after = Pt(0)
    run = hp.add_run("重庆工程学院本科生毕业设计（论文）")
    set_run_font(run, 10.5, False, BODY_FONT, LATIN)
    add_header_border(hp)
    fp = section.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_after = Pt(0)
    add_page_field(fp)


def add_body_header(section):
    """Single-sided body header: left school line, right current chapter."""
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    hp = section.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.LEFT
    hp.paragraph_format.space_after = Pt(0)
    hp.paragraph_format.tab_stops.add_tab_stop(Cm(16.0), WD_TAB_ALIGNMENT.RIGHT)
    r = hp.add_run("重庆工程学院本科生毕业设计（论文）")
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    hp.add_run("\t")
    add_field(hp, 'STYLEREF "Heading 1" \\* MERGEFORMAT', "绪论", 10.5)
    add_header_border(hp)
    fp = section.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_after = Pt(0)
    add_page_field(fp)


def add_appendix_header(section, label):
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    hp = section.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.LEFT
    hp.paragraph_format.space_after = Pt(0)
    hp.paragraph_format.tab_stops.add_tab_stop(Cm(16.0), WD_TAB_ALIGNMENT.RIGHT)
    r = hp.add_run("重庆工程学院本科生毕业设计（论文）")
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    hp.add_run("\t")
    r = hp.add_run(label)
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    add_header_border(hp)
    fp = section.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_after = Pt(0)
    add_page_field(fp)


def clear_header_footer(section):
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    for part in (section.header, section.footer):
        for p in part.paragraphs:
            p.clear()


def add_cover():
    for _ in range(3):
        add_meta_line("", 12)
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run(META["school"])
    set_run_font(r, 36, True, HEAD_FONT, LATIN)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(24)
    r = p.add_run("本科毕业设计（论文）")
    set_run_font(r, 30, True, HEAD_FONT, LATIN)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(8)
    r = p.add_run(META["title"])
    set_run_font(r, 22, True, HEAD_FONT, LATIN)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(40)
    r = p.add_run(META["title_en"])
    set_run_font(r, 14, False, BODY_FONT, LATIN)

    rows = [
        ("学    院", META["college"]),
        ("专    业", META["major"]),
        ("班    级", META["class_name"]),
        ("学生姓名", META["student"]),
        ("学    号", META["student_id"]),
        ("指导教师", META["advisor"]),
        ("职    称", META["advisor_title"]),
    ]
    table = doc.add_table(rows=len(rows), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    widths = [Cm(4.0), Cm(9.0)]
    for i, (label, value) in enumerate(rows):
        row = table.rows[i]
        for j, text in enumerate((label, value)):
            cell = row.cells[j]
            cell.width = widths[j]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(4)
            r = p.add_run(text)
            set_run_font(r, 14, j == 0, BODY_FONT, LATIN)
            # no borders on cover table
            tcPr = cell._tc.get_or_add_tcPr()
            tcBorders = OxmlElement("w:tcBorders")
            for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
                el = OxmlElement(f"w:{edge}")
                el.set(qn("w:val"), "nil")
                tcBorders.append(el)
            tcPr.append(tcBorders)

    for _ in range(2):
        add_meta_line("", 12)
    add_meta_line(META["date"], 16, True, WD_ALIGN_PARAGRAPH.CENTER)


def add_declaration():
    add_meta_line("学生毕业设计（论文）原创性声明", 16, True, WD_ALIGN_PARAGRAPH.CENTER, after=18)
    add_body_p(
        "本人以信誉声明：所呈交的毕业设计（论文）是在导师的指导下进行的设计（研究）工作及取得的成果，"
        "设计（论文）中引用他（她）人的文献、数据、图件、资料均已明确标注出，论文中的结论和结果为本人"
        "独立完成，不包含他人成果及为获得重庆工程学院或其它教育机构的学位或证书而使用其材料。与我一同"
        "工作的同志对本设计（研究）所做的任何贡献均已在论文中作了明确的说明并表示了谢意。"
    )
    add_body_p("")
    add_body_p("")
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, align=WD_ALIGN_PARAGRAPH.RIGHT)
    r = p.add_run("毕业设计（论文）作者（签字）：________________")
    set_run_font(r, 12)
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, align=WD_ALIGN_PARAGRAPH.RIGHT)
    r = p.add_run("年     月     日")
    set_run_font(r, 12)


def add_abstract_zh():
    add_meta_line("摘  要", 16, True, WD_ALIGN_PARAGRAPH.CENTER, before=18, after=18)
    add_body_p(ZH_ABSTRACT)
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, before=12)
    r = p.add_run("关键词：")
    set_run_font(r, 12, True, HEAD_FONT, LATIN)
    r = p.add_run(ZH_KEYWORDS)
    set_run_font(r, 12)
    add_page_break()


def add_abstract_en():
    add_meta_line("ABSTRACT", 16, True, WD_ALIGN_PARAGRAPH.CENTER, before=18, after=18)
    p = doc.add_paragraph()
    fmt_para(p, first_line=True, size=12, line=20)
    r = p.add_run(EN_ABSTRACT)
    set_run_font(r, 12, False, BODY_FONT, LATIN)
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, before=12)
    r = p.add_run("Keywords: ")
    set_run_font(r, 12, True, BODY_FONT, LATIN)
    r = p.add_run(EN_KEYWORDS)
    set_run_font(r, 12, False, BODY_FONT, LATIN)
    add_page_break()


def add_toc():
    add_meta_line("目  录", 16, True, WD_ALIGN_PARAGRAPH.CENTER, after=12)
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, line=20)
    run = p.add_run()
    fld1 = OxmlElement("w:fldChar")
    fld1.set(qn("w:fldCharType"), "begin")
    run._r.append(fld1)
    run2 = p.add_run()
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = ' TOC \\o "1-3" \\h \\z \\u '
    run2._r.append(instr)
    run3 = p.add_run()
    fld2 = OxmlElement("w:fldChar")
    fld2.set(qn("w:fldCharType"), "separate")
    run3._r.append(fld2)
    run4 = p.add_run("目录将在 Word 中自动更新")
    set_run_font(run4, 10.5, False, BODY_FONT, LATIN, color=(0x77, 0x77, 0x77))
    run5 = p.add_run()
    fld3 = OxmlElement("w:fldChar")
    fld3.set(qn("w:fldCharType"), "end")
    run5._r.append(fld3)
    add_page_break()


def bookmark_name(prefix, number):
    return "_" + prefix + re.sub(r"[^0-9A-Za-z]", "_", number)


def add_list_table(title, items, prefix):
    add_meta_line(title, 12, True, WD_ALIGN_PARAGRAPH.LEFT, before=6, after=4)
    table = doc.add_table(rows=1 + len(items), cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.allow_autofit = False
    widths = [2.6, 11.4, 2.0]
    set_three_line_table(table)
    for j, w in enumerate(widths):
        table.columns[j].width = Cm(w)
    for j, text in enumerate(("序号", "图题" if prefix == "Fig" else "表题", "页码")):
        cell = table.rows[0].cells[j]
        cell.width = Cm(widths[j])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(text)
        set_run_font(r, 10.5, True, BODY_FONT, LATIN)
        set_cell_borders(cell, bottom_sz=6)
    for i, (num, caption) in enumerate(items, start=1):
        for j, text in enumerate((num, caption)):
            cell = table.rows[i].cells[j]
            cell.width = Cm(widths[j])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT if j == 1 else WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            r = p.add_run(text)
            set_run_font(r, 10.5, False, BODY_FONT, LATIN)
        cell = table.rows[i].cells[2]
        cell.width = Cm(widths[2])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        number = re.sub(r"^[图表]\s*", "", num)
        add_field(p, f'PAGEREF {bookmark_name(prefix, number)} \\h', "—", 10.5)
    for row in table.rows:
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement("w:cantSplit"))
    add_meta_line("", 6, False, WD_ALIGN_PARAGRAPH.LEFT, after=0)


def add_figure_list():
    add_meta_line("插图和附表清单", 16, True, WD_ALIGN_PARAGRAPH.CENTER, after=10)
    figs = [
        ("图3.1", "系统总体架构"),
        ("图3.2", "风力发电全流程七环节"),
        ("图4.1", "系统首页"),
        ("图4.2", "传动链环节仿真台"),
        ("图4.3", "齿轮箱部件科普与部件工况"),
        ("图4.4", "隐藏左右面板后的三维舞台"),
        ("图4.5", "全流程内容管理后台"),
        ("图5.1", "移动端全流程舞台"),
    ]
    tabs = [
        ("表2.1", "系统功能需求"),
        ("表2.2", "主展示机组参数"),
        ("表3.1", "核心数据表"),
        ("表3.2", "主要接口"),
        ("表4.1", "七环节仿真控制"),
        ("表4.2", "二十六类部件分类"),
        ("表5.1", "功能测试用例"),
        ("表5.2", "典型工况与结果"),
        ("表5.3", "主要构建产物"),
        ("表A.1", "主要源文件"),
        ("表B.1", "参考文献核验记录"),
    ]
    add_list_table("图清单", figs, "Fig")
    add_list_table("表清单", tabs, "Tab")
    # 正文另起一节，分节符本身已换页，这里不再额外分页


def add_h1(text, new_page=True):
    global body_started
    if body_started and new_page:
        add_page_break()
    body_started = True
    text = re.sub(r"^第\s*(\d+)\s*章\s*", r"\1 ", text)
    if text.strip() == "致谢":
        text = "致  谢"
    p = doc.add_paragraph(style="Heading 1")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(18)
    p.paragraph_format.line_spacing = Pt(28)
    p.paragraph_format.keep_with_next = True
    add_text(p, text, 16, True, HEAD_FONT, LATIN, citations=False)


def add_h2(text):
    p = doc.add_paragraph(style="Heading 2")
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = Pt(24)
    p.paragraph_format.keep_with_next = True
    add_text(p, text, 15, True, HEAD_FONT, LATIN, citations=False)


def add_h3(text):
    p = doc.add_paragraph(style="Heading 3")
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Pt(28)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = Pt(22)
    p.paragraph_format.keep_with_next = True
    add_text(p, text, 14, True, HEAD_FONT, LATIN, citations=False)


def add_formula(formula, number):
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=12, line=20, before=3, after=3)
    p.paragraph_format.tab_stops.add_tab_stop(Cm(8.2), WD_TAB_ALIGNMENT.CENTER)
    p.paragraph_format.tab_stops.add_tab_stop(Cm(15.7), WD_TAB_ALIGNMENT.RIGHT)
    r = p.add_run("\t" + formula)
    set_run_font(r, 12, False, BODY_FONT, "Cambria Math", italic=True)
    r = p.add_run("\t" + number)
    set_run_font(r, 12, False, BODY_FONT, LATIN)


def set_cell_borders(cell, bottom_sz=None):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.find(qn("w:tcBorders"))
    if tcBorders is None:
        tcBorders = OxmlElement("w:tcBorders")
        tcPr.append(tcBorders)
    if bottom_sz:
        bottom = OxmlElement("w:bottom")
        bottom.set(qn("w:val"), "single")
        bottom.set(qn("w:sz"), str(bottom_sz))
        bottom.set(qn("w:space"), "0")
        bottom.set(qn("w:color"), "000000")
        tcBorders.append(bottom)


def set_three_line_table(table):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        if edge in ("top", "bottom"):
            el.set(qn("w:val"), "single")
            el.set(qn("w:sz"), "12")
            el.set(qn("w:space"), "0")
            el.set(qn("w:color"), "000000")
        else:
            el.set(qn("w:val"), "nil")
        borders.append(el)
    tblPr.append(borders)


def add_table(caption, headers, rows, widths):
    if re.match(r"^表\s*5\.[12]", caption):
        doc.add_page_break()
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=10.5, line=18, before=6, after=1)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next = True
    r = p.add_run(caption)
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    m = re.search(r"表\s*([0-9A-Z]+\.[0-9]+)", caption)
    if m:
        add_bookmark(p, bookmark_name("Tab", m.group(1)))

    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    table.allow_autofit = False
    set_three_line_table(table)
    for i, w in enumerate(widths):
        table.columns[i].width = Cm(w)
    # header
    for j, value in enumerate(headers):
        cell = table.rows[0].cells[j]
        cell.width = Cm(widths[j])
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        cp = cell.paragraphs[0]
        cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cp.paragraph_format.space_before = Pt(3)
        cp.paragraph_format.space_after = Pt(3)
        cp.paragraph_format.line_spacing = Pt(15)
        r = cp.add_run(value)
        set_run_font(r, 10.5, True, BODY_FONT, LATIN)
        set_cell_borders(cell, bottom_sz=6)
    # body
    for i, row in enumerate(rows, start=1):
        for j, value in enumerate(row):
            cell = table.rows[i].cells[j]
            cell.width = Cm(widths[j])
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            cp = cell.paragraphs[0]
            cp.alignment = WD_ALIGN_PARAGRAPH.LEFT
            cp.paragraph_format.space_before = Pt(2)
            cp.paragraph_format.space_after = Pt(2)
            cp.paragraph_format.line_spacing = Pt(15)
            r = cp.add_run(str(value))
            set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    # row properties
    for row in table.rows:
        tr = row._tr
        trPr = tr.get_or_add_trPr()
        cant = OxmlElement("w:cantSplit")
        trPr.append(cant)
    trPr = table.rows[0]._tr.get_or_add_trPr()
    th = OxmlElement("w:tblHeader")
    trPr.append(th)
    # small spacing paragraph after table
    p = doc.add_paragraph()
    fmt_para(p, first_line=False, size=6, line=8, after=0)


def add_figure(rel_path, caption, width_cm=15.0):
    path = ROOT / rel_path
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    if path.exists():
        p.add_run().add_picture(str(path), width=Cm(width_cm))
    else:
        r = p.add_run(f"[缺少图片：{rel_path}]")
        set_run_font(r, 10.5, False, BODY_FONT, LATIN, color=(0x99, 0x33, 0x33))
    cap = doc.add_paragraph()
    fmt_para(cap, first_line=False, size=10.5, line=18, after=10)
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = cap.add_run(caption)
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)
    m = re.search(r"图\s*([0-9]+\.[0-9]+)", caption)
    if m:
        add_bookmark(cap, bookmark_name("Fig", m.group(1)))


def add_reference(text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.line_spacing = Pt(18)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.left_indent = Cm(0.85)
    p.paragraph_format.first_line_indent = Cm(-0.85)
    r = p.add_run(text)
    set_run_font(r, 10.5, False, BODY_FONT, LATIN)


def setup_styles():
    normal = doc.styles["Normal"]
    normal.font.name = LATIN
    normal.font.size = Pt(12)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(0)

    for name, size in (("Heading 1", 16), ("Heading 2", 15), ("Heading 3", 14)):
        st = doc.styles[name]
        st.font.name = LATIN
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = RGBColor(0, 0, 0)
        st.element.rPr.rFonts.set(qn("w:eastAsia"), HEAD_FONT)


def set_update_fields():
    settings = doc.settings.element
    upd = OxmlElement("w:updateFields")
    upd.set(qn("w:val"), "true")
    settings.append(upd)


def set_section_numbers_continue(section):
    sect_pr = section._sectPr
    for old in sect_pr.findall(qn("w:pgNumType")):
        sect_pr.remove(old)
    pg = OxmlElement("w:pgNumType")
    pg.set(qn("w:fmt"), "decimal")
    sect_pr.append(pg)


def setup_section(section):
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.5)
    section.bottom_margin = Cm(2.5)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2.5)
    section.header_distance = Cm(1.6)
    section.footer_distance = Cm(2.1)


# ------------------------------------------------------------------ build
doc = Document()
setup_styles()
sec = doc.sections[0]
setup_section(sec)
clear_header_footer(sec)

add_cover()

# declaration: no header, no page number
decl = doc.add_section(WD_SECTION.NEW_PAGE)
setup_section(decl)
clear_header_footer(decl)
add_declaration()

# front matter: Roman page numbers start at i, header from abstract
front = doc.add_section(WD_SECTION.NEW_PAGE)
setup_section(front)
set_section_numbers(front, "lowerRoman", 1)
add_header_footer(front)

add_abstract_zh()
add_abstract_en()
add_toc()
add_figure_list()

# body: Arabic page numbers start at 1, header left school / right chapter
body_sec = doc.add_section(WD_SECTION.NEW_PAGE)
setup_section(body_sec)
set_section_numbers(body_sec, "decimal", 1)

body_started = False
chapter_started = False
for block in BLOCKS:
    kind = block[0]
    if kind == "h1":
        h1 = re.sub(r"^第\s*(\d+)\s*章\s*", r"\1 ", block[1])
        if h1.startswith("附录"):
            m = re.match(r"附录\s*([A-Z])", h1)
            label = "附录" + (m.group(1) if m else "")
        elif h1.strip() == "致谢":
            label = "致谢"
        else:
            label = h1
        if not chapter_started:
            add_appendix_header(body_sec, label)
            chapter_started = True
        else:
            sec = doc.add_section(WD_SECTION.NEW_PAGE)
            setup_section(sec)
            set_section_numbers_continue(sec)
            add_appendix_header(sec, label)
        add_h1(block[1], new_page=False)
    elif kind == "h2":
        add_h2(block[1])
    elif kind == "h3":
        add_h3(block[1])
    elif kind == "p":
        add_body_p(block[1])
    elif kind == "formula":
        add_formula(block[1], block[2])
    elif kind == "fig":
        add_figure(block[1], block[2], block[3] if len(block) > 3 else 15.0)
    elif kind == "table":
        add_table(block[1], block[2], block[3], block[4])
    elif kind == "ref":
        add_reference(block[1])
    else:
        raise ValueError(f"Unknown block: {kind}")

set_update_fields()
OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(str(OUT))

# simple text count
text = "\n".join(str(b[1]) for b in BLOCKS if b[0] in ("p", "h1", "h2", "h3"))
cn = len(re.findall(r"[\u4e00-\u9fff]", text))
print(f"saved: {OUT}")
print(f"chinese chars in body/headings: {cn}")
print(f"paragraphs: {len(doc.paragraphs)}, tables: {len(doc.tables)}")
