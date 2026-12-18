# Crystal People (Lite)

Monthly performance check-ins for a 20-person team. React (Vite) + Supabase + Groq (free Llama 3.3 70B), deployed on Vercel.

## Run it
1. **Supabase:** create a free project, run `supabase/schema.sql` in the SQL editor, copy the project URL and anon key.
2. **Groq:** get a free API key at console.groq.com.
3. `cp .env.example .env`, fill in the values, then `npm install && npm run dev`.
   (`/api/ai` is a Vercel function, so use `npx vercel dev` locally to test AI, or just deploy.)
4. **Deploy:** push to GitHub, import into Vercel, add the three env vars from `.env.example`.

**Logins:** `manager / manager123`; employees `emp1`–`emp20` / `crystal123`.

---

# One-page technical document

**Architecture.** Browser (React SPA) → Supabase (Postgres, via supabase-js with the anon key) for reviews. Browser → `/api/ai` (Vercel serverless function) → Groq for AI. The Groq key lives only on the server; prompts are built server-side, so the client can only request two fixed tasks (`draft`, `summary`) and cannot send arbitrary prompts.

**Data model.** One table, `reviews`: one row per employee per month. Columns: `employee_id`, `employee_name`, `month` (first day of month), `output_quality`, `attendance`, `teamwork` (each 1–5 with CHECK constraints), `comment`, `ai_assisted`, `created_at`. `UNIQUE(employee_id, month)` means re-submitting in the same month updates the review (upsert) rather than creating duplicates.

**Roles.**
- *Manager:* team list showing who is still unreviewed this month, 1–5 scoring across three dimensions, comment, submit/update.
- *Employee:* timeline of own reviews with scores, month-over-month change, and manager feedback. Queries are filtered to the logged-in employee.

**AI features (both use the same stored history).**
1. *Draft feedback (manager).* Inputs: this month's scores, optional rough notes, and the employee's last 3 reviews. Output: a 3–4 sentence comment that notes what changed vs. last month, a strength, and one concrete action. It fills the editable textbox; the manager always reviews and submits. `ai_assisted` records when a draft was used.
2. *Explain my progress (employee).* Turns up to 6 past reviews into a short trend, strongest area, and one focus for next month.

**Guardrails.** System prompt forbids inventing incidents; temperature 0.4; the AI never saves anything by itself; if the AI fails, the manager can still write manually and a clear error shows.

**Known limits (prototype).** Hardcoded login with client-side checks; RLS policies are open (`using (true)`), so the anon key can read every review. Not production-safe until Supabase Auth and per-user RLS are in place.

---

# Short note

**Why AI this way.** The slowest, most inconsistent part of monthly reviews is writing the comment. Managers with 20 reports tend to write vague one-liners ("good job") or rush the last few. Scores alone also lose context. So the AI drafts the comment from the scores *and* the employee's history, which makes feedback specific and comparable month to month, and it stays a draft the manager edits, so accountability stays human. On the employee side, a plain-language summary turns six months of reviews into "what should I do next", which a timeline alone doesn't. I avoided a generic chatbot or sentiment badge because they'd be decoration.

**With more time.**
- Real auth (Supabase Auth) and RLS so employees see only their own rows and only managers can write.
- Team-level insights for managers: who is trending down, and a flag when a score and comment contradict each other.
- Tone/bias check on comments before submit; manager notes kept private from AI-visible employee views.
- Charts of trends, edit history/audit log, email reminders for unreviewed employees, and tests for the API route.
