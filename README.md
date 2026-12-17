# ExamHub

Two independent apps:

- `server/` - Express + MongoDB API (plain Node, no build step: `node --watch app.ts`, Node 22.18+) (owns the database, sessions and business rules)
- `client/` - Next.js web app (no database access; talks to the API only)

## Run

    cd server && cp .env.example .env    # MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
    npm i && npm run seed && npm run dev # = node --watch app.ts, API on :4000

    cd client && cp .env.example .env.local
    npm i && npm run dev                 # web on :3000

The client proxies `/api/*` to `API_URL` (see `client/next.config.ts`), so the browser uses one origin and the
`httpOnly` session cookie set by the API just works. In production set `API_URL` for the client build and
serve both behind one domain, or keep the proxy.

`JWT_SECRET` only exists on the server.
