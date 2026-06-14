/**
 * Type definitions for UI-extracted data from the bank transaction page
 */

export interface UIExtractedData {
  customer_name: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  utr_number: string | null;
}

/**
 * Default empty UI data
 */
export const emptyUIData: UIExtractedData = {
  customer_name: null,
  bank_name: null,
  bank_account_number: null,
  utr_number: null,
};
