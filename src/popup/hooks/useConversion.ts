import { useState, useCallback } from 'react';
import { convertPDFToExcel, downloadBlob } from '../utils/api';
import { UIExtractedData } from '../types/uiData';

export type ConversionStatus = 'idle' | 'converting' | 'success' | 'error';

export interface ConversionState {
  status: ConversionStatus;
  error: string | null;
  progress: string;
  canRetry: boolean;
}

/**
 * Validate UI data before sending
 */
function validateUIData(uiData: UIExtractedData | null | undefined): UIExtractedData | null {
  if (!uiData) return null;
  
  // Sanitize string values - trim and limit length
  const sanitizeString = (value: string | null, maxLength: number = 500): string | null => {
    if (!value) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null;
  };
  
  return {
    customer_name: sanitizeString(uiData.customer_name, 200),
    bank_name: sanitizeString(uiData.bank_name, 100),
    bank_account_number: sanitizeString(uiData.bank_account_number, 50),
    utr_number: sanitizeString(uiData.utr_number, 100),
  };
}

export function useConversion() {
  const [state, setState] = useState<ConversionState>({
    status: 'idle',
    error: null,
    progress: '',
    canRetry: false,
  });

  const convert = useCallback(async (file: File, uiData?: UIExtractedData | null, retryCount: number = 0) => {
    // Validate and sanitize UI data
    const sanitizedUIData = validateUIData(uiData);
    
    setState({
      status: 'converting',
      error: null,
      progress: retryCount > 0 ? `Retrying conversion (attempt ${retryCount + 1})...` : 'Uploading PDF...',
      canRetry: false,
    });

    try {
      // Step 1: Upload and process
      setState((prev) => ({ ...prev, progress: 'Extracting text from PDF...' }));
      
      const excelBlob = await convertPDFToExcel(file, sanitizedUIData);

      // Step 2: Download file
      setState((prev) => ({ ...prev, progress: 'Preparing Excel file for download...' }));
      
      const filename = `zetocr-${file.name.replace(/\.pdf$/i, '')}-${Date.now()}.xlsx`;
      downloadBlob(excelBlob, filename);

      setState({
        status: 'success',
        error: null,
        progress: 'Excel file downloaded successfully!',
        canRetry: false,
      });

      // Reset after 3 seconds
      setTimeout(() => {
        setState({
          status: 'idle',
          error: null,
          progress: '',
          canRetry: false,
        });
      }, 3000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Conversion failed';
      
      // Determine if error is retryable (network errors, timeouts, 5xx errors)
      const isRetryable = 
        errorMessage.includes('timeout') ||
        errorMessage.includes('network') ||
        errorMessage.includes('Cannot connect') ||
        errorMessage.includes('Server error') ||
        (error instanceof Error && error.message.includes('fetch'));
      
      setState({
        status: 'error',
        error: errorMessage,
        progress: '',
        canRetry: isRetryable && retryCount < 2, // Allow up to 2 retries
      });
    }
  }, []);

  const retry = useCallback((file: File, uiData?: UIExtractedData | null, retryCount: number = 0) => {
    return convert(file, uiData, retryCount + 1);
  }, [convert]);

  const reset = useCallback(() => {
    setState({
      status: 'idle',
      error: null,
      progress: '',
      canRetry: false,
    });
  }, []);

  return {
    state,
    convert,
    retry,
    reset,
  };
}
