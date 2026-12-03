import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  buildLedgerEntries,
  calculateSummary,
  formatCurrency,
  formatLedgerBalance,
  formatPdfDate,
  getTodayDateString,
} from './calculations';

const COMPANY_DEFAULTS = {
  name: 'Aqua Gold',
  phone: '+92 300 1689898',
  appName: 'Aqua Gold Admin',
};

/**
 * Sanitizes a customer name for safe PDF filenames.
 *
 * @param {string} name
 * @returns {string}
 */
function sanitizeFilePart(name) {
  return (name || 'Customer')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_');
}

/**
 * Builds human-readable details text for a ledger row (e.g., "Refill x 10").
 *
 * @param {Object} entry
 * @returns {string}
 */
function buildEntryDetails(entry) {
  const parts = [];
  if (entry.refills > 0) {
    parts.push(`Refill x ${entry.refills}`);
  }
  if (entry.emptyBottles > 0) {
    parts.push(`Empty x ${entry.emptyBottles}`);
  }
  if (parts.length === 0 && entry.credit > 0) {
    return 'Payment Received';
  }
  if (parts.length === 0) {
    return 'Delivery Entry';
  }
  return parts.join(' | ');
}

/**
 * Generates and downloads a DigiKhata-style A4 PDF Statement for a customer.
 *
 * @param {Object} params
 * @param {{ name: string, phone?: string, rate: number }} params.customer
 * @param {Array} params.entries
 * @param {{ name?: string, phone?: string, appName?: string }} [params.company]
 */
