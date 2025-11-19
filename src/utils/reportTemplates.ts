/**
 * JSON Templates for Vehicle Reports
 * These templates will be sent to OpenAI to format raw API data into structured, explained JSON
 */

// Basic Report Template (GET /vin/v2/index API)
export const BASIC_REPORT_TEMPLATE = {
  report_type: "basic",
  vin: "VIN number",
  matching_mode: "Matching mode indicator (1 = Standard model, can be ignored)",
  cid: "Vehicle configuration ID for detailed specification queries",
  vehicle_identification: {
    brand_name: "Brand name (e.g., 荣威 = Roewe, no object structure)",
    series_name: "Vehicle series name (no object structure)",
    name: "Complete model name with trim level (no object structure)",
    year: "Model year (no object structure)",
    manufacturer: "Manufacturing company name (no object structure)",
  },
  specifications: {
    engine: {
      displacement_ml:
        "Engine displacement in milliliters (no object structure)",
      displacement: "Engine displacement in liters (no object structure)",
      engine_model: "Engine model code (no object structure)",
      fuel_type:
        "Fuel type (汽油 = Gasoline, 柴油 = Diesel, 电动 = Electric, no object structure)",
      fuel_grade:
        "Required fuel grade (e.g., 92号 = 92 Octane, no object structure)",
      emission_standard:
        "Emission standard (e.g., 国VI = China VI, no object structure)",
      fuel_consumption:
        "Official fuel consumption rating (L/100km, no object structure)",
    },
    transmission: {
      gearbox: "Transmission description (no object structure)",
      geartype:
        "Transmission type (e.g., 湿式双离合变速箱 = Wet Dual-Clutch Transmission, no object structure)",
      gearbox_number:
        "Transmission identification number (no object structure)",
      driven_type:
        "Drive type (前置前驱 = Front-wheel drive, 前置四驱 = All-wheel drive, no object structure)",
    },
    dimensions: {
      length: "Vehicle length in millimeters (no object structure)",
      width: "Vehicle width in millimeters (no object structure)",
      height: "Vehicle height in millimeters (no object structure)",
      wheelbase: "Wheelbase in millimeters (no object structure)",
      front_track: "Front track width in millimeters (no object structure)",
      rear_track: "Rear track width in millimeters (no object structure)",
    },
    weight_and_capacity: {
      curb_weight: "Empty vehicle weight in kilograms (no object structure)",
      max_weight: "Maximum loaded weight in kilograms (no object structure)",
      seating_capacity: "Number of seats (no object structure)",
      door_count: "Number of doors (no object structure)",
    },
    tires: {
      front_tire_size: "Front tire size specification (no object structure)",
      rear_tire_size: "Rear tire size specification (no object structure)",
    },
    chassis: {
      chassis_number: "Chassis identification number (no object structure)",
    },
  },
  vehicle_classification: {
    body_style:
      "Body style (SUV, 轿车 = Sedan, 掀背车 = Hatchback , no object structure ) ",
    vehicle_class:
      "Vehicle size class (紧凑型 = Compact, 中型 = Mid-size, 大型 = Full-size , no object structure)",
    is_commercial:
      "Whether it's a commercial vehicle (1 = Yes, 0 = No , no object structure)",
  },
  market_information: {
    msrp: "Manufacturer's suggested retail price (no object structure)",
    market_date: "Market launch date (no object structure)",
    production_end_date:
      "Production end date (if applicable, no object structure)",
    stop_date: "Production stop date (no object structure)",
  },
  alternative_models: [
    {
      model_id: "Alternative model ID (cid) (no object structure)",
      brand_name: "Brand name (no object structure)",
      series_name: "Series name (no object structure)",
      model_name: "Complete model name (no object structure)",
    },
  ],
};

