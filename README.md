# Pay me maybe

Next.js 16 invoice follow-up console using the BimpeAI Console API.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js.

## Environment

`.env` is ignored by git. Required:

```bash
BIMPE_API_KEY=<your-bimpe-api-key>
```

Optional:

```bash
BIMPE_API_BASE_URL=https://api.bimpe.ai
MY_PHONE_NUMER=<your-phone-e164>
BIMPE_AI_TEST_CODE=<test-code>
BIMPE_AI_PHONE_NUMBER=<bimpe-call-number>
BIMPE_AI_MESSAGE_NUMBER=<bimpe-message-number>
BIMPE_CALL_PATH=/api/v1/...
BIMPE_WHATSAPP_PATH=/api/v1/...
BIMPE_TELEGRAM_PATH=/api/v1/...
DOCLING_CMD=/opt/homebrew/bin/uvx docling
```

Docling invoice extraction runs through the CLI command above and falls back to manual entry if it is unavailable.
