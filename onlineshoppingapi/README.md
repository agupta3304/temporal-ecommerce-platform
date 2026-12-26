# Online Shopping REST API — Hardened Baseline

This is a security and maintainability hardening pass over the supplied Spring Boot shopping API.
It is a stronger development baseline, not a claim of complete production certification.

## Technology

- Java 17
- Spring Boot 4.0.1
- Spring Web, Spring Data JPA, Bean Validation
- Spring Security with stateless JWT authentication
- MySQL 8+
- Razorpay Java SDK
- JJWT
- Springdoc OpenAPI

## Important changes from the supplied project

- Consolidated authentication around `/api/auth/signup` and `/api/auth/login`.
- BCrypt password hashing for new registrations.
- JWT authentication filter and stateless Spring Security configuration.
- CUSTOMER and ADMIN authorities.
- Public customer registration cannot assign an ADMIN role.
- `/api/users/me` replaces endpoints that exposed every user record.
- Order creation uses the authenticated customer, database product IDs and database prices.
- Client-supplied user IDs, product names, categories and totals are no longer accepted for payment-order creation.
- Monetary fields use `BigDecimal`.
- Razorpay payment confirmation validates the signature and then checks the gateway payment's order ID, captured status, currency and amount.
- Order and payment confirmation operations are transactional.
- Centralized error response handling.
- Repository package and naming cleanup.
- H2 test configuration and expanded unit tests.
- Secrets and database credentials are externalized.

## Configuration

Set these environment variables before running:

| Variable | Purpose |
|---|---|
| `DB_URL` | JDBC URL, e.g. `jdbc:mysql://localhost:3306/onlineshoppingapi` |
| `DB_USERNAME` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `JWT_SECRET_BASE64` | Base64-encoded random secret, at least 32 decoded bytes |
| `JWT_EXPIRATION_MS` | JWT lifetime in milliseconds |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay secret |
| `CORS_ALLOWED_ORIGINS` | Comma-separated trusted frontend origins |
| `SERVER_PORT` | Optional HTTP port |
| `JPA_DDL_AUTO` | Defaults to `validate`; do not use `update` in production |

Generate a JWT secret on Linux/macOS:

```bash
openssl rand -base64 32
```

PowerShell alternative:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Never commit `.env`, production secrets, database passwords, or payment credentials.

## Database upgrade

The supplied database schema predates this hardening pass. Back up the database and review:

`database/migration/upgrade-existing-mysql-schema.sql`

Run the reviewed migration before setting `JPA_DDL_AUTO=validate`. Confirm the `created_at` column exists on `itemorder`; the migration file includes the optional SQL statement if it does not.

Existing users created by the old plain-text password endpoint need a password reset. Do not keep the legacy plain-text login path enabled.

Assign an administrator role only to a trusted account using a controlled database operation, for example:

```sql
UPDATE users SET role = 'ADMIN' WHERE emailid = 'trusted-admin@example.com';
```

Do not expose role changes through public registration or ordinary profile update endpoints.

## Run locally

1. Install JDK 17 and MySQL 8+.
2. Create the `onlineshoppingapi` database.
3. Apply the reviewed database migration.
4. Set the environment variables listed above.
5. Run:

```bash
./mvnw clean test
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

OpenAPI UI is available at `/swagger-ui/index.html` when the application is running.

## API outline

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/signup` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/users/me` | Authenticated |
| GET | `/api/item` | Public |
| GET | `/api/item/{id}` | Public |
| POST | `/api/item` | ADMIN |
| PUT | `/api/item/{id}` | ADMIN |
| DELETE | `/api/item/{id}` | ADMIN |
| GET | `/api/category` | Public |
| GET | `/api/category/{id}` | Public |
| POST/PUT/DELETE | `/api/category...` | ADMIN |
| POST | `/api/payment/createorder` | Authenticated customer |
| POST | `/api/payment/confirmpayment` | Authenticated order owner |
| GET | `/api/orders/mine` | Authenticated customer |
| GET | `/api/orders/{id}` | Owning customer |
| GET | `/api/orders/admin/all` | ADMIN |
| GET | `/api/orderdetails/order/{orderId}` | Owning customer |

### Create payment order request

The client sends only product identifiers and quantities. It must not send a trusted price, total, customer ID or product description.

```json
{
  "items": [
    { "itemId": 101, "quantity": 2 },
    { "itemId": 205, "quantity": 1 }
  ]
}
```

### Confirm payment request

```json
{
  "razorpayOrderId": "order_from_create_order_response",
  "razorpayPaymentId": "payment_id_from_checkout",
  "razorpaySignature": "signature_from_checkout"
}
```

Send the JWT as:

```text
Authorization: Bearer <token>
```

## Remaining production work

Before a real public launch, complete and verify the following:

1. Add Flyway/Liquibase migrations for every schema change and test upgrades against a copy of production data.
2. Add inventory reservation/decrement with concurrency-safe stock handling.
3. Add Razorpay webhooks with webhook-secret verification, replay protection and reconciliation.
4. Add refund, cancellation, failed-payment and abandoned-order workflows.
5. Add pagination, sorting and filtering for catalog and order endpoints.
6. Add rate limiting, login throttling, account lockout policy and audit logging.
7. Add integration tests for authorization boundaries, payment failures, duplicate callbacks and concurrent requests.
8. Add CI pipeline, dependency scanning, container image hardening, centralized logs and production monitoring.
9. Review privacy, retention, backup/restore, TLS, secrets rotation and operational runbooks.
10. Validate the frontend contract against the updated DTOs and endpoint paths.

Do not treat a successful local build as proof that payment processing or production security is fully verified. Use Razorpay test mode and end-to-end test cases before any live credentials are enabled.

## Razorpay webhook

Endpoint: `POST /api/payment/webhook` (no JWT; verified with `X-Razorpay-Signature`).

1. In the Razorpay Dashboard (Test Mode), add a webhook pointing to a public HTTPS URL ending in `/api/payment/webhook`. Razorpay cannot reach `localhost`, so use a tunnel for local testing.
2. Select the `payment.captured` and `order.paid` events and enter a new random secret.
3. Set the same value as `RAZORPAY_WEBHOOK_SECRET`. While it is empty the endpoint returns 503.
4. Enable automatic payment capture, so payments are captured even if the browser closes.

Orders logged as needing manual review (for example, a second payment) must be checked and refunded by hand.
