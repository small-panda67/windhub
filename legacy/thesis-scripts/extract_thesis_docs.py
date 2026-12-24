"""Extract text/tables from the thesis-related DOCX files for drafting reference."""
from pathlib import Path
from docx import Document

BASE = Path(r"D:\Desktop\2027届本科毕业设计（论文）工作相关表格")
OUT = Path(r"D:\Desktop\23虚拟1班-熊飞-239970432-毕业设计\bf\docs\thesis-source")
OUT.mkdir(parents=True, exist_ok=True)

FILES = {
    "format-requirements": BASE / r"附件1.本科毕业设计（论文）工作相关表格\附件1.本科毕业设计（论文）工作相关表格\附件8.本科设计（论文）撰写格式要求.docx",
    "task-book": BASE / r"239970432-熊飞-本科毕业设计（论文）任务书-虚拟现实技术普通本科-已修订.docx",
    "system-functions": BASE / r"系统主要功能.docx",
    "topic-approval": BASE / r"数媒交互方向-本科毕业设计（论文）选题审批表_彭龙江_基于Three.js的风力电场仿真系统可视化设计与实现【石磊】.docx",
    "opening-report": BASE / r"239970432-熊飞-开题报告.docx",
}


def extract(path: Path) -> str:
    doc = Document(str(path))
    lines = []
    for p in doc.paragraphs:
        text = p.text.strip()
        if text:
            lines.append(f"[{p.style.name}] {text}")
    for index, table in enumerate(doc.tables, start=1):
        lines.append(f"\n=== TABLE {index} ===")
        for row in table.rows:
            cells = []
            seen = set()
            for cell in row.cells:
                key = id(cell._tc)
                if key in seen:
                    continue
                seen.add(key)
                cells.append(cell.text.replace("\n", " / ").strip())
            if any(cells):
                lines.append(" | ".join(cells))
    return "\n".join(lines)


for slug, path in FILES.items():
    if not path.exists():
        print(f"MISSING {slug}: {path}")
        continue
    text = extract(path)
    target = OUT / f"{slug}.txt"
    target.write_text(text, encoding="utf-8")
    print(f"{slug}: {len(text)} chars -> {target}")
