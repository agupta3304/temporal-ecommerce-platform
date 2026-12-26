# Code review — original upload

## Verdict

The uploaded source was a useful learning/demo project, but it was not at an industry-ready or production-safe level. The most important concerns were security boundaries, payment integrity, trusting client-side order data, entity exposure, inconsistent persistence types and incomplete testing.

## Critical findings in the original project

| Severity | Finding | Risk |
|---|---|---|
| Critical | Razorpay confirmation endpoint marked an order `PAID` without verifying a signature in that path | Forged payment confirmations |
| Critical | Order endpoint trusted client-supplied amount, user ID, product name and price | Price tampering and order ownership spoofing |
| Critical | Database, JWT and Razorpay secrets were committed in `application.properties` | Credential compromise |
| High | Legacy user login compared submitted password directly to stored password | Plain-text password storage/verification |
| High | User endpoints returned JPA `Users` entities and listed all users | Personal data exposure |
| High | UserDetails returned no authorities | Role-based authorization was ineffective |
| High | All authenticated users could access broad order endpoints | Insecure direct object references / cross-customer access |
| High | `PaymentController` and `PaymentController1` duplicated payment behavior | Conflicting security and business logic |
| High | `double`/integer used for currency | Rounding and precision errors |
| Medium | No reliable transaction boundary for order plus order lines | Partially persisted orders |
| Medium | `Optional.get()` used for missing records | Uncontrolled runtime errors |
| Medium | CORS was restricted to the backend's own origin and omitted methods | Browser integration failures |
| Medium | The test suite was very small and contained an assertion that contradicted its fixture | False test failures / low confidence |
| Medium | The uploaded source did not contain the Spring Boot main application class, although stale compiled output did | Clean source build could not be reproduced |

## Changes made in the revised source

- Added the missing `OnlineShoppingApiApplication` entry point.
- Consolidated authentication and removed the legacy plain-text login service path.
- BCrypt hashing for newly registered users.
- JWT authentication, CUSTOMER/ADMIN authorities and method-level security.
- Restricted profile retrieval to `/api/users/me`.
- Removed the duplicate `PaymentController1` and the test-signature endpoint.
- Restricted catalog mutations to ADMIN.
- Restricted order reads to the owning customer or ADMIN.
- Changed order creation to accept only item IDs and quantities.
- Server-side price calculation from persisted catalog prices.
- `BigDecimal` for product, order, order-line and payment amounts.
- Razorpay signature verification plus gateway fetch to validate captured status, order ID, currency and amount.
- Transactional database persistence for order lines and payment finalization; payment finalization uses a pessimistic lock to protect against duplicate concurrent callbacks.
- Response DTOs for authentication, orders and payments.
- Consistent exception responses and validation.
- Environment-based secrets and database configuration.
- Repository naming cleanup, H2 test configuration and additional unit tests.

## Verification status

- ZIP contents and source files inspected.
- POM XML parses successfully.
- Local source/package references and obsolete class references checked.
- No old embedded database credentials or Razorpay credentials remain in the revised source.
- Maven tests were **not executed**: the Maven Wrapper could not download Maven from Maven Central in this environment because network access to that host failed.

## Remaining gaps before a production launch

This revision is a hardened application baseline, not a complete enterprise e-commerce platform. It still needs a complete versioned migration strategy, inventory and stock concurrency, webhook processing/reconciliation, refund and cancellation flows, rate limiting, audit logging, pagination, CI/dependency scanning, operational monitoring, and end-to-end tests with Razorpay test credentials.

The frontend must also be updated to the new request DTOs documented in `README.md`.
