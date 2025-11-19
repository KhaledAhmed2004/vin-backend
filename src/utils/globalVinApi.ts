import fetch from "node-fetch";
import config from "../config";
import { PaidUserReport } from "../models/paidUserReport.model";

const GLOBALVIN_API_KEY =
  process.env.GLOBALVIN_API_KEY || config.globalVinApiKey;
const GLOBALVIN_BASE_URL = "https://globalvin.co/v1/api";

// Rate limiting tracker
const rateLimitTracker = {
  requests: 0,
  lastReset: Date.now(),
  isLimited: false,
};

// Check rate limits (1000/hour, 100/minute)
const checkRateLimit = (): boolean => {
  const now = Date.now();
  const hoursPassed = (now - rateLimitTracker.lastReset) / (1000 * 60 * 60);

  if (hoursPassed >= 1) {
    rateLimitTracker.requests = 0;
    rateLimitTracker.lastReset = now;
    rateLimitTracker.isLimited = false;
  }

  if (rateLimitTracker.requests >= 950) {
    // Leave buffer
    rateLimitTracker.isLimited = true;
    return false;
  }

  return true;
};

// Helper function to make API calls with authentication
const makeGlobalVinRequest = async (endpoint: string, body: any = {}) => {
  if (!checkRateLimit()) {
    throw new Error("Rate limit exceeded. Please try again later.");
  }

  console.log("================================================");
  console.log("global vin body", body);
  console.log("================================================");

  const url = `${GLOBALVIN_BASE_URL}${endpoint}`;

  const requestOptions = {
    method: "POST",
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      api_key: GLOBALVIN_API_KEY,
      ...body,
    }),
  };

  try {
    const response = await fetch(url, requestOptions);
    rateLimitTracker.requests++;
    console.log("================================================");

    console.log("response", response);

    const data = await response.json();

    console.log("================================================");
    console.log("data", data);
    console.log("================================================");

    // Handle GlobalVIN error codes
    if (data.code !== 1) {
      // Special handling for "No records found" code
      if (
        data.code === 211702 ||
        data.code === 211402 ||
        data.code === 211704 ||
        data.code === 212202 || 
        data.code === 211403
      ) {
        return {
          code: data.code,
          msg: data.msg || "No records found",
          noDataFound: true,
          data: null,
        };
      }
      throw new Error(`GlobalVIN API Error ${data.code}: ${data.msg}`);
    }

    return data;
  } catch (error: any) {
    console.error("GlobalVin API error:", error);
    console.log("Global api call error", error);
    throw new Error("Failed to fetch data from GlobalVin API");
  }
};

/**
 * BASIC REPORT - Vehicle Information Only
 */
export const getBasicReport = async (vin: string) => {
  // if (!isValidVIN(vin)) {
  //   throw new Error(
  //     "Invalid VIN format. VIN must be 17 alphanumeric characters."
  //   );
  // }

  try {
    const data = await makeGlobalVinRequest("/vin", { vin });

    return {
      success: true,
      reportType: "basic",
      data: {
        ...data.data,
      },
    };
  } catch (error: any) {
    console.error("Basic report error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch basic report",
    };
  }
};

/**
 * STANDARD REPORT - Vehicle Information + Insurance Claims
 */
export const getStandardReport = async (vin: string) => {
  // if (!isValidVIN(vin)) {
  //   throw new Error(
  //     "Invalid VIN format. VIN must be 17 alphanumeric characters."
  //   );
  // }

  try {
    const data = await makeGlobalVinRequest("/insurance", { vin });

    // Check if no data was found
    if (data.noDataFound) {
      return {
        success: true,
        reportType: "standard",
        noDataFound: true,
        data: createNoDataStandardReport(vin),
      };
    }

    return {
      success: true,
      reportType: "standard",
      data: {
        ...data.data,
      },
    };
  } catch (error: any) {
    console.error("Standard report error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch standard report",
    };
  }
};

/**
 * GET VEHICLE FIVE DETAILS - Required for premium report
 */
export const getVehicleFiveDetails = async (vin: string) => {
  try {
    const data = await makeGlobalVinRequest("/car_five", { vin });

    // Check if no data was found
    if (data.noDataFound) {
      return {
        success: true,
        noDataFound: true,
        data: {
          vin,
          chassis_number: null,
          engine_number: null,
          brand_name: "No records found",
          initial_registration_date: "No records found",
          brand_model: "No records found",
        },
      };
    }

    return {
      success: true,
      data: {
        vin: data.data.vin,
        chassis_number: data.data.chassis_number,
        engine_number: data.data.engine_number,
        brand_name: data.data.brand_name,
        initial_registration_date: data.data.initial_registration_date,
        brand_model: data.data.brand_model,
      },
    };
  } catch (error: any) {
    console.error("Vehicle five details error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch vehicle five details",
    };
  }
};

/**
 * PREMIUM REPORT - Vehicle + Insurance + Maintenance (Async)
 */
