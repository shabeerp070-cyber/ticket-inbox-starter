# WHY.md

Short answers. Refer to your own files.

## Part A — what caused each bug

1. Compact view console error:
2. Quick search showing older results:
3. Status reverting after reload:
4. Viewer seeing platform tickets:
5. API token / sidebar badge:
   - **Security vulnerability (`NEXT_PUBLIC_API_TOKEN`):** `lib/api.ts` read `process.env.NEXT_PUBLIC_API_TOKEN` and `process.env.NEXT_PUBLIC_API_URL`, and was imported directly by client components (`components/InboxBadge.tsx`, `components/StatusPill.tsx`, `components/StatusSelect.tsx`).
   - **Why `NEXT_PUBLIC_API_TOKEN` is dangerous:** In Next.js, every environment variable prefixed with `NEXT_PUBLIC_` is statically inlined into the client-side JavaScript bundle sent to every browser. Anyone opening DevTools, viewing page sources, or inspecting downloaded JS chunks can extract the token.
   - **How attackers could misuse an exposed token:** An attacker with the token can bypass the frontend UI completely and call the external ticket API directly with the token's full permissions — reading all tickets for that user's team, modifying ticket statuses (if the token belongs to an agent), enumerating data, or triggering rate limits/abuse under that identity.
   - **Why the sidebar badge was stuck on `–`:** `components/InboxBadge.tsx` called the external API directly from the browser (`api('/tickets/inbox-count')`). Because the external API does not enable CORS for browser origins, the request failed and `.catch(() => setOpen(null))` silently reset the badge to `–`.
   - **How the fix protects credentials and fixes the badge:**
     - Removed `NEXT_PUBLIC_API_TOKEN` and `NEXT_PUBLIC_API_URL` from `lib/api.ts` and `.env.example`, replacing them with server-only `API_TOKEN` and `API_URL` plus a runtime guard ensuring `lib/api.ts` cannot run in the browser.
     - Moved shared status constants (`STATUS_OPTIONS`, `statusLabel`) into `lib/statuses.ts` so `StatusPill.tsx` and `StatusSelect.tsx` no longer import `lib/api.ts`.
     - Added a same-origin server Route Handler at `app/api/inbox-count/route.ts` that authenticates server-side (`/me`), fetches `/tickets/inbox-count` with `cache: 'no-store'`, and responds with `Cache-Control: private, no-store` without exposing the token or API URL.
     - Updated `components/InboxBadge.tsx` to poll `/api/inbox-count` every 15 seconds with `AbortController` cleanup and an in-flight guard to prevent duplicate overlapping requests and memory leaks.
   - **Remaining security limitations:**
     - The app still relies on a single shared server-side `API_TOKEN` until per-user authentication (`/login`, `HttpOnly` cookies, and single-use rotating refresh token handling) is implemented.
     - Any previously exposed `NEXT_PUBLIC_API_TOKEN` value (such as the prototype dev token) should be treated as compromised and rotated/revoked on the API provider side.

## Questions

1. Which components use `'use client'`, and why can't each run on the server?
2. Where do refreshed tokens get written to cookies, and why there?
3. Three requests get `token_expired` at the same moment. What does your code do, step by step?
4. What didn't you finish, and what would you do next?
