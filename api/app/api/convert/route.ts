import { NextRequest, NextResponse } from 'next/server';
import { extractInvoiceData } from '@/lib/azureDocIntelligence';
import { extractTextFromPDF } from '@/lib/pdfTextExtractor';
import { mapOCRToExcel } from '@/lib/llm';
import { generateExcelFile } from '@/lib/excel';

/**
 * Main conversion endpoint
 * POST /api/convert
 * 
 * Complete flow: PDF → OCR (Azure Document Intelligence) → LLM Mapping → Excel
 * Single-shot serverless execution as per PRD
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Get the file and UI data from form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const uiDataString = formData.get('uiData') as string | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Parse and validate UI data if provided
    let uiData: {
      customer_name: string | null;
      bank_name: string | null;
      bank_account_number: string | null;
      utr_number: string | null;
    } | null = null;

    if (uiDataString) {
      try {
        const parsed = JSON.parse(uiDataString);
        
        // Validate UI data structure
        if (typeof parsed === 'object' && parsed !== null) {
          uiData = {
            customer_name: typeof parsed.customer_name === 'string' ? parsed.customer_name.trim().slice(0, 200) : null,
            bank_name: typeof parsed.bank_name === 'string' ? parsed.bank_name.trim().slice(0, 100) : null,
            bank_account_number: typeof parsed.bank_account_number === 'string' ? parsed.bank_account_number.trim().slice(0, 50) : null,
            utr_number: typeof parsed.utr_number === 'string' ? parsed.utr_number.trim().slice(0, 100) : null,
          };
          console.log('UI data received and validated:', uiData);
        } else {
          console.warn('Invalid UI data structure, continuing without it');
        }
      } catch (parseError) {
        console.warn('Failed to parse UI data, continuing without it:', parseError);
        // Continue without UI data if parsing fails
      }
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

    // Validate minimum file size (not empty)
    const minSize = 100; // At least 100 bytes
    if (file.size < minSize) {
      return NextResponse.json(
        { error: 'File appears to be empty or corrupted' },
        { status: 400 }
      );
    }

    // Step 1: Extract text from PDF
    let arrayBuffer: ArrayBuffer;
    let pdfBuffer: Buffer;
    
    try {
      arrayBuffer = await file.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
      
      // Basic PDF validation - check for PDF magic number
      if (pdfBuffer.length < 5 || pdfBuffer.toString('ascii', 0, 5) !== '%PDF-') {
        return NextResponse.json(
          { error: 'Invalid PDF file format. The file may be corrupted.' },
          { status: 400 }
        );
      }
    } catch (error) {
      console.error('Error reading file:', error);
      return NextResponse.json(
        { error: 'Failed to read PDF file. The file may be corrupted.' },
        { status: 400 }
      );
    }

    let ocrText: string;
    let ocrMethod: string;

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
          ocrText = result.text;
          ocrMethod = 'azure';
          console.log(`Azure OCR completed: ${result.pages} pages, ${result.tables.length} tables, ${ocrText.length} characters`);
        } else {
          throw new Error(result.error || 'Azure extraction returned no text');
        }
      } catch (azureError) {
        const errorMessage = azureError instanceof Error ? azureError.message : 'Unknown Azure error';
        console.error('Azure Document Intelligence error, falling back to pdf-parse:', errorMessage);
        
        // Check for specific Azure errors
        if (errorMessage.includes('credentials') || errorMessage.includes('authentication')) {
          console.error('Azure authentication failed. Check API keys.');
        } else if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
          console.error('Azure quota exceeded.');
        } else if (errorMessage.includes('timeout')) {
          console.error('Azure request timed out.');
        }
        
        // Fall through to pdf-parse fallback
        ocrText = '';
        ocrMethod = '';
      }
    } else {
      ocrText = '';
      ocrMethod = '';
    }

    // Fallback to pdf-parse if Azure didn't work or isn't configured
    if (!ocrText) {
      console.log('Using pdf-parse for OCR');
      
      try {
        const pdfData = new Uint8Array(arrayBuffer);
        const textResult = await extractTextFromPDF(pdfData);
        
        if (textResult.text.trim().length === 0) {
          return NextResponse.json(
            {
              error: 'No text found in PDF.',
              suggestion: hasAzureConfig 
                ? 'Azure extraction failed and pdf-parse found no text. The PDF may be corrupted.'
                : 'Configure Azure Document Intelligence for better results, or use a text-based PDF.',
            },
            { status: 400 }
          );
        }

        ocrText = textResult.text;
        ocrMethod = 'pdf-parse';
        console.log(`pdf-parse OCR completed: ${textResult.pages} pages, ${ocrText.length} characters`);
      } catch (error) {
        console.error('OCR error:', error);
        return NextResponse.json(
          {
            error: 'Failed to extract text from PDF',
            details: error instanceof Error ? error.message : 'Unknown error',
          },
          { status: 500 }
        );
      }
    }

    // Step 2: Map OCR text to Excel JSON using LLM
    let excelData;
    try {
      const mappingResult = await mapOCRToExcel(ocrText, uiData);
      
      if (!mappingResult.success || !mappingResult.data) {
        return NextResponse.json(
          {
            error: 'Failed to map text to Excel format',
            details: mappingResult.error,
          },
          { status: 500 }
        );
      }

      excelData = mappingResult.data;
      
      // Validate that we have at least one row
      if (!excelData.rows || excelData.rows.length === 0) {
        return NextResponse.json(
          {
            error: 'No data extracted from PDF',
            suggestion: 'The PDF may not contain invoice data in the expected format. Please verify the document.',
          },
          { status: 400 }
        );
      }
      
      console.log(`Mapping completed: ${excelData.rows.length} rows`);
    } catch (error) {
      console.error('Mapping error:', error);
      
      // Check for OpenAI API errors
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      if (errorMessage.includes('API key') || errorMessage.includes('authentication')) {
        return NextResponse.json(
          {
            error: 'OpenAI API authentication failed',
            suggestion: 'Please check your OPENAI_API_KEY environment variable.',
          },
          { status: 500 }
        );
      } else if (errorMessage.includes('quota') || errorMessage.includes('rate limit')) {
        return NextResponse.json(
          {
            error: 'OpenAI API quota exceeded',
            suggestion: 'Please check your OpenAI API usage limits.',
          },
          { status: 500 }
        );
      }
      
      return NextResponse.json(
        {
          error: 'Failed to map text to Excel format',
          details: errorMessage,
        },
        { status: 500 }
      );
    }

    // Step 3: Generate Excel file
    let excelBuffer: Buffer;
    try {
      excelBuffer = generateExcelFile(excelData);
      
      // Validate Excel file was generated
      if (!excelBuffer || excelBuffer.length === 0) {
        return NextResponse.json(
          {
            error: 'Failed to generate Excel file',
            suggestion: 'The generated file is empty. Please try again.',
          },
          { status: 500 }
        );
      }
      
      console.log(`Excel generation completed: ${excelBuffer.length} bytes`);
    } catch (error) {
      console.error('Excel generation error:', error);
      return NextResponse.json(
        {
          error: 'Failed to generate Excel file',
          details: error instanceof Error ? error.message : 'Unknown error',
          suggestion: 'Please try again or contact support if the issue persists.',
        },
        { status: 500 }
      );
    }

    // Check execution time (30 second limit per PRD)
    const executionTime = (Date.now() - startTime) / 1000;
    if (executionTime > 30) {
      console.warn(`Conversion took ${executionTime}s, exceeding 30s limit`);
    }

    // Return Excel file
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="zetocr-${Date.now()}.xlsx"`,
        'Content-Length': excelBuffer.length.toString(),
        'X-Execution-Time': executionTime.toFixed(2),
        'X-Rows-Generated': excelData.rows.length.toString(),
        'X-OCR-Method': ocrMethod,
      },
    });
  } catch (error) {
    console.error('Conversion error:', error);
    return NextResponse.json(
      {
        error: 'Conversion failed',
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