// Standard Report Template (GET /car_insurance_v2/v1/index API)
export const STANDARD_REPORT_TEMPLATE = {
  report_type: "standard",
  vin: "VIN number",
  vehicle_overview: {
    car_type: "Vehicle model type (no object structure)",
    fuel_type: "Fuel type (no object structure)",
    type_name: "Category name (no object structure)",
    displacement: "Engine displacement (no object structure)",
    color: "Vehicle color (no object structure)",
    engine_number: "Engine serial number (no object structure)",
  },
  registration_info: {
    initial_registration_date: "First registration date (no object structure)",
    vehicle_age_months: "Vehicle age in months (no object structure)",
    market_price: "New vehicle market price (no object structure)",
    current_used_price:
      "Current used car estimated value (no object structure)",
  },
  insurance_status: {
    commercial_policy: {
      status: "Commercial insurance status",
      days_remaining:
        "Days until commercial policy expires (null = no active policy)",
      explanation:
        "Format interpretation: '1:78' means commercial insurance with 78 days remaining",
    },
    compulsory_policy: {
      status: "Compulsory insurance status",
      days_remaining:
        "Days until compulsory policy expires (null = no active policy)",
      explanation:
        "Format interpretation: '3:78' means compulsory insurance with 78 days remaining",
    },
    is_car_damage_insured:
      "Whether vehicle damage insurance was purchased (1 = Yes, 0 = No)",
    is_insurance_continuous:
      "Whether insurance has been continuous (1 = Continuous, 0 = Discontinuous)",
    can_purchase_liability:
      "Whether liability insurance can be purchased (Yes/No)",
    can_purchase_extended:
      "Whether extended warranty can be purchased (Yes/No)",
    has_lapsed: "Whether insurance has lapsed (1 = Yes, 0 = No)",
    lapse_duration: "Insurance lapse time description",
  },
  claims_history: {
    commercial_claims_count: "Commercial insurance claims in last 5 years",
    compulsory_claims_count: "Compulsory insurance claims in last 5 years",
    commercial_transfers: "Number of commercial insurance transfers",
    compulsory_transfers: "Number of compulsory insurance transfers",
    explanation: "Format 'A:3' means A=commercial insurance, 3=claim count",
  },
  accident_analysis: {
    major_accident_indicators: {
      collision:
        "Major collision accident (A:0 = { code:A , value:0 } , object structure)",
      fire_self_ignition:
        "Fire or self-ignition (B:0 = { code:B , value:0 } , object structure)",
      water_damage:
        "Water damage/flood (C:0 = { code:C , value:0 } , object structure)",
      theft: "Theft record (D:0 = { code:D , value:0 } , object structure)",
      explanation: "Format 'A:0,B:0,C:0,D:0' where 1=Yes, 0=No for each type",
      summary_of_major_accident_indicators: "string (summary of major accident indicators percentage and indicator names analysis of collision , fire , water damage , theft , no object structure)",
    },
    damage_parts: {
      damaged_areas: [
        {
          area_code: "string (1-13, see area_codes mapping)",
          area_name: "string (translated area name)",
          damage_count: "number (occurrence count)",
          damage_severity: "string (if available: minor/moderate/severe)",
        },
      ],
      summary_of_damaged_areas: "string (summary of damaged areas percentage and area names if damaged_areas is not empty , no object structure)",
      total_damaged_areas: "number (total number of different areas damaged)",
      area_codes: {
        "1": "Front",
        "2": "Rear",
        "3": "Top",
        "4": "Bottom",
        "5": "Front left",
        "6": "Rear left",
        "7": "Middle left",
        "8": "Front right",
        "9": "Rear right",
        "10": "Middle right",
        "11": "Interior",
        "12": "Entire vehicle",
        "13": "Unknown",
      },
      explanation:
        "Parse raw format '5:1,6:1' into structured array with area names and counts",
    },
    risk_assessment: {
      accident_count: "Total number of accidents",
      risk_level:
        "Vehicle risk level assessment ( compare with risk_levels and give one of the risk_levels and format it english short form , no object structure)",
      risk_level_explanation:
        "Risk level explanation from selected risk_levels with full explanation given in risk_levels (no object structure)",
      risk_levels: {
        低: `1. Vehicle's current commercial insurance is valid and continuous; 2.
Vehicle has no water damage, fire, theft, or major accident records; 3.
Vehicle's single accident compensation amount versus vehicle value ratio
is less than or equal to 5%`,
        一般: `1. Vehicle's commercial insurance is continuous; 2. Vehicle has no water
damage, fire, theft, or major accident records; 3. Vehicle's single accident
compensation amount versus vehicle value ratio is greater than 5% but
less than or equal to X%. OR 1. Vehicle's commercial insurance is not
continuous; 2. Vehicle has no water damage, fire, theft, or major accident
records; 3. Vehicle's single accident compensation amount versus vehicle
value ratio is less than or equal to X%`,
        中: `Vehicle's single accident compensation amount versus vehicle value ratio

is greater than X% but less than or equal to 45%`,
        高: `Vehicle's single accident compensation amount versus vehicle value ratio

is greater than 45% but less than or equal to 80%`,
        很高: `Vehicle's single accident compensation amount versus vehicle value ratio

is greater than 45% but less than or equal to 80%`,
      },
      max_damage_ratio:
        "Maximum vehicle damage insurance loss ratio(from risk_levels) , only give the number not the percentage",
      comprehensive_score: "Overall vehicle damage insurance score",
    },
  },
  vehicle_status: {
    is_high_risk: "Whether on high-risk vehicle list (1 = Yes, 0 = No)",
    is_operational: "Whether used for commercial operations (1 = Yes, 0 = No)",
    emission_standard: "Vehicle emission standard",
    passenger_capacity: "Rated passenger capacity",
  },
  vehicle_commercial_info: {
    is_commercial: "Analyze the whole standard report and give the result of whether the vehicle is used for commercial operations ( response in english Yes or No) , no object structure",
    is_taxi: "Analyze the whole standard report and give the result of whether the vehicle is used for taxi operations ( response in english Yes or No) , no object structure",
  }
};

