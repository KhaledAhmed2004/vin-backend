import OpenAI from "openai";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

/**
 * Format basic report by translating Chinese values to English using OpenAI
 * Keeps original JSON keys and preserves currency in Yuan (no currency conversion)
 * This is a simple translator without any JSON templates - just raw data translation
 */
export const formatBasicReportKeepOriginalKeys = async (rawData: any): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning original data");
    return rawData;
  }

  console.log("rawdata from formatBasicReportKeepOriginalKeys", rawData);

  try {
    const prompt = `
You are a professional automotive translator. Translate the following JSON data from Chinese to English:

RULES:
1. Keep ALL JSON keys in English (NEVER translate or modify key names)
2. Translate ONLY the values from Chinese to English
3. For nested objects, keep keys in English, translate values
4. Preserve numbers, dates, VINs, and technical codes exactly as they are
5. Use proper automotive terminology
6. Keep all currency values in Chinese Yuan (¥) but change it to number with (¥) symbol - DO NOT convert to USD or any other currency
7. For price fields, translate any Chinese text but keep the numeric values and Yuan currency
8. Preserve the exact JSON structure without adding any new fields
9. Return valid JSON only, no additional text or explanations
 

Data to translate:
${JSON.stringify(rawData, null, 2)}
`;

    console.log(
      "🤖 Translating basic report values to English while keeping Yuan currency..."
    );

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a professional automotive translator. Always return valid JSON only. Keep original JSON structure and key names. Translate only values from Chinese to English. Keep prices in Yuan.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_completion_tokens: 10000,
      response_format: { type: "json_object" },
    });

    const translatedContent = completion.choices[0].message.content;

    // Parse the translated JSON
    try {
      const translatedData = JSON.parse(translatedContent || "{}");
      console.log(
        "✅ Successfully translated basic report data using OpenAI while keeping Yuan currency"
      );
      return translatedData;
    } catch (parseError) {
      console.error("Failed to parse OpenAI response as JSON:", parseError);
      console.log("OpenAI Response:", translatedContent);
      return rawData; // Return original data if parsing fails
    }
  } catch (error) {
    console.error("OpenAI basic report translation error:", error);
    console.log("error message", error);
    return rawData; // Return original data on error
  }
};
