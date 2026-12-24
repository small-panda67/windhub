from pathlib import Path
import re
from docx import Document
from docx.shared import Cm, Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).parent
TEMPLATE = Path(r'D:\Desktop\本科毕业设计（论文）初稿.docx')
OUTPUT = Path(r'D:\Desktop\本科毕业设计（论文）初稿_已完成.docx')

SOURCES = {
    'docs/thesis_ch12_draft.md': [
        ('Web可视化', '[13, 15, 16]'),
        ('风电尾流', '[6, 10-12]'),
        ('数字孪生综述', '[1-5, 8, 9, 14]'),
    ],
    'docs/thesis_ch4_draft.md': [
        ('Web三维可视化与组件化系统设计', '[13, 15, 16]'),
        ('程序化几何建模与三维地形可视化', '[15, 16]'),
        ('Three.js缓冲几何体与风机叶片三维建模', '[13, 15]'),
        ('风力发电机组结构可视化与交互式教学', '[7, 13]'),
        ('实时渲染中的材质、光照与视觉编码', '[13, 15]'),
        ('风向、尾流与风电场三维表达', '[6, 10, 13]'),
        ('三维拾取、场景导航与交互式拆解', '[13, 15, 16]'),
        ('三维场景标签布局与交互可用性', '[13, 15]'),
        ('风电功率曲线与Jensen尾流模型', '[6, 10-12]'),
        ('WebGL实时渲染性能优化', '[13, 15, 16]'),
        ('WebGL资源释放与网页可访问性', '[13, 15]'),
    ],
    'docs/thesis_ch34_draft.md': [],
    'docs/thesis_ch67_draft.md': [],
}

REFERENCES = [
    'Tao F, Zhang H, Liu A, et al. Digital Twin in Industry: State-of-the-Art[J]. IEEE Transactions on Industrial Informatics, 2019, 15(4): 2405-2415. DOI:10.1109/TII.2018.2873186.',
    'Fuller A, Fan Z, Day C, et al. Digital Twin: Enabling Technologies, Challenges and Open Research[J]. IEEE Access, 2020, 8: 108952-108971. DOI:10.1109/ACCESS.2020.2998358.',
    'Rasheed A, San O, Kvamsdal T. Digital Twin: Values, Challenges and Enablers From a Modeling Perspective[J]. IEEE Access, 2020, 8: 21980-22012. DOI:10.1109/ACCESS.2020.2970143.',
    'Barricelli B R, Casiraghi E, Fogli D. A Survey on Digital Twin: Definitions, Characteristics, Applications, and Design Implications[J]. IEEE Access, 2019, 7: 167653-167671. DOI:10.1109/ACCESS.2019.2953499.',
    'Qi Q, Tao F. Digital Twin and Big Data Towards Smart Manufacturing and Industry 4.0: 360 Degree Comparison[J]. IEEE Access, 2018, 6: 3585-3593. DOI:10.1109/ACCESS.2018.2793265.',
    'Niayifar A, Porté-Agel F. Analytical Modeling of Wind Farms: A New Approach for Power Prediction[J]. Energies, 2016, 9(9): 741. DOI:10.3390/en9090741.',
    'Veers P, Dykes K, Lantz E, et al. Grand Challenges in the Science of Wind Energy[J]. Science, 2019, 366(6464): eaau2027. DOI:10.1126/science.aau2027.',
    'Ospina-Bohórquez A, López-Rebollo J, Muñoz-Sánchez P, et al. A Digital Twin for Monitoring the Construction of a Wind Farm[J]. Infrastructures, 2023, 8(1): 10. DOI:10.3390/infrastructures8010010.',
    'Stadtmann F, Rasheed A, Rasmussen T. Standalone, Descriptive, and Predictive Digital Twin of an Onshore Wind Farm in Complex Terrain[C]//Journal of Physics: Conference Series. 2023, 2626(1): 012030. DOI:10.1088/1742-6596/2626/1/012030.',
    'Blondel F, Cathelain M. An Alternative Form of the Super-Gaussian Wind Turbine Wake Model[J]. Wind Energy Science, 2020, 5(3): 1225-1236. DOI:10.5194/wes-5-1225-2020.',
    'Carbajo Fuertes F, Markfort C D, Porté-Agel F. Wind Turbine Wake Characterization with Nacelle-Mounted Wind Lidars for Analytical Wake Model Validation[J]. Remote Sensing, 2018, 10(5): 668. DOI:10.3390/rs10050668.',
    'Blondel F. Brief Communication: A Momentum-Conserving Superposition Method Applied to the Super-Gaussian Wind Turbine Wake Model[J]. Wind Energy Science, 2023, 8(2): 141-147. DOI:10.5194/wes-8-141-2023.',
    'Yao A, Wang L, Li J, et al. 2D/3D Visualization of Large-Scale Wind Field Based on WebGL[C]//Proceedings of the 2020 International Conference on Aviation Safety and Information Technology. ACM, 2020: 269-274. DOI:10.1145/3434581.3434662.',
    'Qaiser M T, Ejaz J, Osen O, et al. Digital Twin-Driven Energy Modeling of Hywind Tampen Floating Wind Farm[J]. Energy Reports, 2023, 9: 284-289. DOI:10.1016/j.egyr.2023.09.023.',
    'Qiu G, Chen J. Web-Based 3D Map Visualization Using WebGL[C]//2018 13th IEEE Conference on Industrial Electronics and Applications (ICIEA). IEEE, 2018: 759-763. DOI:10.1109/ICIEA.2018.8397815.',
    'Miao R, Song J, Zhu Y. 3D Geographic Scenes Visualization Based on WebGL[C]//2017 6th International Conference on Agro-Geoinformatics. IEEE, 2017: 1-6. DOI:10.1109/Agro-Geoinformatics.2017.8046999.',
]

