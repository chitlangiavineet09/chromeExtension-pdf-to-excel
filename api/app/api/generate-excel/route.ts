import { NextRequest, NextResponse } from 'next/server';
import { generateExcelFile } from '@/lib/excel';
import { validateExcelData, ExcelData } from '@/lib/schema';

/**
 * Excel Generation endpoint
 * POST /api/generate-excel
 * 
 * Converts JSON data to Excel file (.xlsx)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { data } = body;

    if (!data) {
      return NextResponse.json(
        { error: 'Data is required' },
        { status: 400 }
      );
    }

    // Validate the data structure
    const validation = validateExcelData(data);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: 'Invalid data structure',
          details: validation.errors,
        },
        { status: 400 }
      );
    }

    // Generate Excel file
    const excelBuffer = generateExcelFile(data as ExcelData);

    // Return Excel file as response
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="zetocr-output-${Date.now()}.xlsx"`,
        'Content-Length': excelBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Excel generation error:', error);
    return NextResponse.json(
      {
        error: 'Excel generation failed',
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
