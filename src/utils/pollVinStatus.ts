import { PaidUserReport } from "../models/paidUserReport.model";
import { getPaidVinDetailsByVinNumber } from "./PaidvinDecoder";
import { sendVinReportByEmail } from "./emailSender";

export const pollVinStatus = async () => {
  try {
    const processingReports = await PaidUserReport.find({ status: "processing" });

    for (const report of processingReports) {
      const vin = report.vin;
      const email = report.email;
      const plan = report.plan as "basic" | "standard" | "premium";

      console.log(`Polling VIN status for ${vin}...`);

      const vinResult = await getPaidVinDetailsByVinNumber(vin, email, plan);
      if (!vinResult?.success) {
        console.warn(`VIN ${vin} still processing or failed to retrieve`);
        continue;
      }

      const reportData = vinResult.data;
      if (reportData.status === "processing") {
        continue; // Still not ready
      }

      report.reportData = reportData;
      report.status = "completed";
      report.reportId = reportData.report_id;
      await report.save();

      await sendVinReportByEmail(email, vin, reportData, plan);
      console.log(`✅ Completed VIN report for ${vin} and sent email.`);
    }
  } catch (err) {
    console.error("Error polling VIN status:", err);
  }
};
