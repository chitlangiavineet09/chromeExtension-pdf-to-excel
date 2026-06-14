import { NextRequest, NextResponse } from 'next/server';
import { extractInvoiceData } from '@/lib/azureDocIntelligence';
import { extractTextFromPDF } from '@/lib/pdfTextExtractor';

/**
 * OCR endpoint
 * POST /api/ocr
 * 
 * Accepts a PDF file and returns extracted text using Azure Document Intelligence
 * Falls back to direct text extraction if Azure is not configured
 */
export async function POST(request: NextRequest) {
  try {
    // Get the file from form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    // Validate file size (10 MB limit)
    const maxSize = 10 * 1024 * 1024; // 10 MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File size (${(file.size / 1024 / 1024).toFixed(2)} MB) exceeds maximum of 10 MB` },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    // Check if Azure Document Intelligence is configured
    const hasAzureConfig = 
      process.env.AZURE_FORM_RECOGNIZER_ENDPOINT && 
      process.env.AZURE_FORM_RECOGNIZER_KEY;

    if (hasAzureConfig) {
      // Use Azure Document Intelligence for better table extraction
      console.log('Using Azure Document Intelligence for OCR');
      
      try {
        const result = await extractInvoiceData(pdfBuffer);
        
        if (result.success && result.text.trim().length > 0) {
          console.log('Azure extraction result:', {
            textLength: result.text.trim().length,
            pages: result.pages,
            tables: result.tables.length,
          });

          return NextResponse.json({
            success: true,
            text: result.text,
            pages: result.pages,
            tables: result.tables.length,
            message: `Successfully extracted text from ${result.pages} page(s) with ${result.tables.length} table(s)`,
            method: 'azure_document_intelligence',
          });
        } else if (!result.success) {
          console.error('Azure extraction failed:', result.error);
          // Fall through to pdf-parse fallback
        }
      } catch (azureError) {
        console.error('Azure Document Intelligence error:', azureError);
        // Fall through to pdf-parse fallback
      }
    }

    // Fallback: Use pdf-parse for direct text extraction
    console.log('Using pdf-parse fallback for OCR');
    
    try {
      const pdfData = new Uint8Array(arrayBuffer);
      const textResult = await extractTextFromPDF(pdfData);
      
      console.log('pdf-parse extraction result:', {
        textLength: textResult.text.trim().length,
        pages: textResult.pages,
        isTextBased: textResult.isTextBased,
      });
      
      if (textResult.text.trim().length > 0) {
        return NextResponse.json({
          success: true,
          text: textResult.text,
          pages: textResult.pages,
          message: `Successfully extracted text from ${textResult.pages} page(s)`,
          method: 'pdf_parse',
          note: hasAzureConfig 
            ? 'Azure extraction failed, used pdf-parse fallback'
            : 'Azure not configured, using pdf-parse',
        });
      }
    } catch (pdfError) {
      console.error('pdf-parse extraction error:', pdfError);
    }

    // No text extracted
    return NextResponse.json(
      {
        error: 'Could not extract text from PDF',
        suggestion: 'Ensure Azure Document Intelligence is configured for best results, or use a text-based PDF.',
      },
      { status: 400 }
    );
  } catch (error) {
    console.error('OCR error:', error);
    return NextResponse.json(
      {
        error: 'OCR processing failed',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
