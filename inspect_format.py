from docx import Document
from docx.oxml.ns import qn
p=r'D:\Desktop\本科毕业设计（论文）初稿.docx'
d=Document(p)
sec=d.sections[0]
print('page cm',sec.page_width/914400,sec.page_height/914400,'margins',sec.left_margin/914400,sec.right_margin/914400,sec.top_margin/914400,sec.bottom_margin/914400)
for i,p in enumerate(d.paragraphs):
 print('P',i,'text=',repr(p.text),'align',p.alignment,'before',p.paragraph_format.space_before,'after',p.paragraph_format.space_after,'line',p.paragraph_format.line_spacing)
 for r in p.runs:
  print(' run',repr(r.text),'font',r.font.name,'east',r._element.rPr.rFonts.get(qn('w:eastAsia')).val if r._element.rPr is not None and r._element.rPr.rFonts is not None and r._element.rPr.rFonts.get(qn('w:eastAsia')) is not None else None,'size',r.font.size.pt if r.font.size else None,'bold',r.bold)
for ti,t in enumerate(d.tables):
 print('table width',t.autofit)
 for i,row in enumerate(t.rows):
  print('row',i,'height',row.height.twips if row.height else None)
  for j,c in enumerate(row.cells):
   print(' cell',i,j,repr(c.text), 'width',c.width.inches)
   for p in c.paragraphs:
    print('   p align',p.alignment,'text',repr(p.text), 'size',[r.font.size.pt if r.font.size else None for r in p.runs])
