# OnMe — Product and Engineering Roadmap

**Status: Active development.** This is a graduation project, not a deployed payment service. All features marked *planned* require implementation and validation before they can be advertised as functional.

## Product promise
OnMe lets verified university students publish product wishes and enables individuals or businesses to respond. A separate opportunities feed aggregates approved free events and student benefits. The product is not a donation clearinghouse and must not claim that a pledge equals a completed purchase.

## Target roles and permissions
- **Student:** register, request verification, publish/close wishes when approved, review received support, confirm delivered items.
- **Supporter:** register, explore published requests, pledge support, cancel an unfulfilled pledge.
- **Administrator:** manually review student eligibility and publish opportunities; examine an audit trail.
- **Business:** planned distinct role, including verified business profiles and offer management. It is not implemented yet.

## Core state transitions

```text
Student: unverified -> pending -> verified / rejected
Wish: open -> pledged -> closed (student confirms receipt)
Wish: open -> closed (student withdraws request)
Wish: pledged -> open (supporter cancels pledge)
Pledge: pledged -> received (student confirms physical delivery)
```

### Hard invariants
1. Only approved students can publish.
2. Only supporters can pledge, and only one active pledge exists per wish.
3. A pledge is a promise, **not a financial transaction**.
4. Only the student who owns the wish can confirm receiving it.
5. No address, payment information or identity document may be exposed in the public feed.
6. Admin authorization must be enforced on the server, never solely in the interface.

## Delivery milestones

| Priority | Milestone | Acceptance criteria | Status |
|---|---|---|---|
| P0 | Single-source codebase and automated tests | Clean startup, documented env, reproducible tests | Done |
| P0 | Registration, login, roles, persistent records | Authenticated sessions and admin authorization | Done (beta) |
| P0 | Wish lifecycle | Publish, view, pledge, cancel, confirm receipt, audit | Done (beta) |
| P0 | Student eligibility moderation | Admin approves manual request | Done (no document verification) |
| P1 | True student document verification | Secure encrypted upload; access policies; retention/deletion; manual or approved provider verification | Planned |
| P1 | Business onboarding and moderation | Separate verified businesses, offer management | Planned |
| P1 | Product and delivery lifecycle | Provider-integrated checkout, return/refund, fulfillment receipt | Planned |
| P1 | Account safety | Verified emails, password reset, abuse reports, privacy notice, account deletion/export | Planned |
| P1 | Production storage and hosting | Managed DB, migrations, TLS, backups, monitoring | Planned |
| P2 | Notifications | Opt-in email/in-app notifications with delivery state | Planned |
| P2 | Discovery and accessibility | Pagination, filters, accessible labels, mobile and browser E2E tests | Planned |
| P2 | Analytics | Privacy-preserving engagement metrics | Planned |

## Suggested production architecture (NOT implemented)
- Frontend: React + TypeScript + Vite, responsive PWA; reuse OnMe's orange, cream, charcoal visual identity.
- API: Node.js/TypeScript with validated schemas and a clear service/repository layer (or Spring Boot/Java if the team prefers their existing strengths).
- Database: PostgreSQL with tracked migrations, constraints and transaction boundaries.
- Auth: managed session tokens or a mature authentication provider, MFA for admins.
- Payments: a regulated PSP; do not store raw card numbers, delivery addresses or student documents in ordinary application logs.
- Infrastructure: CI, staging, production secrets, audited migrations, error monitoring, daily backups.

## Testing and release gates
- CI must run Node's automated tests on every pull request.
- Every new state transition needs authorization, negative-path, double-submit and persistence tests.
- Sensitive-data controls and privacy policy must be reviewed before accepting actual identity documents.
- Verify reconciliation, refunds, checkout idempotency and legal obligations before enabling payments.
- No production claim without a repeatable staging deployment and security review.

