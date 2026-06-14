# ZetOCR

ZetOCR is a Chrome extension that lets users upload PDF files and download the extracted data in a standardized Excel format.

The project includes:
- a Chrome extension built with React, Vite, and Tailwind CSS
- a Next.js API that handles PDF processing and Excel generation
- OCR and AI-assisted mapping to convert extracted content into a fixed spreadsheet schema

## What It Does

The current product flow is:
1. Install the Chrome extension in developer mode.
2. Open the extension popup and upload a PDF.
3. Extract optional UI data from the current page.
4. Send the PDF to the backend conversion API.
5. Extract text from the PDF.
6. Map the extracted content into a standardized Excel structure.
7. Download the generated `.xlsx` file.

## Standardized Excel Output

Generated Excel files follow this column order:

- `customer_name`
- `contract_number`
- `invoice_number`
- `invoice_amount`
- `settlement_date`
- `bank_name`
- `bank_account_number`
- `utr_number`
- `vfs_charge`

## Tech Stack

Frontend extension:
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Chrome Extension Manifest V3

Backend API:
- Next.js 14
- TypeScript
- OpenAI SDK
- Azure Document Intelligence
- Google Cloud Vision API support
- `xlsx` for Excel generation

## Repository Structure

```text
.
├── api/                    # Next.js backend API
├── dist/                   # Built extension output
├── icons/                  # Extension icons
├── scripts/                # Utility scripts
├── src/
│   ├── content/            # Content scripts
│   └── popup/              # Extension popup UI
├── manifest.json           # Chrome extension manifest
├── popup.html              # Popup entry
└── vite.config.ts          # Vite configuration
```

## Local Setup

### Prerequisites

- Node.js 20 recommended
- npm
- Google Chrome

### 1. Install frontend dependencies

```bash
npm install
```

### 2. Install backend dependencies

```bash
cd api
npm install
```

### 3. Configure environment variables

Root frontend `.env`:

```bash
VITE_API_URL=http://localhost:3000
```

Backend `api/.env` should include the API credentials you want to use:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3000
OPENAI_API_KEY=your_openai_api_key_here
AZURE_FORM_RECOGNIZER_ENDPOINT=https://your-resource-name.cognitiveservices.azure.com/
AZURE_FORM_RECOGNIZER_KEY=your_azure_form_recognizer_key_here
```

Optional Google Cloud fallback:

```bash
# GOOGLE_APPLICATION_CREDENTIALS=../path-to-your-service-account.json
# or
# GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

## Run Locally

### Start the backend

```bash
cd api
npm run dev
```

The API will run on `http://localhost:3000`.

### Build the extension

From the project root:

```bash
npm run build
```

### Load the extension in Chrome

1. Open `chrome://extensions/`
2. Turn on Developer mode
3. Click Load unpacked
4. Select the `dist` folder

## Development

Frontend dev server:

```bash
npm run dev
```

Backend dev server:

```bash
cd api
npm run dev
```

When working on the extension, rebuild after source changes:

```bash
npm run build
```

Then reload the unpacked extension in Chrome.

## API Endpoints

- `GET /api/health` - health check
- `POST /api/ocr` - extract text from PDF
- `POST /api/map` - map extracted content to the Excel schema
- `POST /api/generate-excel` - generate an Excel file from structured data
- `POST /api/convert` - full PDF to Excel conversion flow

## Notes

- The extension currently supports PDF uploads only.
- The backend validates file type, file size, and basic PDF integrity before processing.
- Azure Document Intelligence is used when configured, with fallback logic for text extraction when needed.

## Security

- Do not commit real API keys or service-account JSON files.
- Keep local credential files outside version control.
- Use `.env` files or deployment environment variables for secrets.
