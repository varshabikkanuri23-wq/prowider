# Prowider lead distribution
Next.js, PostgreSQL, Prisma.

## Local setup
1. Create a PostgreSQL database (for example on Neon).
2. `cp .env.example .env` and fill in the values.
3. `npm install && npm run setup && npm run dev`

## Deploy (Vercel)
Push to GitHub, import in Vercel, add the three variables, deploy. Run `npm run setup` once locally against the same database.

## API
- POST /api/leads: {name, mobile, city, serviceId, description}. 201, 400, 409.
- GET /api/dashboard?q=&service=&page=
- POST /api/subscribe (header x-admin-key): {providerId}
- POST /api/webhook/payment-success (header x-signature = HMAC-SHA256 hex of raw body): {eventId, paymentId, status: success|failed}
- POST /api/test (header x-admin-key): used by /test-tools

## Database design
Service holds its mandatory providers, pool and rotation position. Lead is unique on (mobile, serviceId). Assignment is unique on (leadId, providerId). Each assignment has one Notification. Payment and WebhookEvent keep payment history.

## Distribution and concurrency
The lead is saved first. Allocation runs in one transaction under a PostgreSQL advisory lock, assigning all three providers or none (PENDING with a reason). Rotation is round robin and stored in the database. Quotas count per UTC month.
Provider 1 is mandatory for Service 1 and 3, so after 10 such leads new ones stay pending. This is expected.

## Webhook security
Signature checked with a timing-safe comparison. eventId is the primary key, written in the same transaction as the quota reset, and only a PENDING payment can change.

## Limits
Email is simulated. The dashboard polls every 3 seconds. The dashboard is public, as the assignment asks for a common testing view.