## Responsibilities
- **Tahir — software engineering:** architecture, backend, integration, tests, deployment and technical documentation.
- **Simla — product and business:** feature prioritization, student interviews, usability feedback, partner discovery and presentation materials.
- Both review requirements, acceptance criteria and release decisions together.

## Next execution order
1. Confirm initial marketplace flow, moderation policy, eligibility requirements, age/privacy scope and partner onboarding constraints.
2. Implement document verification safely, only after an access/retention design has been approved.
3. Add distinct business role and admin moderation.
4. Add staged fulfillment and payment-provider integration with clear real-vs-simulated handling.
5. Migrate to scalable persistence and CI/CD staging, then perform an end-to-end security review.

## Implemented in v0.4 — Business onboarding

- [x] Business application through an existing supporter account.
- [x] Admin approval/rejection of applications.
- [x] Approved partners submit offers and events into a moderation queue.
- [x] Admin review publishes approved opportunities atomically.
- [x] Frontend controls for application, review, submission and published statuses.
- [x] Automated tests for authorization and moderation.

Remaining: documentary verification, rejection appeal/resubmission, email notifications, partner management, event expiry, reporting and secure deployment. These are not completed.


## v0.5 — Persistent notifications (implemented)

- User-specific notifications and per-user read status.
- Student verification decision notifications.
- Support pledge and receipt notifications.
- Business and opportunity moderation notifications.

Still needed before real users: authenticated verified document handling, abuse moderation, data retention policies, payment provider, secure infrastructure and privacy review.

## v0.6 — Student verification and profiles

Implemented: private document upload with size/signature checks; administrator-only download and approval/rejection reason; notification events; own-profile editing and activity; verification publishing gate; automated API tests. Legacy university-name-only requests remain possible for compatibility.

Remaining before real student documents: encryption at rest, malware scanning, authenticity procedures, formal consent and retention/deletion policy, secure backups, HTTPS deployment, stronger abuse controls and a security review. Document handling is a development workflow, not a production verification service.

## v0.7 — Wishlist management

Implemented: additive product fields and migration; private drafts; publish, edit and archive before reservation; filtered own wishlist and public discovery; reservation, cancellation and receipt transitions; scoped notifications; lifecycle and authorization tests. Legacy database status values remain for compatibility, with a derived lifecycle in API responses.

Still planned: provider checkout, shipment tracking, image proxy/moderation, link reputation checks, pagination, and production abuse controls. No payment or delivery confirmation is inferred from a pledge.

## v0.8 — Fulfillment reporting

Implemented: additive fulfillment states and append-only events; supporter purchase, progress, and delivery reports; student receipt confirmation and disputes; admin resolution outcomes and private notes; notifications; authorization and transition tests. Reports are self-declared and do not indicate verified payment or shipment.

Still planned: payment provider, carrier verification, returns/refunds, formal dispute policy, retention controls, and production infrastructure/security review.

## v0.9 — Privacy hardening

Implemented: enrollment document deletion on review, safe replacement cleanup on resubmission, all-session revocation, additional browser security headers, and regression tests. Still required: verified backup erasure policy, encrypted storage, malware scanning, distributed rate limits, account recovery, and external security review.

## v0.10 — Storage and session safeguards

Implemented: fail-closed private enrollment directory check (no symlinks or group/other permissions), expired-session cleanup on login, and a five-session cap per account with automated tests. Remaining production requirements include backup access and retention controls, encryption at rest, malware scanning, distributed abuse protection, account recovery and external security review.

## v0.11 — Account password security

Implemented: authenticated password change with current-secret verification, transactional update, other-session revocation, owner notification, Profile interface, and regression tests. Remaining: email verification, recovery flow, MFA for administrators, distributed abuse limits and production security review.

## v0.12 — Self-service data export

Implemented: authenticated, account-scoped JSON export and Profile download control, with tests for authorization and sensitive-field exclusion. Remaining privacy work: account deletion, documented retention and backup erasure process, consent notices, and legal review before real users.
