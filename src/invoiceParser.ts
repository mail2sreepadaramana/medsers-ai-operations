export interface ExtractedInvoiceDraft {
  invoiceNumber: string;
  invoiceDate: string;
  distributorName: string;
  distributorCode: string;
  medicineName: string;
  medicineCode: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number | null;
  unitPrice: number | null;
  mrp: number | null;
  ocrConfidence: number | null;
  needsReview: string[];
}

function normalizeDate(raw: string): string {
  const m = raw.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (!m) return '';
  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  const yy = m[3].length === 2 ? '20' + m[3] : m[3];
  const day = Number(dd), month = Number(mm);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${yy}-${mm}-${dd}`;
}

function normalizeExpiry(raw: string): string {
  const m = raw.match(/\b(0?[1-9]|1[0-2])[\/\-](\d{2,4})\b/);
  if (!m) return '';
  const mm = m[1].padStart(2, '0');
  const yy = m[2].length === 2 ? '20' + m[2] : m[2];
  return `${yy}-${mm}-01`;
}

function firstMatch(text: string, patterns: RegExp[]): string {
  for (const r of patterns) {
    const m = text.match(r);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return '';
}

function firstNumber(text: string, patterns: RegExp[]): number | null {
  const s = firstMatch(text, patterns).replace(/,/g, '');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseInvoiceText(text: string, ocrConfidence: number | null = null): ExtractedInvoiceDraft {
  const clean = text.replace(/\r/g, '\n').replace(/[ \t]+/g, ' ');
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);
  const needsReview: string[] = [];

  const invoiceNumber = firstMatch(clean, [
    /(?:bill|inv(?:oice)?)\s*(?:no|number|#)?\s*[:\-\.]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i,
    /\b([A-Z]{2,5}\d{4,})\b/
  ]);
  if (!invoiceNumber) needsReview.push('Invoice number not detected');

  const rawDate = firstMatch(clean, [
    /(?:bill|inv(?:oice)?)\s*date\s*[:\-\.]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\b/
  ]);
  const invoiceDate = normalizeDate(rawDate);
  if (!invoiceDate) needsReview.push('Invoice date not detected or invalid');

  const distributorName = firstMatch(clean, [
    /(?:supplier|distributor|from|seller)\s*[:\-]\s*([^\n]{3,60})/i
  ]) || (lines.find(l => /(medical|pharma|distribut|agency|enterprises|hall|traders|stores)/i.test(l) && !/medsers/i.test(l)) || '');
  if (!distributorName) needsReview.push('Supplier/distributor name not detected');

  const medicineName = firstMatch(clean, [
    /(?:item|product|medicine|description|particulars)\s*[:\-]\s*([A-Za-z0-9][A-Za-z0-9\s\-\.\(\)\/]{2,40})/i
  ]) || '';
  if (!medicineName) needsReview.push('Medicine name requires manual confirmation');

  const batchNumber = firstMatch(clean, [
    /(?:batch|b\.?\s*no|lot)\s*[:\-\.]?\s*([A-Z0-9][A-Z0-9\-]{2,})/i
  ]);
  if (!batchNumber) needsReview.push('Batch number not detected; do not infer');

  const rawExpiry = firstMatch(clean, [
    /(?:exp(?:iry)?|exp\.?\s*dt)\s*[:\-\.]?\s*(\d{1,2}[\/\-]\d{2,4})/i
  ]);
  const expiryDate = normalizeExpiry(rawExpiry);
  if (!expiryDate) needsReview.push('Expiry date not detected or invalid');
  else needsReview.push('Verify expiry day/month against original invoice');

  const quantity = firstNumber(clean, [
    /(?:qty|quantity)\s*[:\-\.]?\s*(\d+(?:\.\d+)?)/i
  ]);
  if (quantity === null || quantity <= 0) needsReview.push('Quantity not detected or invalid');

  const unitPrice = firstNumber(clean, [
    /(?:rate|ptr|unit\s*price|price)\s*[:\-\.]?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i
  ]);
  if (unitPrice === null) needsReview.push('Unit price/rate not detected');

  const mrp = firstNumber(clean, [
    /(?:mrp|m\.r\.p\.?)\s*[:\-\.]?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i
  ]);
  if (mrp === null) needsReview.push('MRP not detected');

  if (ocrConfidence !== null && ocrConfidence < 75) {
    needsReview.push(`Low OCR confidence (${ocrConfidence.toFixed(1)}%); verify all fields manually`);
  }

  return {
    invoiceNumber,
    invoiceDate,
    distributorName,
    distributorCode: distributorName ? 'TEMP-DIST' : '',
    medicineName,
    medicineCode: medicineName ? 'TEMP-MED' : '',
    batchNumber,
    expiryDate,
    quantity,
    unitPrice,
    mrp,
    ocrConfidence,
    needsReview
  };
}
