import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order, Customer, Expense, EmployeeBonus, Profile } from '../types';
import { formatRupiah, formatDate } from '../utils/format';

export class PdfService {
  /**
   * Generates and downloads or previews a clean, high-contrast professional Invoice PDF
   */
  static generateInvoicePdf(order: Order, shouldDownload = true): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Color Palette
    const primaryColor: [number, number, number] = [249, 115, 22]; // Orange #F97316
    const darkBg: [number, number, number] = [20, 20, 20]; // #141414
    const textDark: [number, number, number] = [30, 30, 30];
    const textMuted: [number, number, number] = [100, 100, 100];

    // Header Background Banner
    doc.setFillColor(...darkBg);
    doc.rect(0, 0, 210, 42, 'F');

    // Accent line
    doc.setFillColor(...primaryColor);
    doc.rect(0, 42, 210, 2, 'F');

    // Brand Name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(255, 255, 255);
    doc.text('RADIANCE', 15, 18);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(249, 115, 22);
    doc.text('CARWASH & AUTODETAILING', 15, 24);

    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text('Owner: Kevin | WhatsApp: 081274208301', 15, 32);

    // Invoice Title & Number (Right aligned)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text('INVOICE / STRUK', 195, 18, { align: 'right' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(249, 115, 22);
    doc.text(order.invoice_number, 195, 26, { align: 'right' });

    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text(formatDate(order.created_at), 195, 32, { align: 'right' });

