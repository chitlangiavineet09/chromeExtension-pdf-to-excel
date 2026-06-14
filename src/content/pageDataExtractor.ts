/**
 * Content script for extracting data from the bank transaction page
 * This script is injected dynamically using chrome.scripting.executeScript()
 */

/**
 * UI Extracted Data interface
 */
export interface UIExtractedData {
  customer_name: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  utr_number: string | null;
}

/**
 * Configuration for page detection and field extraction
 * Based on Zetwerk OMS bank transaction page structure
 */
const EXTRACTOR_CONFIG = {
  // URL patterns to detect if we're on the bank transaction page
  // Matches: oms.uat.zetwerk.com, oms.staging.zetwerk.com, oms.zetwerk.com
  urlPatterns: [
    '/finance/bank-transaction/CREDIT/details/',
    '/bank-transaction/CREDIT/details/',
  ],
  
  // CSS selectors for each field (using data-testid attributes)
  selectors: {
    customer_name: 'input[data-testid="finance-bank-transaction-input-text-search-customersupplier"]',
    bank_name: 'select[data-testid="finance-bank-transaction-select-bank-name"]',
    bank_account_number: 'select[data-testid="finance-bank-transaction-select-account-number"]',
    utr_number: 'input[data-testid="finance-bank-transaction-input-text-transaction-number"]',
  },
};

/**
 * Check if we're on the correct page based on URL patterns
 */
export function isCorrectPage(url: string = window.location.href): boolean {
  return EXTRACTOR_CONFIG.urlPatterns.some(pattern => url.includes(pattern));
}

/**
 * Extract a field value from the DOM using a selector
 */
function extractFieldValue(selector: string): string | null {
  try {
    const element = document.querySelector(selector);
    if (!element) {
      return null;
    }

    // Handle input elements
    if (element instanceof HTMLInputElement) {
      return element.value?.trim() || null;
    }

    // Handle select elements - get selected option's text
    if (element instanceof HTMLSelectElement) {
      const selectedOption = element.options[element.selectedIndex];
      if (selectedOption) {
        const value = selectedOption.textContent?.trim();
        // Skip placeholder options like "Select Bank Name"
        if (value && !value.toLowerCase().startsWith('select ')) {
          return value;
        }
      }
      return null;
    }

    // Handle textarea elements
    if (element instanceof HTMLTextAreaElement) {
      return element.value?.trim() || null;
    }

    // Fallback to text content
    return element.textContent?.trim() || null;
  } catch (error) {
    console.error(`Error extracting field: ${selector}`, error);
    return null;
  }
}

/**
 * Main extraction function to be injected into the page
 * Returns extracted data or null if not on correct page
 */
export function extractPageData(): UIExtractedData | null {
  try {
    // Check if we're on the correct page
    if (!isCorrectPage()) {
      console.log('ZetOCR: Not on bank transaction page');
      return null;
    }

    console.log('ZetOCR: Extracting data from bank transaction page');

    // Extract each field
    const data: UIExtractedData = {
      customer_name: extractFieldValue(EXTRACTOR_CONFIG.selectors.customer_name),
      bank_name: extractFieldValue(EXTRACTOR_CONFIG.selectors.bank_name),
      bank_account_number: extractFieldValue(EXTRACTOR_CONFIG.selectors.bank_account_number),
      utr_number: extractFieldValue(EXTRACTOR_CONFIG.selectors.utr_number),
    };

    console.log('ZetOCR: Extracted data:', data);
    return data;
  } catch (error) {
    console.error('ZetOCR: Error extracting page data:', error);
    return null;
  }
}

/**
 * Self-contained extraction function for chrome.scripting.executeScript()
 * This function is serialized and injected into the page context
 */
export function injectedExtractor(): UIExtractedData | null {
  const config = {
    urlPatterns: [
      '/finance/bank-transaction/CREDIT/details/',
      '/bank-transaction/CREDIT/details/',
    ],
    selectors: {
      customer_name: 'input[data-testid="finance-bank-transaction-input-text-search-customersupplier"]',
      bank_name: 'select[data-testid="finance-bank-transaction-select-bank-name"]',
      bank_account_number: 'select[data-testid="finance-bank-transaction-select-account-number"]',
      utr_number: 'input[data-testid="finance-bank-transaction-input-text-transaction-number"]',
    },
  };

  // Check URL
  const isCorrectPage = config.urlPatterns.some(p => window.location.href.includes(p));
  if (!isCorrectPage) {
    return null;
  }

  // Extract field value helper
  const getValue = (selector: string): string | null => {
    const el = document.querySelector(selector);
    if (!el) return null;
    
    if (el instanceof HTMLInputElement) {
      return el.value?.trim() || null;
    }
    if (el instanceof HTMLSelectElement) {
      const opt = el.options[el.selectedIndex];
      if (opt) {
        const val = opt.textContent?.trim();
        if (val && !val.toLowerCase().startsWith('select ')) {
          return val;
        }
      }
      return null;
    }
    return el.textContent?.trim() || null;
  };

  return {
    customer_name: getValue(config.selectors.customer_name),
    bank_name: getValue(config.selectors.bank_name),
    bank_account_number: getValue(config.selectors.bank_account_number),
    utr_number: getValue(config.selectors.utr_number),
  };
}
