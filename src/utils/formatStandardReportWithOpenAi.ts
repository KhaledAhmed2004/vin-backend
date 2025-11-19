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
 * STEP 1: Analyze raw data and generate summary
 * Uses the exact prompt provided by the user for analysis
 */
export const analyzeStandardReportData = async (
  rawData: any
): Promise<string> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning empty analysis");
    return "OpenAI API key not available for analysis";
  }

  try {
    const analysisPrompt = `analyze the user input and give a summary based on the legend below, focus on accidents, parts damaged, and compensation and other information.
Whether it's on a high-risk vehicle list: 1 = Yes, 0 = No
commercial_policy_time
string
Commercial insurance policy countdown: Format "1:78" or "2:null"; 1 represents commercial insurance, 78 represents remaining days; null means no current policy
compulsory_policy_time
string
Compulsory insurance policy countdown: Format "3:78" or "4:null"; 3 represents compulsory insurance, 78 represents remaining days; null means no current policy
commercial_policy_danger_count
string
Commercial insurance claim count: Format "A:3"; A = commercial insurance, 3 = claim count; Note: 5-year claim history
compulsory_policy_danger_count
string
Compulsory insurance claim count: Format "B:3"; B = compulsory insurance, 3 = claim count; Note: 5-year claim history
compulsory_policy_transfer_count
string
Compulsory insurance transfer count: Format "2:1"; 2 represents compulsory insurance code; 1 represents transfer count
commercial_policy_transfer_count
string
Commercial insurance transfer count: Format "1:1"; 1 represents commercial insurance code; 1 represents transfer count
car_age 
string 
Vehicle age (months)
is_car_damage
int
Whether vehicle damage insurance has been purchased: 1 = Yes, 0 = No
is_coninsure
int
Whether insurance has been continuous: 1 = Continuous, 0 = Discontinuous
is_liability_available
string
Whether liability insurance can be purchased: "N" or "Y"
is_extend_available
string
Whether extended warranty insurance can be purchased: "N" or "Y"
is_tuobao
int
Whether the insurance has lapsed: 1 = Yes, 0 = No
tuobao_time
string
Insurance lapse time: "Within 15 days" / "Within 30 days"... (text description)
major_accident
string
Major accident indicator: "A:0,B:0,C:0,D:0" (see detailed explanation below)
loss_part
string
Damaged parts: (see detailed explanation below)
compensation_ratio
string
Maximum vehicle damage insurance loss ratio: "50%"
total
string
Comprehensive vehicle damage insurance score
effluent_standard
string
Emission standard
rated_capacity
string
Passenger capacity
isMajorAccident_data
string
Number of accidents
isMajorAccident_level
string
Accident level: "Low", "General", "Medium", "High", "Very High"
is_operation
string
Whether it's an operational vehicle: 1 = Yes, 0 = No
Major Accident (major_accident) Field Explanation:
Format: "A:0,B:0,C:0,D:0" 1 = Yes, 0 = No Interpretation: (Collision):(No), (Fire/Self-ignition):(No), ...
A = Collision
B = Fire/Self-ignition
C = Water damage
D = Theft
Note: The current parameter indicates that A, B, C, and D are all "No".
A's judgment standard indicates that the vehicle has experienced a total loss or the compensation ratio (underwriting amount / vehicle damage insurance amount) is greater than a certain ratio, which is then determined to be a major collision accident.
Damaged Parts (loss_part) Field Explanation:
Format: "5:1,6:1,7:1,8:1,10:1" Interpretation: (Collision part):(times), (Collision part):(times), ...
1.Front: Times
2.Rear: Times
3.Top: Times
4.Bottom: Times
5.Front left: Times
6.Rear left: Times
7.Middle left: Times
8.Front right: Times
9.Rear right: Times
10.Middle right: Times
11.Interior: Times
12.Entire vehicle: Times
13.null: Unknown times
Accident Level (isMajorAccident_level) Field Explanation:
Vehicle Risk Level
Explanation
Low
1. Vehicle's current commercial insurance is valid and continuous; 2. Vehicle has no water damage, fire, theft, or major accident records; 3. Vehicle's single accident compensation amount versus vehicle value ratio is less than or equal to 5%
General
1. Vehicle's commercial insurance is continuous; 2. Vehicle has no water damage, fire, theft, or major accident records; 3. Vehicle's single accident compensation amount versus vehicle value ratio is greater than 5% but less than or equal to X%. OR 1. Vehicle's commercial insurance is not continuous; 2. Vehicle has no water damage, fire, theft, or major accident records; 3. Vehicle's single accident compensation amount versus vehicle value ratio is less than or equal to X%
Medium
Vehicle's single accident compensation amount versus vehicle value ratio is greater than X% but less than or equal to 45%
High
Vehicle's single accident compensation amount versus vehicle value ratio is greater than 45% but less than or equal to 80%
Very High
Vehicle's single accident compensation amount versus vehicle value ratio is greater than 80% OR Vehicle has a disassembly/auction record

Raw data to analyze:
${JSON.stringify(rawData, null, 2)}`;

    console.log("🔍 Step 1: Analyzing raw data with OpenAI...");

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a professional automotive insurance data analyst. Analyze the provided raw data according to the legend and provide a comprehensive summary in English. Focus on accidents, parts damaged, compensation, and other important information. Keep prices in yuan as specified.",
        },
        {
          role: "user",
          content: analysisPrompt,
        },
      ],
      max_completion_tokens: 10000,
    });

    const analysisResult = completion.choices[0].message.content || "";

    console.log("✅ Step 1: Analysis completed successfully");
    return analysisResult;
  } catch (error) {
    console.error("OpenAI analysis error:", error);
    return "Error occurred during data analysis";
  }
};

