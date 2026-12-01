# CampusHub security audit (Lab 10)

I scanned the reservation API for the issues the lab calls out: NoSQL operators in request data, a student canceling or confirming someone else's booking, and handlers that trust fields from the body. `npm audit` also flagged two high issues in dependencies. Those are fixed. What is left is moderate and only in Jest.

## What was wrong

`npm audit` started with 2 high findings and 0 critical:

- `body-parser` 2.0.0–2.3.0 (GHSA-27r3-jxmh-p828), a request-size DoS. Express 5 pulls this in.
- `mongoose` 9.0.0–9.11.3, the `sanitizeFilter` / discriminator / prototype-pollution advisories. `npm audit fix` moved the lockfile to body-parser 2.4.0 and mongoose 9.13.1. I did not run `npm audit fix --force`. That command wants to downgrade Jest to 30.4.2, and the remaining 18 findings are moderate `glob` / `minimatch` issues inside Jest, which never runs in production.

On the code side:

1. Create, list, cancel, and confirm took `userId` from the JSON body or the URL. Anyone who knew a reservation id could cancel it. That is the IDOR / broken access control case.
2. Mongoose queries used strings from the client (`resourceId`, reservation id, `userId`). A body like `{ "$where": "..." }` would have been parsed by `express.json` and left on the object. The service only reads known fields, so it was not a working injection, but the operator keys were still sitting on `req.body`.
3. `POST /api/v1/session` mints a token for whatever student id you send. There is no password list in this app, so that route is not a login. The check that matters is that cancel, confirm, list, and create use the signed subject, not an unsigned owner field.
4. `eslint-plugin-security` warns on the sanitizer (it walks unknown keys on purpose) and on the ISO date regex in `reservation.service.ts`. Both are warnings, not errors. The fractional-second part is capped at 9 digits.

## What I changed

- `src/middleware/sanitize.ts` deletes object keys that start with `$` or contain `.` from `body`, `query`, and `params`. It runs after `express.json({ limit: "100kb" })`.
- `src/middleware/auth.ts` signs an HS256 token with `node:crypto` (`JWT_SECRET`, at least 16 characters, 8 hour expiry). `requireReservationOwner` loads the reservation and returns 403 when `doc.userId` is not the token subject. Missing or bad tokens are 401. A bad id is still 400 and a missing reservation is still 404, because the owner check happens after that lookup in the service.
- Creating a reservation with a body `userId` that does not match the token is 403. Listing `/reservations/user/:userId` for another student is 403. Health and the resource list stay public.
- The client asks `POST /api/v1/session` once and sends `Authorization: Bearer` on create, list, and cancel.
- CI runs `npm audit --audit-level=high` after lint, so a new high advisory fails the workflow. ESLint uses `eslint-plugin-security` recommended rules. TypeScript 7 has no compiler API, so the lint script loads ESLint with `scripts/eslint-typescript.cjs`, which points those requires at `@typescript/typescript6`. `tsc` itself is still TypeScript 7.

Jest (18 tests) and Playwright (6 tests, chromium / firefox / webkit) both passed after the routes started requiring a token.
