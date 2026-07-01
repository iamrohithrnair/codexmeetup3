# Pay me maybe

Next.js 16 invoice operations console with OCR-assisted invoice entry.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js.

## Environment

`.env` is ignored by git. Optional:

```bash
MY_PHONE_NUMER=<your-phone-e164>
DOCLING_CMD=/opt/homebrew/bin/uvx docling
```

Docling invoice extraction runs through the CLI command above and falls back to manual entry if it is unavailable.