/**
 * STEP 2: Update JSON template using analysis output
 * Takes the analysis from step 1 and populates the JSON template
 */
export const updateJSONTemplateWithAnalysis = async (
  analysisOutput: string,
  rawData: any
): Promise<any> => {
  if (!OPENAI_API_KEY) {
    console.warn("OpenAI API key not provided, returning default template");
    return getDefaultTemplate();
  }

  try {
    const templateUpdatePrompt = `You are tasked with updating a JSON template using the analysis data provided. Use the analysis output to populate the template with accurate information In English.

ANALYSIS OUTPUT:
${analysisOutput}

RAW DATA FOR REFERENCE:
${JSON.stringify(rawData, null, 2)}

JSON TEMPLATE TO UPDATE:
{
  "vehicle_history_check": {
    "theft": {
      "key": "theft",
      "flag": 0,
      "status": "No records found"
    },
    "flooded": {
      "key": "flooded",
      "flag": 0,
      "status": "No records found"
    },
    "burnt": {
      "key": "burnt",
      "flag": 0,
      "status": "No records found"
    },
    "accident": {
      "key": "accident",
      "flag": 0,
      "status": "No records found"
    },
    "taxi": {
      "key": "taxi",
      "flag": 0,
      "status": "No records found"
    },
    "commercial": {
      "key": "commercial",
      "flag": 0,
      "status": "No records found"
    },
    "parts_damage_check": {
      "key": "parts_damage_check",
      "flag": 0,
      "status": "No records found"
    },
    "odometer_check": {
      "key": "odometer_check",
      "flag": 0,
      "status": "No records found"
    },
    "price": {
      "key": "price",
      "flag": 0,
      "value": "No records found"
    },
    "vehicle_overview": {
      "car_type": {
        "key": "car_type",
        "flag": 0,
        "value": "No records found"
      },
      "fuel_type": {
        "key": "fuel_type",
        "flag": 0,
        "value": "No records found"
      },
      "type_name": {
        "key": "type_name",
        "flag": 0,
        "value": "No records found"
      },
      "displacement": {
        "key": "displacement",
        "flag": 0,
        "value": "No records found"
      },
      "color": {
        "key": "color",
        "flag": 0,
        "value": "No records found"
      },
      "engine_number": {
        "key": "engine_number",
        "flag": 0,
        "value": "No records found"
      }
    },
    "registration_info": {
      "initial_registration_date": {
        "key": "initial_registration_date",
        "flag": 0,
        "value": "No records found"
      },
      "vehicle_age_months": {
        "key": "vehicle_age_months",
        "flag": 0,
        "value": "No records found"
      },
      "market_price": {
        "key": "market_price",
        "flag": 0,
        "value": "No records found"
      },
      "current_used_price": {
        "key": "current_used_price",
        "flag": 0,
        "value": "No records found"
      }
    },
    "insurance_status_summary":{
        "key": "insurance_status_summary",
        "flag": 0,
        "value": "No records found"
    },
    "insurance_claim_summary":{
        "key": "insurance_claim_summary",
        "flag": 0,
        "value": "No records found"
    },
    "vehicle_status_summary":{
        "is_high_risk":{
            "key": "is_high_risk",
            "flag": 0,
            "value": "No records found"
        },
        "is_operational":{
            "key": "is_operational",
            "flag": 0,
            "value": "No records found"
        }
    }
  }
}

INSTRUCTIONS:
1. Use the whole (ANALYSIS OUTPUT ) to update the Json template
2. if there is no information, keep the original value/status as "No records found"
3. Important for theft, flooded, burnt, accident, taxi, commercial, parts_damage_check, odometer_check if there is no information, keep the original status as "No records found"
4. Keep in mind while analysis that If accident is data available then parts_damage_check data available and if parts_damage_check is data available then accident is data available
5. Return ONLY valid JSON, no additional text
6.Important no empty response

Update the template based on the analysis:`;

    console.log("🔧 Step 2: Updating JSON template with analysis...");

    const completion = await openai.chat.completions.create({
      model: "o4-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a JSON data processor. Update the provided template using the analysis data In English. Return only valid JSON with no additional text or formatting.",
        },
        {
          role: "user",
          content: templateUpdatePrompt,
        },
      ],
      max_completion_tokens: 10000,
      response_format: { type: "json_object" },
    });
    console.log("completion", completion);
    const updatedTemplateContent = completion.choices[0].message.content;

    try {
      const updatedTemplate = JSON.parse(updatedTemplateContent || "{}");
      console.log("✅ Step 2: JSON template updated successfully");
      return updatedTemplate;
    } catch (parseError) {
      console.error("Failed to parse updated template JSON:", parseError);
      console.log("Raw OpenAI Response:", updatedTemplateContent);
      return getDefaultTemplate();
    }
  } catch (error) {
    console.error("OpenAI template update error:", error);
    return getDefaultTemplate();
  }
};

