import {
  AzureKeyCredential,
  DocumentAnalysisClient,
  AnalyzedDocument,
} from '@azure/ai-form-recognizer';

let client: DocumentAnalysisClient | null = null;

/**
 * Initialize Azure Document Intelligence client
 */
function getClient(): DocumentAnalysisClient {
  if (client) {
    return client;
  }

  const endpoint = process.env.AZURE_FORM_RECOGNIZER_ENDPOINT;
  const apiKey = process.env.AZURE_FORM_RECOGNIZER_KEY;

  if (!endpoint || !apiKey) {
    throw new Error(
      'Azure Form Recognizer credentials not found. Set AZURE_FORM_RECOGNIZER_ENDPOINT and AZURE_FORM_RECOGNIZER_KEY environment variables.'
    );
  }

  client = new DocumentAnalysisClient(endpoint, new AzureKeyCredential(apiKey));
  return client;
}

export interface TableCell {
  content: string;
  rowIndex: number;
  columnIndex: number;
}

export interface ExtractedTable {
  rowCount: number;
  columnCount: number;
  cells: TableCell[];
}

export interface DocumentExtractionResult {
  text: string;
  tables: ExtractedTable[];
  pages: number;
  success: boolean;
  error?: string;
}

/**
 * Extract text and tables from PDF using Azure Document Intelligence
 * Uses the prebuilt-layout model for table extraction
 */
export async function extractFromPDF(
  pdfBuffer: Buffer
): Promise<DocumentExtractionResult> {
  try {
    const docClient = getClient();

    // Use prebuilt-layout model for table extraction
    const poller = await docClient.beginAnalyzeDocument(
      'prebuilt-layout',
      pdfBuffer
    );

    const result = await poller.pollUntilDone();

    if (!result) {
      return {
        text: '',
        tables: [],
        pages: 0,
        success: false,
        error: 'No result returned from Azure Document Intelligence',
      };
    }

    // Extract text content
    let fullText = '';
    if (result.paragraphs) {
      fullText = result.paragraphs.map((p) => p.content).join('\n');
    } else if (result.content) {
      fullText = result.content;
    }

    // Extract tables
    const tables: ExtractedTable[] = [];
    if (result.tables) {
      for (const table of result.tables) {
        const extractedTable: ExtractedTable = {
          rowCount: table.rowCount,
          columnCount: table.columnCount,
          cells: [],
        };

        if (table.cells) {
          for (const cell of table.cells) {
            extractedTable.cells.push({
              content: cell.content || '',
              rowIndex: cell.rowIndex,
              columnIndex: cell.columnIndex,
            });
          }
        }

        tables.push(extractedTable);
      }
    }

    return {
      text: fullText,
      tables,
      pages: result.pages?.length || 0,
      success: true,
    };
  } catch (error) {
    console.error('Azure Document Intelligence error:', error);
    return {
      text: '',
      tables: [],
      pages: 0,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Convert extracted tables to a structured format for LLM processing
 * Returns text with clear table structure
 */
export function tablesToStructuredText(tables: ExtractedTable[]): string {
  if (tables.length === 0) {
    return '';
  }

  let output = '';

  for (let tableIndex = 0; tableIndex < tables.length; tableIndex++) {
    const table = tables[tableIndex];
    output += `\n--- TABLE ${tableIndex + 1} ---\n`;

    // Build a 2D array from cells
    const grid: string[][] = [];
    for (let i = 0; i < table.rowCount; i++) {
      grid[i] = new Array(table.columnCount).fill('');
    }

    for (const cell of table.cells) {
      if (cell.rowIndex < table.rowCount && cell.columnIndex < table.columnCount) {
        grid[cell.rowIndex][cell.columnIndex] = cell.content;
      }
    }

    // Convert to text with proper column separation
    for (let row = 0; row < grid.length; row++) {
      // Use | as column separator for clear distinction
      output += grid[row].join(' | ') + '\n';
    }

    output += `--- END TABLE ${tableIndex + 1} ---\n`;
  }

  return output;
}

/**
 * Extract invoice data from PDF using Azure Document Intelligence
 * Combines text and table extraction for comprehensive data
 */
export async function extractInvoiceData(
  pdfBuffer: Buffer
): Promise<DocumentExtractionResult> {
  const result = await extractFromPDF(pdfBuffer);

  if (!result.success) {
    return result;
  }

  // Append structured table data to the text
  const tableText = tablesToStructuredText(result.tables);
  if (tableText) {
    result.text = result.text + '\n\nEXTRACTED TABLES:\n' + tableText;
  }

  return result;
}
