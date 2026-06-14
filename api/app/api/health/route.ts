import { NextResponse } from 'next/server';

/**
 * Health check endpoint
 * GET /api/health
 * 
 * Returns API status and version information
 */
export async function GET() {
  try {
    return NextResponse.json(
      {
        status: 'ok',
        service: 'ZetOCR API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        message: 'Health check failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
