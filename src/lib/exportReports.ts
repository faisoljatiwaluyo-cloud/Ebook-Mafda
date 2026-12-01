import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AnalyticsSummary, SchoolSettings } from '../types/library';

export function exportAnalyticsToPdf(
  analytics: AnalyticsSummary,
  settings: SchoolSettings
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Institutional Header
  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.schoolName.toUpperCase(), 14, 13);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${settings.appName} — Laporan Analitik Pembelajaran Digital`, 14, 20);
  doc.setFontSize(8.5);
  doc.text(`NPSN: ${settings.npsn} | Tahun Ajaran ${settings.academicYear} | Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 14, 26);

  // KPI Summary
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Ringkasan Statistik Platform', 14, 42);

  autoTable(doc, {
    startY: 46,
    head: [['Indikator', 'Nilai']],
    body: [
      ['Total Siswa Aktif', `${analytics.totalActiveStudents} siswa`],
      ['Total Guru Aktif', `${analytics.totalTeachers} guru`],
      ['Total Koleksi E-Book', `${analytics.totalEbooks} judul (${analytics.approvedEbooks} disetujui)`],
      ['Total Aktivitas Membaca', `${analytics.totalBooksRead} sesi baca`],
      ['Persentase Penyelesaian Bacaan', `${analytics.completionRatePercent}%`],
      ['Rata-rata Nilai Kuis Interaktif', `${analytics.averageQuizScore} / 100 (${analytics.totalQuizAttempts} pengerjaan)`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [4, 120, 87], textColor: 255 },
    styles: { fontSize: 9 },
  });

  const afterKpiY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100;

  // Popular Books
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. E-Book Paling Populer', 14, afterKpiY + 10);

  autoTable(doc, {
    startY: afterKpiY + 14,
    head: [['Judul E-Book', 'Mata Pelajaran', 'Total Dibaca']],
    body: analytics.popularBooks.map((b) => [b.title, b.subjectName, `${b.readCount} kali`]),
    theme: 'striped',
    headStyles: { fillColor: [4, 120, 87], textColor: 255 },
    styles: { fontSize: 8.5 },
  });

  const afterBooksY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 170;

  // Top Students
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Peringkat Siswa Paling Aktif Membaca', 14, afterBooksY + 10);

  autoTable(doc, {
    startY: afterBooksY + 14,
    head: [['Peringkat', 'Nama Siswa', 'Kelas', 'Poin', 'Buku Tuntas', 'Rata-rata Kuis']],
    body: analytics.topStudents.map((s) => [
      `#${s.rank}`,
      s.fullName,
      s.className,
      `${s.points}`,
      `${s.booksCompleted}`,
      `${s.avgQuizScore}`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [200, 151, 56], textColor: 255 },
    styles: { fontSize: 8.5 },
  });

  doc.save(`Laporan-Analitik-MA-Mafatihul-Huda-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportAnalyticsToExcelCsv(
  analytics: AnalyticsSummary,
  settings: SchoolSettings
) {
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    `${escapeCsv(settings.schoolName)} - Laporan Analitik Perpustakaan Digital`,
    `Tanggal Ekspor,${escapeCsv(new Date().toLocaleDateString('id-ID'))}`,
    '',
    'RINGKASAN STATISTIK',
    'Indikator,Nilai',
    `Total Siswa Aktif,${analytics.totalActiveStudents}`,
    `Total Guru Aktif,${analytics.totalTeachers}`,
    `Total E-Book,${analytics.totalEbooks}`,
    `Total Aktivitas Membaca,${analytics.totalBooksRead}`,
    `Persentase Penyelesaian (%),${analytics.completionRatePercent}`,
    `Rata-rata Nilai Kuis,${analytics.averageQuizScore}`,
    '',
    'E-BOOK PALING POPULER',
    'Judul,Mata Pelajaran,Jumlah Dibaca',
    ...analytics.popularBooks.map(
      (b) => `${escapeCsv(b.title)},${escapeCsv(b.subjectName)},${b.readCount}`
    ),
    '',
    'SISWA PALING AKTIF',
    'Peringkat,Nama Siswa,Kelas,Poin,Buku Tuntas,Kuis Lulus,Rata-rata Nilai',
    ...analytics.topStudents.map(
      (s) =>
        `${s.rank},${escapeCsv(s.fullName)},${escapeCsv(s.className)},${s.points},${s.booksCompleted},${s.quizzesPassed},${s.avgQuizScore}`
    ),
  ];

  // UTF-8 BOM for clean Excel Indonesian character rendering
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Laporan-Perpustakaan-MA-Mafatihul-Huda-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
