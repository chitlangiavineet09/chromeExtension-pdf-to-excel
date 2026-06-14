// @ts-ignore - pdf-parse doesn't have type definitions
import pdf from 'pdf-parse';

export interface PDFTextResult {
  text: string;
  pages: number;
  isTextBased: boolean;
}

/**
 * Extract text directly from PDF (for text-based PDFs)
 * This works for PDFs that contain selectable text, not scanned images
 * Uses pdf-parse which works well in serverless environments
 */
export async function extractTextFromPDF(pdfData: Uint8Array): Promise<PDFTextResult> {
  try {
    // Convert Uint8Array to Buffer for pdf-parse
    const buffer = Buffer.from(pdfData);
    
    // Parse PDF
    const data = await pdf(buffer);
    
    const text = data.text || '';
    const pages = data.numpages || 0;
    
    // If we got substantial text, it's text-based
    // Scanned PDFs typically return 0 or very few characters
    const isTextBased = text.trim().length > 10;

    return {
      text: text,
      pages: pages,
      isTextBased,
    };
  } catch (error) {
    throw new Error(
      `Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