def set_font(run, name='宋体', size=12, bold=None, italic=None):
    run.font.name = name
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic

def set_style_font(style, name, size, bold=False):
    style.font.name = name
    style._element.rPr.rFonts.set(qn('w:eastAsia'), name)
    style.font.size = Pt(size)
    style.font.bold = bold

def add_page_field(paragraph):
    for kind, value in [('begin',None),('instr',' PAGE '),('separate',None),('result','1'),('end',None)]:
        run=OxmlElement('w:r')
        if kind in ('begin','separate','end'):
            fld=OxmlElement('w:fldChar'); fld.set(qn('w:fldCharType'),kind); run.append(fld)
        elif kind=='instr':
            instr=OxmlElement('w:instrText'); instr.set(qn('xml:space'),'preserve'); instr.text=value; run.append(instr)
        else:
            rpr=OxmlElement('w:rPr'); rf=OxmlElement('w:rFonts'); rf.set(qn('w:ascii'),'Times New Roman'); rf.set(qn('w:hAnsi'),'Times New Roman'); rpr.append(rf)
            sz=OxmlElement('w:sz'); sz.set(qn('w:val'),'20'); rpr.append(sz); run.append(rpr)
            text=OxmlElement('w:t'); text.text=value; run.append(text)
        paragraph._p.append(run)

def add_toc_field(paragraph):
    r=OxmlElement('w:r'); begin=OxmlElement('w:fldChar'); begin.set(qn('w:fldCharType'),'begin'); begin.set(qn('w:dirty'),'true'); r.append(begin); paragraph._p.append(r)
    r=OxmlElement('w:r'); instr=OxmlElement('w:instrText'); instr.set(qn('xml:space'),'preserve'); instr.text=' TOC \\o "1-2" \\h \\z \\u '; r.append(instr); paragraph._p.append(r)
    r=OxmlElement('w:r'); sep=OxmlElement('w:fldChar'); sep.set(qn('w:fldCharType'),'separate'); r.append(sep); paragraph._p.append(r)
    r=OxmlElement('w:r'); text=OxmlElement('w:t'); text.text='打开文档后更新目录域以显示页码。'; r.append(text); paragraph._p.append(r)
    r=OxmlElement('w:r'); end=OxmlElement('w:fldChar'); end.set(qn('w:fldCharType'),'end'); r.append(end); paragraph._p.append(r)

