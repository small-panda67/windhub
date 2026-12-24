from docx import Document
p=r'D:\Desktop\本科毕业设计（论文）初稿.docx'
d=Document(p)
print('paragraphs',len(d.paragraphs),'tables',len(d.tables),'sections',len(d.sections))
for i,p in enumerate(d.paragraphs[:120]):
    t=p.text.strip()
    if t: print(i,repr(t[:200]),'style=',p.style.name)
for ti,t in enumerate(d.tables):
    print('TABLE',ti,'rows',len(t.rows),'cols',len(t.columns))
    for row in t.rows[:8]: print([c.text[:80].replace('\\n',' / ') for c in row.cells])
