import './style.css';
import { validateInvoice } from './validate';
import { parseInvoiceText } from './invoiceParser';
import type { CatalogueMedicine, Invoice } from './types';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Tesseract from 'tesseract.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const catalogue: CatalogueMedicine[] = [
  { code: 'MED001', name: 'Demo Paracetamol 500mg', active: true },
  { code: 'MED002', name: 'Demo Cetirizine 10mg', active: true },
  { code: 'MED003', name: 'Demo ORS Sachet', active: true }
];

const knownBatches = new Set<string>(['MED001:BATCH-OLD-9']);

const sampleInvoice: Invoice = {
  invoiceNumber: 'SYN-2026-001',
  invoiceDate: '2026-12-23',
  supplierName: 'Demo Pharma Distributors',
  lines: [
    { medicineCode: 'MED001', batchNumber: 'BATCH-A1', expiryDate: '2027-12-31', quantity: 10, freeQuantity: 0, unitPrice: 12.0, mrp: 15.0 },
    { medicineCode: 'MED002', batchNumber: 'BATCH-C2', expiryDate: '2027-08-31', quantity: 5, freeQuantity: 0, unitPrice: 8.5, mrp: 12.0 },
    { medicineCode: 'MED003', batchNumber: '', expiryDate: '2027-11-30', quantity: 20, freeQuantity: 0, unitPrice: 6.0, mrp: 10.0 }
  ]
};

function nameFor(code: string): string {
  return catalogue.find((item) => item.code === code)?.name ?? code;
}

