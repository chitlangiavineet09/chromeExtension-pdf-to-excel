import { ImageAnnotatorClient } from '@google-cloud/vision';
import { readFileSync } from 'fs';
import { resolve } from 'path';

let visionClient: ImageAnnotatorClient | null = null;

/**
 * Initialize Google Cloud Vision client
 * Supports both local file path and environment variable for credentials
 */
function getVisionClient(): ImageAnnotatorClient {
  if (visionClient) {
    return visionClient;
  }

  try {
    // Option 1: Use service account JSON from environment variable (for Vercel)
    if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
      const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
      visionClient = new ImageAnnotatorClient({
        credentials,
      });
      return visionClient;
    }

    // Option 2: Use GOOGLE_APPLICATION_CREDENTIALS path
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      const credentialsPath = resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS);
      visionClient = new ImageAnnotatorClient({
        keyFilename: credentialsPath,
      });
      return visionClient;
    }

    // Option 3: Try default location (relative to project root, one level up from api)
    const defaultPath = resolve(__dirname, '../../gen-lang-client-0858253114-c274b5af7b55.json');
    try {
      const credentials = JSON.parse(readFileSync(defaultPath, 'utf8'));
      visionClient = new ImageAnnotatorClient({
        credentials,
      });
      return visionClient;
    } catch (error) {
      // Fall through to error
    }

    throw new Error(
      'Google Cloud Vision credentials not found. Set GOOGLE_APPLICATION_CREDENTIALS or GOOGLE_SERVICE_ACCOUNT_JSON'
    );
  } catch (error) {
    throw new Error(
      `Failed to initialize Vision client: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

export interface OCRResult {
  text: string;
  fullTextAnnotation?: string;
  pages: number;
  error?: string;
}

/**
 * Extract text from an image using Google Cloud Vision API
 */
export async function extractTextFromImage(imageBuffer: Buffer): Promise<OCRResult> {
  try {
    const client = getVisionClient();
    
    const [result] = await client.documentTextDetection({
      image: { content: imageBuffer },
    });

    const fullTextAnnotation = result.fullTextAnnotation;
    
    if (!fullTextAnnotation) {
      return {
        text: '',
        pages: 0,
        error: 'No text detected in image',
      };
    }

    return {
      text: fullTextAnnotation.text || '',
      fullTextAnnotation: JSON.stringify(fullTextAnnotation),
      pages: 1,
    };
  } catch (error) {
    return {
      text: '',
      pages: 0,
      error: error instanceof Error ? error.message : 'OCR processing failed',
    };
  }
}

/**
 * Extract text from a PDF using Google Cloud Vision API
 * Note: Vision API PDF processing requires async batch operations with GCS
 * For MVP, this is a placeholder for future implementation
 */
export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<OCRResult> {
  // Vision API's documentTextDetection doesn't support PDFs directly
  // PDFs require asyncBatchAnnotateFiles which needs GCS storage
  // This is a placeholder for future GCS integration
  return {
    text: '',
    pages: 0,
    error: 'PDF OCR requires Google Cloud Storage setup for async batch processing. Not implemented in MVP.',
  };
}
