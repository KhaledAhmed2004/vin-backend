import express from "express";
import {
  generateBasicReport,
  generateStandardReport,
  generatePremiumReport,
  getPremiumReportStatus,
  getPremiumReportResults,
  lookupByPlate,
  getMaintenanceBrands,
} from "../controllers/vin.controller";

const router = express.Router();

// Basic tier - Vehicle information only
router.post("/basic", generateBasicReport);

// Standard tier - Vehicle + Insurance information
router.post("/standard", generateStandardReport);

// Premium tier - Vehicle + Insurance + Maintenance (async)
router.post("/premium", generatePremiumReport);

// Premium report status and results
router.get("/premium/status/:orderId", getPremiumReportStatus);
router.get("/premium/results/:orderId", getPremiumReportResults);

// License plate lookup utility
router.post("/lookup/plate", lookupByPlate);

// Maintenance brands info
router.get("/maintenance/brands", getMaintenanceBrands);

export default router;
