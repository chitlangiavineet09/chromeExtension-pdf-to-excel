import * as XLSX from 'xlsx';
import { ExcelData, ExcelRow } from './schema';

/**
 * Column order as per PRD 4.4 and 4.5
 * Must match exactly the Excel format
 */
const COLUMN_ORDER = [
  'customer_name',
  'contract_number',
  'invoice_number',
  'invoice_amount',
  'settlement_date',
  'bank_name',
  'bank_account_number',
  'utr_number',
  'vfs_charge',
] as const;

/**
 * Column headers for Excel
 */
const COLUMN_HEADERS: Record<string, string> = {
  customer_name: 'customer_name',
  contract_number: 'contract_number',
  invoice_number: 'invoice_number',
  invoice_amount: 'invoice_amount',
  settlement_date: 'settlement_date',
  bank_name: 'bank_name',
  bank_account_number: 'bank_account_number',
  utr_number: 'utr_number',
  vfs_charge: 'vfs_charge',
};

/**
 * Format a value for Excel output
 */
function formatCellValue(value: any, columnName: string): any {
  if (value === null || value === undefined) {
    return null;
  }

  // Format dates (DD/MM/YYYY)
  if (columnName === 'settlement_date' && typeof value === 'string') {
    // If already in DD/MM/YYYY format, return as is
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (dateRegex.test(value)) {
      return value;
    }
    // Try to parse and format other date formats
    try {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      }
    } catch {
      // If parsing fails, return as string
      return value;
    }
  }

  // Numbers should remain as numbers
  if (columnName === 'invoice_amount' || columnName === 'vfs_charge') {
    if (typeof value === 'number') {
      return value;
    }
    const num = Number(value);
    return isNaN(num) ? null : num;
  }

  // Strings as strings
  return String(value);
}

/**
 * Convert ExcelRow to array in correct column order
 */
function rowToArray(row: ExcelRow): any[] {
  return COLUMN_ORDER.map((column) => {
    const value = row[column];
    return formatCellValue(value, column);
  });
}

/**
 * Generate Excel file from JSON data
 */
export function generateExcelFile(data: ExcelData): Buffer {
  // Create workbook
  const workbook = XLSX.utils.book_new();

  // Prepare data array with headers
  const headers = COLUMN_ORDER.map((col) => COLUMN_HEADERS[col]);
  const rows = data.rows.map((row) => rowToArray(row));

  // Combine headers and data
  const worksheetData = [headers, ...rows];

  // Create worksheet
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Set column widths to ensure headers display properly
  const columnWidths = COLUMN_ORDER.map((col) => {
    // Width based on column name length and typical data
    if (col === 'customer_name') {
      return { wch: 35 };
    }
    if (col === 'contract_number') {
      return { wch: 20 };
    }
    if (col === 'invoice_number') {
      return { wch: 25 };
    }
    if (col === 'invoice_amount' || col === 'vfs_charge') {
      return { wch: 18 };
    }
    if (col === 'settlement_date') {
      return { wch: 18 }; // Increased for "settlement_date" header
    }
    if (col === 'bank_name') {
      return { wch: 30 };
    }
    if (col === 'bank_account_number') {
      return { wch: 22 }; // Increased for "bank_account_number" header
    }
    if (col === 'utr_number') {
      return { wch: 20 };
    }
    return { wch: 15 };
  });
  worksheet['!cols'] = columnWidths;

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

  // Generate Excel file buffer
  const excelBuffer = XLSX.write(workbook, {
    type: 'buffer',
    bookType: 'xlsx',
    compression: true,
  });

  return excelBuffer;
}

/**
 * Generate Excel file and return as base64 (for API responses)
 */
export function generateExcelBase64(data: ExcelData): string {
  const buffer = generateExcelFile(data);
  return buffer.toString('base64');
}
