import OpenAI from "openai";
import dotenv from "dotenv";
import path from "path";
import {
  getReportTemplate,
  generateFormattingPrompt,
  formatReportWithTemplate,
} from "./reportTemplates";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

console.log("OPENAI_API_KEY", OPENAI_API_KEY);

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

/**
 * Translate Chinese content to English using OpenAI o4-mini
 * Preserves JSON structure: keys remain English, values get translated
 */
export const translateWithOpenAI = async (data: any): Promise<any> => {
  console.log("OPENAI_API_KEY", OPENAI_API_KEY);
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return data;
  }

  try {
    const prompt = `
You are a professional automotive translator. Translate the following JSON data from Chinese to English:

RULES:
1. Keep ALL JSON keys in English (do not translate keys)
2. Translate ONLY the values from Chinese to English
3. For nested objects, keep keys in English, translate values
4. Preserve numbers, dates, VINs, and technical codes exactly as they are
5. Use proper automotive terminology
6. For currency amounts, convert Chinese Yuan (CNY) to USD using current exchange rate (~0.14)
7. When converting currency, add "_currency": "USD" and "_original_cny": "original_value" fields
8. Return valid JSON only, no additional text

Data to translate:
${JSON.stringify(data, null, 2)}
`;

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a professional automotive translator. Always return valid JSON only.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 8000,
      response_format: { type: "json_object" },
    });

    const translatedContent = completion.choices[0].message.content;

    // Parse the translated JSON
    try {
      const translatedData = JSON.parse(translatedContent || "{}");
      console.log("✅ Successfully translated data using OpenAI o4-mini");
      return translatedData;
    } catch (parseError) {
      console.error("Failed to parse OpenAI response as JSON:", parseError);
      console.log("OpenAI Response:", translatedContent);
      return data; // Return original data if parsing fails
    }
  } catch (error) {
    console.error("OpenAI translation error:", error);
    console.log("error message", error);
    return data; // Return original data on error
  }
};

/**
 * Convert Chinese currency values to USD using OpenAI
 */
export const convertCurrencyWithOpenAI = async (data: any): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return data;
  }

  try {
    const prompt = `
Convert all Chinese currency values in this JSON to USD:

RULES:
1. Find all price/cost related fields (price, cost, market_price, used_car_price, etc.)
2. Convert Chinese Yuan (CNY) amounts to USD using current rate (~0.14)
3. Handle Chinese units: 万 (10,000), 千 (1,000), 百 (100)
4. For each converted field, add:
   - "_currency": "USD" 
   - "_original_cny": "original_value"
5. Keep all other fields unchanged
6. Return valid JSON only

Data to process:
${JSON.stringify(data, null, 2)}
`;

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a financial converter. Always return valid JSON only.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 8000,
      response_format: { type: "json_object" },
    });

    const convertedContent = completion.choices[0].message.content;

    try {
      const convertedData = JSON.parse(convertedContent || "{}");
      console.log("✅ Successfully converted currency using OpenAI o4-mini");
      return convertedData;
    } catch (parseError) {
      console.error("Failed to parse OpenAI currency response:", parseError);
      return data;
    }
  } catch (error) {
    console.error("OpenAI currency conversion error:", error);
    return data;
  }
};

/**
 * Combined translation and currency conversion using OpenAI
 */
export const translateAndConvertWithOpenAI = async (
  data: any
): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return data;
  }

  try {
    const prompt = `
You are a professional automotive translator and financial converter. Process this Chinese automotive data:

TRANSLATION RULES:
1. Keep ALL JSON keys in English (never translate keys)
2. Translate ONLY values from Chinese to English 
3. Use proper automotive terminology
4. Preserve VINs, dates, technical codes exactly as they are
5. NEVER change key names or add suffixes like "_usd", "_converted"

CURRENCY CONVERSION RULES:
1. Convert all Chinese Yuan (CNY) to USD using rate current exchange rate
2. Handle Chinese units: 万 (×10,000), 千 (×1,000), 百 (×100)
3. Convert currency values but keep original key names
4. Format USD amounts to 2 decimal places
5. Add metadata fields separately if needed (e.g., "_currency": "USD")

PRESERVE STRUCTURE:
- Keep exact JSON structure and key names
- Nested objects: translate values, keep keys in English
- Arrays: process each element

Return ONLY valid JSON:

${JSON.stringify(data, null, 2)}
`;

    console.log("Sending request to OpenAI o4-mini...");

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a professional automotive translator and financial converter. Return only valid JSON with no additional text or formatting.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 12000,
      response_format: { type: "json_object" },
    });

    const processedContent = completion.choices[0].message.content;

    try {
      const processedData = JSON.parse(processedContent || "{}");
      console.log(
        "✅ Successfully translated and converted data using OpenAI o4-mini"
      );
      return processedData;
    } catch (parseError) {
      console.error("Failed to parse OpenAI response as JSON:", parseError);
      console.log("Raw OpenAI Response:", processedContent);
      return data; // Return original data if parsing fails
    }
  } catch (error) {
    console.error("OpenAI translation and conversion error:", error);
    console.log("error message", error);
    return data; // Return original data on error
  }
};

