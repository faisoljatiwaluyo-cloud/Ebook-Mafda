import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface SampleBookSpec {
  filename: string;
  title: string;
  author: string;
  subject: string;
  grade: string;
  semester: string;
  year: number;
  chapters: {
    heading: string;
    paragraphs: string[];
    keyPoints: string[];
  }[];
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function ensureSamplePdfFile(
  pdfDir: string,
  spec: SampleBookSpec
): Promise<number> {
  fs.mkdirSync(pdfDir, { recursive: true });
  const filePath = path.join(pdfDir, spec.filename);
  const expectedPages = 2 + spec.chapters.length;
  if (fs.existsSync(filePath)) {
    return expectedPages;
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);

  const emerald = rgb(4 / 255, 120 / 255, 87 / 255);
  const darkEmerald = rgb(6 / 255, 78 / 255, 59 / 255);
  const gold = rgb(200 / 255, 151 / 255, 56 / 255);
  const slate900 = rgb(15 / 255, 23 / 255, 42 / 255);
  const slate600 = rgb(71 / 255, 85 / 255, 105 / 255);
  const bgSoft = rgb(248 / 255, 250 / 255, 249 / 255);

  // Page 1: Cover / Title Page
  const p1 = pdfDoc.addPage([595, 842]);
  p1.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: bgSoft });
  p1.drawRectangle({ x: 0, y: 690, width: 595, height: 152, color: darkEmerald });
  p1.drawRectangle({ x: 0, y: 684, width: 595, height: 6, color: gold });

  p1.drawText('MADRASAH ALIYAH MAFATIHUL HUDA CIPARI', {
    x: 48,
    y: 785,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  p1.drawText('Mafatihul Huda Digital Library - E-Book Interaktif', {
    x: 48,
    y: 762,
    size: 10,
    font: fontRegular,
    color: rgb(209 / 255, 250 / 255, 229 / 255),
  });
  p1.drawText(`Mata Pelajaran: ${spec.subject}  |  Kelas ${spec.grade}  |  Semester ${spec.semester}`, {
    x: 48,
    y: 720,
    size: 10,
    font: fontBold,
    color: rgb(253 / 255, 230 / 255, 138 / 255),
  });

  const titleLines = wrapText(spec.title, 34);
  let yTitle = 590;
  for (const line of titleLines) {
    p1.drawText(line, {
      x: 48,
      y: yTitle,
      size: 24,
      font: fontBold,
      color: slate900,
    });
    yTitle -= 34;
  }

  p1.drawLine({
    start: { x: 48, y: yTitle - 10 },
    end: { x: 220, y: yTitle - 10 },
    thickness: 2,
    color: gold,
  });

  p1.drawText(`Penulis: ${spec.author}`, {
    x: 48,
    y: yTitle - 42,
    size: 13,
    font: fontRegular,
    color: slate600,
  });
  p1.drawText(`Tahun Terbit: ${spec.year}`, {
    x: 48,
    y: yTitle - 64,
    size: 12,
    font: fontRegular,
    color: slate600,
  });

  // Institutional box on cover
  p1.drawRectangle({
    x: 48,
    y: 96,
    width: 499,
    height: 112,
    borderColor: emerald,
    borderWidth: 1,
    color: rgb(1, 1, 1),
  });
  p1.drawText('MODUL PEMBELAJARAN RESMI MADRASAH ALIYAH', {
    x: 66,
    y: 180,
    size: 10,
    font: fontBold,
    color: emerald,
  });
  p1.drawText(
    'Disusun khusus untuk mendukung kegiatan literasi digital, pemahaman konsep mendalam,',
    { x: 66, y: 156, size: 10, font: fontRegular, color: slate600 }
  );
  p1.drawText(
    'dan evaluasi mandiri melalui kuis interaktif bagi peserta didik MA Mafatihul Huda Cipari.',
    { x: 66, y: 140, size: 10, font: fontRegular, color: slate600 }
  );
  p1.drawText('Jl. Raya Cipari No. 42, Kec. Cipari, Kab. Cilacap, Jawa Tengah', {
    x: 66,
    y: 114,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  });

  // Page 2: Daftar Isi & Pengantar
  const p2 = pdfDoc.addPage([595, 842]);
  drawHeaderFooter(p2, spec.title, 2, expectedPages, fontRegular, fontBold, emerald, gold, slate600);
  p2.drawText('DAFTAR ISI & PETUNJUK BELAJAR', {
    x: 48,
    y: 750,
    size: 16,
    font: fontBold,
    color: darkEmerald,
  });
  p2.drawLine({
    start: { x: 48, y: 740 },
    end: { x: 547, y: 740 },
    thickness: 1,
    color: gold,
  });

  let tocY = 708;
  p2.drawText('Halaman Sampul & Identitas Modul', { x: 48, y: tocY, size: 11, font: fontRegular, color: slate900 });
  p2.drawText('Hal. 1', { x: 510, y: tocY, size: 11, font: fontBold, color: emerald });
  tocY -= 24;
  p2.drawText('Daftar Isi & Petunjuk Belajar', { x: 48, y: tocY, size: 11, font: fontRegular, color: slate900 });
  p2.drawText('Hal. 2', { x: 510, y: tocY, size: 11, font: fontBold, color: emerald });
  tocY -= 24;

  spec.chapters.forEach((ch, idx) => {
    p2.drawText(`Bab ${idx + 1}. ${ch.heading}`, {
      x: 48,
      y: tocY,
      size: 11.5,
      font: fontBold,
      color: slate900,
    });
    p2.drawText(`Hal. ${idx + 3}`, {
      x: 510,
      y: tocY,
      size: 11,
      font: fontBold,
      color: emerald,
    });
    tocY -= 26;
  });

  const guideStartY = Math.min(tocY - 24, 460);
  p2.drawText('Petunjuk Penggunaan E-Book Interaktif', {
    x: 48,
    y: guideStartY,
    size: 13,
    font: fontBold,
    color: darkEmerald,
  });
  const guides = [
    '1. Bacalah setiap bab secara berurutan agar pemahaman materi terbangun secara utuh.',
    '2. Gunakan fitur Bookmark pada pojok kanan pembaca PDF untuk menandai halaman penting.',
    '3. Catat poin-poin inti dan istilah kunci menggunakan panel Catatan Pribadi di sisi layar.',
    '4. Gunakan fitur Pencarian Kata apabila ingin menemukan istilah tertentu dengan cepat.',
    '5. Setelah selesai membaca, kerjakan Kuis Interaktif yang tertaut untuk menguji penguasaan materi.',
  ];
  let gy = guideStartY - 26;
  for (const g of guides) {
    for (const line of wrapText(g, 76)) {
      p2.drawText(line, { x: 48, y: gy, size: 10.5, font: fontSerif, color: slate900 });
      gy -= 17;
    }
    gy -= 6;
  }

  // Chapter Pages
  spec.chapters.forEach((ch, idx) => {
    const pageNum = idx + 3;
    const page = pdfDoc.addPage([595, 842]);
    drawHeaderFooter(page, spec.title, pageNum, expectedPages, fontRegular, fontBold, emerald, gold, slate600);

    page.drawText(`BAB ${idx + 1}`, {
      x: 48,
      y: 756,
      size: 10,
      font: fontBold,
      color: gold,
    });

    const headingLines = wrapText(ch.heading, 46);
    let y = 736;
    for (const hl of headingLines) {
      page.drawText(hl, { x: 48, y, size: 16, font: fontBold, color: darkEmerald });
      y -= 22;
    }
    page.drawLine({
      start: { x: 48, y: y + 6 },
      end: { x: 547, y: y + 6 },
      thickness: 1,
      color: rgb(226 / 255, 232 / 255, 240 / 255),
    });
    y -= 22;

    for (const para of ch.paragraphs) {
      const wrapped = wrapText(para, 78);
      for (const line of wrapped) {
        if (y < 210) break;
        page.drawText(line, { x: 48, y, size: 11.2, font: fontSerif, color: slate900 });
        y -= 18;
      }
      y -= 10;
    }

    // Key points box
    const boxHeight = Math.max(96, ch.keyPoints.length * 22 + 42);
    const boxY = Math.max(76, y - boxHeight - 4);
    page.drawRectangle({
      x: 48,
      y: boxY,
      width: 499,
      height: boxHeight,
      color: bgSoft,
      borderColor: emerald,
      borderWidth: 1,
    });
    page.drawText('POIN INTI & RANGKUMAN MATERI', {
      x: 64,
      y: boxY + boxHeight - 22,
      size: 10,
      font: fontBold,
      color: emerald,
    });

    let py = boxY + boxHeight - 44;
    for (const kp of ch.keyPoints) {
      for (const line of wrapText(`- ${kp}`, 72)) {
        if (py < boxY + 12) break;
        page.drawText(line, { x: 64, y: py, size: 10, font: fontRegular, color: slate900 });
        py -= 16;
      }
    }
  });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(filePath, pdfBytes);
  return expectedPages;
}

function drawHeaderFooter(
  page: ReturnType<PDFDocument['addPage']>,
  title: string,
  pageNum: number,
  totalPages: number,
  fontRegular: Awaited<ReturnType<PDFDocument['embedFont']>>,
  fontBold: Awaited<ReturnType<PDFDocument['embedFont']>>,
  emerald: ReturnType<typeof rgb>,
  gold: ReturnType<typeof rgb>,
  slate600: ReturnType<typeof rgb>
) {
  page.drawRectangle({ x: 0, y: 806, width: 595, height: 36, color: rgb(248 / 255, 250 / 255, 249 / 255) });
  page.drawLine({ start: { x: 0, y: 806 }, end: { x: 595, y: 806 }, thickness: 1, color: gold });
  page.drawText('MA Mafatihul Huda Cipari — Perpustakaan Digital', {
    x: 48,
    y: 820,
    size: 9,
    font: fontBold,
    color: emerald,
  });
  const shortTitle = title.length > 42 ? title.slice(0, 39) + '...' : title;
  page.drawText(shortTitle, {
    x: 330,
    y: 820,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  });

  page.drawLine({
    start: { x: 48, y: 52 },
    end: { x: 547, y: 52 },
    thickness: 0.75,
    color: rgb(226 / 255, 232 / 255, 240 / 255),
  });
  page.drawText('Dokumen Resmi Pembelajaran MA Mafatihul Huda Cipari', {
    x: 48,
    y: 34,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  });
  page.drawText(`Halaman ${pageNum} dari ${totalPages}`, {
    x: 465,
    y: 34,
    size: 9,
    font: fontBold,
    color: emerald,
  });
}
