import { getVinDetailsByVinNumber } from "./vinDecoder";
import { translateWithOpenAI } from "./openAiTranslationService";
import * as fs from "fs/promises";
import * as path from "path";

interface InputRecord {
  vin: string;
  email: string;
  report_id?: string;
  date?: string;
  time?: string;
}

interface FormattedResult {
  email: string;
  vin: string;
  discountGiven: boolean;
  discountCode: number;
  reminderSent: boolean;
  twentyFourHourReminderSent: boolean;
  reportData: {
    brand_name: string;
    manufacturer: string;
    name: string;
    size: string;
    vin: string;
    year: string;
  };
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
  __v: number;
}

/**
 * Main function to process VIN data from input.json and save to output.json
 */
export const processVinData = async (): Promise<void> => {
  const utilsDir = __dirname;
  const inputFilePath = path.join(utilsDir, "input.json");
  const outputFilePath = path.join(utilsDir, "output.json");

  try {
    console.log("🚀 Starting VIN data processing...");

    // Read input file
    const fileContent = await fs.readFile(inputFilePath, "utf8");
    const inputData: InputRecord[] = JSON.parse(fileContent);

    if (!Array.isArray(inputData)) {
      throw new Error("Input data must be an array");
    }

    console.log(`📊 Found ${inputData.length} records to process`);

    const results: FormattedResult[] = [];

    // Process each record one by one
    for (let i = 0; i < inputData.length; i++) {
      const record = inputData[i];
      console.log(`\n🔄 Processing record ${i + 1}/${inputData.length}`);
      console.log(`📧 Email: ${record.email}`);
      console.log(`🚗 VIN: ${record.vin}`);

      try {
        // Get VIN details using vinDecoder
        console.log("  → Fetching VIN data...");
        const vinResponse = await getVinDetailsByVinNumber(
          record.vin,
          record.email
        );
        // console.log("vinResponse", vinResponse);

        // Skip if no VIN record is found
        if (!vinResponse.success || !vinResponse?.data || !vinResponse?.data?.data) {
          console.error(
            `  ❌ No VIN record found for: ${record.vin} - Skipping...`
          );
          continue;
        }

        // Extract required fields for reportData
        const vinData = vinResponse?.data?.data;
        const reportData = {
          brand_name: vinData.brand_name || "",
          name: vinData.name || "",
          manufacturer: vinData.manufacturer || "",
          size: vinData.size || "",
          vin: record.vin,
          year: vinData.year || "",
        };

        console.log("  → Translating data with OpenAI...");

        // Translate the report data using OpenAI
        const translatedReportData = await translateWithOpenAI(reportData);

        // Create current timestamp
        const currentDate = new Date().toISOString();

        // Format into final structure
        const formattedResult: FormattedResult = {
          email: record.email,
          vin: record.vin,
          discountGiven: false,
          discountCode: 0,
          reminderSent: false,
          twentyFourHourReminderSent: false,
          reportData: translatedReportData,
          createdAt: {
            $date: currentDate,
          },
          updatedAt: {
            $date: currentDate,
          },
          __v: 0,
        };

        results.push(formattedResult);
        console.log(`  ✅ Successfully processed VIN: ${record.vin}`);
        console.log("formattedResult", formattedResult);
      } catch (error) {
        console.error(`  ❌ Error processing VIN ${record.vin}:`, error);
        continue;
      }
    }

    // Save results to output file
    console.log(
      `\n💾 Saving ${results.length} formatted records to output.json...`
    );
    const jsonOutput = JSON.stringify(results, null, 2);
    await fs.writeFile(outputFilePath, jsonOutput, "utf8");

    console.log("🎉 Processing completed successfully!");
    console.log(
      `📊 Processed ${results.length} out of ${inputData.length} records`
    );
    console.log(`📁 Output saved to: ${outputFilePath}`);
  } catch (error) {
    console.error("❌ Error in processing:", error);
    throw error;
  }
};

// Run the function if this file is executed directly
if (require.main === module) {
  processVinData()
    .then(() => {
      console.log("✨ All done!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Failed:", error);
      process.exit(1);
    });
}
