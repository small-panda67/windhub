from pathlib import Path
from docx import Document

path = Path(__file__).resolve().parents[1] / "docs" / "毕业论文初稿-熊飞-239970432.docx"
doc = Document(path)
removed = 0
for paragraph in list(doc.paragraphs):
    if paragraph.text.strip().startswith("说明：以上文献均在公开数据库"):
        paragraph._element.getparent().remove(paragraph._element)
        removed += 1
doc.save(path)
print(f"removed={removed}")
