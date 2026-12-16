# Payment workflow

LocalWorker contains simulated payment workflows and a Razorpay **Test Mode** integration. These paths are intended for development and verification; they must not be represented as real-money settlement.

## Bill approval prerequisite

1. A booking reaches `COMPLETED`.
2. The worker prepares and submits itemized charges.
3. The customer reviews the bill and approves or rejects it.
4. Payment eligibility and payable amount are validated by the backend before the payment workflow proceeds.

The server is responsible for deriving and validating the amount. The frontend must not be treated as the authority for payment totals or ownership.

## Simulated payment workflows

The application includes development workflows for payment states, attempts, retries, and cash/payment records. These are useful for exercising the application lifecycle and generating test documents.

Simulated UPI or cash records are not proof of a real financial transfer. Test receipts and earnings records must be treated as test data.

## Razorpay Test Mode

The backend contains a Razorpay provider integration, including:

- Provider order creation.
- Checkout payment verification.
- Payment response mapping and validation.
- Webhook signature verification.
- Webhook event processing and persistence.
- Payment state consistency and reconciliation support.

Razorpay credentials are read from server-side environment variables:

| Variable | Purpose |
|---|---|
| `RAZORPAY_KEY_ID` | Test-mode key identifier |
| `RAZORPAY_KEY_SECRET` | Test-mode API secret |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook signature verification secret |

The current backend configuration explicitly identifies the provider mode as `TEST`, requires a test key prefix for configured credentials, and returns `false` for live-mode enablement. Do not use live credentials or assume live transactions are supported by this project.

Webhook endpoint:

```text
POST /api/webhooks/razorpay
```

The endpoint receives provider events and delegates signature verification and event processing to the backend service. Configure the matching webhook URL and event subscriptions in the Razorpay test dashboard. Never expose the webhook secret in frontend code or commit it to source control.

## Before any live-payment release

A future live-payment release requires a separate, deliberate engineering and operational review, including merchant eligibility and account configuration, provider live-mode enablement, secure secret management, webhook verification, idempotency, reconciliation, refunds and disputes, database concurrency testing, monitoring, and end-to-end verification.

Until those requirements are independently completed, describe the integration as **Razorpay Test Mode**, not production payment settlement.