// Premium Report Template (GET /car_care/v1/index API)
export const PREMIUM_REPORT_TEMPLATE = {
  report_type: "premium",
  vin: "VIN number",
  engine_number: "Engine number (if provided)",
  maintenance_overview: {
    order_id: "Maintenance query order ID",
    brand_id: "Vehicle brand ID",
    query_status: "Query processing status (0=Processing, 1=Success, 2=Failed)",
  },
  maintenance_summary: {
    last_service_date: "Most recent maintenance visit date (Unix timestamp)",
    last_maintenance_date: "Most recent maintenance work date (Unix timestamp)",
    last_recorded_mileage: "Last recorded odometer reading",
    last_repair_time: "Last repair service time (Unix timestamp)",
    total_service_visits: "Total number of service center visits",
  },
  vehicle_condition_flags: {
    appearance_repaired:
      "Whether vehicle appearance has been repaired (1 = Yes, 0 = No)",
    structure_repaired:
      "Whether vehicle structure has been repaired (1 = Yes, 0 = No)",
    important_parts_repaired:
      "Whether important parts have been repaired (1 = Yes, 0 = No)",
    water_damage: "Whether vehicle has water damage history (1 = Yes, 0 = No)",
    fire_damage: "Whether vehicle has fire damage history (1 = Yes, 0 = No)",
    mileage_normal: "Whether odometer reading appears normal (1 = Yes, 0 = No)",
  },
  maintenance_records: [
    {
      service_date: "Date of maintenance service (Unix timestamp)",
      service_type:
        "Type of maintenance performed (维修 = Repair, 保养 = Maintenance)",
      service_description: "Detailed description of work performed",
      parts_materials: "Parts and materials used",
      service_mileage: "Vehicle mileage at time of service",
      service_location: "Service center or shop information",
    },
  ],
  maintenance_categories: {
    routine_maintenance: "Regular scheduled maintenance services",
    repairs: "Repair work and part replacements",
    warranty_work: "Warranty-covered repairs and services",
    recall_work: "Manufacturer recall-related services",
  },
  service_patterns: {
    maintenance_frequency: "How often vehicle receives maintenance",
    preferred_service_locations: "Most frequently used service centers",
    maintenance_consistency: "Whether maintenance follows recommended schedule",
  },
};

// PREMIUM INITIAL REPORT TEMPLATE (Phase 1: Vehicle Five Details + Order Request)
export const PREMIUM_INITIAL_TEMPLATE = {
  report_type: "premium_initial",
  vin: "VIN number",
  vehicle_details: {
    chassis_number: "Vehicle chassis identification number",
    engine_number: "Engine identification number",
    brand_name: "Vehicle brand name",
    brand_model: "Complete vehicle model designation",
    initial_registration_date: "Date of first vehicle registration",
  },
  maintenance_order: {
    order_id: "Maintenance query order ID for tracking",
    brand_id: "Vehicle brand ID for maintenance system",
    price: "Cost for maintenance records query (in CNY, convert to USD)",
    status: "Current order status (processing/completed/failed)",
    estimated_completion: "Estimated time for maintenance data completion",
  },
  query_info: {
    license_plate: "License plate number used for query (if provided)",
    engine_used_for_query: "Engine number used in maintenance lookup",
    callback_url: "Notification URL for completion callback (if provided)",
  },
};

