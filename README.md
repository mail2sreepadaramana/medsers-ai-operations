# Medsers AI Operations

An Applied AI Transformation case study demonstrating how manual pharmacy distributor invoice workflows can be redesigned into a controlled, human-in-the-loop operating system.

**Live Demo:** https://mail2sreepadaramana.github.io/medsers-ai-operations/

## Core Capabilities

1. **Client-Side PDF & OCR Ingestion:** Processes digital PDFs and scanned bills directly in the browser using PDF.js and Tesseract.js, flagging low-confidence or missing fields rather than guessing.
2. **Interactive Exception Fixing & Re-validation:** Reviewers can edit missing fields (such as a missing batch number in the baseline demo `SYN-2026-001`) directly in the table and run deterministic compliance checks (`validate.ts`) live.
3. **Human-in-the-Loop Governance:** Mandatory human sign-off (Approve / Reject) before any structured JSON or CSV export.
4. **Operational ROI & Unit Economics Calculator:** Interactive model for estimating monthly hours reclaimed, gross labour savings, net benefit, and ROI across varying invoice volumes.
5. **Before vs. After Operating Model Playbook:** Structured comparison showing how intake, compliance, governance, and replication scale from single-store pharmacy ops to multi-site healthcare workflows.

## Local Development

    npm install
    npm run dev

## Production Build

    npx vite build
