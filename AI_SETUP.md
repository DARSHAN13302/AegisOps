# AegisOps AI, voice, and notebook setup

This guide configures optional AI features without enabling a paid cloud service or putting credentials in browser code.

## 1. Gemini Assist

AegisOps calls Google's Gemini Interactions API from the authenticated Next.js server. The default model is `gemini-3.1-flash-lite`. Requests use `store: false`, a small output cap, a bounded input, and a per-instance request throttle. Assistant modes are advisory personas, not autonomous agents: they cannot run commands, query endpoints, change records, scan systems, or execute incident response.

1. Open [Google AI Studio API keys](https://aistudio.google.com/apikey) and create/select a Gemini API key in a project that is eligible for the Free Tier.
2. For local development, copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` there.
3. For Vercel, add `GEMINI_API_KEY` in Project → Settings → Environment Variables for the Preview and/or Production environment you intend to use. Do not prefix it with `NEXT_PUBLIC_`.
4. The default model is `gemini-3.1-flash-lite`. An optional `GEMINI_MODEL` override is accepted only for `gemini-3.1-flash-lite` or `gemini-3.5-flash-lite`; unsupported model names fall back to the 3.1 default. Redeploy the relevant environment.
5. Sign in to AegisOps → AI Help Assistant. Its status indicator calls the authenticated, read-only `GET /api/aegis/assistant` endpoint and reports whether a key is configured. The key value is never returned.
6. Ask a synthetic, non-confidential question and verify a response. If the key is rejected, check the selected AI Studio project and its Free Tier eligibility. Do not add billing unless you explicitly choose a paid service.

### Cost and data warning

Google currently lists Gemini 3.1 Flash-Lite standard text input/output as Free of charge on the Gemini Developer API Free Tier. Free Tier access is subject to eligible project/model availability and rate limits. Google's pricing terms state that Free-tier content may be used to improve Google products; therefore, do not send confidential production telemetry, private incident evidence, personal data, secrets, or customer information through this path. Free Tier is not a contractual unlimited-service guarantee. See [pricing](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite), [getting started](https://aistudio.google.com/docs/get-started), and [terms](https://aistudio.google.com/docs/terms).

The assistant is stateless at the provider call level (`store: false`). The browser conversation is kept in component state for the current page session; it is not saved as an AegisOps conversation record.

## 2. Voice input and read-aloud

The voice controls use browser speech recognition where supported and the browser's speech synthesis for read-aloud. The browser may use a browser-managed speech service; behavior and language support vary by browser and device. The site requests microphone access only when the user presses Speak. Voice input is optional; text entry always remains available.

## 3. Notebooks and local AI

- **Google Colab:** free hosted Jupyter notebooks, but CPU/GPU availability and usage limits vary and are not guaranteed. Use File → Upload notebook to open the downloaded AegisOps `.ipynb` starter. Do not use Colab as an always-on application host.
- **Jupyter:** run a local notebook server on your own computer. This has no hosted-notebook fee but uses your own hardware and storage.
- **Ollama:** run compatible open-weight models locally. There is no per-token cloud API fee when inference is local, but the computer supplies the CPU/GPU/RAM and electricity. AegisOps does not currently connect to an Ollama endpoint.
- **Notebook execution:** AegisOps downloads a synthetic example notebook. It does not host Jupyter, execute uploaded code, or connect notebooks to tenant records.

Use only fictional or sanitized sample events. Do not copy bearer tokens, API keys, database URLs, customer records, or confidential incident material into shared notebooks.

## 4. Current assistant roles

- Security learning guide
- SOC analyst coach
- Secure developer coach
- Incident response coach

These are role-configured prompts using one bounded model endpoint. They are not independent autonomous agents and have no function-calling, shell, browser, SIEM, EDR, database-write, or containment tools. Tool-using agents are a future stage that needs a new threat model, least-privilege scopes, explicit user confirmation, immutable audit trail, and action-specific tests.

## 5. Troubleshooting

- **Gemini key required:** confirm the server-side `GEMINI_API_KEY` is set in the deployment environment and redeploy.
- **HTTP 403 / project not eligible:** verify Free Tier eligibility in the selected AI Studio project; creating another key in the same restricted project may not help.
- **HTTP 429:** stop retrying rapidly and wait for quota reset/rate-limit recovery.
- **HTTP 503 / provider unavailable:** try later. Free-tier capacity is not guaranteed.
- **Microphone blocked:** grant microphone permission to the AegisOps origin or type the question instead.
- **External link does not open:** allow pop-ups/new tabs for the site or copy the target from the link context menu.