/**
 * Main function: Complete two-step standard report formatting
 * Combines both steps into a single function call
 */
export const formatStandardReportWithTwoSteps = async (
  rawData: any
): Promise<any> => {
  try {
    console.log("🚀 Starting two-step standard report formatting...");

    // Step 1: Analyze the raw data
    const analysisOutput = await analyzeStandardReportData(rawData);

    console.log("analysisOutput", analysisOutput);

    // Step 2: Update JSON template with analysis
    const formattedReport = await updateJSONTemplateWithAnalysis(
      analysisOutput,
      rawData
    );

    console.log(
      "✅ Two-step standard report formatting completed successfully",
      formattedReport
    );

    return {
      analysis: analysisOutput,
      formatted_report: formattedReport,
      processing_steps: {
        step1_analysis: "completed",
        step2_template_update: "completed",
      },
    };
  } catch (error) {
    console.error("Error in two-step formatting process:", error);
    return {
      analysis: "Error occurred during analysis",
      formatted_report: getDefaultTemplate(),
      processing_steps: {
        step1_analysis: "failed",
        step2_template_update: "failed",
      },
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
};

/**
 * Helper function: Get default template structure
 */
const getDefaultTemplate = () => {
  return {
    vehicle_history_check: {
      theft: {
        key: "theft",
        flag: 0,
        status: "No records found",
      },
      flooded: {
        key: "flooded",
        flag: 0,
        status: "No records found",
      },
      burnt: {
        key: "burnt",
        flag: 0,
        status: "No records found",
      },
      accident: {
        key: "accident",
        flag: 0,
        status: "No records found",
      },
      taxi: {
        key: "taxi",
        flag: 0,
        status: "No records found",
      },
      commercial: {
        key: "commercial",
        flag: 0,
        status: "No records found",
      },
      parts_damage_check: {
        key: "parts_damage_check",
        flag: 0,
        status: "No records found",
      },
      odometer_check: {
        key: "odometer_check",
        flag: 0,
        status: "No records found",
      },
      price: {
        key: "price",
        flag: 0,
        value: "No records found",
      },
      vehicle_overview: {
        car_type: {
          key: "car_type",
          flag: 0,
          value: "No records found",
        },
        fuel_type: {
          key: "fuel_type",
          flag: 0,
          value: "No records found",
        },
        type_name: {
          key: "type_name",
          flag: 0,
          value: "No records found",
        },
        displacement: {
          key: "displacement",
          flag: 0,
          value: "No records found",
        },
        color: {
          key: "color",
          flag: 0,
          value: "No records found",
        },
        engine_number: {
          key: "engine_number",
          flag: 0,
          value: "No records found",
        },
      },
      registration_info: {
        initial_registration_date: {
          key: "initial_registration_date",
          flag: 0,
          value: "No records found",
        },
        vehicle_age_months: {
          key: "vehicle_age_months",
          flag: 0,
          value: "No records found",
        },
        market_price: {
          key: "market_price",
          flag: 0,
          value: "No records found",
        },
        current_used_price: {
          key: "current_used_price",
          flag: 0,
          value: "No records found",
        },
      },
      insurance_status_summary: {
        key: "insurance_status_summary",
        flag: 0,
        value: "No records found",
      },
      insurance_claim_summary: {
        key: "insurance_claim_summary",
        flag: 0,
        value: "No records found",
      },
      vehicle_status_summary: {
        is_high_risk: {
          key: "is_high_risk",
          flag: 0,
          value: "No records found",
        },
        is_operational: {
          key: "is_operational",
          flag: 0,
          value: "No records found",
        },
      },
    },
  };
};

/**
 * Export individual step functions for flexibility
 */
export {
  analyzeStandardReportData as stepOneAnalysis,
  updateJSONTemplateWithAnalysis as stepTwoTemplateUpdate,
  getDefaultTemplate as getStandardReportTemplate,
};
