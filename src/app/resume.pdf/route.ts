import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { DATA } from "@/data/resume";
import { portfolio } from "@/lib/public-portfolio";
import { dates } from "@/lib/portfolio";

export const revalidate = 300;
export const dynamic = "force-static";

// Keep the downloadable, selectable-text CV in sync with the portfolio.
export async function GET() {
  const { experience, skills } = await portfolio();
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
  const alphabet = new Set(regular.getCharacterSet());
  function ensureSpace(height: number) {
    if (y < margin + height) {
      page = pdf.addPage([595, 842]);
      y = 780;
    }
  }
  function line(text: string, size = 11, font = regular, color = gray) {
    // The built-in PDF fonts use WinAnsi. Keep unsupported glyphs from breaking downloads.
    const clean = Array.from(text.replace(/\s+/g, " "), (c) =>
      alphabet.has(c.codePointAt(0)!) ? c : "?",
    ).join("");
    function draw(row: string) {
      ensureSpace(0);
      page.drawText(row, { x: margin, y, size, font, color });
      y -= size * 1.6;
    }
    let row = "";
    for (const word of clean.split(" ")) {
      if (row && font.widthOfTextAtSize(row + " " + word, size) > width) {
        draw(row);
        row = "";
      }
      if (row) row += " ";
      for (const c of word) {
        if (font.widthOfTextAtSize(row + c, size) > width) {
          draw(row);
          row = "";
        }
        row += c;
      }
    }
    if (row) draw(row);
  }
  function heading(name: string) {
    ensureSpace(84);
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
  line(DATA.summary);
  if (experience.length) heading("Experience");
  for (const job of experience) {
    ensureSpace(60);
    line(job.title + " — " + job.company, 14, bold, ink);
    line(
      [dates(job), job.kind, job.location].filter(Boolean).join("    |    "),
    );
    y -= 4;
    for (const sentence of (job.resume || job.description).split(/(?<=\.) /)) {
      line(sentence);
      y -= 5;
    }
    for (const point of [...job.responsibilities, ...job.achievements])
      line("• " + point);
    y -= 8;
  }
  heading("Education");
  for (const item of DATA.education) {
    line(item.degree, 14, bold, ink);
    line(item.school + "    |    " + item.start + " – " + item.end);
  }
  if (skills.length) heading("Skills");
  line(skills.map((s) => s.name).join("  /  "));

  return new Response(new Uint8Array(await pdf.save()), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="Ravikant-Chauhan-Resume.pdf"',
    },
  });
}
