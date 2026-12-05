# AI-4 — CodeLens: AI Code Reviewer

A purpose-built Next.js web app for reviewing code with a large language model. Built for the Valentius Kryptix AI internship.

## Features
- Paste source code, choose a language and review focus.
- Stream Markdown findings, proposed fixes and verification suggestions.
- Visible loading, partial output, error, stop and completion states.
- Client and server validation, 10,000-character input limit, bounded request size.
- Backend-only LLM authentication; no code execution.
- Copy review and a deliberately buggy sample for testing.

## Architecture
React UI -> POST /api/review -> validation -> OpenAI-compatible LLM endpoint -> SSE parser -> NDJSON streaming -> React Markdown report.

## Setup
From a fresh clone, run these commands in PowerShell:

```powershell
git switch ai-4_ai_web_app
Set-Location ai4-code-reviewer
node --version
npm ci
Copy-Item .env.example .env.local
npm test
npm run dev
```

Use Node.js 20.9 or newer. Edit `.env.local` privately before starting a real review, then open http://localhost:3000. Use either:

- **Vercel AI Gateway:** locally set `AI_GATEWAY_API_KEY`. On Vercel the project may use automatic OIDC if the workspace has working Gateway access and quota.
- **Gemini directly:** set `LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/`, `LLM_MODEL=gemini-2.5-flash-lite` (or a currently available model in your account), and `LLM_API_KEY` to your Gemini API key. Set all three together.

Do not commit `.env.local`, put keys in `NEXT_PUBLIC_*`, or include real credentials in source snippets. `npm test` uses a synthetic upstream for success and quota tests; no provider credentials are needed to run it. Run `npm run build`, then `npm start` to test the production build locally.

## Deployment
Import this GitHub repository into Vercel, select ai-4_ai_web_app as the production branch, and set root directory to ai4-code-reviewer. Next.js framework preset. Configure provider authentication if needed, deploy, and open the public production URL. Ensure reviewers can access the site without authentication.

## Verification checklist
The production deployment and a real provider request must be verified separately from the local test fixture.
- Load sample, request review, observe incremental output and completion.
- Clear, submit empty input; expect visible validation.
- POST malformed JSON or oversized code; expect 400 or 413.
- Stop a streaming review; expect an explicitly partial result.
- Test mobile layout and copy review.
- Verify upstream failure displays an actionable error.
- Confirm no API key is in source or browser network payloads.

## Limitations
AI feedback is advisory and may be inaccurate. Code is sent to the selected provider. No source code is executed or intentionally persisted by this app. Rate limiting is best effort in a single warm server instance, not a distributed quota; provider-side quotas should also be configured before broadly sharing a public demo. The project uses an output token limit and an upstream timeout.

## AI usage
AI-assisted implementation. Review and understand all code before declaring interview readiness.
