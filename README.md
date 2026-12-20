# OnMe — Student Wishlist & Support Platform

A full-stack graduation-project application for the OnMe graduation project: persistent SQLite data, student/supporter/admin accounts, session authentication, verified-student wish publishing, support pledges, opportunities, saved offers, and role-based administration.

## Run

Requires Node.js **22.13+** (built-in `node:sqlite`), no external dependencies.

```bash
npm start
# open http://localhost:4173
```

The SQLite database is stored at `data/onme.sqlite` by default and is excluded from Git.

### Admin account

To approve university students and publish opportunities, configure a local administrator account before the first run:

```bash
ADMIN_EMAIL=admin@your-domain.example ADMIN_PASSWORD='your-unique-secret-14-plus-chars' npm start
```

Do **not** commit credentials. Alternatively load these values from your own environment management. On first startup, the app creates an admin user if the address does not already exist.

### Student onboarding

1. Register a student account; complete the university-name verification request.
2. Sign in as admin, open **Profile**, and approve the pending student.
3. Sign in as the student again and create a wishlist request.
4. Register/sign in as a supporter, open the request and record a support pledge.
5. Return to the student and see the pledge in the account dashboard.

## Architecture

- `server.js`: Node.js HTTP server with first-party REST API, strict same-origin session cookies, static assets.
- `db.js`: SQLite schema, validation, password hashing (`scrypt`), 7-day opaque cookie sessions, authorization, SQL transactions.
- `app.js`: responsive web frontend rendering live API data.
- `styles.css`: OnMe brand styling, desktop/mobile responsive layouts.
- `tests/`: automated API and persistence tests.

## Safety and limitations

**This is an implemented functional beta, not a live production marketplace.**

- **A pledge is not a purchase**. There is no payment integration, order fulfillment or delivery. No payment credential is collected.
- Student verification currently uses an **admin review workflow**; entering a university does not automatically verify eligibility. There is no document-upload storage or automated verification. Administrators must perform external checks before approving accounts.
- Opportunities are created by a trusted admin; none are fictional or seeded by default.
- OnMe cannot guarantee that a pledge will result in a delivered product. Do not describe pledges as completed gifts.
- Before any public deployment: set up HTTPS, account recovery, email verification, brute-force protection, audit logging, privacy/data retention controls, consent notices, rate limiting, security review, automated deploy checks and backups. Use a trusted payment provider if payment processing is introduced.
- Using the application on an open network without HTTPS is not recommended.

## API quick guide

- `POST /api/auth/register` | `POST /api/auth/login` | `POST /api/auth/logout`
- `GET /api/me`
- `POST /api/verification` (student) | `GET /api/admin/verifications` and `PATCH /api/admin/verifications/:id` (admin)
- `GET /api/wishes` | `GET /api/wishes/mine` (student) | `POST /api/wishes` (verified student) | `PATCH /api/wishes/:id` (owner)
- `POST /api/wishes/:id/pledge` (supporter) | `GET /api/pledges` (signed-in)
- `GET /api/opportunities` | `POST /api/opportunities` (admin) | `GET /api/opportunities/saved` | `POST /api/opportunities/:id/save`

## Tests

```bash
npm test
```

## Project governance and roadmap

See [ROADMAP.md](ROADMAP.md) for the product scope, release milestones, role ownership, safety constraints and acceptance criteria. Every feature exposed to real students must pass security and privacy checks.

### Pledge lifecycle (v0.3)

Supporters can cancel an active, unfulfilled pledge; the request becomes open again. Students can mark a pledge as **received** only after an item has actually arrived. These transitions are recorded in the admin audit log. This feature **does not transfer money or arrange delivery**.

- `POST /api/pledges/:id/cancel` — supporter who owns the active pledge
- `POST /api/pledges/:id/received` — student who owns the requested wish
- `GET /api/admin/audit` — admin-only recent lifecycle records

In-memory authentication-attempt limiting is included as an initial abuse-control measure, not a replacement for distributed production rate limits.

## Business partnerships and moderated offers (v0.4)