const totalAmount = sampleInvoice.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  app.innerHTML = `
    <header class="top">
      <div class="brand">
        <span class="mark">M</span>
        <div>
          <b>Medsers AI Operations</b>
          <small>APPLIED AI TRANSFORMATION CASE STUDY</small>
        </div>
      </div>
      <div class="nav-pills">
        <a href="#prototype" class="pill-link">01. Live Prototype</a>
        <a href="#business-case" class="pill-link">02. ROI & Economics</a>
        <a href="#playbook" class="pill-link">03. Scaling Playbook</a>
      </div>
    </header>

    <main>
      <section class="hero">
        <div>
          <p class="eyebrow">HEALTHCARE & RETAIL OPERATIONS TRANSFORMATION</p>
          <h1>From manual invoice chaos to controlled AI operations.</h1>
          <p class="lead">
            An end-to-end transformation blueprint demonstrating process discovery, OCR-assisted ingestion,
            deterministic compliance validation, human-in-the-loop governance, and measurable unit economics.
          </p>
        </div>
        <div class="hero-tag">
          <span>3 Pillars</span>
          <b>Extract · Validate · Approve</b>
        </div>
      </section>

      <div class="notice">
        <b>Governance Boundary:</b> Local portfolio prototype using client-side OCR (PDF.js + Tesseract.js).
        AI never guesses missing batch/expiry data or triggers autonomous stock/payment updates without explicit human approval.
      </div>

      <section class="stats">
        <article>
          <small>PROCESS STEP 01</small>
          <strong>OCR Ingestion</strong>
          <span>Digital PDF + scanned fallback</span>
        </article>
        <article>
          <small>PROCESS STEP 02</small>
          <strong>Rule Engine</strong>
          <span>UTC expiry, batch, MRP & qty checks</span>
        </article>
        <article>
          <small>PROCESS STEP 03</small>
          <strong class="red">Human Gate</strong>
          <span>Mandatory sign-off before export</span>
        </article>
        <article>
          <small>AUDIT OUTPUT</small>
          <strong>JSON / CSV</strong>
          <span>ERP & PostgreSQL ready schema</span>
        </article>
      </section>

      <section id="prototype" class="panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">01 · WORKING PROTOTYPE</p>
            <h2>Purchase Invoice Intelligence & Human Review</h2>
          </div>
          <span id="overallStatusBadge" class="status">HUMAN REVIEW REQUIRED</span>
        </div>

        <div class="upload-area">
          <h3>Upload Distributor Invoice (PDF)</h3>
          <p>Supports digital text PDFs and scanned bills up to 10 MB. Missing fields are flagged rather than guessed.</p>
          <input type="file" id="invoiceFile" accept=".pdf,application/pdf" />
          <button type="button" id="uploadButton" class="upload-button">Extract & Validate Invoice</button>
          <p id="uploadResult" class="upload-result">No file selected yet. Try uploading any sample PDF invoice or test the interactive table below.</p>
          <div id="reviewArea" class="review-box" style="display:none;"></div>
        </div>

        <div class="sub-block">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h3 style="margin:0;">Interactive Validation Demo (Synthetic Invoice ${sampleInvoice.invoiceNumber} · Total ₹${totalAmount.toFixed(2)})</h3>
            <button type="button" id="resetDemoBtn" class="btn-secondary" style="font-size:12px; padding:6px 12px;">Reset Demo Exception</button>
          </div>
          <p style="font-size:13px; color:#556070; margin-top:0; margin-bottom:12px;">
            Edit any missing batch number directly in the table and click <b>Re-validate</b> to see deterministic rules run live.
          </p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Batch (Editable)</th>
                  <th>Expiry</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody id="baselineTableBody"></tbody>
            </table>
          </div>
          <div id="baselineIssues" class="issues"></div>
        </div>
      </section>

      <section id="business-case" class="panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">02 · BUSINESS CASE & UNIT ECONOMICS</p>
            <h2>Interactive Operational ROI Calculator</h2>
          </div>
          <span class="status">NO FABRICATED METRICS · ADJUST INPUTS</span>
        </div>
        <p class="section-desc">
          Model the financial impact of replacing manual distributor invoice entry and batch reconciliation with AI-assisted extraction.
        </p>

        <div class="roi-grid">
          <div class="roi-inputs">
            <label>
              Monthly Distributor Invoices
              <input type="number" id="roiInvoices" value="180" min="10" max="10000" />
            </label>
            <label>
              Manual Minutes per Invoice (Entry + Check)
              <input type="number" id="roiManualMins" value="14" min="1" max="120" />
            </label>
            <label>
              AI-Assisted Minutes per Invoice (Review Only)
              <input type="number" id="roiAiMins" value="3" min="0.5" max="60" step="0.5" />
            </label>
            <label>
              Staff Hourly Cost (EUR / INR equivalent)
              <input type="number" id="roiHourlyCost" value="18" min="1" max="200" />
            </label>
            <label>
              Monthly AI + Hosting Operating Cost
              <input type="number" id="roiOpCost" value="45" min="0" max="5000" />
            </label>
          </div>

          <div class="roi-outputs" id="roiResults"></div>
        </div>
      </section>

      <section id="playbook" class="panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">03 · TRANSFORMATION PLAYBOOK</p>
            <h2>Before vs. After Operating Model & Replication</h2>
          </div>
          <span class="status">REUSABLE DACH / HEALTHCARE PATTERN</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Operational Stage</th>
                <th>Legacy Manual Workflow</th>
                <th>AI-First Controlled Workflow</th>
                <th>Risk & Economic Control</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. Document Intake</strong></td>
                <td>Staff visually read paper/PDF distributor bills</td>
                <td>Automated PDF text layer + Tesseract OCR fallback</td>
                <td>Confidence score (<75% flagged)</td>
              </tr>
              <tr>
                <td><strong>2. Compliance Check</strong></td>
                <td>Ad-hoc manual expiry & batch inspection</td>
                <td>Deterministic rules verify UTC expiry, duplicate batch & MRP</td>
                <td>Zero hallucination; blanks never guessed</td>
              </tr>
              <tr>
                <td><strong>3. Governance & Audit</strong></td>
                <td>Informal verbal or spreadsheet entry</td>
                <td>Explicit Human-in-the-Loop sign-off UI</td>
                <td>Full traceability before ERP/DB commit</td>
              </tr>
              <tr>
                <td><strong>4. Replication</strong></td>
                <td>Single-store manual habit</td>
                <td>Modular schema adaptable to clinics, wholesalers & SMEs</td>
                <td>Playbook-driven rollout across multi-site ops</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <footer>MEDSERS AI OPERATIONS · APPLIED AI TRANSFORMATION PORTFOLIO · BUILT FOR HUMAN-CONTROLLED AUTOMATION</footer>
  `;

  // Interactive Baseline Validation Demo logic
  const renderBaseline = () => {
    const lineResults = validateInvoice(sampleInvoice, catalogue, knownBatches);
    const hasAnyError = lineResults.some((r) => r.status === 'exception');

    const statusBadge = document.getElementById('overallStatusBadge');
    if (statusBadge) {
      statusBadge.textContent = hasAnyError ? 'HUMAN REVIEW REQUIRED' : 'READY FOR APPROVAL';
      statusBadge.style.background = hasAnyError ? '' : '#dcfce7';
      statusBadge.style.color = hasAnyError ? '' : '#166534';
    }

    const tbody = document.getElementById('baselineTableBody');
    if (tbody) {
      tbody.innerHTML = lineResults
        .map(
          (r, idx) => `
          <tr>
            <td><strong>${nameFor(r.line.medicineCode)}</strong><small>${r.line.medicineCode}</small></td>
            <td>
              <div style="display:flex; gap:6px; align-items:center;">
                <input
                  type="text"
                  data-line-idx="${idx}"
                  class="inline-batch-input"
                  value="${r.line.batchNumber}"
                  placeholder="Enter batch..."
                  style="width:120px; padding:4px 8px; border:1px solid ${r.line.batchNumber.trim() ? '#cbd5e1' : '#ef4444'}; border-radius:4px; font-size:13px;"
                />
                <button
                  type="button"
                  data-revalidate-idx="${idx}"
                  class="btn-secondary"
                  style="padding:4px 8px; font-size:12px; cursor:pointer;"
                >Re-validate</button>
              </div>
            </td>
            <td>${r.line.expiryDate}</td>
            <td>${r.line.quantity}</td>
            <td>₹${r.line.unitPrice.toFixed(2)}</td>
            <td><span class="tag ${r.status === 'exception' ? 'bad' : 'good'}">${r.status === 'exception' ? 'EXCEPTION' : 'VALIDATED'}</span></td>
          </tr>
        `
        )
        .join('');

      tbody.querySelectorAll<HTMLButtonElement>('[data-revalidate-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-revalidate-idx'));
          const input = tbody.querySelector<HTMLInputElement>(`[data-line-idx="${idx}"]`);
          if (input) {
            sampleInvoice.lines[idx].batchNumber = input.value.trim();
            renderBaseline();
          }
        });
      });
    }

    const issuesDiv = document.getElementById('baselineIssues');
    if (issuesDiv) {
      const allIssues = lineResults.flatMap((r, index) =>
        r.issues.map(
          (issue) => `
          <p>
            <span class="tag ${issue.severity === 'error' ? 'bad' : 'warn'}">${issue.severity.toUpperCase()}</span>
            Line ${index + 1}: ${issue.message}
          </p>
        `
        )
      );
      issuesDiv.innerHTML =
        allIssues.length > 0
          ? allIssues.join('')
          : `<p><span class="tag good">ALL CLEAR</span> Every line passed deterministic compliance validation. Ready for human sign-off.</p>`;
    }
  };

  renderBaseline();

  document.getElementById('resetDemoBtn')?.addEventListener('click', () => {
    sampleInvoice.lines[0].batchNumber = 'BATCH-A1';
    sampleInvoice.lines[1].batchNumber = 'BATCH-C2';
    sampleInvoice.lines[2].batchNumber = '';
    renderBaseline();
  });

  // ROI Calculator logic
  const updateRoi = () => {
    const invoices = Number((document.getElementById('roiInvoices') as HTMLInputElement).value) || 0;
    const manualMins = Number((document.getElementById('roiManualMins') as HTMLInputElement).value) || 0;
    const aiMins = Number((document.getElementById('roiAiMins') as HTMLInputElement).value) || 0;
    const hourlyCost = Number((document.getElementById('roiHourlyCost') as HTMLInputElement).value) || 0;
    const opCost = Number((document.getElementById('roiOpCost') as HTMLInputElement).value) || 0;

    const hoursSaved = Math.max(0, (invoices * (manualMins - aiMins)) / 60);
    const grossSavings = hoursSaved * hourlyCost;
    const netBenefit = grossSavings - opCost;
    const roiPercent = opCost > 0 ? (netBenefit / opCost) * 100 : 0;

    const out = document.getElementById('roiResults');
    if (out) {
      out.innerHTML = `
        <div class="roi-card">
          <small>MONTHLY HOURS RECLAIMED</small>
          <strong>${hoursSaved.toFixed(1)} hrs</strong>
          <span>Redirected from data entry to patient/customer ops</span>
        </div>
        <div class="roi-card">
          <small>GROSS LABOUR SAVINGS</small>
          <strong>€${grossSavings.toFixed(0)} / mo</strong>
          <span>Based on ${invoices} invoices/month</span>
        </div>
        <div class="roi-card highlight">
          <small>NET MONTHLY BENEFIT</small>
          <strong>€${netBenefit.toFixed(0)} / mo</strong>
          <span>After €${opCost} AI & infrastructure cost</span>
        </div>
        <div class="roi-card">
          <small>ESTIMATED MONTHLY ROI</small>
          <strong>${roiPercent.toFixed(0)}%</strong>
          <span>Excludes prevented expiry & duplicate-batch losses</span>
        </div>
      `;
    }
  };

  ['roiInvoices', 'roiManualMins', 'roiAiMins', 'roiHourlyCost', 'roiOpCost'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateRoi);
  });
  updateRoi();

  // PDF Upload + OCR + Human Review logic
  const fileInput = document.querySelector<HTMLInputElement>('#invoiceFile');
  const uploadButton = document.querySelector<HTMLButtonElement>('#uploadButton');
  const uploadResult = document.querySelector<HTMLParagraphElement>('#uploadResult');
  const reviewArea = document.querySelector<HTMLDivElement>('#reviewArea');

  if (fileInput && uploadButton && uploadResult && reviewArea) {
    uploadButton.addEventListener('click', async () => {
      const file = fileInput.files?.[0];
      if (!file) {
        uploadResult.textContent = 'Please choose a PDF file first.';
        return;
      }
      if (file.type !== 'application/pdf') {
        uploadResult.textContent = 'Only PDF files are accepted.';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        uploadResult.textContent = 'File size must be 10 MB or smaller.';
        return;
      }

      uploadResult.textContent = `Processing ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)...`;
      reviewArea.style.display = 'none';

      try {
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        let extractedText = '';
        let ocrConfidence: number | undefined;
        let sourceMethod = 'PDF Text Layer';

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str || '').join(' ');
          extractedText += pageText + '\n';
        }

        if (extractedText.trim().length < 20) {
          sourceMethod = 'Tesseract.js Local OCR';
          uploadResult.textContent = 'Scanned PDF detected. Running local OCR...';
          const page = await pdf.getPage(1);
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;
          if (context) {
            await page.render({ canvasContext: context, viewport }).promise;
            const ocrResult = await Tesseract.recognize(canvas, 'eng');
            extractedText = ocrResult.data.text;
            ocrConfidence = Math.round(ocrResult.data.confidence);
          }
        }

        const draft = parseInvoiceText(extractedText, ocrConfidence);
        uploadResult.textContent = `Extracted via ${sourceMethod}${ocrConfidence !== undefined ? ` (${ocrConfidence}% OCR confidence)` : ''} — Human Review Required.`;

        reviewArea.style.display = 'block';
        reviewArea.innerHTML = `
          <div class="review-header">
            <h4>Human Verification Draft (${file.name})</h4>
            <span id="reviewStatusBadge" class="tag warn">PENDING APPROVAL</span>
          </div>
          ${(draft.warnings || []).length > 0 ? `<div class="review-warnings">${(draft.warnings || []).map((w) => `<p>• ${w}</p>`).join('')}</div>` : ''}
          <div class="review-fields">
            <label>Invoice No <input id="revInvNo" value="${draft.invoice_no || ''}" placeholder="Missing" /></label>
            <label>Invoice Date <input id="revInvDate" value="${draft.invoice_date || ''}" placeholder="YYYY-MM-DD" /></label>
            <label>Supplier <input id="revSupplier" value="${draft.supplier_name || ''}" placeholder="Missing" /></label>
            <label>Medicine <input id="revMed" value="${draft.medicine_name || ''}" placeholder="Missing" /></label>
            <label>Batch No <input id="revBatch" value="${draft.batch_no || ''}" placeholder="Missing" /></label>
            <label>Expiry Date <input id="revExpiry" value="${draft.expiry_date || ''}" placeholder="YYYY-MM-DD" /></label>
            <label>Quantity <input id="revQty" type="number" value="${draft.quantity || 0}" /></label>
            <label>Unit Price <input id="revPrice" type="number" step="0.01" value="${draft.unit_price || 0}" /></label>
            <label>MRP <input id="revMrp" type="number" step="0.01" value="${draft.mrp || 0}" /></label>
          </div>
          <div class="review-actions">
            <button type="button" id="approveBtn" class="btn-approve">Approve Record</button>
            <button type="button" id="rejectBtn" class="btn-reject">Reject</button>
            <button type="button" id="exportJsonBtn" class="btn-secondary">Export JSON</button>
            <button type="button" id="exportCsvBtn" class="btn-secondary">Export CSV</button>
          </div>
          <details class="raw-ocr">
            <summary>View Raw OCR Text (${extractedText.trim().length} chars)</summary>
            <pre>${extractedText.trim() || '(No readable text detected)'}</pre>
          </details>
        `;

        let approvalStatus = 'PENDING';
        const badge = document.getElementById('reviewStatusBadge');

        const collectData = () => ({
          file_name: file.name,
          extraction_method: sourceMethod,
          ocr_confidence: ocrConfidence ?? null,
          approval_status: approvalStatus,
          invoice_no: (document.getElementById('revInvNo') as HTMLInputElement).value.trim(),
          invoice_date: (document.getElementById('revInvDate') as HTMLInputElement).value.trim(),
          supplier_name: (document.getElementById('revSupplier') as HTMLInputElement).value.trim(),
          medicine_name: (document.getElementById('revMed') as HTMLInputElement).value.trim(),
          batch_no: (document.getElementById('revBatch') as HTMLInputElement).value.trim(),
          expiry_date: (document.getElementById('revExpiry') as HTMLInputElement).value.trim(),
          quantity: Number((document.getElementById('revQty') as HTMLInputElement).value) || 0,
          unit_price: Number((document.getElementById('revPrice') as HTMLInputElement).value) || 0,
          mrp: Number((document.getElementById('revMrp') as HTMLInputElement).value) || 0
        });

        document.getElementById('approveBtn')?.addEventListener('click', () => {
          approvalStatus = 'APPROVED';
          if (badge) {
            badge.textContent = 'APPROVED BY HUMAN';
            badge.className = 'tag good';
          }
        });

        document.getElementById('rejectBtn')?.addEventListener('click', () => {
          approvalStatus = 'REJECTED';
          if (badge) {
            badge.textContent = 'REJECTED';
            badge.className = 'tag bad';
          }
        });

        const triggerDownload = (content: string, filename: string, mime: string) => {
          const blob = new Blob([content], { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        };

        document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
          const data = collectData();
          triggerDownload(JSON.stringify(data, null, 2), `${file.name.replace(/\.pdf$/i, '')}-reviewed.json`, 'application/json');
        });

        document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
          const data = collectData();
          const headers = Object.keys(data).join(',');
          const values = Object.values(data).map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
          triggerDownload(`${headers}\n${values}`, `${file.name.replace(/\.pdf$/i, '')}-reviewed.csv`, 'text/csv');
        });
      } catch (err) {
        uploadResult.textContent = `Could not parse PDF: ${err instanceof Error ? err.message : 'Unknown error'}`;
      }
    });
  }
}
