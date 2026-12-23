# Process map

## Current-state hypothesis — validate with staff
Distributor bill arrives -> staff reads bill -> checks medicine and quantities -> enters purchase data -> verifies batch/expiry -> stock is updated.

Potential friction points: repeated data entry, inconsistent medicine naming, missed batch/expiry fields, duplicate invoice entry and delayed reconciliation.

## Future-state controlled workflow
1. Upload invoice to private storage.
2. Extract fields into a draft only.
3. Match distributor and medicine against approved master data.
4. Validate quantity, price, batch and expiry with deterministic rules.
5. Route exceptions to a human reviewer.
6. Require authorised approval before stock mutation.
7. Record who approved, when and what changed.
8. Measure processing time and correction rate.

## Safety boundary
The model must never invent missing batch/expiry/quantity values or directly confirm stock. The current prototype does not connect to production data.
