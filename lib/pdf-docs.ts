// PDF A4 documents (quotation and request sheet) generated in the browser with pdf-lib.
// No company data is invented: there is no RUC, address, phone or bank account of Food Solutions.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { applicationLabel, shortRef, type Brief } from "./brief";
import { amounts, IGV_PERCENT, money, type Deal } from "./sales";

const A4: [number, number] = [595.28, 841.89];
const M = 42; // page margin
const W = A4[0] - M * 2;
const C = {
  ink: rgb(0.09, 0.235, 0.176), // #173c2d
  ink2: rgb(0.30, 0.38, 0.34),
  brand: rgb(0.184, 0.42, 0.314), // #2f6b50
  lime: rgb(0.843, 0.937, 0.384), // #d7ef62
  soft: rgb(0.953, 0.965, 0.949), // #f3f6f2
  line: rgb(0.867, 0.898, 0.875),
  white: rgb(1, 1, 1),
  amber: rgb(0.43, 0.29, 0.02),
};

export const quoteNumber = (id: string) => shortRef(id).replace("SOL-", "COT-");
export const pdfDate = (iso: string | number | Date) => new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });
const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86400000).toISOString();

type Kit = { doc: PDFDocument; regular: PDFFont; bold: PDFFont; logo: PDFImage | null };

/** Standard PDF fonts only know Latin-1 (WinAnsi): Spanish accents and ñ are fine; other symbols are replaced. */
function clean(font: PDFFont, text: string) {
  const map: Record<string, string> = { "→": "->", "←": "<-", "≈": "~", "≤": "<=", "≥": ">=", "\t": " " };
  let out = "";
  for (const ch of text.normalize("NFC")) {
    const c = map[ch] ?? ch;
    if (c === "\n" || c === "\r") { out += c; continue; }
    try { font.widthOfTextAtSize(c, 10); out += c; } catch { /* not in WinAnsi: omitted */ }
  }
  // Keep numbers with their unit on the same line (non-breaking space, present in WinAnsi).
  return out.replace(/ {2,}/g, " ").replace(/(\d) (%|kg|g|°C|L|mL|h|min)(?=[\s.,;:)]|$)/g, "$1\u00a0$2");
}