    // Customer & Vehicle Info Section
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...textDark);
    doc.text('INFORMASI PELANGGAN & KENDARAAN', 15, 54);

    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(15, 56, 195, 56);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...textMuted);

    // Column 1: Customer
    doc.text('Nama Pelanggan:', 15, 63);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(order.customer?.name || 'Pelanggan Walk-In', 48, 63);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Nomor WhatsApp:', 15, 70);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(order.customer?.phone || '-', 48, 70);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Kasir:', 15, 77);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(order.cashier?.name || 'Kasir', 48, 77);

    // Column 2: Vehicle
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Plat Nomor:', 110, 63);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(order.vehicle?.plate_number || '-', 142, 63);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Kendaraan:', 110, 70);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(`${order.vehicle?.brand || ''} ${order.vehicle?.model || ''} (${order.vehicle?.color || '-'})`, 142, 70);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Helper / Teknisi:', 110, 77);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(order.helper?.name || 'Tim Radiance', 142, 77);

    // Items Table
    const tableBody = [
      [
        '1',
        `${order.service?.name || 'Layanan Cuci'}\n${order.service?.description || ''}`,
        '1 Paket',
        formatRupiah(order.subtotal),
        formatRupiah(order.subtotal),
      ],
    ];

    autoTable(doc, {
      startY: 85,
      head: [['NO', 'DESKRIPSI LAYANAN', 'QTY', 'HARGA SATUAN', 'TOTAL']],
      body: tableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 30, 30],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        halign: 'left',
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [40, 40, 40],
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 95 },
        2: { cellWidth: 20, halign: 'center' },
        3: { cellWidth: 32, halign: 'right' },
        4: { cellWidth: 36, halign: 'right' },
      },
      margin: { left: 15, right: 15 },
    });

    const finalY = (doc as any).lastAutoTable.finalY + 8;

    // Financial Calculation Summary Box
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(110, finalY, 85, 48, 2, 2, 'F');
    doc.setDrawColor(225, 225, 225);
    doc.roundedRect(110, finalY, 85, 48, 2, 2, 'D');

    doc.setFontSize(8);
    doc.setTextColor(...textMuted);

    doc.text('Subtotal:', 115, finalY + 8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text(formatRupiah(order.subtotal), 190, finalY + 8, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Diskon:', 115, finalY + 15);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(order.discount > 0 ? 220 : 100, order.discount > 0 ? 38 : 100, order.discount > 0 ? 38 : 100);
    doc.text(`- ${formatRupiah(order.discount)}`, 190, finalY + 15, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...textDark);
    doc.text('Total Tagihan:', 115, finalY + 23);
    doc.setTextColor(...primaryColor);
    doc.setFontSize(10);
    doc.text(formatRupiah(order.total), 190, finalY + 23, { align: 'right' });

    doc.setDrawColor(220, 220, 220);
    doc.line(115, finalY + 26, 190, finalY + 26);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Jumlah Dibayar:', 115, finalY + 33);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 101, 52); // Green
    doc.text(formatRupiah(order.paid_amount), 190, finalY + 33, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text('Sisa Tagihan:', 115, finalY + 41);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(order.remaining_amount > 0 ? 220 : 100, 38, 38);
    doc.text(formatRupiah(order.remaining_amount), 190, finalY + 41, { align: 'right' });

    // Payment Status Stamp Badge on Left Side
    const statusText = (order.payment_status || 'belum_bayar').toUpperCase();
    const isLunas = order.payment_status === 'lunas';

    doc.setFillColor(isLunas ? 240 : 254, isLunas ? 253 : 242, isLunas ? 244 : 242);
    doc.setDrawColor(isLunas ? 34 : 239, isLunas ? 197 : 68, isLunas ? 94 : 68);
    doc.setLineWidth(0.8);
    doc.roundedRect(15, finalY, 80, 24, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(isLunas ? 21 : 185, isLunas ? 128 : 28, isLunas ? 61 : 28);
    doc.text(isLunas ? 'STATUS: LUNAS' : `STATUS: ${statusText}`, 55, finalY + 11, { align: 'center' });

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...textMuted);
    doc.text(`Progres Pengerjaan: ${(order.status || '').toUpperCase()} (${order.progress_percentage || 0}%)`, 55, finalY + 18, { align: 'center' });

    // Notes if any
    if (order.notes) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(...textMuted);
      doc.text(`Catatan: ${order.notes}`, 15, finalY + 34);
    }

    // Footer Terms & Thank You
    const pageHeight = doc.internal.pageSize.height;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.4);
    doc.line(15, pageHeight - 25, 195, pageHeight - 25);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...textDark);
    doc.text('Terima kasih telah mempercayakan perawatan kendaraan Anda di RADIANCE Carwash & Autodetailing.', 105, pageHeight - 19, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textMuted);
    doc.text('Simpan struk ini sebagai bukti pembayaran yang sah & klaim poin loyalitas pelanggan.', 105, pageHeight - 14, { align: 'center' });

    if (shouldDownload) {
      doc.save(`Radiance_Invoice_${order.invoice_number}.pdf`);
    }

    return doc;
  }

  /**
   * Generates Financial Statement PDF
   */
  static generateFinancialReportPdf(
    orders: Order[],
    expenses: Expense[],
    bonuses: EmployeeBonus[],
    periodTitle = 'Laporan Keuangan & Operasional'
  ): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const totalIncome = orders.reduce((sum, o) => sum + (o.paid_amount || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalBonus = bonuses.reduce((sum, b) => sum + (b.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;

    // Header
    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 36, 'F');
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 36, 210, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text('RADIANCE CARWASH & AUTODETAILING', 15, 15);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(249, 115, 22);
    doc.text(periodTitle, 15, 23);

    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 15, 30);

    // Summary Metric Cards (4 Columns)
    const cardY = 44;
    const cardW = 42;
    const gap = 3.5;

    // 1. Total Transaksi
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(15, cardY, cardW, 22, 2, 2, 'F');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text('Total Order', 18, cardY + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text(`${orders.length} Mobil`, 18, cardY + 16);

    // 2. Pendapatan
    doc.setFillColor(240, 253, 244);
    doc.roundedRect(15 + cardW + gap, cardY, cardW, 22, 2, 2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(22, 101, 52);
    doc.text('Total Pendapatan', 15 + cardW + gap + 3, cardY + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(formatRupiah(totalIncome), 15 + cardW + gap + 3, cardY + 16);

    // 3. Pengeluaran
    doc.setFillColor(254, 242, 242);
    doc.roundedRect(15 + (cardW + gap) * 2, cardY, cardW, 22, 2, 2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(185, 28, 28);
    doc.text('Total Pengeluaran', 15 + (cardW + gap) * 2 + 3, cardY + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(formatRupiah(totalExpense), 15 + (cardW + gap) * 2 + 3, cardY + 16);

    // 4. Laba Bersih
    doc.setFillColor(255, 247, 237);
    doc.roundedRect(15 + (cardW + gap) * 3, cardY, cardW, 22, 2, 2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(194, 65, 12);
    doc.text('Laba Bersih', 15 + (cardW + gap) * 3 + 3, cardY + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(formatRupiah(netProfit), 15 + (cardW + gap) * 3 + 3, cardY + 16);

    // Table Orders
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);
    doc.text('Daftar Transaksi Cucian', 15, 74);

    const ordersBody = orders.slice(0, 15).map((o, idx) => [
      String(idx + 1),
      o.invoice_number,
      o.customer?.name || '-',
      o.vehicle?.plate_number || '-',
      o.service?.name || '-',
      formatRupiah(o.total),
      formatRupiah(o.paid_amount),
      (o.payment_status || '').toUpperCase(),
    ]);

    autoTable(doc, {
      startY: 78,
      head: [['NO', 'INVOICE', 'PELANGGAN', 'PLAT', 'LAYANAN', 'TOTAL', 'DIBAYAR', 'STATUS']],
      body: ordersBody,
      theme: 'striped',
      headStyles: { fillColor: [30, 30, 30], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7, textColor: [40, 40, 40] },
      margin: { left: 15, right: 15 },
    });

    const expensesY = (doc as any).lastAutoTable.finalY + 8;

    if (expensesY < 230) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 30);
      doc.text('Rincian Pengeluaran Operasional', 15, expensesY);

      const expensesBody = expenses.slice(0, 8).map((e, idx) => [
        String(idx + 1),
        formatDate(e.expense_date),
        e.category?.name || 'Umum',
        e.title || e.description,
        formatRupiah(e.amount),
      ]);

      autoTable(doc, {
        startY: expensesY + 4,
        head: [['NO', 'TANGGAL', 'KATEGORI', 'DESKRIPSI', 'NOMINAL']],
        body: expensesBody,
        theme: 'striped',
        headStyles: { fillColor: [60, 60, 60], textColor: [255, 255, 255], fontSize: 7.5 },
        bodyStyles: { fontSize: 7, textColor: [40, 40, 40] },
        margin: { left: 15, right: 15 },
      });
    }

    doc.save(`Radiance_Laporan_Keuangan_${new Date().toISOString().split('T')[0]}.pdf`);
    return doc;
  }

  /**
   * Generates Customer Directory PDF
   */
  static generateCustomerDirectoryPdf(customers: Customer[]): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 32, 210, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text('RADIANCE CARWASH & AUTODETAILING', 15, 14);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(249, 115, 22);
    doc.text('Daftar Database Pelanggan & Kendaraan', 15, 21);

    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text(`Total: ${customers.length} Pelanggan | Export: ${new Date().toLocaleDateString('id-ID')}`, 15, 28);

    const body = customers.map((c, idx) => [
      String(idx + 1),
      c.name,
      c.phone,
      (c.vehicles || []).map((v) => v.plate_number).join(', ') || '-',
      (c.vehicles || []).map((v) => `${v.brand} ${v.model}`).join(', ') || '-',
      String(c.points || 0),
      String(c.total_visits || 0),
      formatRupiah(c.total_spending || 0),
    ]);

    autoTable(doc, {
      startY: 38,
      head: [['NO', 'NAMA PELANGGAN', 'WHATSAPP', 'PLAT NOMOR', 'KENDARAAN', 'POIN', 'KUNJUNGAN', 'TOTAL SPENT']],
      body,
      theme: 'grid',
      headStyles: { fillColor: [30, 30, 30], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7, textColor: [40, 40, 40] },
      margin: { left: 15, right: 15 },
    });

    doc.save(`Radiance_Database_Pelanggan_${new Date().toISOString().split('T')[0]}.pdf`);
    return doc;
  }
}