def clean_math(s):
    raw=s.strip()
    if 'P_w' in raw:
        return 'P₍w₎ = ½ρAv³Cₚ'
    if 'delta_i' in raw or 'δ_i' in raw:
        return 'δᵢ = [1 − √(1 − Cₜ)] / (1 + kx/D)²'
    if 'v_{hub}' in raw:
        return 'vₕᵤᵦ = v₁₀(hₕᵤᵦ/10)^α'
    s=raw.replace('\\left','').replace('\\right','')
    s=s.replace('\\rho','ρ').replace('\\alpha','α').replace('\\delta','δ').replace('\\theta','θ')
    s=s.replace('\\frac{1}{2}','½').replace('\\sqrt{1-C_t}','√(1−Cₜ)').replace('\\sqrt{','√(')
    s=s.replace('}{','/').replace('}','').replace('{','').replace('\\cdot','·').replace('\\sin','sin').replace('\\cos','cos')
    s=s.replace('\\ge','≥').replace('\\le','≤').replace('\\times','×')
    s=s.replace('P_w','P₍w₎').replace('C_p','Cₚ').replace('C_t','Cₜ').replace('v_hub','vₕᵤᵦ').replace('v_10','v₁₀').replace('h_hub','hₕᵤᵦ').replace('delta_i','δᵢ').replace('delta','δ')
    s=s.replace('^3','³').replace('^2','²').replace('^\\alpha','^α')
    s=s.replace('\\[','').replace('\\]','').replace('\\(','').replace('\\)','')
    return s

def add_inline(p, text, citation_map):
    token = re.compile(r'【([^】]+)】|`([^`]+)`')
    pos=0
    for match in token.finditer(text):
        if match.start()>pos:
            add_plain(p, text[pos:match.start()])
        if match.group(1) is not None:
            label=re.sub(r'^引文建议\s*[:：]\s*','',match.group(1))
            citation=citation_map.get(label)
            if citation:
                run=p.add_run(citation); set_font(run, '宋体', 9); run.font.superscript=True
            else:
                add_plain(p, label)
        else:
            run=p.add_run(match.group(2)); set_font(run, 'Consolas', 10)
        pos=match.end()
    if pos<len(text): add_plain(p,text[pos:])

def add_plain(p, text):
    text=text.replace('\\(','').replace('\\)','').replace('\\[','').replace('\\]','').replace('\\left','').replace('\\right','')
    replacements={'\\rho':'ρ','\\alpha':'α','\\delta':'δ','\\theta':'θ','\\sin':'sin','\\cos':'cos','\\cdot':'·','\\ge':'≥','\\le':'≤','\\times':'×'}
    for a,b in replacements.items(): text=text.replace(a,b)
    # make common inline quantities readable without exposing LaTeX delimiters
    text=text.replace('$','').replace('v_{hub}','vₕᵤᵦ').replace('v_{10}','v₁₀').replace('h_{hub}','hₕᵤᵦ').replace('C_t','Cₜ').replace('C_p','Cₚ')
    run=p.add_run(text); set_font(run, '宋体', 12)

def shade(cell, fill):
    tcPr=cell._tc.get_or_add_tcPr(); shd=OxmlElement('w:shd'); shd.set(qn('w:fill'),fill); tcPr.append(shd)

def set_cell_text(cell, text, bold=False):
    cell.text=''
    p=cell.paragraphs[0]; p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    r=p.add_run(text); set_font(r,'宋体',10.5,bold=bold)
    cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_md_table(doc, rows):
    parsed=[]
    for line in rows:
        parsed.append([x.strip() for x in line.strip().strip('|').split('|')])
    if len(parsed)>1 and all(re.fullmatch(r':?-{3,}:?', x.replace(' ','')) for x in parsed[1]): parsed.pop(1)
    cols=max(len(r) for r in parsed)
    table=doc.add_table(rows=len(parsed), cols=cols)
    table.alignment=WD_TABLE_ALIGNMENT.CENTER; table.autofit=True
    borders=OxmlElement('w:tblBorders')
    for edge in ('top','left','bottom','right','insideH','insideV'):
        el=OxmlElement(f'w:{edge}'); el.set(qn('w:val'),'single'); el.set(qn('w:sz'),'4'); el.set(qn('w:color'),'B7C3D0'); borders.append(el)
    table._tbl.tblPr.append(borders)
    for ri,row in enumerate(parsed):
        for ci in range(cols):
            val=row[ci] if ci<len(row) else ''
            set_cell_text(table.cell(ri,ci),val,bold=(ri==0))
            if ri==0: shade(table.cell(ri,ci),'DCE6F1')
    doc.add_paragraph().paragraph_format.space_after=Pt(0)