/**
 * Process maintenance records specifically (for premium reports)
 */
export const translateMaintenanceRecordsWithOpenAI = async (
  maintenanceData: any
): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return maintenanceData;
  }

  try {
    const prompt = `
Translate this automotive maintenance data from Chinese to English:

RULES:
1. Keep JSON keys in English and don't change the keys spelling if it is already in English.
2. NEVER add suffixes like "_usd", "_converted" to key names
3. Translate maintenance descriptions, service types, shop names to English
4. Convert costs from CNY to USD (use current exchange rate) but keep original key names
5. Keep dates, kilometers, and technical data as-is
6. Use proper automotive maintenance terminology

Return only valid JSON:

${JSON.stringify(maintenanceData, null, 2)}
`;

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an automotive maintenance translator. Return only valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 8000,
      response_format: { type: "json_object" },
    });

    const translatedContent = completion.choices[0].message.content;

    try {
      const translatedData = JSON.parse(translatedContent || "{}");
      console.log(
        "✅ Successfully translated maintenance records using OpenAI o4-mini"
      );
      return translatedData;
    } catch (parseError) {
      console.error("Failed to parse maintenance translation:", parseError);
      return maintenanceData;
    }
  } catch (error) {
    console.error("OpenAI maintenance translation error:", error);
    console.log("error message", error);
    return maintenanceData;
  }
};

// NEW TEMPLATE-BASED FORMATTING FUNCTIONS

/**
 * Format and translate raw API data using predefined templates
 * This replaces the need for multiple separate functions
 */
export const formatReportWithTemplateAndOpenAI = async (
  rawData: any,
  reportType:
    | "basic"
    | "standard"
    | "premium"
    | "premium_initial"
    | "premium_final"
): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return rawData;
  }

  try {
    const prompt = generateFormattingPrompt(rawData, reportType);

    console.log(
      `🤖 Formatting ${reportType} report with OpenAI using template...`
    );

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a professional automotive data processor. Format raw API data according to the provided template structure, translate Chinese to English, explain coded values, and convert currency. CRITICAL: NEVER change JSON key names - use exact key names from the template mapping. Return only valid JSON with no additional text.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 10000,
      response_format: { type: "json_object" },
    });

    const formattedContent = completion.choices[0].message.content;

    try {
      const formattedData = JSON.parse(formattedContent || "{}");
      console.log(
        `✅ Successfully formatted ${reportType} report using template and OpenAI`
      );
      return formattedData;
    } catch (parseError) {
      console.error(
        `Failed to parse OpenAI ${reportType} formatting response:`,
        parseError
      );
      console.log("Raw OpenAI Response:", formattedContent);
      return rawData; // Return original data if parsing fails
    }
  } catch (error) {
    console.error(`OpenAI ${reportType} report formatting error:`, error);
    return rawData; // Return original data on error
  }
};

/**
 * Format basic report (vehicle specifications) with template
 */
export const formatBasicReportWithTemplate = async (
  rawData: any
): Promise<any> => {
  return formatReportWithTemplateAndOpenAI(rawData, "basic");
};

/**
 * Format standard report (insurance claims) with template
 */
export const formatStandardReportWithTemplate = async (
  rawData: any
): Promise<any> => {
  return formatReportWithTemplateAndOpenAI(rawData, "standard");
};

/**
 * Format premium report (maintenance records) with template
 */
export const formatPremiumReportWithTemplate = async (
  rawData: any
): Promise<any> => {
  return formatReportWithTemplateAndOpenAI(rawData, "premium");
};

/**
 * Format premium initial report (vehicle five details + order request) with template
 */
export const formatPremiumInitialReportWithTemplate = async (
  rawData: any
): Promise<any> => {
  return formatReportWithTemplateAndOpenAI(rawData, "premium_initial");
};

/**
 * Format premium final report (completed maintenance records) with template
 */
export const formatPremiumFinalReportWithTemplate = async (
  rawData: any
): Promise<any> => {
  return formatReportWithTemplateAndOpenAI(rawData, "premium_final");
};

/**
 * Get available report templates (for debugging/reference)
 */
export const getAvailableTemplates = () => {
  return {
    basic: getReportTemplate("basic"),
    standard: getReportTemplate("standard"),
    premium: getReportTemplate("premium"),
  };
};
