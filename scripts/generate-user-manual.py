from __future__ import annotations

import html
import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "VFINFIT_USER_MANUAL.md"
OUTPUT = ROOT / "scratch" / "user.pdf"
BLUE = colors.HexColor("#1428A0")
NAVY = colors.HexColor("#0B1739")
PALE = colors.HexColor("#EEF3FF")
INK = colors.HexColor("#1E293B")
MUTED = colors.HexColor("#64748B")
LINE = colors.HexColor("#CBD5E1")


def register_fonts():
    windows = Path("C:/Windows/Fonts")
    regular = windows / "segoeui.ttf"
    bold = windows / "segoeuib.ttf"
    if regular.exists() and bold.exists():
        pdfmetrics.registerFont(TTFont("VFinFit", str(regular)))
        pdfmetrics.registerFont(TTFont("VFinFit-Bold", str(bold)))
        return "VFinFit", "VFinFit-Bold"
    return "Helvetica", "Helvetica-Bold"


FONT, FONT_BOLD = register_fonts()


class ManualDoc(BaseDocTemplate):
    def __init__(self, filename):
        super().__init__(
            filename,
            pagesize=A4,
            leftMargin=18 * mm,
            rightMargin=18 * mm,
            topMargin=21 * mm,
            bottomMargin=18 * mm,
            title="VFinFit User Manual",
            author="VFinFit",
            subject="Client, kiosk, employee and administrator workflows",
        )
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, id="body")
        self.addPageTemplates(PageTemplate(id="main", frames=[frame], onPage=self.decorate))

    def decorate(self, canvas, doc):
        canvas.saveState()
        if doc.page > 1:
            canvas.setStrokeColor(LINE)
            canvas.line(18 * mm, A4[1] - 14 * mm, A4[0] - 18 * mm, A4[1] - 14 * mm)
            canvas.setFont(FONT_BOLD, 8)
            canvas.setFillColor(NAVY)
            canvas.drawString(18 * mm, A4[1] - 11 * mm, "VFINFIT USER MANUAL")
            canvas.setFont(FONT, 8)
            canvas.setFillColor(MUTED)
            canvas.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {doc.page}")
        canvas.restoreState()


styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="ManualBody", fontName=FONT, fontSize=9.3, leading=13.3, textColor=INK, spaceAfter=6))
styles.add(ParagraphStyle(name="ManualH1", fontName=FONT_BOLD, fontSize=20, leading=24, textColor=NAVY, spaceBefore=6, spaceAfter=10, keepWithNext=True))
styles.add(ParagraphStyle(name="ManualH2", fontName=FONT_BOLD, fontSize=14.5, leading=18, textColor=BLUE, spaceBefore=10, spaceAfter=7, keepWithNext=True))
styles.add(ParagraphStyle(name="ManualH3", fontName=FONT_BOLD, fontSize=11, leading=14, textColor=NAVY, spaceBefore=7, spaceAfter=4, keepWithNext=True))
styles.add(ParagraphStyle(name="ManualBullet", parent=styles["ManualBody"], leftIndent=12, firstLineIndent=-7, bulletIndent=2, spaceAfter=3))
styles.add(ParagraphStyle(name="TableHead", fontName=FONT_BOLD, fontSize=7.6, leading=9.6, textColor=colors.white, alignment=TA_LEFT))
styles.add(ParagraphStyle(name="TableCell", fontName=FONT, fontSize=7.4, leading=9.5, textColor=INK))
styles.add(ParagraphStyle(name="CoverTitle", fontName=FONT_BOLD, fontSize=30, leading=35, textColor=NAVY, alignment=TA_CENTER, spaceAfter=12))
styles.add(ParagraphStyle(name="CoverSub", fontName=FONT, fontSize=13, leading=19, textColor=MUTED, alignment=TA_CENTER, spaceAfter=8))
styles.add(ParagraphStyle(name="Small", fontName=FONT, fontSize=7.7, leading=10, textColor=MUTED))


