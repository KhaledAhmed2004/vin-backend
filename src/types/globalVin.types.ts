// GlobalVIN API Response Types

export interface GlobalVinApiResponse {
  code: number;
  msg: string;
  data: any;
}

export interface VehicleInfo {
  vin: string;
  brand_name: string;
  series_name: string;
  name: string;
  year: string;
  price: string;
  gearbox: string;
  engine_model: string;
  displacement: string;
  fuel_consumption: string;
  dimensions: {
    length: string;
    width: string;
    height: string;
    wheelbase: string;
  };
  manufacturer: string;
}

export interface InsuranceInfo {
  vin: string;
  engine: string;
  record_date: string;
  market_price: string;
  used_car_price: string;
  car_age: string;
  is_highrisk_vehicle: number;
  commercial_policy_danger_count: string;
  compulsory_policy_danger_count: string;
  major_accident: string;
  isMajorAccident_level: string;
  total: string;
  risk_assessment: string;
}

export interface MaintenanceRecord {
  content: string;
  material: string;
  maintain_type: string;
  kilometer: string;
  maintain_dateline: number;
  formatted_date: string;
  service_shop: string;
  cost: string;
  warranty: string;
}

export interface MaintenanceSummary {
  total_records: number;
  estimated_total_cost: string;
  vehicle_condition_flags: {
    water_damage: boolean;
    fire_damage: boolean;
    structure_repaired: boolean;
    mileage_normal: boolean;
  };
}

export interface MaintenanceInfo {
  order_id: string;
  brand_id?: number;
  price?: number;
  estimated_completion?: string;
  processing_note?: string;
  status: "processing" | "completed" | "failed";
  records?: MaintenanceRecord[];
  summary?: MaintenanceSummary;
}

export interface BasicReportData {
  reportType: "basic";
  vehicle: VehicleInfo;
}

export interface StandardReportData {
  reportType: "standard";
  vehicle: VehicleInfo;
  insurance: InsuranceInfo;
}

export interface PremiumReportData {
  reportType: "premium";
  vehicle: VehicleInfo;
  insurance: InsuranceInfo;
  maintenance: MaintenanceInfo;
}

export type ReportData =
  | BasicReportData
  | StandardReportData
  | PremiumReportData;

export interface ReportResponse {
  success: boolean;
  reportType?: "basic" | "standard" | "premium";
  status?: "processing" | "completed" | "failed";
  data?: ReportData;
  error?: string;
  order_id?: string;
}

export interface LicensePlateInfo {
  license_plate: string;
  vin: string;
  brand_name: string;
  engine: string;
  record_date: string;
  model: string;
  is_operation_msg: string;
  type: string;
}

export interface MaintenanceBrandsInfo {
  engine_required_brands: Array<{
    name: string;
    chinese: string;
    note: string;
  }>;
  manual_processing_hours: {
    open: string;
    close: string;
  };
}

export interface VehicleTypeCodes {
  [key: string]: string;
}

// Request interfaces
export interface BasicReportRequest {
  vin: string;
  email: string;
}

export interface StandardReportRequest {
  vin: string;
  email: string;
  plan?: string;
}

export interface PremiumReportRequest {
  vin: string;
  email: string;
  engine?: string;
  license_plate?: string;
  callback_url?: string;
  plan?: string;
}

export interface LicensePlateRequest {
  license_plate: string;
  vehicle_type: string;
}
