import { NextRequest, NextResponse } from 'next/server';
import { mapOCRToExcel } from '@/lib/llm';

/**
 * Mapping endpoint
 * POST /api/map
 * 
 * Maps OCR text to Excel JSON schema using OpenAI
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required and must be a string' },
        { status: 400 }
      );
    }

    if (text.trim().length === 0) {
      return NextResponse.json(
        { error: 'Text cannot be empty' },
        { status: 400 }
      );
    }

    // Map OCR text to Excel JSON
    const result = await mapOCRToExcel(text);

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Mapping failed',
          details: result.error,
          rawResponse: result.rawResponse,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      rows: result.data?.rows.length || 0,
      message: `Successfully mapped ${result.data?.rows.length || 0} row(s)`,
    });
  } catch (error) {
    console.error('Mapping error:', error);
    return NextResponse.json(
      {
        error: 'Mapping processing failed',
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