Supporters can apply to register a business in **Profile → Business partnership**. An admin reviews the application under **Profile → Business applications**. Approved business owners can submit student offers and events, which remain private until an admin explicitly publishes them. Approved submissions become visible on the public opportunities page; rejected submissions are retained for review history. Business status and opportunity submissions are stored in SQLite.

- `POST /api/business/profile`: apply with `business_name` and optional HTTPS `website`.
- `GET /api/admin/businesses`, `PATCH /api/admin/businesses/:userId`: review a business (admin only).
- `GET /api/business/submissions`, `POST /api/business/submissions`: own submissions and new submissions (approved business only for POST).
- `PATCH /api/admin/business-submissions/:id`: publish or reject a submission (admin only).

**Important:** Business approval is a manual moderation decision, not legal or corporate identity verification. Administrators must validate claimed partnerships independently before approval. No business payments, coupon redemption, ticket inventory or partner verification integrations have been implemented.


## What's new in v0.5

- Business application, review, and moderated opportunity publishing (v0.4).
- Persistent, account-scoped in-app notifications for verification decisions, pledge updates, delivery confirmations, business approvals and opportunity decisions.
- Signed-in users can mark notifications as read. New API routes: `GET /api/notifications` and `POST /api/notifications/:id/read`.
- Existing SQLite databases are migrated automatically at application startup with `CREATE TABLE IF NOT EXISTS`.

**Important:** Payment and delivery integrations are not implemented. A pledge does **not** represent a purchase or confirmed delivery. Student verification is still a manual university-name review; do not upload real documents to this version.

## v0.6 — Student verification and profiles

Students can submit a university name and a PDF, JPG, or PNG enrollment document (up to 2 MB) in **Request**. The server checks file signatures and stores documents in `DOCUMENT_DIR` (default `data/verification-documents`), outside the HTTP static allowlist. Files use random names and owner-only filesystem permissions. Only authenticated administrators can download them through `GET /api/admin/verifications/:id/document`; document bytes and paths are absent from public and student API responses. Administrators approve or reject pending requests with a reason, and students receive submission and decision notifications. A rejected student can resubmit. Publishing wishes still requires approval.

Users can edit their own name and bio with `PATCH /api/profile` and see their own activity at `GET /api/activity`. The student profile shows verification status, rejection reason, wishes, and pledges. Existing university-name-only requests remain supported for compatibility; administrators should require and inspect evidence before approving.

**Privacy and operations:** Enrollment documents contain sensitive personal data. Keep `DOCUMENT_DIR` on private storage outside any web server document root, restrict OS access and backups, and use HTTPS before any deployment. This version has no encryption at rest, malware scanner, document authenticity checks, automated expiration/deletion schedule, consent flow, or production-grade distributed rate limiting. Establish a retention period and deletion process before accepting real documents. Do not use real student documents in tests. Do not claim this workflow provides automated identity verification.

## v0.7 — Product requests and wishlist

Verified students can save a draft or publish a product request with name, description, reason, category, quantity, TRY estimate, and optional HTTPS product/image links. Drafts are private. Own unclaimed drafts and published requests can be edited or archived; drafts can be published. A supporter can reserve a published request with a pledge. The student cannot edit it while reserved. The supporter may cancel before receipt, making the request available again. The student marks it fulfilled only after actual receipt. Archive is a soft close and is unavailable after reservation.

Existing `wishes.status` values remain `open`, `pledged`, and `closed` for compatibility. Additive startup migrations add `reason`, `product_url`, `image_url`, `quantity`, `is_draft`, and `archived_at`. API responses include `lifecycle`: pending, active, reserved, fulfilled, or archived. Existing rows default to quantity 1 and active/reserved/fulfilled or archived according to their prior status and pledge record. No existing data is deleted.

- `POST /api/wishes`: create; `status: "draft"` saves privately, otherwise publishes.
- `PATCH /api/wishes/:id`: `action: "edit"` with complete product fields, `"publish"` for a draft, or `"archive"` (`"close"` remains accepted).
- `GET /api/wishes/mine?status=&category=`: own wishlist; `GET /api/wishes?status=&category=&search=`: public published requests; `GET /api/wishes/:id`: detail (private drafts require their student owner).
- Existing pledge and receipt endpoints continue to enforce their roles and lifecycle restrictions.