def add_figure(doc, image_path, caption):
    if not image_path.exists(): return
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before=Pt(5); p.paragraph_format.space_after=Pt(2)
    p.add_run().add_picture(str(image_path), width=Inches(6.05))
    cap=doc.add_paragraph(); cap.alignment=WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after=Pt(8)
    r=cap.add_run(caption); set_font(r,'宋体',10.5)

def main():
    doc=Document(str(TEMPLATE))
    # Repair only the duplicate label in the supplied cover and fill known metadata.
    title='基于Three.js的风力电场仿真系统可视化设计与实现'
    title_p=doc.paragraphs[4]
    title_p.runs[0].text=title
    for r in title_p.runs[1:]: r.text=''
    t=doc.tables[0]
    t.cell(1,0).text='课题类型'
    set_cell_text(t.cell(0,1),title)
    set_cell_text(t.cell(1,1),'毕业设计')
    set_cell_text(t.cell(2,1),'待补')
    set_cell_text(t.cell(2,3),'待补')
    set_cell_text(t.cell(3,1),'23虚拟1班')
    set_cell_text(t.cell(3,3),'虚拟现实技术')
    set_cell_text(t.cell(4,1),'待补')
    set_cell_text(t.cell(4,3),'待补')
    set_cell_text(t.cell(5,1),'熊飞')
    set_cell_text(t.cell(5,3),'239970432')

    body=doc.add_section(WD_SECTION.NEW_PAGE)
    body.page_width=Cm(21); body.page_height=Cm(29.7)
    body.left_margin=Cm(2.5); body.right_margin=Cm(2.5); body.top_margin=Cm(2.5); body.bottom_margin=Cm(2.5)
    body.different_first_page_header_footer=False
    body.footer.is_linked_to_previous=False
    fp=body.footer.paragraphs[0]; fp.clear(); fp.alignment=WD_ALIGN_PARAGRAPH.CENTER; add_page_field(fp)
    body._sectPr.append(OxmlElement('w:pgNumType'))
    body._sectPr[-1].set(qn('w:start'),'1')

    # Academic typography while retaining the A4 geometry of the supplied cover.
    normal=doc.styles['Normal']; set_style_font(normal,'宋体',12,False)
    normal.paragraph_format.line_spacing=1.5
    normal.paragraph_format.space_after=Pt(5)
    normal.paragraph_format.first_line_indent=Cm(0.74)
    for style_name,size in [('Heading 1',16),('Heading 2',14),('Heading 3',12)]:
        try:
            st=doc.styles[style_name]
        except KeyError:
            st=doc.styles.add_style(style_name,WD_STYLE_TYPE.PARAGRAPH)
            st.base_style=normal
        set_style_font(st,'黑体',size,True)
        st.paragraph_format.keep_with_next=True
        st.paragraph_format.space_before=Pt(12 if style_name=='Heading 1' else 8)
        st.paragraph_format.space_after=Pt(6)
        st.paragraph_format.first_line_indent=Cm(0)
        st.paragraph_format.line_spacing=1.25
    doc.styles['Heading 1'].paragraph_format.page_break_before=True
    doc.styles['Heading 1'].paragraph_format.alignment=WD_ALIGN_PARAGRAPH.CENTER
    doc.styles['Heading 2'].paragraph_format.alignment=WD_ALIGN_PARAGRAPH.LEFT
    doc.styles['Heading 3'].paragraph_format.alignment=WD_ALIGN_PARAGRAPH.LEFT

    # Abstracts and a Word-native TOC field.
    p=doc.add_paragraph('摘要',style='Heading 1'); p.paragraph_format.page_break_before=False
    abstract=('随着风电场规模扩大，机组布局、风向变化、尾流影响和运行指标之间的关系日益复杂，传统二维图表难以同时表达设备结构与场内空间关系。本文围绕基于Three.js的风力电场可视化设计与实现，完成一套面向教学演示的浏览器系统。系统采用Vue 3构建页面，以Three.js实现风场总览、风机结构解剖和风能转换流程场景，并通过程序化几何建模、OrbitControls相机导航、Raycaster对象拾取和CSS2D标签实现三维交互。场景与仿真实验共享机位、机型和运行状态数据，ECharts用于呈现功率、尾流及线路指标。仿真内核实现风切变、分段功率曲线、Jensen尾流近似和集电线路容量校核，并由前端与Express服务端共用，以保证实验预览与记录复算口径一致。项目记录的测试包括9项仿真单元断言、7组接口集成自检和28个页面路由巡检，主要功能在示例环境中通过验证。系统采用示例风场参数，未接入真实场站SCADA数据，模型属于稳态工程近似，不用于微观选址或运行调度。本文重点说明Three.js场景构建、交互设计、数据联动和资源管理，并讨论模型与测试边界。')
    p=doc.add_paragraph(); add_plain(p,abstract)
    p.paragraph_format.first_line_indent=Cm(0.74)
    p=doc.add_paragraph(); p.paragraph_format.first_line_indent=Cm(0)
    r=p.add_run('关键词：'); set_font(r,'黑体',12,True)
    r=p.add_run('Three.js；风电场；三维可视化；稳态仿真；WebGL'); set_font(r,'宋体',12)

    p=doc.add_paragraph('Abstract',style='Heading 1'); p.paragraph_format.page_break_before=True
    eng=('As wind farms grow in scale, the relationships among turbine layout, wind direction, wake effects and operating indicators become increasingly complex. Conventional two-dimensional charts cannot show equipment structure and spatial relationships at the same time. This thesis designs and implements a browser-based visualization system for teaching and demonstration, with a focus on Three.js. Vue 3 is used to build the web interface, while Three.js renders the wind-farm overview, turbine anatomy and energy-conversion process. Procedural geometry, OrbitControls, Raycaster picking and CSS2D labels support interactive exploration. The scenes share turbine, site and operating data with a steady-state simulation module. ECharts presents power, wake and collector-line indicators. The simulation combines a wind-shear relation, piecewise power-curve interpolation, a Jensen wake approximation and collector-line capacity checks. The same JavaScript module is used by the browser and the Express service so that preview calculations and saved-record verification follow the same logic. Project test records include nine simulation unit-test groups, seven integration checks and inspection of 28 routes. The system uses an illustrative wind farm and does not connect to live SCADA data. Its simplified steady-state model is intended for education and parameter exploration, rather than micrositing or operational dispatch. The thesis discusses Three.js scene construction, interaction, data binding, resource management and validation limits.')
    p=doc.add_paragraph(); p.paragraph_format.first_line_indent=Inches(0); p.paragraph_format.line_spacing=1.4
    r=p.add_run(eng); set_font(r,'Times New Roman',11.5)
    p=doc.add_paragraph(); p.paragraph_format.first_line_indent=Inches(0)
    r=p.add_run('Keywords: '); set_font(r,'Times New Roman',11.5,True)
    r=p.add_run('Three.js; wind farm; 3D visualization; steady-state simulation; WebGL'); set_font(r,'Times New Roman',11.5)

    p=doc.add_paragraph('目录'); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.page_break_before=True; p.paragraph_format.first_line_indent=Cm(0)
    for r in p.runs: set_font(r,'黑体',16,True)
    p.paragraph_format.keep_with_next=True
    toc=doc.add_paragraph(); toc.paragraph_format.first_line_indent=Cm(0)
    add_toc_field(toc)
    # Begin main text on a new page after the table of contents.
    br=doc.add_paragraph(); br.add_run().add_break(WD_BREAK.PAGE)

    # Place actual project screenshots at relevant locations in chapter 5.
    figure_after={
        '## 5.2 风电场场景与机组几何建模': ('scene.png','图5-1 三维风场与机组布局'),
        '## 5.4 风况表达与场景交互': ('anatomy.png','图5-2 风力机结构解剖交互'),
        '## 5.5 动画循环与仿真结果联动': ('lab.png','图5-3 仿真实验页面'),
    }
    for source in SOURCES:
        lines=(ROOT/source).read_text(encoding='utf-8').splitlines()
        citation_map=dict(SOURCES[source])
        i=0
        while i<len(lines):
            line=lines[i].strip()
            if not line:
                i+=1; continue
            if line.startswith('# '):
                p=doc.add_paragraph(line[2:].strip(),style='Heading 1')
                i+=1; continue
            if line.startswith('## '):
                p=doc.add_paragraph(line[3:].strip(),style='Heading 2')
                if line in figure_after:
                    img,caption=figure_after[line]
                    add_figure(doc,ROOT/'docs'/'screenshots'/img,caption)
                i+=1; continue
            if line.startswith('### '):
                doc.add_paragraph(line[4:].strip(),style='Heading 3'); i+=1; continue
            if line.startswith('|'):
                table_lines=[]
                while i<len(lines) and lines[i].strip().startswith('|'):
                    table_lines.append(lines[i].strip()); i+=1
                add_md_table(doc,table_lines); continue
            if line in ('\\[','$$'):
                end='\\]' if line=='\\[' else '$$'
                i+=1; parts=[]
                while i<len(lines) and lines[i].strip()!=end:
                    parts.append(lines[i].strip()); i+=1
                i+=1
                formula=' '.join(parts)
                fp=doc.add_paragraph(); fp.alignment=WD_ALIGN_PARAGRAPH.CENTER
                fp.paragraph_format.first_line_indent=Cm(0); fp.paragraph_format.space_before=Pt(3); fp.paragraph_format.space_after=Pt(8)
                r=fp.add_run(clean_math(formula)); set_font(r,'Cambria Math',12.5)
                continue
            # Fold wrapped Markdown lines into one paragraph until blank or structural syntax.
            para=[line]; i+=1
            while i<len(lines) and lines[i].strip() and not lines[i].lstrip().startswith(('#','|')) and lines[i].strip() not in ('\\[','$$'):
                para.append(lines[i].strip()); i+=1
            p=doc.add_paragraph(); p.paragraph_format.widow_control=True
            add_inline(p,' '.join(para),citation_map)

    # Add a short, non-fictional acknowledgement and reference list.
    doc.add_paragraph('参考文献',style='Heading 1')
    for n,ref in enumerate(REFERENCES,1):
        p=doc.add_paragraph(); p.paragraph_format.first_line_indent=Cm(-0.74); p.paragraph_format.left_indent=Cm(0.74)
        p.paragraph_format.line_spacing=1.15; p.paragraph_format.space_after=Pt(4)
        r=p.add_run(f'[{n}] {ref}'); set_font(r,'宋体',10.5)
    doc.add_paragraph('致谢',style='Heading 1')
    p=doc.add_paragraph()
    add_plain(p,'谨向在本课题学习与项目实施过程中给予帮助的老师、同学和家人表示感谢。具体致谢内容将在确认实际指导和协助情况后补充。')

    # Ask Word to refresh field results when the file is opened.
    settings=doc.settings._element
    update=OxmlElement('w:updateFields'); update.set(qn('w:val'),'true'); settings.append(update)
    doc.core_properties.title=title
    doc.core_properties.subject='基于Three.js的风力电场仿真系统可视化设计与实现'
    doc.core_properties.author='熊飞'
    doc.core_properties.keywords='Three.js, 风电场, 三维可视化, 稳态仿真'
    doc.save(str(OUTPUT))
    print(f'Wrote {OUTPUT}')
    print('Chinese body characters (excluding references):', sum(1 for p in doc.paragraphs for ch in p.text if '\u4e00'<=ch<='\u9fff'))

if __name__=='__main__':
    main()
