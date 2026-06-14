import { UIExtractedData, emptyUIData } from '../types/uiData';

/**
 * Extract UI data from the current active tab
 * Uses chrome.scripting.executeScript() to inject extraction function
 */
export async function extractUIDataFromPage(): Promise<UIExtractedData> {
  try {
    // Get the current active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.id) {
      console.error('ZetOCR: No active tab found');
      return emptyUIData;
    }

    // Inject and execute the extraction function
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: injectedExtractor,
    });

    // Extract the result from the injection
    if (results && results[0] && results[0].result) {
      const extractedData = results[0].result as UIExtractedData | null;
      if (extractedData) {
        console.log('ZetOCR: Successfully extracted UI data:', extractedData);
        return extractedData;
      }
    }

    console.log('ZetOCR: No data extracted (not on correct page or no data found)');
    return emptyUIData;
  } catch (error) {
    console.error('ZetOCR: Error extracting UI data:', error);
    // Return empty data on error (e.g., if page doesn't allow injection)
    return emptyUIData;
  }
}

/**
 * Self-contained extraction function for chrome.scripting.executeScript()
 * This function is serialized and injected into the page context
 * IMPORTANT: This function must be self-contained (no external dependencies)
 */
function injectedExtractor(): UIExtractedData | null {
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
  const isCorrectPage = config.urlPatterns.some((p) => window.location.href.includes(p));
  if (!isCorrectPage) {
    return null;
  }

  // Extract field value helper
  const getValue = (selector: string): string | null => {
    try {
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
    } catch (error) {
      return null;
    }
  };

  return {
    customer_name: getValue(config.selectors.customer_name),
    bank_name: getValue(config.selectors.bank_name),
    bank_account_number: getValue(config.selectors.bank_account_number),
    utr_number: getValue(config.selectors.utr_number),
  };
}
