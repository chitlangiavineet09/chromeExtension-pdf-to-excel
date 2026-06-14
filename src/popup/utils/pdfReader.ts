export interface PDFInfo {
  pageCount: number;
  isValid: boolean;
  error?: string;
}

/**
 * Reads PDF file and extracts page count
 * Uses simple PDF header parsing instead of pdfjs-dist to avoid worker issues in Chrome extension
 */
export async function getPDFPageCount(file: File): Promise<PDFInfo> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    
    // Check PDF magic number (%PDF-)
    const header = String.fromCharCode(...bytes.slice(0, 5));
    if (header !== '%PDF-') {
      return {
        pageCount: 0,
        isValid: false,
        error: 'Invalid PDF file format',
      };
    }

    // Count pages by finding /Type /Page entries (simple heuristic)
    // This is a simplified approach that works for most PDFs
    const text = new TextDecoder('latin1').decode(bytes);
    
    // Count /Type /Page or /Type/Page patterns (page objects)
    // Exclude /Type /Pages (page tree) by using negative lookahead equivalent
    const pageMatches = text.match(/\/Type\s*\/Page[^s]/g) || [];
    let pageCount = pageMatches.length;
    
    // If no pages found with simple method, try counting /Page objects
    if (pageCount === 0) {
      const altMatches = text.match(/\/Count\s+(\d+)/);
      if (altMatches && altMatches[1]) {
        pageCount = parseInt(altMatches[1], 10);
      }
    }
    
    // Fallback: assume at least 1 page if we got this far with a valid PDF
    if (pageCount === 0) {
      pageCount = 1;
    }

    return {
      pageCount,
      isValid: true,
    };
  } catch (error) {
    console.error('Error reading PDF:', error);
    return {
      pageCount: 0,
      isValid: false,
      error: error instanceof Error ? error.message : 'Failed to read PDF file',
    };
  }
}

/**
 * Validates if file is a valid PDF
 */
export async function validatePDF(file: File): Promise<PDFInfo> {
  return getPDFPageCount(file);
}
