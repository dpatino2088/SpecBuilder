// Shopping-list PDF for a product request. Manual table drawing with jsPDF v4
// (jspdf-autotable is incompatible with v4), landscape Letter, one row per
// product. No totals — this is a purchasing checklist, not a quote.

import { jsPDF } from 'jspdf';
import type { RequestItemRow } from './itemsApi';

export interface RequestPdfHeader {
  req_no: number;
  note?: string;
  created_at?: string;
}

const M = 36; // page margin (pt)
const HEADER_BG: [number, number, number] = [17, 17, 17];
const LINE: [number, number, number] = [220, 220, 220];

interface Col {
  key: string;
  label: string;
  w: number;
  align?: 'left' | 'right';
}

const COLS: Col[] = [
  { key: 'img', label: 'Image', w: 54 },
  { key: 'brand', label: 'Brand', w: 70 },
  { key: 'name', label: 'Product', w: 90 },
  { key: 'desc', label: 'Description', w: 180 },
  { key: 'list', label: 'List', w: 55, align: 'right' },
  { key: 'disc', label: 'Disc %', w: 40, align: 'right' },
  { key: 'net', label: 'Net', w: 55, align: 'right' },
  { key: 'pdim', label: 'Product dims', w: 88 },
  { key: 'sdim', label: 'Shipping dims', w: 88 },
];

function reqLabel(n: number) {
  return `REQ-${String(n).padStart(4, '0')}`;
}

function money(value: number | null, currency: string): string {
  if (value === null || Number.isNaN(value)) return '—';
  return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function dimText(w: string, h: string, d: string, weight: string): string {
  const size = [w, h, d].map((v) => (v && v.trim() ? v.trim() : '-')).join('×');
  const parts = [`${size} mm`];
  if (weight && weight.trim()) parts.push(`${weight.trim()} kg`);
  return parts.join('\n');
}

function imageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  const head = dataUrl.slice(0, 30).toLowerCase();
  if (head.includes('image/jpeg') || head.includes('image/jpg')) return 'JPEG';
  if (head.includes('image/webp')) return 'WEBP';
  return 'PNG';
}

export function downloadRequestPdf(header: RequestPdfHeader, items: RequestItemRow[]) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const contentW = pageW - M * 2;

  // ── Title block ────────────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(17, 17, 17);
  doc.text(`Product Request ${reqLabel(header.req_no)}`, M, M + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  const created = header.created_at ? new Date(header.created_at).toLocaleDateString('en', { dateStyle: 'medium' }) : '';
  let subY = M + 22;
  if (created) doc.text(`Date: ${created}`, M, subY);
  if (header.note && header.note.trim()) {
    const noteLines = doc.splitTextToSize(`Note: ${header.note.trim()}`, contentW);
    doc.text(noteLines, M, subY + (created ? 12 : 0));
    subY += (created ? 12 : 0) + noteLines.length * 11;
  } else if (created) {
    subY += 6;
  }

  let y = subY + 14;

  // ── Header row helper ──────────────────────────────────────────────────
  const drawHeader = () => {
    doc.setFillColor(...HEADER_BG);
    doc.rect(M, y, contentW, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    let x = M;
    for (const c of COLS) {
      const tx = c.align === 'right' ? x + c.w - 4 : x + 4;
      doc.text(c.label, tx, y + 13, { align: c.align ?? 'left' });
      x += c.w;
    }
    y += 20;
  };

  drawHeader();

  // ── Rows ───────────────────────────────────────────────────────────────
  doc.setFontSize(8);
  const lineH = 10;
  const imgSize = 44;
  const padY = 6;

  for (const item of items) {
    const d = item.data;
    const brandName = item.brand?.name || d.brand || '—';
    const vendor = (d.vendor || '').trim();
    const brand = vendor ? `${brandName}\nvia ${vendor}` : brandName;
    const listNum = item.list_price;
    const discNum = item.discount_pct;
    const netNum =
      listNum !== null && discNum !== null && !Number.isNaN(listNum) ? listNum * (1 - discNum / 100) : null;

    const cell: Record<string, string> = {
      brand,
      name: d.productName || '—',
      desc: d.description || '—',
      list: money(listNum, item.currency || 'USD'),
      disc: discNum !== null ? `${discNum}%` : '—',
      net: discNum !== null ? money(netNum, item.currency || 'USD') : '—',
      pdim: dimText(d.ancho, d.alto, d.fondo, d.peso),
      sdim: dimText(d.shipAncho, d.shipAlto, d.shipFondo, d.shipPeso),
    };
    // SKU under product name
    if (item.manufacturer_sku) cell.name = `${d.productName || '—'}\nSKU: ${item.manufacturer_sku}`;

    // Pre-wrap text per column to measure row height.
    const wrapped: Record<string, string[]> = {};
    let maxLines = 1;
    for (const c of COLS) {
      if (c.key === 'img') continue;
      const raw = cell[c.key] ?? '';
      const lines = raw
        .split('\n')
        .flatMap((seg) => doc.splitTextToSize(seg, c.w - 8) as string[]);
      wrapped[c.key] = lines;
      maxLines = Math.max(maxLines, lines.length);
    }
    const textH = maxLines * lineH;
    const rowH = Math.max(imgSize + 4, textH) + padY * 2;

    // Page break if needed.
    if (y + rowH > pageH - M) {
      doc.addPage();
      y = M;
      drawHeader();
      doc.setFontSize(8);
    }

    // Row separator.
    doc.setDrawColor(...LINE);
    doc.line(M, y + rowH, M + contentW, y + rowH);

    let x = M;
    const textTop = y + padY + 8;
    for (const c of COLS) {
      if (c.key === 'img') {
        if (d.photoDataUrl) {
          try {
            doc.addImage(d.photoDataUrl, imageFormat(d.photoDataUrl), x + 4, y + padY, imgSize, imgSize);
          } catch {
            /* ignore unsupported image */
          }
        }
      } else {
        doc.setTextColor(40, 40, 40);
        doc.setFont('helvetica', c.key === 'name' ? 'bold' : 'normal');
        const tx = c.align === 'right' ? x + c.w - 4 : x + 4;
        doc.text(wrapped[c.key], tx, textTop, { align: c.align ?? 'left' });
      }
      x += c.w;
    }

    y += rowH;
  }

  if (items.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(120, 120, 120);
    doc.text('No products in this request.', M, y + 16);
  }

  doc.save(`${reqLabel(header.req_no)}.pdf`);
}