/** Word wrap that also breaks very long words (emails, codes) so nothing leaves the page. */
function wrap(font: PDFFont, text: string, size: number, width: number) {
  const lines: string[] = [];
  for (const paragraph of clean(font, text).split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.split(/ +/)) { // splits on normal spaces only
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) { line = candidate; continue; }
      if (line) lines.push(line);
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > width) {
        let cut = rest.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
        lines.push(rest.slice(0, cut)); rest = rest.slice(cut);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

/** Small layout helper: a cursor that opens a new page (with a compact header) when space runs out. */
class Layout {
  page!: PDFPage;
  y = 0;
  pages: PDFPage[] = [];
  constructor(private kit: Kit, private title: string, private number: string, private date: string) { this.newPage(true); }
  newPage(first = false) {
    this.page = this.kit.doc.addPage(A4);
    this.pages.push(this.page);
    const h = first ? 96 : 52;
    this.page.drawRectangle({ x: 0, y: A4[1] - h, width: A4[0], height: h, color: C.ink });
    this.page.drawRectangle({ x: 0, y: A4[1] - h - 4, width: A4[0], height: 4, color: C.lime });
    const { regular, bold, logo } = this.kit;
    if (first && logo) {
      this.page.drawRectangle({ x: M, y: A4[1] - 78, width: 176, height: 60, color: C.white, borderColor: C.white, borderWidth: 0 });
      const scale = Math.min(164 / logo.width, 48 / logo.height);
      this.page.drawImage(logo, { x: M + 6, y: A4[1] - 72, width: logo.width * scale, height: logo.height * scale });
    } else this.page.drawText("Food Solutions", { x: M, y: A4[1] - (first ? 56 : 32), size: first ? 18 : 13, font: bold, color: C.white });
    const right = (text: string, y: number, size: number, font: PDFFont, color = C.white) =>
      this.page.drawText(text, { x: A4[0] - M - font.widthOfTextAtSize(text, size), y, size, font, color });
    if (first) {
      right(clean(bold, this.title), A4[1] - 40, 19, bold, C.lime);
      right(this.number, A4[1] - 60, 12, bold);
      right(clean(regular, this.date), A4[1] - 76, 9.5, regular);
      this.y = A4[1] - h - 26;
    } else {
      right(clean(bold, `${this.title} ${this.number}`), A4[1] - 32, 10, bold, C.lime);
      this.y = A4[1] - h - 24;
    }
  }
  ensure(height: number, bottom = 70) { if (this.y - height < bottom) this.newPage(); }
  text(text: string, opts: { x?: number; size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; width?: number; gap?: number } = {}) {
    const font = opts.bold ? this.kit.bold : this.kit.regular, size = opts.size ?? 10, lead = size * 1.35;
    for (const line of wrap(font, text, size, opts.width ?? W)) {
      this.ensure(lead);
      this.page.drawText(line, { x: opts.x ?? M, y: this.y - size, size, font, color: opts.color ?? C.ink });
      this.y -= lead;
    }
    this.y -= opts.gap ?? 0;
  }
  heading(text: string, keepWithNext = 110) {
    this.ensure(28 + keepWithNext);
    this.y -= 6;
    this.page.drawRectangle({ x: M, y: this.y - 13, width: 3, height: 13, color: C.brand });
    this.page.drawText(clean(this.kit.bold, text), { x: M + 9, y: this.y - 11.5, size: 11.5, font: this.kit.bold, color: C.ink });
    this.y -= 22;
  }
  /** Two-column label/value block on a soft background. */
  infoBlock(rows: ([string, string] | [string, string, "wide"])[], columns = 2) {
    const { regular, bold } = this.kit;
    const colW = (W - 24 - (columns - 1) * 16) / columns;
    const cells = rows.map(([label, value, wide]) => ({ label: clean(bold, label.toUpperCase()), wide: !!wide, lines: wrap(regular, value || "—", 10, wide ? W - 24 : colW) }));
    const rowsOf: typeof cells[] = [];
    let current: typeof cells = [];
    for (const cell of cells) {
      if (cell.wide) { if (current.length) rowsOf.push(current); rowsOf.push([cell]); current = []; continue; }
      current.push(cell);
      if (current.length === columns) { rowsOf.push(current); current = []; }
    }
    if (current.length) rowsOf.push(current);
    const heights = rowsOf.map(r => 12 + Math.max(...r.map(c => c.lines.length)) * 13.5 + 8);
    const total = heights.reduce((a, b) => a + b, 0) + 16;
    this.ensure(Math.min(total, 500));
    const top = this.y;
    this.page.drawRectangle({ x: M, y: top - total, width: W, height: total, color: C.soft, borderColor: C.line, borderWidth: 0.8 });
    let y = top - 10;
    rowsOf.forEach((r, ri) => {
      r.forEach((c, ci) => {
        const x = M + 12 + ci * (colW + 16);
        this.page.drawText(c.label, { x, y: y - 8, size: 7.5, font: bold, color: C.ink2 });
        c.lines.forEach((line, li) => this.page.drawText(line, { x, y: y - 22 - li * 13.5, size: 10, font: regular, color: C.ink }));
      });
      y -= heights[ri];
    });
    this.y = top - total - 14;
  }
  /** Table with a green header row; text wraps inside each cell. */
  table(head: string[], widths: number[], rows: string[][], align: ("left" | "right")[]) {
    const { regular, bold } = this.kit;
    const pad = 7;
    const drawRow = (cells: string[], isHead: boolean, shade: boolean) => {
      const font = isHead ? bold : regular, size = isHead ? 8.5 : 10, lead = size * 1.35;
      const lines = cells.map((c, i) => wrap(font, isHead ? c.toUpperCase() : c, size, widths[i] - pad * 2));
      const h = Math.max(...lines.map(l => l.length)) * lead + pad * 2;
      this.ensure(h);
      const top = this.y;
      if (isHead || shade) this.page.drawRectangle({ x: M, y: top - h, width: W, height: h, color: isHead ? C.ink : C.soft });
      let x = M;
      lines.forEach((cell, i) => {
        cell.forEach((line, li) => {
          const tw = font.widthOfTextAtSize(line, size);
          this.page.drawText(line, { x: align[i] === "right" ? x + widths[i] - pad - tw : x + pad, y: top - pad - size - li * lead + 2, size, font, color: isHead ? C.white : C.ink });
        });
        x += widths[i];
      });
      if (!isHead) this.page.drawLine({ start: { x: M, y: top - h }, end: { x: M + W, y: top - h }, thickness: 0.6, color: C.line });
      this.y = top - h;
    };
    drawRow(head, true, false);
    rows.forEach((r, i) => drawRow(r, false, i % 2 === 1));
    this.y -= 14;
  }
  /** Signature lines side by side. */
  signatures(items: { title: string; lines: string[] }[]) {
    // Signatures may use the space just above the footer (the footer line sits at y = 48).
    this.ensure(30 + 28 + 12 * Math.max(...items.map(i => i.lines.length)), 58);
    const colW = (W - 40) / Math.max(items.length, 2);
    const top = this.y - 30;
    items.forEach((item, i) => {
      const x = M + i * (colW + 40);
      this.page.drawLine({ start: { x, y: top }, end: { x: x + colW, y: top }, thickness: 0.8, color: C.ink });
      this.page.drawText(clean(this.kit.bold, item.title), { x, y: top - 14, size: 9.5, font: this.kit.bold, color: C.ink });
      let n = 0;
      for (const line of item.lines) for (const l of wrap(this.kit.regular, line, 9, colW)) this.page.drawText(l, { x, y: top - 28 - n++ * 12, size: 9, font: this.kit.regular, color: C.ink2 });
    });
    this.y = top - 56;
  }
  footer(note: string) {
    const { regular } = this.kit;
    this.pages.forEach((p, i) => {
      p.drawLine({ start: { x: M, y: 48 }, end: { x: A4[0] - M, y: 48 }, thickness: 0.6, color: C.line });
      wrap(regular, note, 7.5, W - 70).forEach((line, li) => p.drawText(line, { x: M, y: 36 - li * 10, size: 7.5, font: regular, color: C.ink2 }));
      const label = `Página ${i + 1} de ${this.pages.length}`;
      p.drawText(clean(regular, label), { x: A4[0] - M - regular.widthOfTextAtSize(clean(regular, label), 7.5), y: 36, size: 7.5, font: regular, color: C.ink2 });
    });
  }
}

async function kit(logoBytes?: ArrayBuffer | Uint8Array | null): Promise<Kit> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let logo: PDFImage | null = null;
  try { if (logoBytes) logo = await doc.embedPng(logoBytes); } catch { logo = null; }
  return { doc, regular, bold, logo };
}

