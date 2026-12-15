# Deployment Guide (Vercel + Supabase)

## 1. Supabase Setup
1. Create a free Supabase project.
2. Run `supabase/migrations/20261207000001_initial_schema.sql` in the Supabase SQL Editor.
3. Set Groq secrets and deploy the Edge Function (`make-server-ce76f329`) to project `pyfnqooldmqgwrklekjx` from Windows PowerShell:
   ```powershell
   cd MindGuard
   npx supabase login
   npx supabase link --project-ref pyfnqooldmqgwrklekjx
   npx supabase secrets set AI_PROVIDER=groq GROQ_API_KEY=gsk_your_groq_key GROQ_MODEL=openai/gpt-oss-20b --project-ref pyfnqooldmqgwrklekjx
   npx supabase functions deploy make-server-ce76f329 --project-ref pyfnqooldmqgwrklekjx
   ```
4. **Reconciling Manually Applied SQL with Supabase Migration History:**
   If you ran `20261215000001_ai_rate_limits.sql` (or `20261215000002_restrict_ai_rate_limits.sql`) directly in the Supabase SQL Editor, mark it as applied in Supabase's migration history so `supabase db push` does not attempt to re-run it:
   ```powershell
   npx supabase migration repair --status applied 20261207000001 --project-ref pyfnqooldmqgwrklekjx
   npx supabase migration repair --status applied 20261215000001 --project-ref pyfnqooldmqgwrklekjx
   npx supabase migration repair --status applied 20261215000002 --project-ref pyfnqooldmqgwrklekjx
   ```
   Then push the pending hardening migration (`20261215000003_harden_auth_functions.sql`):
   ```powershell
   npx supabase db push --project-ref pyfnqooldmqgwrklekjx
   ```
4. **Authentication Redirect URLs** (Supabase Dashboard -> Authentication -> URL Configuration):
   - Set **Site URL** to your production URL (e.g., `https://your-mindguard-app.vercel.app`) or `http://localhost:5173` for local dev.
   - Add **Redirect URLs**:
     - `http://localhost:5173/login`
     - `http://localhost:5173/reset-password`
     - `https://your-mindguard-app.vercel.app/login`
     - `https://your-mindguard-app.vercel.app/reset-password`
5. Keep **Confirm email** enabled in Authentication -> Providers -> Email.

## 2. Custom SMTP Configuration (Recommended for Production)
Supabase's built-in email service enforces strict hourly rate limits (commonly ~2 emails/hour on the free tier), which causes `HTTP 429 / over_email_send_rate_limit` during multi-user signups or testing. For production, configure a free custom SMTP provider such as **Resend** or **Brevo**:

### Option A: Resend
1. Create a free account at [resend.com](https://resend.com) and verify your domain (or use their onboarding test setup).
2. Generate an API key in Resend.
3. In **Supabase Dashboard -> Project Settings -> Authentication -> SMTP Settings**, enable **Enable Custom SMTP** and enter:
   - **Sender email:** `noreply@yourdomain.com`
   - **Sender name:** `MindGuard`
   - **Host:** `smtp.resend.com`
   - **Port:** `465` (or `587`)
   - **Username:** `resend`
   - **Password:** `<your Resend API key>`

### Option B: Brevo (formerly Sendinblue)
1. Create a free account at [brevo.com](https://www.brevo.com) (includes 300 emails/day on the free plan).
2. Go to **SMTP & API -> SMTP** in Brevo to get your SMTP login and key.
3. In **Supabase Dashboard -> Project Settings -> Authentication -> SMTP Settings**, enable **Enable Custom SMTP** and enter:
   - **Sender email:** `<your verified sender email>`
   - **Sender name:** `MindGuard`
   - **Host:** `smtp-relay.brevo.com`
   - **Port:** `587`
   - **Username:** `<your Brevo SMTP login>`
   - **Password:** `<your Brevo SMTP key>`

## 3. Vercel Frontend Setup
1. Import the `MindGuard` directory in Vercel (`vercel.json` is preconfigured for SPA routing & security headers).
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables.
3. Build command: `pnpm build`, Output directory: `dist`.
