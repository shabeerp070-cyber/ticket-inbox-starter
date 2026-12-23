# Ticket Inbox — Next.js task

**Time:** about 2 hours. Stop when the time is up; good work on most parts beats rushed work on all of them.

You're taking over a prototype of a support-ticket inbox (Next.js 16). It talks to an external API that we host for you. It works on the happy path, but it has bugs and no real login. Fix it and finish it. In the follow-up interview you'll change your code live and explain it.

## Setup

You'll get the **API URL** and its **docs** at `<API URL>/docs`. Read "Rules you must design for" at the top of the docs. You can try any endpoint there.

```bash
cp .env.example .env.local   # put the API URL in API_URL and NEXT_PUBLIC_API_URL
npm install
npm run dev                  # http://localhost:3000
```

- Test users (password `password123`): `agent@acme.test` (agent, platform), `viewer@acme.test` (read-only, billing), `agent2@acme.test` (agent, billing).
- We review with the prototype's temporary token switched off, so your app must work with real logins only.

## Part A — Fix the bugs (25 min)

Fix each one and write in `WHY.md` **what caused it**.

1. "Compact view" + reload puts an error in the console.
2. Typing fast in Quick search sometimes shows results for an older query.
3. A status change reverts after reload.
4. `viewer@acme.test` sees platform tickets in Quick search (visible once login works).
5. Security flagged the prototype's API token handling, and the sidebar badge always shows "–".

🎥 **See them happen:** [`part-a-bugs-candidate.mp4`](./part-a-bugs-candidate.mp4) (about 4 min) reproduces each bug in the running starter. It shows the steps and symptoms only; finding the cause is up to you.

## Part B — Authentication (60 min)

Login must work for server rendering, Server Actions and client-side fetches.

1. `/login` logs the user in and shows an error for wrong credentials.
2. Browser JavaScript can never read the tokens.
3. Every other page needs login. After logging in, return to the page the user asked for.
4. Server code and client code (Quick search, the 15-second sidebar badge) call the API as the user. Expired access tokens refresh silently, and requests that expire at the same moment must not log the user out.
5. The sidebar shows the user's name and a logout button.
6. Viewers can't change status: hide the control, and handle a forced request cleanly.

## Part C — Features (30 min)

1. `/tickets` filters and search live in the URL (`?status=open&q=login`): shareable, back button works, search waits for typing to stop. No browser-side data fetching for this.
2. `/tickets/[id]`: loading state, error state with a working retry, 404 for unknown or other teams' tickets. Related tickets (3 s) must not hold up the rest of the page.

## Rules

- No `useEffect` for data you could fetch on the server.
- Keep `'use client'` to the smallest components that need it.
- Commit as you go.

## What to send

A Git repo with `WHY.md` filled in, plus a short note on anything unfinished.
