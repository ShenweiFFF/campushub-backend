# Security scan results

Run from the repo root on 2026-11-30, after `npm audit fix` (no `--force`).

## npm audit

`npm audit --audit-level=high` exited 0.

```
info: 0
low: 0
moderate: 18
high: 0
critical: 0
total: 18
```

The 18 moderate findings are `glob` and `minimatch`, pulled in by Jest (`@jest/core`, `jest-runtime`, `babel-jest`, `test-exclude`). The suggested fix is `npm audit fix --force`, which would install `jest@30.4.2`. I left Jest on the current 30.x line. Nothing in `dependencies` (express, mongoose) is in the high or critical set. The earlier highs were body-parser GHSA-27r3-jxmh-p828 and the mongoose 9.0.0–9.11.3 range; the lockfile now has body-parser 2.4.0 and mongoose 9.13.1.

`.github/workflows/ci.yml` runs the same `npm audit --audit-level=high` on push and pull request.

## ESLint (`eslint-plugin-security` recommended)

`npm run lint` (`tsc --noEmit`, then ESLint on `src`) exited 0.

```
src/middleware/sanitize.ts
  24:14  warning  Generic Object Injection Sink        security/detect-object-injection
  27:20  warning  Function Call Object Injection Sink  security/detect-object-injection

src/services/reservation.service.ts
  17:3   warning  Unsafe Regular Expression  security/detect-unsafe-regex

3 problems (0 errors, 3 warnings)
```

The two sanitize warnings are the walker that drops `$` and `.` keys. The regex warning is the ISO-8601 check; the fractional seconds are limited to 1–9 digits. No high-severity source finding.
