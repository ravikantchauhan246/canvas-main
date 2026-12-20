import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { DATA } from "@/data/resume";

export const dynamic = "force-static";

// Keep the downloadable, selectable-text CV in sync with the portfolio.
export async function GET() {
  const pdf = await PDFDocument.create();
  pdf.setTitle(DATA.name + " — Résumé");
  pdf.setAuthor(DATA.name);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.11, 0.09, 0.08);
  const accent = rgb(0.71, 0.21, 0.07);
  const gray = rgb(0.31, 0.27, 0.24);
  const margin = 48;
  const width = 595 - 2 * margin;
  let page = pdf.addPage([595, 842]);
  let y = 780;
  function line(text: string, size = 11, font = regular, color = gray) {
    if (y < margin) {
      page = pdf.addPage([595, 842]);
      y = 780;
    }
    page.drawText(text, { x: margin, y, size, font, color });
    y -= size * 1.6;
  }
  function paragraph(text: string) {
    let row = "";
    for (const word of text.split(" ")) {
      if (regular.widthOfTextAtSize(row + " " + word, 11) > width) {
        line(row);
        row = "";
      }
      row = row ? row + " " + word : word;
    }
    line(row);
  }
  function heading(name: string) {
    y -= 22;
    line(name.toUpperCase(), 10, bold, accent);
    page.drawLine({
      start: { x: margin, y: y + 5 },
      end: { x: margin + width, y: y + 5 },
      thickness: 0.6,
      color: rgb(0.87, 0.81, 0.76),
    });
    y -= 14;
  }

  line(DATA.name, 32, bold, ink);
  y += 12;
  line("Software Developer  /  Salesforce", 15, bold, accent);
  y -= 5;
  line(
    DATA.location + "    |    " + DATA.contact.email + "    |    " + DATA.url,
    10,
  );
  heading("Profile");
  paragraph(DATA.summary);
  heading("Experience");
  for (const job of DATA.work) {
    line(job.title + " — " + job.company, 14, bold, ink);
    line(job.start + " – " + job.end + "    |    " + job.location);
    y -= 4;
    for (const sentence of job.description.split(/(?<=\.) /)) {
      paragraph(sentence);
      y -= 5;
    }
  }
  heading("Education");
  for (const item of DATA.education) {
    line(item.degree, 14, bold, ink);
    line(item.school + "    |    " + item.start + " – " + item.end);
  }
  heading("Skills");
  line(DATA.skills.join("  /  "));

  return new Response(new Uint8Array(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="Ravikant-Chauhan-Resume.pdf"',
    },
  });
}
