# Crystal People (Lite)

A small internal tool for running **monthly performance check-ins** for a team of up to 20 people. Managers score each person and write feedback; employees see their own history as a clean timeline. AI helps managers write specific feedback faster and helps employees understand their progress.

**Stack:** React (Vite) · Supabase (Postgres) · Groq API (Llama 3.3 70B, free tier) · Vercel (hosting + serverless function)

## Features

**For managers**
- Team list showing who has been reviewed this month and who hasn't
- Score each person from 1 to 5 on Output Quality, Attendance and Teamwork
- Written comment per review, with edit and re-save in the same month
- **Draft feedback with AI:** generates a comment from the scores, optional rough notes and the person's recent reviews. The manager edits it before saving.

**For employees**
- Timeline of monthly reviews, newest first, with the three scores and the manager's comment
- Month-over-month change in average score
- **Explain my progress:** a short AI summary of the trend, strongest area and one focus for next month

## How it works

```
Browser (React) ──► Supabase Postgres   reviews: read / save
        │
        └────────► /api/ai (Vercel function) ──► Groq   draft + summary
```

- Reviews are stored in one table, `reviews`, with one row per employee per month (`UNIQUE (employee_id, month)`). Saving again in the same month updates the existing row.
- The AI route holds the Groq key on the server and builds the prompts itself. The browser can only ask for two fixed tasks (`draft`, `summary`) and cannot send its own prompt.
- The AI never saves anything. It fills the comment box, and the manager decides what to submit. Reviews written with an AI draft are flagged with `ai_assisted`.
- Login uses hardcoded users in `src/users.js`. There is no auth system.

## Using the app

1. Sign in by choosing your name and entering the password.
2. **Managers:** pick an employee, set the three scores, optionally type rough notes and click *Draft feedback with AI*, edit the comment, then click *Submit review*.
3. **Employees:** your timeline opens automatically. Click *Explain my progress* for the AI summary.

**Demo accounts:** `manager / manager123` · employees `emp1`–`emp20` / `crystal123`

## Project structure

```
api/ai.js            Serverless AI route (prompts + Groq call)
src/App.jsx          Login, manager dashboard, employee dashboard
src/supabase.js      Supabase client and AI helper
src/users.js         Hardcoded users
src/index.css        Styles
supabase/schema.sql  Table, policies and grants
```

## Setup

1. **Supabase:** create a project and run `supabase/schema.sql` in the SQL editor. Copy the project URL and the publishable (anon) key.
2. **Groq:** create a free API key at console.groq.com.
3. Copy `.env.example` to `.env` and fill in the three values.
4. Install and run:
   ```
   npm install
   npm run dev
   ```
   `npm run dev` runs the interface. The AI route runs on Vercel, so to test AI features locally use `npx vercel dev`, or test on a deployed copy.

## Deploying

Push the repo to GitHub, import it in Vercel, and add these environment variables before deploying:

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key |
| `GROQ_API_KEY` | Groq key, used only by `/api/ai` |

## Limitations

This is a prototype. Login is checked in the browser and the database policies are open, so anyone with the public key could read reviews. Before real use, add Supabase Auth and row-level security so employees can read only their own rows and only managers can write.

## Roadmap

- Supabase Auth with per-user row-level security
- Manager insights: who is trending down, and flags when a score and comment disagree
- Trend charts, edit history, and reminders for unreviewed employees