// PREMIUM FINAL REPORT TEMPLATE (Phase 2: Completed Maintenance Records)
export const PREMIUM_FINAL_TEMPLATE = {
  report_type: "premium_final",
  vin: "VIN number",
  engine_number: "Engine identification number",
  maintenance_overview: {
    order_id: "Maintenance query order ID , no object structure",
    brand_id: "Vehicle brand ID , no object structure",
    query_status: "Final query status (0=Processing, 1=Success, 2=Failed)",
    result_status: "Detailed result status from maintenance system , no object structure",
  },
  maintenance_summary: {
    last_service_date: "Most recent maintenance visit date (Unix timestamp) , no object structure",
    last_maintenance_date: "Most recent maintenance work date (Unix timestamp) , no object structure",
    last_recorded_mileage: "Last recorded odometer reading (kilometers) , no object structure",
    last_repair_time: "Last repair service time (Unix timestamp) , no object structure",
    total_service_visits: "Total number of service center visits , no object structure",
    total_records_found: "Total maintenance records discovered , no object structure",
  },
  vehicle_condition_flags: {
    appearance_repaired:
      "Whether vehicle appearance has been repaired (1 = Yes, 0 = No , object structure , { code:1/0 , value:Yes/No })",
    structure_repaired:
      "Whether vehicle structure has been repaired (1 = Yes, 0 = No , object structure , { code:1/0 , value:Yes/No })",
    important_parts_repaired:
      "Whether important parts have been repaired (1 = Yes, 0 = No , object structure , { code:1/0 , value:Yes/No } )",
    water_damage: "Whether vehicle has water damage history (1 = Yes, 0 = No , object structure ,  { code:1/0 , value:Yes/No }",
    fire_damage: "Whether vehicle has fire damage history (1 = Yes, 0 = No ,  object structure , { code:1/0 , value:Yes/No })",
    mileage_normal: "Whether odometer reading appears normal (1 = Yes, 0 = No , object structure , { code:1/0 , value:Yes/No })",
  },
  maintenance_records: [
    {
      service_date:
        "Date of maintenance service (Unix timestamp → readable date)",
      service_type:
        "Type of maintenance performed (维修 = Repair, 保养 = Maintenance, 检查 = Inspection)",
      service_description:
        "Detailed description of work performed (translate Chinese)",
      parts_materials: "Parts and materials used (translate technical terms)",
      service_mileage: "Vehicle mileage at time of service",
      service_location:
        "Service center or shop information (translate Chinese)",
      cost_amount: "Cost of service (convert CNY to USD if provided)",
      warranty_status: "Whether work was under warranty",
      technician_notes: "Additional technical notes (translate Chinese)",
    },
  ],
  maintenance_categories: {
    routine_maintenance:
      "Regular scheduled maintenance services count and details",
    repairs: "Repair work and part replacements count and details",
    warranty_work: "Warranty-covered repairs and services count and details",
    recall_work: "Manufacturer recall-related services count and details",
    inspections: "Safety and emissions inspections count and details",
  },
  service_patterns: {
    maintenance_frequency:
      "How often vehicle receives maintenance (monthly/yearly)",
    preferred_service_locations:
      "Most frequently used service centers with names",
    maintenance_consistency: "Whether maintenance follows recommended schedule",
    cost_analysis: "Average maintenance costs and trends over time",
    mileage_intervals: "Typical mileage intervals between services",
  },
};

/**
 * Get the appropriate template based on report type
 */
export const getReportTemplate = (
  reportType:
    | "basic"
    | "standard"
    | "premium"
    | "premium_initial"
    | "premium_final"
) => {
  switch (reportType) {
    case "basic":
      return BASIC_REPORT_TEMPLATE;
    case "standard":
      return STANDARD_REPORT_TEMPLATE;
    case "premium":
      return PREMIUM_REPORT_TEMPLATE; // Legacy - keep for backward compatibility
    case "premium_initial":
      return PREMIUM_INITIAL_TEMPLATE;
    case "premium_final":
      return PREMIUM_FINAL_TEMPLATE;
    default:
      throw new Error(`Invalid report type: ${reportType}`);
  }
};

