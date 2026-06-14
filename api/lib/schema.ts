/**
 * Excel JSON Schema Definition
 * Based on PRD Section 4.4 and 4.5
 */

export interface ExcelRow {
  customer_name: string | null;
  contract_number: string | null;
  invoice_number: string | null;
  invoice_amount: number | null;
  settlement_date: string | null; // DD/MM/YYYY format
  bank_name: string | null;
  bank_account_number: string | null;
  utr_number: string | null;
  vfs_charge: number | null;
}

export interface ExcelData {
  rows: ExcelRow[];
}

/**
 * Validate Excel row data
 */
export function validateExcelRow(row: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Check required fields (those populated from OCR)
  if (row.invoice_number === undefined) {
    errors.push('invoice_number is required');
  }
  if (row.invoice_amount === undefined) {
    errors.push('invoice_amount is required');
  }
  if (row.vfs_charge === undefined) {
    errors.push('vfs_charge is required');
  }

  // Validate data types
  if (row.invoice_amount !== null && typeof row.invoice_amount !== 'number') {
    errors.push('invoice_amount must be a number');
  }
  if (row.vfs_charge !== null && typeof row.vfs_charge !== 'number') {
    errors.push('vfs_charge must be a number');
  }

  // Validate date format (DD/MM/YYYY) if provided
  if (row.settlement_date !== null && row.settlement_date !== undefined) {
    const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (typeof row.settlement_date === 'string' && !dateRegex.test(row.settlement_date)) {
      errors.push('settlement_date must be in DD/MM/YYYY format');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Validate Excel data structure
 */
export function validateExcelData(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { isValid: false, errors: ['Data must be an object'] };
  }

  if (!Array.isArray(data.rows)) {
    return { isValid: false, errors: ['Data must have a "rows" array'] };
  }

  // Validate each row
  data.rows.forEach((row: any, index: number) => {
    const rowValidation = validateExcelRow(row);
    if (!rowValidation.isValid) {
      errors.push(`Row ${index + 1}: ${rowValidation.errors.join(', ')}`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Normalize Excel data - ensure all fields are present and properly typed
 */
export function normalizeExcelRow(row: any): ExcelRow {
  return {
    customer_name: row.customer_name ?? null,
    contract_number: row.contract_number ?? null,
    invoice_number: row.invoice_number ?? null,
    invoice_amount: row.invoice_amount !== null && row.invoice_amount !== undefined 
      ? Number(row.invoice_amount) 
      : null,
    settlement_date: row.settlement_date ?? null,
    bank_name: row.bank_name ?? null,
    bank_account_number: row.bank_account_number ?? null,
    utr_number: row.utr_number ?? null,
    vfs_charge: row.vfs_charge !== null && row.vfs_charge !== undefined 
      ? Number(row.vfs_charge) 
      : null,
  };
}