export function generateCustomerPdfStatement({
  customer,
  entries = [],
  company = COMPANY_DEFAULTS,
}) {
  if (!customer) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  const companyName = company.name || COMPANY_DEFAULTS.name;
  const companyPhone = company.phone || COMPANY_DEFAULTS.phone;
  const appName = company.appName || COMPANY_DEFAULTS.appName;

  const ledgerEntries = buildLedgerEntries(entries);
  const summary = calculateSummary(entries);

  // Date range string
  let dateRangeLabel = 'No entries logged';
  if (ledgerEntries.length === 1) {
    dateRangeLabel = formatPdfDate(ledgerEntries[0].date);
  } else if (ledgerEntries.length > 1) {
    const start = formatPdfDate(ledgerEntries[0].date);
    const end = formatPdfDate(ledgerEntries[ledgerEntries.length - 1].date);
    dateRangeLabel = start === end ? start : `${start} - ${end}`;
  }

  // --- Header Section ---
  // Top accent bar
  doc.setFillColor(8, 145, 178); // cyan-600
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Top Left: Company Name & Phone
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(14, 116, 144); // cyan-700
  doc.text(companyName, marginX, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(`Phone: ${companyPhone}`, marginX, 22);

  // Top Right: "Statement"
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('Statement', pageWidth - marginX, 16, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(
    `Generated: ${formatPdfDate(getTodayDateString())}`,
    pageWidth - marginX,
    22,
    { align: 'right' }
  );

  // Divider line
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.4);
  doc.line(marginX, 26, pageWidth - marginX, 26);

  // Center Block: Customer Name, Customer Phone (if available), Date Range
  let cursorY = 34;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(customer.name, pageWidth / 2, cursorY, { align: 'center' });
  cursorY += 5.5;

  if (customer.phone && customer.phone.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Phone: ${customer.phone.trim()}`, pageWidth / 2, cursorY, {
      align: 'center',
    });
    cursorY += 5;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Period: ${dateRangeLabel}`, pageWidth / 2, cursorY, {
    align: 'center',
  });
  cursorY += 7;

  // --- Summary Cards Section (4 Cards) ---
  const cardGap = 3.5;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardHeight = 19;

  const summaryCards = [
    {
      label: 'Opening Balance',
      value: 'Rs 0',
      fill: [248, 250, 252], // slate-50
      border: [203, 213, 225],
      text: [30, 41, 59],
    },
    {
      label: 'Total Debit (-)',
      value: formatCurrency(summary.totalDebit),
      fill: [254, 242, 242], // red-50
      border: [254, 202, 202],
      text: [185, 28, 28],
    },
    {
      label: 'Total Credit (+)',
      value: formatCurrency(summary.totalCredit),
      fill: [240, 253, 244], // green-50
      border: [187, 247, 208],
      text: [21, 128, 61],
    },
    {
      label: 'Net Balance',
      value: formatLedgerBalance(summary.netBalance),
      fill: [236, 254, 255], // cyan-50
      border: [165, 243, 252],
      text:
        summary.netBalance > 0
          ? [180, 83, 9]
          : summary.netBalance < 0
          ? [15, 118, 110]
          : [15, 23, 42],
    },
  ];

  summaryCards.forEach((card, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(...card.fill);
    doc.setDrawColor(...card.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, cursorY, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 3, cursorY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...card.text);
    doc.text(card.value, x + 3, cursorY + 13.5);
  });

  const tableStartY = cursorY + cardHeight + 7;

  // --- Main Ledger Table ---
  const tableRows = ledgerEntries.map((entry) => [
    String(entry.index),
    formatPdfDate(entry.date),
    buildEntryDetails(entry),
    entry.debit > 0 ? formatCurrency(entry.debit) : '-',
    entry.credit > 0 ? formatCurrency(entry.credit) : '-',
    formatLedgerBalance(entry.runningBalance),
  ]);

  autoTable(doc, {
    startY: tableStartY,
    margin: { top: 15, bottom: 20, left: marginX, right: marginX },
    showHead: 'everyPage',
    head: [['#', 'Date', 'Details', 'Debit (-)', 'Credit (+)', 'Balance']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [14, 116, 144], // cyan-700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 24, halign: 'left' },
      2: { cellWidth: 56, halign: 'left' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 30, halign: 'right' },
      5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index >= 3) {
        data.cell.styles.halign = 'right';
      }
      if (data.section === 'head' && data.column.index === 0) {
        data.cell.styles.halign = 'center';
      }

      if (data.section !== 'body') return;

      const rowEntry = ledgerEntries[data.row.index];
      if (!rowEntry) return;

      // Debit (-) light red background
      if (data.column.index === 3) {
        data.cell.styles.fillColor = [254, 226, 226]; // red-100
        data.cell.styles.textColor =
          rowEntry.debit > 0 ? [185, 28, 28] : [148, 163, 184];
        if (rowEntry.debit > 0) data.cell.styles.fontStyle = 'bold';
      }

      // Credit (+) light green background
      if (data.column.index === 4) {
        data.cell.styles.fillColor = [220, 252, 231]; // green-100
        data.cell.styles.textColor =
          rowEntry.credit > 0 ? [21, 128, 61] : [148, 163, 184];
        if (rowEntry.credit > 0) data.cell.styles.fontStyle = 'bold';
      }

      // Balance text styling
      if (data.column.index === 5) {
        if (rowEntry.runningBalance > 0) {
          data.cell.styles.textColor = [180, 83, 9]; // amber-700 for dr
        } else if (rowEntry.runningBalance < 0) {
          data.cell.styles.textColor = [15, 118, 110]; // teal-700 for cr
        } else {
          data.cell.styles.textColor = [51, 65, 85];
        }
      }
    },
  });

  // --- Footer on every page ---
  const totalPages = doc.getNumberOfPages();
  for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
    doc.setPage(pageNum);
    const footerY = pageHeight - 10;

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerY - 5, pageWidth - marginX, footerY - 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);

    doc.text(`Total Entries: ${ledgerEntries.length}`, marginX, footerY);
    doc.text(`Generated by ${appName}`, pageWidth / 2, footerY, {
      align: 'center',
    });
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - marginX, footerY, {
      align: 'right',
    });
  }

  const fileName = `${sanitizeFilePart(customer.name)}_Statement_${getTodayDateString()}.pdf`;
  doc.save(fileName);
}