External product and image URLs are untrusted user input. The server accepts only HTTPS URLs without credentials; the UI does not fetch image URLs automatically. A pledge does not charge money, prove purchase, or arrange delivery.

## v0.8 — Fulfillment reports and disputes

Fulfillment is a private, user-reported workflow linked to a pledge. Existing pledges migrate to `reserved` or `completed` in additive `fulfillment_states` and `fulfillment_events` tables. Reports never prove payment, purchase, shipment, or delivery. The existing wish and pledge status columns remain compatible.

State transitions: `reserved → purchase_reported → delivery_in_progress → delivered → completed` (student confirmation). A supporter may cancel only from `reserved`, returning the wish to open. A student may open a dispute from any active fulfillment state before completion. An administrator can close a dispute as `closed_unresolved` or `cancelled`; cancelled disputes reopen the wish. For backward compatibility, a student can confirm actual receipt directly from `reserved`. Repeated or out-of-order transitions return a conflict and create no duplicate notification. Append-only transition events are kept, including cancellations.

- `POST /api/fulfillments/:id/purchase|progress|delivered|dispute` — role and ownership checked. Progress accepts an optional private `tracking_reference`; dispute requires a reason.
- `GET /api/fulfillments/:id` — participant or admin detail and event history. Tracking references appear only to the supporter and admin; internal resolution notes only to admin.
- `GET /api/admin/disputes` and `POST /api/admin/disputes/:id/resolve` — admin queue and explicit outcome with an internal note.
- Existing `POST /api/pledges/:id/received` remains student-only and `POST /api/pledges/:id/cancel` remains supporter-only with the new state restrictions.

No addresses or direct contact details are collected. Tracking references and dispute text may still be sensitive; production use needs retention rules, moderation, HTTPS, backup controls, and an operational dispute policy.

## v0.9 — Privacy and session controls

After an administrator approves or rejects a student verification request, the enrollment document and its database access record are removed. A resubmission replaces the prior document and removes the old file after the database transaction commits. `POST /api/auth/logout-all` revokes every session for the signed-in account; **Sign out everywhere** is available in Profile. Responses also restrict browser device permissions and cross-origin resource use.

These controls reduce retention and session exposure but do not make the service production ready. File deletion cannot guarantee erasure from backups or storage snapshots. Operators must set backup retention, audit cleanup failures, deploy with HTTPS, protect database and document storage, and define a formal privacy and deletion policy. Existing rate limits are in memory and do not work across multiple server instances.

## v0.10 — Private storage and session bounds

`DOCUMENT_DIR` must be a real directory with owner-only permissions (`0700`). Startup fails if it is a symbolic link or grants group/other access. Each new login removes expired sessions and keeps at most five active sessions for that account; the oldest are revoked. `POST /api/auth/logout-all` remains available to revoke every session immediately.

This is a local-process safeguard, not a full hosting security boundary. The database, backups and parent directories also require private access. Operators must provision `DOCUMENT_DIR` with the correct permissions and monitor cleanup failures. Distributed rate limiting, malware scanning, encryption at rest, account recovery and a deployment security review remain outstanding.

## v0.11 — Password change

Signed-in users can change their password in Profile. `POST /api/auth/password` requires the current password and a different new password of 10–128 characters. The password check and update run in one database transaction; other sessions are revoked and a private security notification is created. The current session stays active. Attempts share the existing in-memory authentication rate limit.

There is still no email verification, forgotten-password recovery, MFA, distributed rate limit, or production identity provider. Administrators should use a unique password and protect their active devices.

## v0.12 — Account data export

A signed-in user can download a JSON copy of their account data from Profile or `GET /api/account/export`. The export includes their profile, verification decision reason, own wishes and pledges, fulfillment status history, notifications, activity, saved opportunity IDs, and their business submissions when applicable. It excludes password hashes, session tokens, enrollment files, tracking references, dispute details, and internal administrator notes. The endpoint uses the current session and returns `Cache-Control: no-store`.

The downloaded file may contain personal information. Store it securely. This feature is not account deletion, full backup deletion, or a legal data portability compliance guarantee; retention and deletion policy work remains open.
