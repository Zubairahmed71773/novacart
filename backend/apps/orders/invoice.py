"""PDF invoice generation with ReportLab."""
from io import BytesIO
from xml.sax.saxutils import escape as esc

from django.conf import settings
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

GOLD = colors.HexColor("#a86d1c")
INK = colors.HexColor("#1c1917")
MUTED = colors.HexColor("#78716c")


def build_invoice_pdf(order) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                            topMargin=16 * mm, bottomMargin=16 * mm, title=f"Invoice {order.order_number}")
    styles = getSampleStyleSheet()
    brand = ParagraphStyle("brand", parent=styles["Title"], textColor=GOLD, alignment=0, fontSize=26)
    small = ParagraphStyle("small", parent=styles["Normal"], textColor=MUTED, fontSize=9, leading=12)
    normal = ParagraphStyle("normal", parent=styles["Normal"], textColor=INK, fontSize=10, leading=14)
    currency = settings.STORE["CURRENCY"]

    story = [
        Paragraph("NovaCart", brand),
        Paragraph("Premium online store - University semester project", small),
        Spacer(1, 10 * mm),
    ]

    header = Table(
        [
            [Paragraph("<b>INVOICE</b>", normal), Paragraph("<b>Bill to</b>", normal)],
            [Paragraph(f"Invoice no: {order.order_number}", normal), Paragraph(esc(order.full_name), normal)],
            [Paragraph(f"Date: {order.created_at:%d %b %Y}", normal), Paragraph(esc(order.address_line1), normal)],
            [Paragraph(f"Payment: {order.get_payment_method_display()} ({order.payment_status})", normal),
             Paragraph(esc(f"{order.city}, {order.postal_code}, {order.country}"), normal)],
            [Paragraph(f"Status: {order.get_status_display()}", normal), Paragraph(esc(order.email), normal)],
        ],
        colWidths=[85 * mm, 85 * mm],
    )
    header.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    story += [header, Spacer(1, 8 * mm)]

    rows = [["Item", "Qty", "Unit price", "Total"]]
    for item in order.items.all():
        rows.append([Paragraph(esc(item.product_name), normal), item.quantity, f"{item.unit_price}", f"{item.line_total}"])
    rows += [
        ["", "", "Subtotal", f"{order.subtotal}"],
        ["", "", "Discount", f"-{order.discount}"],
        ["", "", "Shipping", f"{order.shipping_fee}"],
        ["", "", "Tax", f"{order.tax}"],
        ["", "", f"Total ({currency})", f"{order.total}"],
    ]
    table = Table(rows, colWidths=[95 * mm, 15 * mm, 30 * mm, 30 * mm])
    item_rows = len(order.items.all())
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), INK),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 1), (-1, item_rows), 0.25, colors.HexColor("#e7e5e4")),
                ("FONTNAME", (2, -1), (-1, -1), "Helvetica-Bold"),
                ("TEXTCOLOR", (2, -1), (-1, -1), GOLD),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story += [table, Spacer(1, 12 * mm),
              Paragraph("Thank you for shopping with NovaCart! This invoice was generated automatically.", small)]
    doc.build(story)
    return buffer.getvalue()
