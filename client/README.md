# ExamHub

Bilingual (az/en) online testing platform: Next.js 16, React 19, Tailwind 4, MongoDB.

## Setup

Create `.env.local` with `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, then run `npm i`, `npm run seed`(create script before seed for demo users), `npm run dev`.

Categories are managed at `/admin/categories`; `/leaderboard` counts only the first finished attempt per exam. Light and dark themes follow the system setting and the toggle in the header. Anyone can sign up at `/signup`. Passwords are stored only as bcrypt hashes; run `npm run seed` once to erase old encrypted copies. The product name lives in `src/lib/site.ts`.
