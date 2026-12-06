# StudentMate: AI-Powered International Student Support Agency

StudentMate is an AI agency of 8 AI employees (1 Project Manager + 7 specialists) that helps international students with admissions, housing, visas, studies and careers. The Boss runs it from a hosted **Boss Command Center** dashboard.

## The team
Each employee is defined in `employees/<name>/ROLE.md` (responsibilities, inputs, outputs, tools, KPIs, hand-offs). The repo's installer created `.installed.json` (Chief of Staff kit, see `ai-employees`).

| Employee | Role |
|---|---|
| Max, Project Manager | Routes tasks, keeps the ledger, daily email, answers the Boss in chat |
| Admissions Advisor | Program matching, requirement checklists, deadlines |
| Housing Scout | Housing comparison, lease explanations, scam warnings |
| Visa Guide | Visa and residence permit steps, checklists |
| Academic Coach | Study plans, course deadlines |
| Career Coach | CV review, job and internship leads, interview prep |
| Triage Agent | First response, categorizing, escalation |
| Analytics Analyst | KPIs, bottlenecks, quality checks |

## Workflow
```mermaid
flowchart LR
  Boss -->|assign task / chat| PM[Max, Project Manager]
  Student[Student request] --> TR[Triage Agent]
  TR --> PM
  PM --> AD[Admissions Advisor]
  PM --> HS[Housing Scout]
  PM --> VG[Visa Guide]
  PM --> AC[Academic Coach]
  PM --> CC[Career Coach]
  PM --> AN[Analytics Analyst]
  AD & HS & VG & AC & CC & AN & TR -->|status + output| DB[(Supabase)]
  DB -->|mirrored| Sheet[Google Sheet ledger]
  DB --> Dash[Boss dashboard]
  AN -->|KPIs| PM
  PM -->|daily email| Boss
```

## How it works
- **Task assignment:** the Boss assigns a task in the dashboard or in the Project Manager chat. It is saved in Supabase and appended to the Google Sheet ledger.
- **Automatic pickup:** the assigned employee starts the task (Queued, In Progress, Completed/Blocked). It uses Gemini with its `ROLE.md` as instructions. Every status change is written to the Sheet.
- **Live task board, reports (CSV and PDF), employee cards, chat** all read the same database. Chat answers use a live data snapshot, never invented numbers. Chat history is stored.
- **Daily email:** a Vercel cron job calls `/api/cron/daily-report` every day and sends the status bulletin through Gmail. Each send is stored in `email_log`.

## Tech stack
Next.js (App Router), Supabase (Postgres), Google Sheets API (service account), Gemini API, Nodemailer (Gmail), Vercel (hosting + cron).

## Setup
1. `cd dashboard && npm install`
2. Run `dashboard/schema.sql` in the Supabase SQL editor.
3. Copy `dashboard/.env.example` to `dashboard/.env.local` and fill in the values.
4. Put the Google service account key at the project root as `service-account.json` (it is git-ignored) and share the Sheet with its email as Editor.
5. `node scripts/build-roles.mjs` (inside `dashboard`) to load the `ROLE.md` files, then `npm run dev` and open http://localhost:3000.

## Deployment (Vercel)
Import the GitHub repo, set **Root Directory** to `dashboard`, add every variable from `.env.example` (paste the whole key file into `GOOGLE_SERVICE_ACCOUNT_JSON`), and deploy. `vercel.json` registers the daily cron job.

## Security
Secrets live only in `.env.local` and the Vercel settings. `.gitignore` blocks `.env*` and `service-account*.json`. The dashboard is behind a Boss-only login.