const ACADEMIC = "Documento académico generado por el prototipo local de Food Solutions (proyecto Capstone UPN). Sin valor comercial ni tributario.";

export type QuoteInput = { id: string; client: Pick<Brief, "company" | "name" | "email"> & Partial<Pick<Brief, "application">>; deal: Pick<Deal, "product" | "quantityKg" | "unitPriceCents" | "quotedAt">; issuer: string; logo?: ArrayBuffer | Uint8Array | null };

export async function quotePdf({ id, client, deal, issuer, logo }: QuoteInput) {
  const k = await kit(logo);
  k.doc.setTitle(`Cotización ${quoteNumber(id)}`); k.doc.setAuthor(issuer); k.doc.setCreator("Food Solutions · prototipo local"); k.doc.setLanguage("es-PE");
  const quoted = deal.quotedAt ?? new Date().toISOString();
  const doc = new Layout(k, "COTIZACIÓN", quoteNumber(id), `Fecha: ${pdfDate(quoted)}`);
  doc.heading("Datos del cliente");
  doc.infoBlock([["Empresa", client.company], ["Contacto", client.name], ["Correo", client.email], ["Solicitud de referencia", shortRef(id)], ...(client.application ? [["Aplicación", applicationLabel(client.application)] as [string, string]] : []), ["Válida hasta", pdfDate(addDays(quoted, 15))]]);
  doc.heading("Detalle");
  const { subtotal, igv, total } = amounts(deal.quantityKg, deal.unitPriceCents);
  const qty = deal.quantityKg.toLocaleString("en-US", { maximumFractionDigits: 2 });
  doc.table(["Producto", "Cantidad (kg)", "Precio por kg", "Importe"], [W - 300, 90, 100, 110], [[deal.product, qty, money(deal.unitPriceCents), money(subtotal)]], ["left", "right", "right", "right"]);
  // Totals box on the right.
  doc.ensure(90);
  const bw = 230, bx = M + W - bw;
  let y = doc.y;
  for (const [label, value, strong] of [["Subtotal", money(subtotal), false], [`IGV ${IGV_PERCENT} %`, money(igv), false], ["Total", money(total), true]] as const) {
    const h = strong ? 30 : 22;
    doc.page.drawRectangle({ x: bx, y: y - h, width: bw, height: h, color: strong ? C.ink : C.soft });
    const f = strong ? k.bold : k.regular, size = strong ? 13 : 10, color = strong ? C.white : C.ink;
    doc.page.drawText(clean(f, label), { x: bx + 12, y: y - h / 2 - size / 2 + 2, size, font: f, color: strong ? C.lime : C.ink2 });
    doc.page.drawText(value, { x: bx + bw - 12 - f.widthOfTextAtSize(value, size), y: y - h / 2 - size / 2 + 2, size, font: f, color });
    y -= h + 2;
  }
  doc.page.drawText("Montos en soles (S/). El IGV se calcula en el sistema.", { x: M, y: doc.y - 12, size: 8.5, font: k.regular, color: C.ink2 });
  doc.y = y - 14;
  doc.heading("Condiciones");
  for (const line of [
    `Validez de la oferta: 15 días calendario, hasta el ${pdfDate(addDays(quoted, 15))}.`,
    "Plazo de entrega: por confirmar.",
    "Forma de pago: por confirmar.",
    "Cotización sujeta a la aprobación de la muestra por parte del cliente.",
  ]) doc.text(`•  ${line}`, { x: M + 4, width: W - 8, gap: 2 });
  doc.signatures([
    { title: "Emitido por", lines: [issuer, "Food Solutions"] },
    { title: "Conformidad del cliente", lines: ["Nombre, firma y fecha", client.company] },
  ]);
  doc.footer(ACADEMIC);
  return k.doc.save();
}

