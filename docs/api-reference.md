# API reference

Route inventory extracted from the available backend source archive. This is not a complete OpenAPI contract; check current controller DTOs, security rules and service ownership checks for request bodies and permissions. Protected requests require an authenticated session. Payment routes are test-only.

## Admin

| Method | Path |
| --- | --- |
| PUT | `/api/admin/workers/{id}/approval` |
| GET | `/api/admin/overview` |
## Auth

| Method | Path |
| --- | --- |
| POST | `/api/auth/login` |
| POST | `/api/auth/refresh` |
| POST | `/api/auth/logout` |
| POST | `/api/auth/register/send-otp` |
| POST | `/api/auth/register/verify-otp` |
| POST | `/api/auth/forgot-password` |
| POST | `/api/auth/verify-reset-otp` |
| POST | `/api/auth/reset-password` |
| POST | `/api/auth/oauth/exchange` |
| POST | `/api/auth/oauth/register` |
## Booking

| Method | Path |
| --- | --- |
| POST | `/api/bookings` |
| GET | `/api/bookings` |
| GET | `/api/bookings/my` |
| GET | `/api/bookings/my/customer` |
| GET | `/api/bookings/{id}` |
| PUT | `/api/bookings/{id}/accept` |
| PUT | `/api/bookings/{id}/reject` |
| PUT | `/api/bookings/{id}/start` |
| PUT | `/api/bookings/{id}/complete` |
| PUT | `/api/bookings/{id}/reschedule` |
| PUT | `/api/bookings/{id}/cancel` |
| GET | `/api/bookings/{id}/bill` |
| POST | `/api/bookings/{id}/charges` |
| PUT | `/api/bookings/{id}/charges/{chargeId}` |
| DELETE | `/api/bookings/{id}/charges/{chargeId}` |
| POST | `/api/bookings/{id}/bill/submit` |
| PUT | `/api/bookings/{id}/bill/approve` |
| PUT | `/api/bookings/{id}/bill/reject` |
## GatewayOrder

| Method | Path |
| --- | --- |
| GET | `/api/gateway-orders/booking/{bookingId}/status` |
| GET | `/api/gateway-orders/booking/{bookingId}` |
| GET | `/api/gateway-orders/reference/{reference}` |
## Image

| Method | Path |
| --- | --- |
| POST | `/api/images` |
| POST | `/api/images/upload/customer/me` |
| DELETE | `/api/images/customer/me` |
| DELETE | `/api/images/worker/{workerId}` |
| GET | `/api/images/{filename}` |
## Notification

| Method | Path |
| --- | --- |
| GET | `/api/notifications` |
| GET | `/api/notifications/unread-count` |
| PATCH | `/api/notifications/{id}/read` |
| PATCH | `/api/notifications/read-all` |
## Payment

| Method | Path |
| --- | --- |
| GET | `/api/payments` |
| GET | `/api/payments/{id}` |
| GET | `/api/payments/{id}/attempts` |
| GET | `/api/payments/{id}/gateway` |
| POST | `/api/payments/{id}` |
## PaymentReconciliation

| Method | Path |
| --- | --- |
| GET | `/api/payment-reconciliation/booking/{bookingId}` |
## Review

| Method | Path |
| --- | --- |
| POST | `/api/reviews` |
| GET | `/api/reviews/worker/{workerId}` |
| GET | `/api/reviews/worker/{workerId}/rating` |
| GET | `/api/reviews/worker/{workerId}/count` |
## SandboxOrder

| Method | Path |
| --- | --- |
| POST | `/api/sandbox-orders/booking/{bookingId}` |
| POST | `/api/sandbox-orders/reference/{reference}/action` |
## Service

| Method | Path |
| --- | --- |
| POST | `/api/services` |
| GET | `/api/services` |
| GET | `/api/services/{id}` |
| PUT | `/api/services/{id}` |
| DELETE | `/api/services/{id}` |
## User

| Method | Path |
| --- | --- |
| GET | `/api/users/me` |
| PUT | `/api/users/me` |
| POST | `/api/users` |
| GET | `/api/users` |
| GET | `/api/users/{id}` |
| PUT | `/api/users/{id}` |
| DELETE | `/api/users/{id}` |
## Worker

| Method | Path |
| --- | --- |
| POST | `/api/workers` |
| GET | `/api/workers` |
| GET | `/api/workers/me` |
| PUT | `/api/workers/me/profile` |
| PATCH | `/api/workers/me/availability` |
| GET | `/api/workers/{id}` |
| PUT | `/api/workers/{id}` |
| DELETE | `/api/workers/{id}` |
| GET | `/api/workers/me/offerings` |
| POST | `/api/workers/me/offerings` |
| PUT | `/api/workers/me/offerings/{serviceId}` |
| DELETE | `/api/workers/me/offerings/{serviceId}` |
| GET | `/api/workers/me/services` |
| POST | `/api/workers/me/services/{serviceId}` |
| DELETE | `/api/workers/me/services/{serviceId}` |
| PUT | `/api/workers/{workerId}/services` |
| GET | `/api/workers/search` |
| GET | `/api/workers/filter/location` |
| GET | `/api/workers/filter/experience` |
| GET | `/api/workers/filter/availability` |
