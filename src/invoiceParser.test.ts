import { describe, it, expect } from 'vitest';
import { parseInvoiceText } from './invoiceParser';

describe('parseInvoiceText', () => {
  it('extracts standard labeled invoice fields generically', () => {
    const text = `
      Apex Pharma Distributors
      Bill No: INV-2026-445
      Bill Date: 15/04/2026
      Product: Amoxicillin 500mg
      Batch: AB12345
      Exp: 11/28
      Qty: 12
      Rate: 85.50
      MRP: 120.00
    `;
    const draft = parseInvoiceText(text, 91.2);
    expect(draft.invoiceNumber).toBe('INV-2026-445');
    expect(draft.invoiceDate).toBe('2026-04-15');
    expect(draft.distributorName).toContain('Apex Pharma');
    expect(draft.batchNumber).toBe('AB12345');
    expect(draft.expiryDate).toBe('2028-11-01');
    expect(draft.quantity).toBe(12);
    expect(draft.unitPrice).toBe(85.5);
    expect(draft.mrp).toBe(120);
    expect(draft.ocrConfidence).toBe(91.2);
  });

  it('flags missing fields instead of guessing values', () => {
    const draft = parseInvoiceText('blurry scan text without structured fields', 42);
    expect(draft.invoiceNumber).toBe('');
    expect(draft.batchNumber).toBe('');
    expect(draft.quantity).toBeNull();
    expect(draft.needsReview.some(n => n.includes('Invoice number'))).toBe(true);
    expect(draft.needsReview.some(n => n.includes('Batch number'))).toBe(true);
    expect(draft.needsReview.some(n => n.includes('Low OCR confidence'))).toBe(true);
  });

  it('handles empty OCR output safely', () => {
    const draft = parseInvoiceText('   \n  ');
    expect(draft.invoiceNumber).toBe('');
    expect(draft.unitPrice).toBeNull();
    expect(draft.mrp).toBeNull();
    expect(draft.needsReview.length).toBeGreaterThan(3);
  });
});