export type SheetReview = { reviewer: string; outcome: string; note: string; updated_at: string } | null;
export type SheetInput = { id: string; brief: Brief; status: string; createdAt: string; review: SheetReview; issuer: string; logo?: ArrayBuffer | Uint8Array | null };

export async function sheetPdf({ id, brief, status, createdAt, review, issuer, logo }: SheetInput) {
  const k = await kit(logo);
  k.doc.setTitle(`Ficha de solicitud ${shortRef(id)}`); k.doc.setAuthor(issuer); k.doc.setCreator("Food Solutions · prototipo local"); k.doc.setLanguage("es-PE");
  const doc = new Layout(k, "FICHA DE SOLICITUD", shortRef(id), `Registrada: ${pdfDate(createdAt)} · Emitida: ${pdfDate(Date.now())}`);
  doc.heading("Datos del cliente");
  doc.infoBlock([["Empresa", brief.company], ["Contacto", brief.name], ["Correo", brief.email], ["Estado de la solicitud", status]]);
  doc.heading("Requerimiento técnico");
  doc.table(["Campo", "Detalle"], [150, W - 150], [
    ["Aplicación", applicationLabel(brief.application)], ["Perfil de sabor", brief.flavor], ["Etapa del proyecto", brief.stage],
    ["Producto y matriz", brief.product], ["pH", brief.ph || "No indicado"], ["Proceso", brief.process || "No indicado"],
    ["Restricciones", brief.restrictions || "No indicadas"], ["Orientación preliminar", brief.orientationText || "No registrada en esta solicitud"],
  ], ["left", "left"]);
  doc.heading("Evaluación técnica");
  if (review) doc.infoBlock([["Responsable", review.reviewer], ["Decisión técnica", review.outcome], ["Registrada", pdfDate(review.updated_at)], ["Notas y próximos pasos", review.note, "wide"]], 3);
  else doc.text("Sin evaluación técnica registrada todavía.", { color: C.ink2, gap: 8 });
  doc.text("Registro local. Sujeto a evaluación técnica; no confirma compatibilidad ni envío de una muestra.", { size: 9, color: C.amber, gap: 4 });
  doc.signatures([{ title: "Emitida por", lines: [issuer, "Food Solutions"] }]);
  doc.footer(ACADEMIC);
  return k.doc.save();
}

/** Logo for the PDF header, read from the local site. Without it the header shows the name in text. */
export async function loadLogo() {
  try { const r = await fetch("/assets/food-solutions-logo.png"); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; } catch { return null; }
}
