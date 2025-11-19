import fetch from "node-fetch";
import config from "../config";

const VIN_API_KEY = config.vinApiKey!;
const VIN_API_BASE_URL = config.vinBaseUrl!;

const planToType = {
  basic: 1,
  standard: 2,
  premium: 3,
} as const;

type VinReportStatus = "processing" | "completed" | "failed";

export const getPaidVinDetailsByVinNumber = async (
  vin: string,
  email: string,
  plan: "basic" | "standard" | "premium"
): Promise<{ success: boolean; status: VinReportStatus; data?: any }> => {
  try {
    const type = planToType[plan];

    // Step 1: Request report
    const initiateRes = await fetch(
      `${VIN_API_BASE_URL}/report/request?vin=${vin}&type=${type}`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "api-key": VIN_API_KEY,
        },
      }
    );
    
    if (!initiateRes.ok) {
      console.error("Failed to initiate report");
      return { success: false, status: "failed" };
    }

    const initiateData = await initiateRes.json();
    console.log("intialres : ",initiateData);
    const reportId = initiateData?.data?.report_id;

    if (!reportId) {
      console.error("Missing report_id");
      return { success: false, status: "failed" };
    }

    // Step 2: Poll for completion
    let status = "processing";
    const maxAttempts = 10;
    let attempts = 0;

    while (status !== "completed" && attempts < maxAttempts) {
      await new Promise((res) => setTimeout(res, 3000));

      const statusRes = await fetch(
        `${VIN_API_BASE_URL}/report/status?report_id=${reportId}`,
        {
          method: "GET",
          headers: {
            accept: "application/json",
            "api-key": VIN_API_KEY,
          },
        }
      );
      const statusJson = await statusRes.json();
      console.log("statusRes : ",statusJson);

      if (!statusRes.ok || statusJson.status !== "success") {
        console.error("Error fetching report status");
        return { success: false, status: "failed" };
      }

      status = statusJson?.data?.status || "processing";
      attempts++;
    }

    if (status !== "completed") {
      return { success: true, status: "processing" };
    }

    // Step 3: Retrieve final report
    const reportRes = await fetch(
      `${VIN_API_BASE_URL}/report/retrieve?report_id=${reportId}&format=json`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "api-key": VIN_API_KEY,
        },
      }
    );

    if (!reportRes.ok) {
      console.error("Failed to retrieve report");
      return { success: false, status: "failed" };
    }
    const reportData = await reportRes.json();
    console.log("reportres : ",reportData);
    const reportVehicleData = reportData?.data?.vehicle;

    if (!reportVehicleData) {
      return { success: true, status: "processing" };
    }

    return {
      success: true,
      status: "completed",
      data: reportData,
    };

  } catch (error) {
    console.error("Error during VIN report fetch:", error);
    return { success: false, status: "failed" };
  }
};
