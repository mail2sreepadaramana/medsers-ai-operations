import sample from '../data/sample-invoice.json';
import { validateInvoice } from './validate';
import { parseInvoiceText, type ExtractedInvoiceDraft } from './invoiceParser';
import type { CatalogueMedicine, Invoice } from './types';
import './style.css';
import { createWorker } from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const catalogue: CatalogueMedicine[] = [
  { code: 'MED001', name: 'Demo Paracetamol 500mg', active: true },
  { code: 'MED002', name: 'Demo Cetirizine 10mg', active: true },
  { code: 'MED003', name: 'Demo ORS Sachet', active: true }
];

const invoice = sample as Invoice;
const results = validateInvoice(invoice, catalogue);
const exceptions = results.filter(r => r.status === 'exception').length;
const total = invoice.lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0);

let currentDraft: ExtractedInvoiceDraft | null = null;
let reviewStatus: 'pending' | 'approved' | 'rejected' = 'pending';

function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<header class="top">
  <div class="brand"><span class="mark">M</span><div><b>Medsers</b><small>AI OPERATIONS LAB</small></div></div>
  <span class="pill">PORTFOLIO PROTOTYPE · SYNTHETIC DATA</span>
</header>
<main>
  <section class="hero">
    <div>
      <p class="eyebrow">PURCHASE INVOICE INTELLIGENCE</p>
      <h1>From manual invoice handling<br>to controlled automation.</h1>
      <p class="lead">A human-approved workflow for extracting, validating and reviewing pharmacy purchase invoices.</p>
    </div>
    <div class="hero-tag"><span>01</span><b>AI-assisted<br>operations</b></div>
  </section>
  <section class="notice">
    <b>Demo boundary</b>
    <span>Local prototype only. No live database, stock update, or paid AI API is connected. Human approval is required before export.</span>
  </section>
  <section class="stats">
    <article><small>INVOICE</small><strong>${invoice.invoiceNumber}</strong><span>Sample distributor bill</span></article>
    <article><small>LINE ITEMS</small><strong>${invoice.lines.length}</strong><span>Sample rows</span></article>
    <article><small>EXCEPTIONS</small><strong class="${exceptions ? 'red' : ''}">${exceptions}</strong><span>Require human review</span></article>
    <article><small>DEMO LINE VALUE</small><strong>₹${total.toFixed(2)}</strong><span>Quantity × unit price</span></article>
  </section>
  <section class="panel">
    <div class="panel-head">
      <div><p class="eyebrow">WORKFLOW RESULT</p><h2>Sample invoice validation</h2></div>
      <span class="status">${exceptions ? 'REVIEW REQUIRED' : 'READY FOR HUMAN REVIEW'}</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Qty</th><th>Unit price</th><th>Result</th></tr></thead>
        <tbody>
          ${results.map(r => `<tr><td><b>${esc(r.line.medicineName)}</b><small>${esc(r.line.medicineCode)}</small></td><td>${esc(r.line.batchNumber || 'Missing')}</td><td>${esc(r.line.expiryDate)}</td><td>${r.line.quantity}</td><td>₹${r.line.unitPrice.toFixed(2)}</td><td><span class="tag ${r.status === 'exception' ? 'bad' : 'good'}">${r.status === 'exception' ? 'Exception' : 'Review'}</span></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="issues">
      <h3>Validation notes</h3>
      ${results.flatMap(r => r.issues.map(i => `<p><span class="tag ${i.severity === 'error' ? 'bad' : 'warn'}">${i.severity}</span> <b>${esc(i.field)}</b> — ${esc(i.message)}</p>`)).join('') || '<p>No exceptions in this synthetic sample. Human approval is still required.</p>'}
    </div>
  </section>
  <section class="upload-panel">
    <p class="eyebrow">DOCUMENT INPUT</p>
    <h2>Upload purchase invoice (PDF / OCR)</h2>
    <div class="upload-area">
      <h3>Select a digital or scanned PDF invoice</h3>
      <p>PDF files only · Maximum 10 MB · Local OCR fallback via Tesseract.js</p>
      <input id="invoicePdf" type="file" accept="application/pdf,.pdf">
      <button id="extractPdf" class="upload-button" type="button">Extract & validate</button>
    </div>
    <div id="pdfResult" class="upload-result"></div>
    <div id="reviewArea" class="panel" style="margin-top:16px; display:none;"></div>
  </section>
  <section class="grid2">
    <article class="panel"><p class="eyebrow">CONTROL PRINCIPLE</p><h2>AI extracts. Rules validate. People approve.</h2><p>Extracted output is untrusted input. Deterministic rules flag missing or invalid fields. No stock or payment action is performed.</p></article>
    <article class="panel"><p class="eyebrow">MEASURE BUSINESS VALUE</p><h2>Baseline before benefits.</h2><p>Track invoices per month, handling time, correction rate, staff minutes per invoice and cost per invoice before claiming savings.</p></article>
  </section>
  <footer>MEDSERS AI OPERATIONS · INTERVIEW DEMONSTRATION · NOT FOR LIVE PHARMACY USE</footer>
</main>`;

function renderReviewPanel(draft: ExtractedInvoiceDraft, rawText: string, source: string) {
  const area = document.querySelector<HTMLDivElement>('#reviewArea');
  if (!area) return;
  area.style.display = 'block';

  const draftInvoice: Invoice = {
    invoiceNumber: draft.invoiceNumber || 'UNKNOWN',
    invoiceDate: draft.invoiceDate || '',
    distributorCode: draft.distributorCode || 'TEMP-DIST',
    currency: 'INR',
    lines: [{
      lineNumber: 1,
      medicineCode: draft.medicineCode || 'UNKNOWN',
      medicineName: draft.medicineName || 'Unconfirmed Medicine',
      batchNumber: draft.batchNumber || '',
      expiryDate: draft.expiryDate || '',
      quantity: draft.quantity ?? 0,
      freeQuantity: 0,
      unitPrice: draft.unitPrice ?? 0,
      mrp: draft.mrp ?? 0
    }]
  };

  const valResults = validateInvoice(draftInvoice, catalogue);
  const issues = valResults.flatMap(r => r.issues);

  area.innerHTML = `
    <div class="panel-head">
      <div>
        <p class="eyebrow">HUMAN-IN-THE-LOOP REVIEW · ${esc(source)}</p>
        <h2>Verify extracted invoice fields</h2>
      </div>
      <span id="reviewBadge" class="status">${reviewStatus.toUpperCase()}</span>
    </div>
    ${draft.ocrConfidence !== null ? `<p><b>OCR Confidence:</b> ${draft.ocrConfidence.toFixed(1)}%</p>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0;">
      <label>Invoice No<br><input id="f_inv" value="${esc(draft.invoiceNumber)}" style="width:100%;padding:6px;"></label>
      <label>Invoice Date (YYYY-MM-DD)<br><input id="f_date" value="${esc(draft.invoiceDate)}" style="width:100%;padding:6px;"></label>
      <label>Supplier<br><input id="f_dist" value="${esc(draft.distributorName)}" style="width:100%;padding:6px;"></label>
      <label>Medicine Name<br><input id="f_med" value="${esc(draft.medicineName)}" style="width:100%;padding:6px;"></label>
      <label>Batch No<br><input id="f_batch" value="${esc(draft.batchNumber)}" style="width:100%;padding:6px;"></label>
      <label>Expiry (YYYY-MM-DD)<br><input id="f_exp" value="${esc(draft.expiryDate)}" style="width:100%;padding:6px;"></label>
      <label>Quantity<br><input id="f_qty" type="number" value="${draft.quantity ?? ''}" style="width:100%;padding:6px;"></label>
      <label>Unit Price (₹)<br><input id="f_rate" type="number" step="0.01" value="${draft.unitPrice ?? ''}" style="width:100%;padding:6px;"></label>
      <label>MRP (₹)<br><input id="f_mrp" type="number" step="0.01" value="${draft.mrp ?? ''}" style="width:100%;padding:6px;"></label>
    </div>
    <div class="issues">
      <h3>Needs Review & Validation Flags</h3>
      ${draft.needsReview.map(n => `<p><span class="tag warn">review</span> ${esc(n)}</p>`).join('')}
      ${issues.map(i => `<p><span class="tag ${i.severity === 'error' ? 'bad' : 'warn'}">${i.severity}</span> <b>${esc(i.field)}</b> — ${esc(i.message)}</p>`).join('')}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
      <button id="btnApprove" class="upload-button" type="button">Approve (Human Verified)</button>
      <button id="btnReject" class="upload-button" type="button" style="background:#b42318;">Reject</button>
      <button id="btnJson" class="upload-button" type="button" style="background:#344054;">Export JSON</button>
      <button id="btnCsv" class="upload-button" type="button" style="background:#344054;">Export CSV</button>
    </div>
    <details style="margin-top:14px;"><summary>View raw extracted text</summary><pre style="white-space:pre-wrap;font-size:12px;">${esc(rawText)}</pre></details>
  `;

  const syncDraft = () => {
    if (!currentDraft) return;
    currentDraft.invoiceNumber = (document.querySelector<HTMLInputElement>('#f_inv')?.value || '').trim();
    currentDraft.invoiceDate = (document.querySelector<HTMLInputElement>('#f_date')?.value || '').trim();
    currentDraft.distributorName = (document.querySelector<HTMLInputElement>('#f_dist')?.value || '').trim();
    currentDraft.medicineName = (document.querySelector<HTMLInputElement>('#f_med')?.value || '').trim();
    currentDraft.batchNumber = (document.querySelector<HTMLInputElement>('#f_batch')?.value || '').trim();
    currentDraft.expiryDate = (document.querySelector<HTMLInputElement>('#f_exp')?.value || '').trim();
    const q = document.querySelector<HTMLInputElement>('#f_qty')?.value;
    const r = document.querySelector<HTMLInputElement>('#f_rate')?.value;
    const m = document.querySelector<HTMLInputElement>('#f_mrp')?.value;
    currentDraft.quantity = q ? Number(q) : null;
    currentDraft.unitPrice = r ? Number(r) : null;
    currentDraft.mrp = m ? Number(m) : null;
  };

  document.querySelector('#btnApprove')?.addEventListener('click', () => {
    syncDraft();
    reviewStatus = 'approved';
    const b = document.querySelector('#reviewBadge');
    if (b) b.textContent = 'APPROVED';
  });

  document.querySelector('#btnReject')?.addEventListener('click', () => {
    syncDraft();
    reviewStatus = 'rejected';
    const b = document.querySelector('#reviewBadge');
    if (b) b.textContent = 'REJECTED';
  });

  const download = (name: string, content: string, type: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  document.querySelector('#btnJson')?.addEventListener('click', () => {
    syncDraft();
    const payload = { reviewStatus, exportedAt: new Date().toISOString(), source, draft: currentDraft };
    download('invoice-review.json', JSON.stringify(payload, null, 2), 'application/json');
  });

  document.querySelector('#btnCsv')?.addEventListener('click', () => {
    syncDraft();
    if (!currentDraft) return;
    const headers = ['reviewStatus','invoiceNumber','invoiceDate','distributorName','medicineName','batchNumber','expiryDate','quantity','unitPrice','mrp','ocrConfidence'];
    const values = [reviewStatus, currentDraft.invoiceNumber, currentDraft.invoiceDate, currentDraft.distributorName, currentDraft.medicineName, currentDraft.batchNumber, currentDraft.expiryDate, currentDraft.quantity ?? '', currentDraft.unitPrice ?? '', currentDraft.mrp ?? '', currentDraft.ocrConfidence ?? ''];
    const csv = headers.join(',') + '\n' + values.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
    download('invoice-review.csv', csv, 'text/csv');
  });
}

const pdfInput = document.querySelector<HTMLInputElement>('#invoicePdf');
const extractButton = document.querySelector<HTMLButtonElement>('#extractPdf');
const pdfResult = document.querySelector<HTMLDivElement>('#pdfResult');

extractButton?.addEventListener('click', async () => {
  const file = pdfInput?.files?.[0];
  if (!file || !pdfResult) return;
  if (!file.name.toLowerCase().endsWith('.pdf')) { pdfResult.textContent = 'Please select a PDF file.'; return; }
  if (file.size > 10 * 1024 * 1024) { pdfResult.textContent = 'File exceeds the 10 MB limit.'; return; }

  try {
    pdfResult.textContent = 'Reading PDF...';
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    let extracted = '';
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      extracted += '\n' + content.items.map(item => ('str' in item ? item.str : '')).join(' ');
    }

    let source = 'PDF.js Text Layer';
    let confidence: number | null = null;
    if (!extracted.trim()) {
      pdfResult.textContent = 'No selectable text found. Running local OCR (Tesseract.js)...';
      const ocr = await runPdfOcr(pdf);
      extracted = ocr.text;
      confidence = ocr.confidence;
      source = 'Tesseract.js OCR';
    }

    reviewStatus = 'pending';
    currentDraft = parseInvoiceText(extracted, confidence);
    pdfResult.textContent = `Extraction complete via ${source}. Review fields below before approving.`;
    renderReviewPanel(currentDraft, extracted, source);
  } catch (error) {
    pdfResult.textContent = 'Could not read this PDF. Please check the file and try again.';
    console.error(error);
  }
});

async function runPdfOcr(pdf: pdfjsLib.PDFDocumentProxy): Promise<{ text: string; confidence: number | null }> {
  const worker = await createWorker('eng');
  let text = '';
  const confs: number[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const result = await worker.recognize(canvas);
      text += '\n' + result.data.text;
      if (typeof result.data.confidence === 'number') confs.push(result.data.confidence);
      canvas.width = 0;
      canvas.height = 0;
    }
    const avgConf = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : null;
    return { text: text.trim() || 'OCR could not recognize text.', confidence: avgConf };
  } finally {
    await worker.terminate();
  }
}