def inline_markup(value: str) -> str:
    escaped = html.escape(value)
    escaped = re.sub(r"`([^`]+)`", r'<font name="VFinFit-Bold">\1</font>' if FONT == "VFinFit" else r"<b>\1</b>", escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", escaped)
    escaped = re.sub(r"(https://[^\s<]+)", r'<link href="\1" color="#1428A0">\1</link>', escaped)
    return escaped


def make_table(lines):
    rows = []
    for line in lines:
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r"[-: ]+", cell or "-") for cell in cells):
            continue
        rows.append(cells)
    width = max(len(row) for row in rows)
    rows = [row + [""] * (width - len(row)) for row in rows]
    data = []
    for ridx, row in enumerate(rows):
        style = styles["TableHead"] if ridx == 0 else styles["TableCell"]
        data.append([Paragraph(inline_markup(cell), style) for cell in row])
    usable = A4[0] - 36 * mm
    weights = [max(1, max(len(row[idx]) for row in rows)) for idx in range(width)]
    total = sum(weights)
    col_widths = [usable * weight / total for weight in weights]
    table = Table(data, colWidths=col_widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BLUE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, LINE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def cover():
    logo_path = ROOT / "website" / "public" / "new-site" / "logo-horizontal.png"
    items = [Spacer(1, 25 * mm)]
    if logo_path.exists():
        logo = Image(str(logo_path))
        ratio = logo.imageHeight / logo.imageWidth
        logo.drawWidth = 82 * mm
        logo.drawHeight = logo.drawWidth * ratio
        logo.hAlign = "CENTER"
        items.extend([logo, Spacer(1, 18 * mm)])
    items.extend([
        Paragraph("USER MANUAL", styles["CoverTitle"]),
        Paragraph("Client, kiosk, employee and administrator workspaces", styles["CoverSub"]),
        Spacer(1, 10 * mm),
        Table([[Paragraph("PRODUCTION", styles["TableHead"]), Paragraph("https://www.vfinfit.com", styles["TableCell"])],
               [Paragraph("VERSION", styles["TableHead"]), Paragraph("1.0 - 14 September 2026", styles["TableCell"])],
               [Paragraph("SCOPE", styles["TableHead"]), Paragraph("Connected non-payment-gateway platform", styles["TableCell"])]],
              colWidths=[35 * mm, 100 * mm], style=TableStyle([
                  ("BACKGROUND", (0, 0), (0, -1), BLUE), ("GRID", (0, 0), (-1, -1), 0.5, LINE),
                  ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 7),
                  ("RIGHTPADDING", (0, 0), (-1, -1), 7), ("TOPPADDING", (0, 0), (-1, -1), 8),
                  ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
              ])),
        Spacer(1, 25 * mm),
        Paragraph("Use this manual for account access, role-based daily work, service applications, documents, billing records, notifications, and troubleshooting.", styles["CoverSub"]),
        Spacer(1, 12 * mm),
        Paragraph("Never place passwords, OTPs, recovery links, authenticator codes, or provider secrets in a support message.", styles["Small"]),
        PageBreak(),
    ])
    return items


def parse_markdown(text: str):
    story = cover()
    lines = text.splitlines()
    index = 0
    skipped_title = False
    while index < len(lines):
        raw = lines[index].rstrip()
        stripped = raw.strip()
        if not stripped:
            story.append(Spacer(1, 2.5 * mm))
            index += 1
            continue
        if stripped == "<!-- pagebreak -->":
            story.append(PageBreak())
            index += 1
            continue
        if stripped.startswith("|"):
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            story.extend([make_table(table_lines), Spacer(1, 3 * mm)])
            continue
        heading = re.match(r"^(#{1,3})\s+(.+)$", stripped)
        if heading:
            level = len(heading.group(1))
            if level == 1 and not skipped_title:
                skipped_title = True
            else:
                story.append(Paragraph(inline_markup(heading.group(2)), styles[{1: "ManualH1", 2: "ManualH2", 3: "ManualH3"}[level]]))
            index += 1
            continue
        bullet = re.match(r"^[-*]\s+(.+)$", stripped)
        numbered = re.match(r"^(\d+)\.\s+(.+)$", stripped)
        if bullet:
            story.append(Paragraph(inline_markup(bullet.group(1)), styles["ManualBullet"], bulletText="•"))
        elif numbered:
            story.append(Paragraph(inline_markup(numbered.group(2)), styles["ManualBullet"], bulletText=numbered.group(1) + "."))
        else:
            story.append(Paragraph(inline_markup(stripped), styles["ManualBody"]))
        index += 1
    return story


def main():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    text = SOURCE.read_text(encoding="utf-8")
    doc = ManualDoc(str(OUTPUT))
    doc.build(parse_markdown(text))
    print(f"Created {OUTPUT}")


if __name__ == "__main__":
    main()
