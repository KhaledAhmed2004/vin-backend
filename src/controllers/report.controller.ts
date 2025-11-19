
import UserReport from "../models/userReport.model";
import { PaidUserReport } from "../models/paidUserReport.model";
import { Request, Response } from "express";
import mongoose from "mongoose";

export const getUserReportsByEmail = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { email } = req.params;

  try {
    const freeReports = await UserReport.find({ email });
    const paidReports = await PaidUserReport.find({ email });
    return res.status(200).json({
      success: true,
      data: {
        freeReports,
        paidReports,
      },
    });
  } catch (error) {
    console.error("Error fetching reports:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching reports",
    });
  }
};
export const getReportDetails = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { reportId } = req.params;
  const email = req.query.email as string;

  if (!reportId || !email) {
    return res.status(400).json({
      success: false,
      message: "Report ID and email are required",
    });
  }

  try {
    let report = null;
    const numericReportId = Number(reportId);
    // Try to find by MongoDB _id first
    try {
      // First, try to find in free reports using MongoDB _id
      report = await UserReport.findOne({ _id: reportId, email });

      // If not found in free reports, check paid reports using MongoDB _id
      if (!report) {
        report = await PaidUserReport.findOne({ _id: reportId, email });
      }
    } catch (idErr: any) {
      // If there's an error with the _id lookup (likely invalid ObjectId), continue to next lookup method
      console.log(
        "ID lookup failed, trying report_id lookup instead:",
        idErr.message
      );
    }

    // If not found by _id, try using reportData.report_id
    if (!report) {
      // Check free reports by report_id
      report = await UserReport.findOne({
        email,
        "reportData.report_id": reportId,
      });

      // If not found in free reports, check paid reports
      if (!report) {
        report = await PaidUserReport.findOne({
          email,
          "reportData.report_id": numericReportId,
        });
      }
      if (!report) {
        report = await PaidUserReport.findOne({
          email,
          _id: new mongoose.Types.ObjectId(reportId),
        });
      }
    }

    // If report still not found
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found or access denied",
      });
    }

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Error fetching report details:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching report details",
    });
  }
};