/**
 * Generate OpenAI prompt for formatting raw API data using templates
 */
export const generateFormattingPrompt = (
  rawData: any,
  reportType:
    | "basic"
    | "standard"
    | "premium"
    | "premium_initial"
    | "premium_final"
) => {
  const template = getReportTemplate(reportType);

  return `
You are a professional automotive data processor. Format the following raw API data using the provided template structure and explanations.

CRITICAL RULE: NEVER CHANGE JSON KEY NAMES! Use the exact key names specified in the template mapping below.

INSTRUCTIONS:
1. Use the template structure to organize the raw data
2. Map ALL fields from raw data to appropriate template sections using EXACT key names from mapping
3. Translate all Chinese text to English using automotive terminology
4. Convert currency values from Chinese Yuan to USD (rate use current exchange rate) but keep original key names
5. Explain coded values using the template explanations
6. For numeric codes, provide both the code and its meaning
7. Add explanatory text for technical terms
8. Ensure all fields are properly categorized according to template
9. If a field is missing in raw data, omit it from output
10. Return only valid JSON with no additional text
11. NEVER add suffixes like "_usd", "_converted", etc. to key names

FIELD MAPPING RULES:
Basic Report Raw Fields → Template Mapping:
- vin → vin
- matching_mode → matching_mode  
- is_commercial → vehicle_classification.is_commercial
- cid → cid
- brand_name → vehicle_identification.brand_name
- series_name → vehicle_identification.series_name
- name → vehicle_identification.name
- year → vehicle_identification.year
- manufacturer → vehicle_identification.manufacturer
- price → market_information.msrp
- market_date → market_information.market_date
- stop_date → market_information.stop_date
- gearbox → specifications.transmission.gearbox
- geartype → specifications.transmission.geartype
- gearbox_number → specifications.transmission.gearbox_number
- driven_type → specifications.transmission.driven_type
- engine_model → specifications.engine.engine_model
- displacement_ml → specifications.engine.displacement_ml
- displacement → specifications.engine.displacement
- rlxs → specifications.engine.fuel_type
- ryxh → specifications.engine.fuel_grade
- nedczhyh → specifications.engine.fuel_consumption
- effluent_standard → specifications.engine.emission_standard
- scale → vehicle_classification.vehicle_class
- csjg → vehicle_classification.body_style
- cms → specifications.weight_and_capacity.door_count
- zws → specifications.weight_and_capacity.seating_capacity
- length → specifications.dimensions.length
- width → specifications.dimensions.width
- high → specifications.dimensions.height
- wheelbase → specifications.dimensions.wheelbase
- trackfront → specifications.dimensions.front_track
- trackrear → specifications.dimensions.rear_track
- full_weight → specifications.weight_and_capacity.curb_weight
- full_weight_max → specifications.weight_and_capacity.max_weight
- front_tyre_size → specifications.tires.front_tire_size
- rear_tyre_size → specifications.tires.rear_tire_size
- chassis_number → specifications.chassis.chassis_number
- model_list → alternative_models

Standard Report Raw Fields → Template Mapping:
- vin → vin
- car_type → vehicle_overview.car_type
- fuel_type → vehicle_overview.fuel_type
- type_name → vehicle_overview.type_name
- displacement → vehicle_overview.displacement
- color → vehicle_overview.color
- engine → vehicle_overview.engine_number
- record_date → registration_info.initial_registration_date
- market_price → registration_info.market_price
- used_car_price → registration_info.current_used_price
- car_age → registration_info.vehicle_age_months
- commercial_policy_time → insurance_status.commercial_policy
- compulsory_policy_time → insurance_status.compulsory_policy
- is_car_damage → insurance_status.is_car_damage_insured
- is_coninsure → insurance_status.is_insurance_continuous
- is_liability_available → insurance_status.can_purchase_liability
- is_extend_available → insurance_status.can_purchase_extended
- is_tuobao → insurance_status.has_lapsed
- tuobao_time → insurance_status.lapse_duration
- commercial_policy_danger_count → claims_history.commercial_claims_count
- compulsory_policy_danger_count → claims_history.compulsory_claims_count
- commercial_policy_transfer_count → claims_history.commercial_transfers
- compulsory_policy_transfer_count → claims_history.compulsory_transfers
- major_accident → accident_analysis.major_accident_indicators
- loss_part → accident_analysis.damage_parts
- isMajorAccident_data → accident_analysis.risk_assessment.accident_count
- isMajorAccident_level → accident_analysis.risk_assessment.risk_level
- compensation_ratio → accident_analysis.risk_assessment.max_damage_ratio
- total → accident_analysis.risk_assessment.comprehensive_score
- is_highrisk_vehicle → vehicle_status.is_high_risk
- is_operation → vehicle_status.is_operational
- effluent_standard → vehicle_status.emission_standard
- rated_capacity → vehicle_status.passenger_capacity

Premium Initial Report Raw Fields → Template Mapping:
- vin → vin
- vehicleFiveDetails.chassis_number → vehicle_details.chassis_number
- vehicleFiveDetails.engine_number → vehicle_details.engine_number
- vehicleFiveDetails.brand_name → vehicle_details.brand_name
- vehicleFiveDetails.brand_model → vehicle_details.brand_model
- vehicleFiveDetails.initial_registration_date → vehicle_details.initial_registration_date
- maintenance.order_id → maintenance_order.order_id
- maintenance.brand_id → maintenance_order.brand_id
- maintenance.price → maintenance_order.price
- maintenance.status → maintenance_order.status
- license_plate → query_info.license_plate
- engine → query_info.engine_used_for_query
- notify_url → query_info.callback_url

Premium Final Report Raw Fields → Template Mapping:
- order_id → maintenance_overview.order_id
- result_status → maintenance_overview.result_status
- vin → vin
- engine → engine_number
- brand_id → maintenance_overview.brand_id
- result.appearance_is_repair → vehicle_condition_flags.appearance_repaired
- result.structure_is_repair → vehicle_condition_flags.structure_repaired
- result.important_parts_is_repair → vehicle_condition_flags.important_parts_repaired
- result.car_is_water → vehicle_condition_flags.water_damage
- result.car_is_fire → vehicle_condition_flags.fire_damage
- result.kilomete_is_normal → vehicle_condition_flags.mileage_normal
- result.last_kilometer → maintenance_summary.last_recorded_mileage
- result.last_to_shop_time → maintenance_summary.last_service_date
- result.last_maintain_time → maintenance_summary.last_maintenance_date
- result.last_repair_time → maintenance_summary.last_repair_time
- result.content → maintenance_records
- result.content.length → maintenance_summary.total_records_found

SPECIAL PROCESSING RULES:
1. For damage_parts.damaged_areas: Parse raw string format (e.g., "5:1,6:1") into structured array:
   - Split by comma to get individual damage entries
   - For each entry (e.g., "5:1"), split by colon to get area_code and damage_count
   - Map area_code to area_name using area_codes reference
   - Return array of objects with area_code, area_name, damage_count
   - If no damage data, return empty array []
   
2. For major_accident_indicators: Parse format "A:0,B:0,C:0,D:0" into structured object:
   - A = collision, B = fire_self_ignition, C = water_damage, D = theft
   - Convert 0/1 to boolean or descriptive text

TEMPLATE STRUCTURE:
${JSON.stringify(template, null, 2)}

RAW API DATA TO FORMAT:
${JSON.stringify(rawData, null, 2)}

Format this data according to the template structure, mapping all raw fields to the appropriate template sections, translating Chinese to English and explaining all coded values.
`;
};

/**
 * Helper function to format raw API data using OpenAI with templates
 */
export const formatReportWithTemplate = async (
  rawData: any,
  reportType: "basic" | "standard" | "premium",
  openAIFunction: (prompt: string) => Promise<any>
) => {
  try {
    const prompt = generateFormattingPrompt(rawData, reportType);
    const formattedData = await openAIFunction(prompt);

    console.log(
      `✅ Successfully formatted ${reportType} report using template`
    );
    return formattedData;
  } catch (error) {
    console.error(`Error formatting ${reportType} report:`, error);
    return rawData; // Return original data on error
  }
};
