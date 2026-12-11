# Database design

Local MySQL and hosted TiDB store application records. The following is a conceptual model, not an executable schema or migration.

| Domain | Models |
| --- | --- |
| Identity | User, Worker, OAuthAccount, RefreshToken |
| Registration | PendingRegistration, PasswordResetOtp |
| Catalog | Service, WorkerServiceOffering |
| Orders | Booking, BookingCharge |
| Feedback | Review, Notification, ProfileImage |
| Payment | Payment, PaymentAttempt, GatewayOrder, GatewayWebhookEvent |

A worker offers services; a booking associates a customer and worker. Charges belong to bookings. Payment records are associated with bookings and attempts preserve retry history. Gateway records are separate from simulated payment records.

Booking statuses: PENDING, ACCEPTED, IN_PROGRESS, COMPLETED, REJECTED, CANCELLED. Billing statuses: DRAFT, PENDING_APPROVAL, APPROVED, REJECTED. Worker approval: PENDING, APPROVED, SUSPENDED.

Booking locks and indexes support scheduling and payment safeguards. Verify actual schema, constraints and concurrent behavior on both database engines before a production release. Back up data before schema changes; Hibernate schema updates are not a substitute for a reviewed migration strategy.
