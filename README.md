# Medsers AI Operations Transformation

A local-first portfolio prototype for Purchase Invoice Intelligence.

## Purpose
Demonstrate a controlled workflow for pharmacy purchase invoices: capture structured invoice data, validate distributor/medicine/batch/expiry/quantity/price fields, route exceptions to human review, and prepare an approval report.

**Status:** deterministic prototype with synthetic data. It does not call an LLM, process uploaded PDFs, connect to live Medsers records, or update stock. No production savings or accuracy claims are made.

## Run
Requires Node.js 20+.

```bash
npm install
npm test
npm run dev
```

## Design principles
- AI extraction (future) and deterministic validation are separate.
- Missing or ambiguous values are never guessed.
- Stock changes require authorised human approval and a secured backend.
- Synthetic data only; no credentials or personal/customer data.

## Existing Medsers staging context
The earlier design included `distributors`, `medicines`, `medicine_batches`, `purchase_invoices`, `purchase_invoice_items`, `purchase_attachments`, and `user_profiles`. The private Supabase Storage bucket `purchase-bills` was specified for PDF/JPEG/PNG files, 20 MB limit. This repository intentionally does not connect to that project or include credentials.

Before integration, re-audit RLS and function permissions. Previously discussed policies allowed authenticated owner/staff broad access to pharmacy tables; staff delete/edit privileges and the `confirm_purchase_invoice()` SECURITY INVOKER function's execute grants need least-privilege review before any stock confirmation is exposed.

## Measurement plan
Collect baseline invoices/month, median handling time, correction rate, staff minutes/invoice, cost/invoice, expiry loss and stock-out frequency. Compare like-for-like pilot measurements. Keep measured outcomes separate from estimates.

## Roadmap
- [x] Synthetic invoice workflow
- [x] Deterministic validation and exception reporting
- [ ] Secure PDF/image upload
- [ ] OCR/LLM extraction adapter
- [ ] Supabase integration with least-privilege RLS
- [ ] Human approval and audit trail
- [ ] Baseline vs pilot KPI report
