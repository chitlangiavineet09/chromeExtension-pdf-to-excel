# ZetOCR API

Serverless Next.js API for PDF to Excel conversion using OCR and LLM.

## Setup

1. Install dependencies:
```bash
cd api
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Update `.env` with your API keys:
   - `OPENAI_API_KEY` - Your OpenAI API key
   - `GOOGLE_APPLICATION_CREDENTIALS` - Path to Google service account JSON (for local dev)
   - Or use `GOOGLE_SERVICE_ACCOUNT_JSON` for Vercel deployment

## Development

Run the development server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Health Check
- **GET** `/api/health`
- Returns API status and version

### OCR (Phase 4)
- **POST** `/api/ocr`
- Extracts text from PDF using Google Cloud Vision API

### Map (Phase 5)
- **POST** `/api/map`
- Maps OCR text to Excel JSON schema using OpenAI

### Generate Excel (Phase 6)
- **POST** `/api/generate-excel`
- Converts JSON to Excel file

### Convert (Phase 7)
- **POST** `/api/convert`
- Complete conversion flow: OCR → LLM → Excel

## Deployment

### Vercel

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
cd api
vercel
```

3. Set environment variables in Vercel dashboard:
   - `OPENAI_API_KEY`
   - `GOOGLE_SERVICE_ACCOUNT_JSON` (paste full JSON content)

## Environment Variables

See `.env.example` for all required variables.
