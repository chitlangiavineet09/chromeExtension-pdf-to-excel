export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

export interface FileInfo {
  name: string;
  size: number;
  type: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB in bytes
const MAX_PAGES = 10;
const ALLOWED_MIME_TYPE = 'application/pdf';

/**
 * Validates file type
 */
export function validateFileType(file: File): ValidationResult {
  if (file.type !== ALLOWED_MIME_TYPE) {
    return {
      isValid: false,
      error: 'Only PDF files are allowed. Please select a PDF document.',
    };
  }
  return { isValid: true };
}

/**
 * Validates file size
 */
export function validateFileSize(file: File): ValidationResult {
  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    return {
      isValid: false,
      error: `File size (${sizeMB} MB) exceeds the maximum allowed size of 10 MB.`,
    };
  }
  if (file.size === 0) {
    return {
      isValid: false,
      error: 'File is empty. Please select a valid PDF file.',
    };
  }
  return { isValid: true };
}

/**
 * Validates page count
 */
export function validatePageCount(pageCount: number): ValidationResult {
  if (pageCount > MAX_PAGES) {
    return {
      isValid: false,
      error: `PDF has ${pageCount} pages, which exceeds the maximum allowed pages (${MAX_PAGES}).`,
    };
  }
  if (pageCount === 0) {
    return {
      isValid: false,
      error: 'PDF appears to be empty or corrupted.',
    };
  }
  return { isValid: true };
}

/**
 * Validates all file properties
 */
export function validateFile(file: File, pageCount: number): ValidationResult {
  // Check file type
  const typeValidation = validateFileType(file);
  if (!typeValidation.isValid) {
    return typeValidation;
  }

  // Check file size
  const sizeValidation = validateFileSize(file);
  if (!sizeValidation.isValid) {
    return sizeValidation;
  }

  // Check page count
  const pageValidation = validatePageCount(pageCount);
  if (!pageValidation.isValid) {
    return pageValidation;
  }

  return { isValid: true };
}

/**
 * Formats file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