export const requestPremiumReport = async (
  vin: string,
  options: {
    license_plate?: string;
    notify_url?: string;
  } = {}
) => {
  try {
    // Get vehicle five details to get engine number
    const vehicleFiveResult = await getVehicleFiveDetails(vin);

    console.log("vehicleFiveResult", vehicleFiveResult);

    // Request maintenance records using the new API
    const payload: any = { vin };

    if (vehicleFiveResult.data?.engine_number) {
      payload.engine = vehicleFiveResult.data.engine_number;
    }
    if (options?.license_plate) {
      payload.plate = options.license_plate;
    }
    if (options?.notify_url) {
      payload.notify_url = options.notify_url;
    }

    console.log("payload=================>", payload);

    const maintenanceRequest = await makeGlobalVinRequest(
      "/maintenance",
      payload
    );
    // Check if maintenance request has no data
    if (maintenanceRequest.noDataFound) {
      return {
        success: true,
        reportType: "premium",
        status: "no_data_found",
        noDataFound: true,
        data: {
          premium: createNoDataPremiumInitialReport(vin),
        },
      };
    }

    return {
      success: true,
      reportType: "premium",
      status: "processing",
      data: {
        premium: {
          vehicleFiveDetails: vehicleFiveResult.data || {},
          maintenance: {
            order_id: maintenanceRequest.data.order_id,
            brand_id: maintenanceRequest.data.brand_id,
            price: maintenanceRequest.data.price,
            status: "processing",
          },
        },
      },
      order_id: maintenanceRequest.data.order_id,
    };
  } catch (error: any) {
    console.error("Premium report request error:", error);
    return {
      success: false,
      error: error.message || "Failed to request premium report",
    };
  }
};

/**
 * GET PREMIUM REPORT RESULTS
 */
export const getPremiumReportResults = async (orderId: string) => {
  try {
    const data = await makeGlobalVinRequest("/maintenance/order", {
      order_id: orderId,
    });

    const maintenanceData = data.data;

    return {
      success: true,
      status: getMaintenanceStatus(maintenanceData.result_status),
      data: {
        order_id: maintenanceData.order_id,
        vin: maintenanceData.vin,
        engine: maintenanceData.engine,
        brand_id: maintenanceData.brand_id,
        result_status: maintenanceData.result_status,
        result: {
          appearance_is_repair: maintenanceData.result?.appearance_is_repair,
          last_kilometer: maintenanceData.result?.last_kilometer,
          structure_is_repair: maintenanceData.result?.structure_is_repair,
          important_parts_is_repair:
            maintenanceData.result?.important_parts_is_repair,
          content: maintenanceData.result?.content || [],
          last_to_shop_time: maintenanceData.result?.last_to_shop_time,
          last_maintain_time: maintenanceData.result?.last_maintain_time,
          car_is_water: maintenanceData.result?.car_is_water,
          kilomete_is_normal: maintenanceData.result?.kilomete_is_normal,
          last_repair_time: maintenanceData.result?.last_repair_time,
          car_is_fire: maintenanceData.result?.car_is_fire,
        },
        // Deprecated - keeping for backward compatibility
        maintenance_records: maintenanceData.result?.content || [],
        summary: {
          total_records: maintenanceData.result?.content?.length || 0,
          last_maintenance_date: maintenanceData.result?.last_maintain_time,
          last_repair_date: maintenanceData.result?.last_repair_time,
          vehicle_condition_flags: {
            appearance_repaired:
              maintenanceData.result?.appearance_is_repair === "1",
            structure_repaired:
              maintenanceData.result?.structure_is_repair === "1",
            important_parts_repaired:
              maintenanceData.result?.important_parts_is_repair === "1",
            water_damage: maintenanceData.result?.car_is_water === "1",
            fire_damage: maintenanceData.result?.car_is_fire === "1",
            kilometer_normal:
              maintenanceData.result?.kilomete_is_normal === "1",
          },
        },
      },
    };
  } catch (error: any) {
    console.error("Premium report results error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch premium report results",
    };
  }
};

/**
 * CHECK MAINTENANCE STATUS
 */
export const checkMaintenanceStatus = async (orderId: string) => {
  try {
    const data = await makeGlobalVinRequest(`/maintenance/status/${orderId}`);

    return {
      success: true,
      data: {
        order_id: data.data.order_id,
        status: data.data.status,
        status_code: data.data.status_code,
        progress: data.data.progress,
        records_found: data.data.records_found,
      },
    };
  } catch (error: any) {
    console.error("Maintenance status check error:", error);
    return {
      success: false,
      error: error.message || "Failed to check maintenance status",
    };
  }
};

/**
 * LICENSE PLATE LOOKUP
 */
export const lookupByLicensePlate = async (
  licensePlate: string,
  vehicleType: string
) => {
  try {
    const data = await makeGlobalVinRequest("/plate", {
      method: "POST",
      body: {
        license_plate: licensePlate,
        type: vehicleType,
      },
    });

    return {
      success: true,
      data: {
        license_plate: data.data.license_plate,
        vin: data.data.vin,
        brand_name: data.data.brand_name,
        engine: data.data.engine,
        record_date: data.data.record_date,
        model: data.data.model,
        is_operation_msg: data.data.is_operation_msg,
        type: data.data.type,
      },
    };
  } catch (error: any) {
    console.error("License plate lookup error:", error);
    return {
      success: false,
      error: error.message || "Failed to lookup license plate",
    };
  }
};

