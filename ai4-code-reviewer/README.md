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
Requires Node.js 20.9 or newer.
1. Run npm install.
2. Copy .env.example to .env.local and configure AI_GATEWAY_API_KEY, or pull Vercel environment variables.
3. Run npm run dev and open http://localhost:3000.
4. Run npm test and npm run build.

The default provider is Vercel AI Gateway with openai/gpt-4.1-mini. Deployed Vercel functions may use automatic OIDC authentication. If Gateway is unavailable, set LLM_BASE_URL, LLM_API_KEY and LLM_MODEL together to a supported OpenAI-compatible provider. Do not prefix credentials with NEXT_PUBLIC_.

## Deployment
Import this GitHub repository into Vercel, select ai-4_ai_web_app as the production branch, and set root directory to ai4-code-reviewer. Next.js framework preset. Configure provider authentication if needed, deploy, and open the public production URL. Ensure reviewers can access the site without authentication.

## Verification checklist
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
