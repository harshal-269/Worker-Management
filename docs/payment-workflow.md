# Payment workflow

The current implementation is a development simulation, not a live payment processor.

1. Booking reaches COMPLETED and bill is approved.
2. Server derives the payable amount and checks ownership and eligibility.
3. Simulated UPI or cash-record workflow tracks the test payment status.
4. Retry history and reconciliation checks help identify conflicts.
5. Invoice and receipt PDFs are marked as test documents.

The gateway foundation includes provider response mapping, signature verification, webhook parsing, state validation and offline event processing. External Razorpay connectivity is disabled; offline tests do not demonstrate provider connectivity, capture or settlement. A sandbox success is not a real payment. Test earnings are not actual income.

Before any real payment release, an eligible authorized merchant must own the integration and independent verification must cover provider connectivity, settlement, reconciliation, security and concurrent database transactions. Keep simulated records separate from real financial records.
