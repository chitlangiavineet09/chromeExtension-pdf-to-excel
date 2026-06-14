import OpenAI from 'openai';
import { generateMappingPrompt, getSystemMessage } from './prompts';
import { validateExcelData, normalizeExcelRow, ExcelData } from './schema';

let openaiClient: OpenAI | null = null;

/**
 * Initialize OpenAI client
 */
function getOpenAIClient(): OpenAI {
  if (openaiClient) {
    return openaiClient;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  openaiClient = new OpenAI({
    apiKey: apiKey,
  });

  return openaiClient;
}

export interface MappingResult {
  success: boolean;
  data?: ExcelData;
  error?: string;
  rawResponse?: string;
}

/**
 * Map OCR text to Excel JSON schema using OpenAI
 * @param ocrText - Extracted text from PDF
 * @param uiData - Optional UI-extracted data to merge into all rows
 */
export async function mapOCRToExcel(
  ocrText: string,
  uiData?: {
    customer_name: string | null;
    bank_name: string | null;
    bank_account_number: string | null;
    utr_number: string | null;
  } | null
): Promise<MappingResult> {
  try {
    const client = getOpenAIClient();
    const prompt = generateMappingPrompt({ ocrText, expectedColumns: [] });
    const systemMessage = getSystemMessage();

    // Call OpenAI API
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini', // Using gpt-4o-mini for cost efficiency, can switch to gpt-4 if needed
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: prompt },
      ],
      temperature: 0.1, // Low temperature for consistent, accurate extraction
      response_format: { type: 'json_object' }, // Force JSON response
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        success: false,
        error: 'No response from OpenAI',
      };
    }

    // Parse JSON response
    let parsedData: any;
    try {
      parsedData = JSON.parse(content);
    } catch (parseError) {
      // Try to extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch) {
        parsedData = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('Failed to parse JSON response');
      }
    }

    // Validate the parsed data
    const validation = validateExcelData(parsedData);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Validation failed: ${validation.errors.join('; ')}`,
        rawResponse: content,
      };
    }

    // Normalize all rows
    const normalizedData: ExcelData = {
      rows: parsedData.rows.map((row: any) => normalizeExcelRow(row)),
    };

    // Merge UI data into all rows if provided
    // UI data always takes precedence and is prefilled into ALL rows
    if (uiData) {
      normalizedData.rows = normalizedData.rows.map((row) => ({
        ...row,
        // Always use UI data values (even if null, to clear any LLM-extracted values)
        customer_name: uiData.customer_name,
        bank_name: uiData.bank_name,
        bank_account_number: uiData.bank_account_number,
        utr_number: uiData.utr_number,
      }));
      
      console.log(`Merged UI data into ${normalizedData.rows.length} rows`);
    }

    return {
      success: true,
      data: normalizedData,
      rawResponse: content,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during mapping',
    };
  }
}
