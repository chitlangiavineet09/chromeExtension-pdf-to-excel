/**
 * API Client for ZetOCR API
 */

import { UIExtractedData } from '../types/uiData';

// Vite uses import.meta.env for environment variables
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface ConversionResponse {
  success: boolean;
  error?: string;
  details?: string;
}

/**
 * Create a fetch request with timeout
 */
function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number = 30000): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Request timeout: The conversion took too long. Please try with a smaller PDF or check your connection.'));
    }, timeoutMs);

    fetch(url, options)
      .then((response) => {
        clearTimeout(timeoutId);
        resolve(response);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}

/**
 * Convert PDF to Excel
 * Sends PDF file and optional UI data to /api/convert endpoint and returns Excel file as Blob
 * Includes timeout handling (30s) and enhanced error messages
 */
export async function convertPDFToExcel(
  file: File,
  uiData?: UIExtractedData | null
): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);
  
  // Add UI data if provided
  if (uiData) {
    formData.append('uiData', JSON.stringify(uiData));
  }

  let response: Response;
  try {
    // Use fetch with 30s timeout
    response = await fetchWithTimeout(
      `${API_BASE_URL}/api/convert`,
      {
        method: 'POST',
        body: formData,
      },
      30000 // 30 seconds timeout
    );
  } catch (error) {
    // Handle timeout
    if (error instanceof Error && error.message.includes('timeout')) {
      throw new Error(error.message);
    }
    
    // Network error - API server is likely not running or unreachable
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(
        `Cannot connect to API server at ${API_BASE_URL}. ` +
        `Please ensure the API server is running. ` +
        `For local development, run: cd api && npm run dev`
      );
    }
    
    // Re-throw with better message
    throw new Error(
      error instanceof Error 
        ? `Network error: ${error.message}` 
        : 'An unexpected network error occurred'
    );
  }

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    let errorDetails: string | undefined;
    
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorMessage;
      errorDetails = errorData.details || errorData.suggestion;
      
      // Provide user-friendly messages for common errors
      if (response.status === 400) {
        if (errorMessage.includes('No file provided')) {
          errorMessage = 'No PDF file was provided. Please select a file and try again.';
        } else if (errorMessage.includes('Only PDF files')) {
          errorMessage = 'Invalid file type. Please upload a PDF file.';
        } else if (errorMessage.includes('File size')) {
          errorMessage = errorMessage; // Already user-friendly
        } else if (errorMessage.includes('No text found')) {
          errorMessage = 'The PDF appears to be empty or corrupted. Please try a different PDF file.';
        }
      } else if (response.status === 500) {
        if (errorMessage.includes('Failed to extract text')) {
          errorMessage = 'Failed to extract text from PDF. The file may be corrupted or password-protected.';
        } else if (errorMessage.includes('Failed to map')) {
          errorMessage = 'Failed to process PDF content. The document format may not be supported.';
        } else if (errorMessage.includes('Failed to generate Excel')) {
          errorMessage = 'Failed to generate Excel file. Please try again.';
        } else {
          errorMessage = 'Server error occurred during conversion. Please try again later.';
        }
      }
      
      // Append details if available
      if (errorDetails) {
        errorMessage += ` ${errorDetails}`;
      }
    } catch {
      // If response is not JSON, use status text with user-friendly message
      if (response.status === 500) {
        errorMessage = 'Server error occurred. Please try again later.';
      } else if (response.status === 404) {
        errorMessage = 'API endpoint not found. Please check your API configuration.';
      }
    }
    
    throw new Error(errorMessage);
  }

  // Get Excel file as blob
  try {
    const blob = await response.blob();
    
    // Validate blob is actually an Excel file
    if (blob.size === 0) {
      throw new Error('Received empty file from server. Please try again.');
    }
    
    // Check if it's actually an Excel file (basic check)
    if (blob.type && !blob.type.includes('spreadsheet') && !blob.type.includes('excel') && !blob.type.includes('openxml')) {
      // If content-type is wrong but we got data, it might still be valid
      // Just log a warning
      console.warn('Unexpected content type:', blob.type);
    }
    
    return blob;
  } catch (error) {
    throw new Error(
      error instanceof Error 
        ? `Failed to download Excel file: ${error.message}` 
        : 'Failed to download Excel file. Please try again.'
    );
  }
}

/**
 * Download blob as file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
