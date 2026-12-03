# Case Closed AI — Hosted investigator

Customers never enter an OpenAI API key. The **publisher** runs this Cloudflare Worker and keeps the API key as a server-side secret. The Windows app sends a written case only with explicit consent.

**Current state:** The project contains a working API gateway implementation and desktop UI integration, but the cloud AI feature cannot be online until a server has been deployed and the service URL configured in the Windows build. A fresh GitHub installer is **offline-only until that setup is complete**. Do not promise live AI before a successful real provider-backed end-to-end test.

## Deployment — project operator (not end user)

1. Create a Cloudflare account with Workers enabled and create a KV namespace. Copy its ID into `ai-service/wrangler.toml` (or set the ID via deployment configuration). Do not store account credentials in GitHub.
2. From `ai-service/`, run `npx wrangler login` and `npx wrangler deploy`.
3. Run `npx wrangler secret put OPENAI_API_KEY` and paste a **provider API key on Cloudflare**, never into `index.html`, the Electron bundle, the repository, or a public GitHub Action log.
4. Use account-level usage/spend caps and Cloudflare WAF/bot rules. Configure Cloudflare's rate-limiting binding and KV properly. The example limits are approximate, **not strict global financial enforcement**. For a public consumer app, add authentication or per-user entitlements and stronger quota enforcement before allowing unrestricted traffic.
5. Verify `https://YOUR_WORKER_URL/health` returns `ready:true` after deployment. Test the `/investigate` endpoint with synthetic, non-sensitive input.
6. In the GitHub repository, go to **Settings → Secrets and variables → Actions → Variables**, add `CASE_CLOSED_AI_URL` equal to the HTTPS **origin** of the deployed Worker (no trailing slash). This is a **public endpoint address**, not a secret.
7. Trigger **Build Windows Review App**. The workflow embeds only the public URL in `desktop/service-url.json`. Provider credentials stay exclusively in the Worker. Download and test that new installer.

The desktop app can also use `CASE_CLOSED_AI_URL` as a local environment variable for developer testing. This is an HTTPS **URL**, never an API key.

## API

- `GET /health`: exposes service readiness (no secret).
- `POST /investigate`: JSON body `{symptom,answers,evidence}`, server-enforced sizes, rate limiting, capped tokens.
- OpenAI Responses API: `store:false`, structured JSON schema output. No tools, shell access, execution or remote fixes.
- Results include `summary`, `likely_cause`, `why`, `confidence`, `steps`, `verification`, `question`, and `options`.

## Privacy and safety

- The Windows UI obtains consent *for each case* before sending it. No live request is made automatically when the app starts.
- Case text and explicitly attached OS observations are sent over HTTPS to the operator's Worker and then to the provider. The provider can process this information under its API terms; `store:false` controls API response storage, not every possible security log or legal retention obligation.
- Avoid secrets and personal information. Do not submit passwords or medical, legal, financial, customer or school records.
- No executable code, shell commands or automatic repairs from model output. Troubleshooting steps need user review.
- All advice remains an unconfirmed hypothesis until the user verifies the original symptom.
- Before launch, add an explicit privacy policy, abuse and per-account protection, billing alerts, provider monitoring, third-party security review and real Windows integration tests.

## Developer tests

From repository root: `npm test`, `npm run test:ui`. End-to-end provider integration requires an actual deployed Worker and separate test environment, not mocks alone.
