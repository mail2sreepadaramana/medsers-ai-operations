# Medsers AI Operations - Purchase Invoice Intelligence

An AI-assisted, human-in-the-loop workflow prototype for retail pharmacy purchase invoice processing. Built to demonstrate practical **AI transformation**: mapping manual operations, extracting untrusted document data with OCR, enforcing deterministic validation rules, and requiring human approval before any downstream action.

> **Demo Boundary:** This is a local portfolio prototype using synthetic sample data and client-side OCR (PDF.js + Tesseract.js). It does not connect to live pharmacy databases, call paid LLM APIs, update live stock, or process payments.

## 1. Business Problem
In retail pharmacies like **Medsers Pharmacy**, distributor purchase invoices arrive as digital PDFs or scanned images. Manual processing introduces high staff time, OCR/data-entry errors, duplicate batch entries, expired stock receipts, and unit-price vs. MRP discrepancies.

## 2. Control Principle
**AI extracts. Deterministic rules validate. Humans approve.**
- Never guess missing fields: missing invoice numbers, batch numbers, expiry dates, or quantities are left blank and flagged as Needs Review.
- No autonomous stock/payment actions: exported JSON/CSV requires explicit human verification (APPROVED / REJECTED).

## 3. Workflow & Architecture
1. Digital or Scanned PDF Upload (max 10 MB)
2. PDF.js Text Layer Extraction with Tesseract.js Local OCR Fallback (includes OCR confidence)
3. Generic Invoice Parser (src/invoiceParser.ts) - flags missing fields and low confidence (less than 75%)
4. Deterministic Validation Engine (src/validate.ts) - catalogue, active status, batch, UTC-safe expiry, quantity, and MRP checks
5. Human-in-the-Loop Review UI (src/main.ts) - inline field editing with Approve / Reject controls
6. Structured JSON & CSV Export

## 4. Verified Test & Build Evidence
- **Unit Tests (npm test):** 6/6 passed (src/validate.test.ts: 3/3, src/invoiceParser.test.ts: 3/3)
- **Production Build (npm run build):** 0 errors (TypeScript + Vite built in 2.00s)

## 5. Run Locally
Run: npm install, npm test, npm run build, npm run dev