/**
 * GET MAINTENANCE BRANDS INFO
 */
export const getMaintenanceBrandsInfo = async () => {
  try {
    const data = await makeGlobalVinRequest("/maintenance/brands");
    return {
      success: true,
      data: data.data,
    };
  } catch (error: any) {
    console.error("Maintenance brands info error:", error);
    return {
      success: false,
      error: error.message || "Failed to fetch maintenance brands info",
    };
  }
};

// Helper functions
const getRiskAssessment = (level: string): string => {
  const riskLevels: { [key: string]: string } = {
    低: "Low: Good insurance history, no major accidents, <5% compensation ratio",
    一般: "General: Minor claims or discontinuous insurance, 5-15% compensation ratio",
    中: "Medium: Moderate accident compensation ratio (15-45%)",
    高: "High: High compensation ratio (45-80%)",
    很高: "Very High: Very high compensation ratio (>80%) or auction record",
  };
  return riskLevels[level] || "Unknown risk level";
};

const getMaintenanceStatus = (statusCode: number): string => {
  const statusMap: { [key: number]: string } = {
    0: "processing",
    1: "completed",
    2: "failed",
  };
  return statusMap[statusCode] || "unknown";
};

// Vehicle type codes for license plate lookup
export const VEHICLE_TYPE_CODES = {
  LARGE_VEHICLE: "01",
  SMALL_VEHICLE: "02",
  EMBASSY_VEHICLE: "03",
  CONSULATE_VEHICLE: "04",
  FOREIGN_VEHICLE: "05",
  FOREIGN_REGISTERED_VEHICLE: "06",
  STANDARD_MOTORCYCLE: "07",
  LIGHT_MOTORCYCLE: "08",
  LOW_SPEED_VEHICLE: "13",
  TRACTOR: "14",
  TRAILER: "15",
  DRIVING_SCHOOL_VEHICLE: "16",
  DRIVING_SCHOOL_MOTORCYCLE: "17",
  TEMPORARY_ENTRY_VEHICLE: "20",
  TEMPORARY_ENTRY_MOTORCYCLE: "21",
  TEMPORARY_TRANSIT_VEHICLE: "22",
  POLICE_VEHICLE: "23",
  POLICE_MOTORCYCLE: "24",
  NEW_ENERGY_LARGE_VEHICLE: "51",
  NEW_ENERGY_SMALL_VEHICLE: "52",
};

// Helper function to create "No records found" standard report
const createNoDataStandardReport = (vin: string) => {
  return {
    vin,
    car_type: "No records found",
    fuel_type: "No records found",
    type_name: "No records found",
    displacement: "No records found",
    color: "No records found",
    engine: "No records found",
    record_date: "No records found",
    market_price: "No records found",
    used_car_price: "No records found",
    car_age: "No records found",
    is_highrisk_vehicle: "No records found",
    commercial_policy_time: "No records found",
    compulsory_policy_time: "No records found",
    commercial_policy_danger_count: "No records found",
    compulsory_policy_danger_count: "No records found",
    is_car_damage: "No records found",
    is_coninsure: "No records found",
    is_liability_available: "No records found",
    is_tuobao: "No records found",
    major_accident: "No records found",
    isMajorAccident_data: "No records found",
    isMajorAccident_level: "No records found",
    is_operation: "No records found",
    total: "No records found",
    risk_assessment: "No records found",
    effluent_standard: "No records found",
    rated_capacity: "No records found",
    commercial_policy_transfer_count: "No records found",
    compulsory_policy_transfer_count: "No records found",
    loss_part: "No records found",
    compensation_ratio: "No records found",
    tuobao_time: "No records found",
    is_extend_available: "No records found",
  };
};

// Helper function to create "No records found" premium initial report
const createNoDataPremiumInitialReport = (vin: string) => {
  return {
    vin,
    vehicleFiveDetails: {
      chassis_number: "No records found",
      engine_number: "No records found",
      brand_name: "No records found",
      initial_registration_date: "No records found",
      brand_model: "No records found",
    },
    maintenance: {
      order_id: null,
      brand_id: "No records found",
      price: "No records found",
      status: "No records found",
      message: "No record found",
    },
  };
};

// Helper function to create "No records found" premium final report
const createNoDataPremiumFinalReport = (vin: string) => {
  return {
    order_id: null,
    vin,
    engine: "No records found",
    brand_id: "No records found",
    result_status: 211702,
    result: {
      appearance_is_repair: "No records found",
      last_kilometer: "No records found",
      structure_is_repair: "No records found",
      important_parts_is_repair: "No records found",
      content: [],
      last_to_shop_time: "No records found",
      last_maintain_time: "No records found",
      car_is_water: "No records found",
      kilomete_is_normal: "No records found",
      last_repair_time: "No records found",
      car_is_fire: "No records found",
    },
  };
};
