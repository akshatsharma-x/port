# Leftovers — after the owner's content (2026-11-26)

What's still open after the projects, credentials, photo and Merck role went on the site (DESIGN.md v2.8, `content/portfolio-additions.md`). First the facts only Akshat can supply, then the checks a session didn't finish.

## Facts to send (they replace a `TODO(akshat)` in `content/data.ts`)

- [x] **ResearchX vs Cognivault AI.** Resolved: kept ResearchX (worked on from another account) and removed Cognivault AI. ResearchX's year and role line are still pending with the other projects.
- [ ] **Each project's year and role** (solo or team). All are shown as pending. MyHUB, BBC News Retrieval and Vistara were first committed on 2026-11-25, which looks like the upload date. When was the TVS Credit hackathon?
- [ ] **Live links** for QuizMUJ (Render), if that app is up. (CV-Scan's Streamlit link is added.)
- [x] **Merck Group:** location (`Bangalore, India`), role, and initial highlight are in.
- [x] **CURRENTLY → building** updated from United Airlines' Cartographer (ended Nov 2026) to Merck R&D Healthcare automations. (`reading` is still `(to add)`.)
- [ ] **Credentials:**
  - the issue days (only months are shown; 3 have no date);
  - the IDs the certificates print (9 read "Not listed");
  - the skills LinkedIn folds into "+1 skill";
  - each issuer's own verify link, behind LinkedIn's **Show credential**, so a card can earn VERIFIED (LinkedIn's page needs a sign-in, so every card reads ON FILE);
  - confirm the drafted domain, level (all foundational) and "proves" lines.
- [ ] **Confirm the drafted copy:** each project's problem, approach and outcome are written from its README, and the tagline and bios now name Merck Group.
- [ ] `me.jpeg` (the original photo) is untracked in the repo root and wasn't committed. The site uses `public/media/profile/photo.jpg`, a head-and-shoulders crop with no EXIF. Delete it or keep it outside the repo.

## Checks to finish (engineering)

- [x] **Visual baselines.** Updated snapshots (`npx playwright test --update-snapshots`) and verified `npx playwright test` passes 72/72 against `:3200` (with `/work/researchx` replacing `/work/cognivault-ai`). Commit the updated snapshots in `e2e/__screenshots__/`.
- [x] **Boot gate, reduced motion:** Re-measured on `:3200` with `RETROGRADE_DEV_ROUTES=1`: `boot-gate.mjs` passed **37/37** (including `crossfadeMs: 336` ≤ 420 ms).
- [ ] **LCP on home:** 1,832–1,934 ms locally (mobile, devtools throttling) against the 1.8 s budget. Vercel serves Brotli (~42 KB), so measure on the deployed site (PageSpeed Insights or Speed Insights) and record it in DESIGN.md §8.3's LCP row.
- [x] **The audit's touch targets:** Re-ran `node scripts/audit-gate.mjs --only=layout` on `:3200`: `0 of 161` touch targets under 44 px at `390×844` and `320×568` (coarse pointer), 0 overflow across `320–2560 px`, no vh/dvh, and no hover-only affordances.
- [x] **A full gate pass after the last CSS fixes** (`RETROGRADE_DEV_ROUTES=1` on `:3200`): boot 37/37, credentials 33/33, hero 40/40, log 33/33, scroll 64/64, shell 43/43, stage 13/13, archive 52/54, audit 53/56, capabilities 45/46, connect 52/53, work 55/57. Plus `npm run check` (416/416), `npm run size`, and Playwright visual matrix (72/72).
- [ ] **CI:** the `budgets` job's Lighthouse step was already failing before this work (CRITIQUE.md #46). `npm run size` passes (`HTML · /` is 66.14 kB gz of 70 kB).

## Deploying on Vercel

Import the repository (vercel.json pins `npm ci` and `npm run build`). For the contact form, set the env vars from `.env.example`: `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and optionally `CONTACT_TO` and `CONTACT_FROM`. Without them the form fails closed and offers mailto. Set `NEXT_PUBLIC_SITE_URL` once there's a domain. Enable Web Analytics and Speed Insights, then walk `docs/LAUNCH.md`. README.md § Deploying has the details.
