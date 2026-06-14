/**
 * LLM Prompt Templates for JSON Mapping
 */

export interface MappingContext {
  ocrText: string;
  expectedColumns: string[];
}

/**
 * Generate prompt for mapping OCR text to Excel JSON schema
 */
export function generateMappingPrompt(context: MappingContext): string {
  return `You are a data extraction assistant. Your task is to extract structured data from OCR text and map it to a specific Excel format.

OCR TEXT:
${context.ocrText}

REQUIRED OUTPUT FORMAT (JSON):
{
  "rows": [
    {
      "customer_name": string | null,        // NOT from OCR - set to null
      "contract_number": string | null,      // NOT from OCR - set to null
      "invoice_number": string | null,       // FROM OCR - extract from text
      "invoice_amount": number | null,       // FROM OCR - extract from text (numeric value)
      "settlement_date": string | null,      // NOT from OCR - set to null
      "bank_name": string | null,            // NOT from OCR - set to null
      "bank_account_number": string | null,  // NOT from OCR - set to null
      "utr_number": string | null,           // NOT from OCR - set to null
      "vfs_charge": number | null            // FROM OCR - extract from text (numeric value)
    }
  ]
}

INSTRUCTIONS:
1. Extract invoice_number, invoice_amount, and vfs_charge from the OCR text
2. Set all other fields to null (they are NOT populated from OCR)
3. Create one row per invoice found in the text
4. invoice_amount and vfs_charge must be numbers (not strings)
5. If a value is not found, use null (never use empty strings or 0 as placeholder)
6. Do NOT hallucinate or invent values - only extract what's actually in the text
7. Return ONLY valid JSON, no additional text or explanation

TABLE DATA FORMAT:
The OCR text may contain structured tables with columns separated by " | " (pipe character).
Look for tables with headers like:
- "Invoice Number" 
- "Invoice Amount"
- "Early Payment Charge" or "VFS Charge"

When you see table data in this format:
Invoice Number | Invoice Date | Invoice Amount | ... | Early Payment Charge | ...
KA/EC/2526/00414 | 26-04-25 | 2523338.48 | ... | 50397.00 | ...

Extract each row as a separate entry in the rows array.

INVOICE NUMBER EXTRACTION:
- Invoice number format: "XX/XX/XXXX/XXXXX" (e.g., "KA/EC/2526/00414")
- The last segment has 5 digits (e.g., "00414")
- If invoice numbers appear concatenated with dates (e.g., "KA/EC/2526/0041426-04-25"):
  - The invoice number is "KA/EC/2526/00414" (5 digits at end)
  - "26-04-25" is a concatenated date from the next column - ignore it

INVOICE AMOUNT:
- Look for the "Invoice Amount" column in tables
- Extract the numeric value (e.g., 2523338.48)
- This is usually a large number representing the invoice total

VFS CHARGE / EARLY PAYMENT CHARGE:
- Look for columns labeled "Early Payment Charge", "VFS Charge", "Charge", or "Fee"
- This is typically a smaller number than the invoice amount
- Extract the numeric value (e.g., 50397.00)

IMPORTANT:
- invoice_number: Pattern "KA/EC/2526/XXXXX" (5 digits at end), ignore any concatenated dates
- invoice_amount: The TOTAL invoice amount (larger number), NOT adjustments or deductions
- vfs_charge: The charge/fee amount (smaller number), often labeled "Early Payment Charge"
- If multiple invoices are present, create multiple rows
- All amounts should be numbers, not strings

Return the JSON response now:`;
}

/**
 * Generate system message for the LLM
 */
export function getSystemMessage(): string {
  return `You are a precise data extraction assistant. You extract structured data from unstructured text and return it as valid JSON. You never hallucinate or invent data - you only extract what is explicitly present in the source text. When parsing tables, you carefully identify column headers and match values to the correct columns.`;
}
