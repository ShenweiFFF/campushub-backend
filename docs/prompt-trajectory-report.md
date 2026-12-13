# Prompt Trajectory Report

This is the audit of how the CampusHub context files changed, and of two places where the first agent pass was wrong. I corrected those by tightening the prompt and the rules. I did not retype the queries by hand.

## Context rules evolution

The first context file landed in `f0b8f39` as `AGENTS.md`. It was only about the backend. It locked the stack to TypeScript, Express, and Mongoose, banned `any`, and split the code into routes, controllers, services, and models. Two lines in that draft caused later loops. It called the product multi-tenant, which this repository has never been. It also told every async function to use `try/catch`. Controllers then swallowed errors instead of throwing, and Express 5 never reached `errorHandler`.

`8057649` is the version that still matches the tree. `.cursorrules` is the short copy Cursor actually reads. `AGENTS.md` is the same rules in longer form. `.cursorignore` keeps the agent out of `node_modules`, `dist`, coverage, and lockfiles. The additions that stopped the repeat failures:

- Controllers throw `AppError`. No per-handler `try/catch`. The middleware file owns the HTTP JSON.
- Services must not see `Request` or `Response`. Shared resource and reservation types live in `src/types/contracts.ts`, and the client imports that file instead of pasting a second interface.
- The React page does not call `fetch` from JSX. Reservation state stays in `client/src/hooks/useReservations.ts`. A 409 must show the sentence "This resource is already reserved for the selected time window".
- No new npm package unless the lab asks. Client HTTP stays on `fetch`.
- Commit subjects stay imperative and under ten words, and `.env` stays untracked.

## Steering efficiency

### Reservation conflict logic (Lab 4)

The first pass was half right. `GET /api/v1/resources` filtered on `type` and then stuffed `req.query.isAvailable` into the Mongoose filter as a string. Stored values are booleans, so `isAvailable=true` matched nothing. The overlap check was also the wrong shape: anything other than `CANCELLED` blocked the slot, and nothing in the API could set `CANCELLED` or `CONFIRMED`. A booking stayed `PENDING` forever. Using `$lte` / `$gte` would also have rejected a booking that starts at the exact minute another one ends.

I did not patch the filter myself. The follow-up named the layer and the predicate. The controller may only accept the query literals `true` and `false`, convert them, and pass a boolean into `listResources`. The service query for a new booking is the same `resourceId`, status in `PENDING` or `CONFIRMED`, `startTime` strictly before the new end, and `endTime` strictly after the new start. A hit is 409 `DOUBLE_BOOKING`. Cancel and confirm are service methods. The notes from that pass are in `docs/lab4-steering-log.md`. Later tests cover the partial overlap, the back-to-back case, and a cancel that frees the slot.

### Playwright journeys (Lab 9)

The first e2e sketch fought the unit tests. Importing `src/app.ts` also called `listen`, so Jest and Playwright stepped on the same port. The prompt that fixed it was a constraint, not a rewrite: start the server only when `require.main === module`. The browser tests talk to `http://127.0.0.1:5173`, and the API they hit is the one `scripts/e2e-api.cjs` boots on port 3000. I also had to repeat the 409 sentence from `.cursorrules`, because the generated assertion used a different conflict message and the test failed while the product was fine.

`npm test` stays Jest. On the audit run it was 19 tests, all passing, with statement coverage at 99.35% and branch coverage at 98.73%. `npm run e2e` is the Playwright suite (a successful booking and a double-book). Those are split so GitHub Actions can run Jest without installing browsers. Docker Compose was already checked locally: the page on port 5173 booked a room through nginx to the API on port 5000. The public check is a booking on https://campushub-web-ls4d.onrender.com against https://campushub-api-sxnw.onrender.com/api/v1/health.

## Agentic SDLC reflection

I started the semester by pasting a feature description into the agent and taking whatever files came back. That was enough for a health route. It was not enough for a booking rule. The first `AGENTS.md` made the next mistake more likely. It told the agent to wrap every async function in `try/catch`, and it described CampusHub as multi-tenant. Controllers caught errors and returned a generic 500, or they called Mongoose directly. I would patch one file, prompt again, and get the same shape of bug in a different handler.

The change that mattered was editing the rules instead of the function. Lab 4 is the clear case. The overlap check belongs in the service. Only `PENDING` and `CONFIRMED` bookings block a slot. A booking that starts when another ends is allowed. I put that in the follow-up prompt and left it in the layer table. I did not retype the query. Lab 6 was the same idea applied to context. A short `.cursorrules` file, plus `.cursorignore` so the agent stops opening `dist` and lockfiles, cut the loops where it tried to repair generated output.

Jest on TypeScript 7 would not compile until the test runner pointed at a compiler that still exposes the JavaScript API. Downgrading TypeScript was the short path. I kept the compiler pin because the package rule only allows packages a lab explicitly required. Deploy was the step I cannot hand off. I still had to open the health URL and reserve a room on the public site before I trusted the commit.

The time goes into deciding which constraint is missing, then running the suite and the live page. If those two disagree with the written rule, the rule or the code has to change before the commit. That is the work now: set the boundary, then audit the result.
