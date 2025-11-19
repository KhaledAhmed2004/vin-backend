import cron from "node-cron";
import UserReport from "../models/userReport.model";
import { PaidUserReport } from "../models/paidUserReport.model";
import { sendEmail } from "../models/email.model";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const MAX_RETRIES = 3; // Retry up to 3 times per email
const BATCH_SIZE = 5; // Process max 5 emails per run
const EMAIL_DELAY = 60000; // 1 minute between emails

// Helper function to delay execution
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function send24HourReminderEmail(report: any) {
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Ready to unlock your complete VIN report?</h2>
      <p>Hi there,</p>
      <p>We noticed you viewed a VIN report for <strong>${
        report.vin
      }</strong> , but haven't purchased the full report yet.</p>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="color: #333; margin-top: 0;">What you're missing:</h3>
      </div>
      <h2>Vehicle Details</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Vehicle name</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${"*****"}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Brand name</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
          report?.reportData?.brand_name || "*****"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Manufacturer</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
          report?.reportData?.manufacturer || "*****"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Size</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${"*****"}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Year</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${"*****"}</td></tr>
      </table>
           <!-- Report Types Information -->
      <div style="margin-top: 30px; padding: 20px; background-color: #f8f9fa; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; gap: 2px; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 150px; padding: 10px; background-color: white; border-radius: 6px; text-align: left;">
            <h4 style="color: #6c63ff; margin: 0 0 10px 0; text-align: start;">Basic Report</h4>
            <ul style="list-style: none; padding: 0; margin: 0; font-size: 12px; color: #666;">
              <li>• Vehicle Specifications</li>
            </ul>
          </div>
          <div style="flex: 1; min-width: 150px; padding: 10px; background-color: white; border-radius: 6px; text-align: left;">
            <h4 style="color: #2196f3; margin: 0 0 10px 0; text-align: start;">Standard Report</h4>
            <ul style="list-style: none; padding: 0; margin: 0; font-size: 12px; color: #666;">
              <li>• Vehicle Specifications</li>
              <li>• Title Information</li>
              <li>• Accident Reports</li>
            </ul>
          </div>
          <div style="flex: 1; min-width: 150px; padding: 10px; background-color: white; border-radius: 6px; text-align: left;">
            <h4 style="color: #B22222; margin: 0 0 10px 0; text-align: start;">Premium Report</h4>
            <ul style="list-style: none; padding: 0; margin: 0; font-size: 12px; color: #666;">
              <li>• Vehicle Specifications</li>
              <li>• Title Information</li>
              <li>• Accident Reports</li>
              <li>• Maintenance Records in China if found</li>
            </ul>
          </div>
        </div>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <h3 style="color: #333;">Choose your plan:</h3>
        <div style="display: flex; justify-content: center; gap: 15px; flex-wrap: wrap;">
          <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${report.email}&plan=basic" 
             style="background-color: #6c63ff; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin: 5px;">
            Basic Plan - $1.99
          </a>
          <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${report.email}&plan=standard" 
             style="background-color: #2196f3; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin: 5px;">
            Standard Plan - $14.99
          </a>
          <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${report.email}&plan=premium" 
             style="background-color: #B22222; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin: 5px;">
            Premium Plan - $24.99
          </a>
        </div>
      </div>

      <p style="color: #666; font-size: 14px; margin-top: 30px;">
        Don't wait too long - vehicle history is crucial for making informed decisions!
      </p>
      
 
      
      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
        <p style="color: #888; font-size: 12px;">
          This email was sent because you requested a VIN report for ${
            report.vin
          }. 
          If you're no longer interested, you can ignore this email.
        </p>
        <p style="color: #888; font-size: 12px;">
          © ${new Date().getFullYear()} China Vin History. All rights reserved.
        </p>
      </div>
    </div>
  `;

  let attempt = 0;
  while (attempt < MAX_RETRIES) {
    try {
      await sendEmail(
        report.email,
        `Complete your VIN report for ${report.vin} - Important vehicle history awaits!`,
        htmlContent
      );

      // Update user report after successful send
      report.twentyFourHourReminderSent = true;
      await report.save();

      console.log(
        `[24h Reminder Job] Successfully sent email to ${report.email}`
      );
      return; // success, exit the retry loop
    } catch (error) {
      attempt++;
      console.error(
        `[24h Reminder Job] Failed attempt ${attempt} for ${report.email}`,
        error
      );

      if (attempt >= MAX_RETRIES) {
        console.error(
          `[24h Reminder Job] Giving up on ${report.email} after ${MAX_RETRIES} attempts.`
        );
      } else {
        await delay(60000); // wait 1 minute before retry
      }
    }
  }
}

export const start24HourReminderJob = () => {
  cron.schedule("30 * * * *", async () => {
    console.log("[24h Reminder Job] Running...");

    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      // Find users who created reports 24 hours ago but haven't:
      // 1. Received a 24-hour reminder yet
      // 2. Made any purchases (checked against PaidUserReport)
      const reports = await UserReport.find({
        createdAt: { $lte: twentyFourHoursAgo },
        twentyFourHourReminderSent: false,
      }).limit(BATCH_SIZE);

      console.log(
        `[24h Reminder Job] Found ${reports.length} potential candidates (max ${BATCH_SIZE} per run)`
      );

      let remindersSent = 0;

      for (let i = 0; i < reports.length; i++) {
        const report = reports[i];

        try {
          // Check if user has made any purchase for this VIN or email
          const hasPurchased = await PaidUserReport.findOne({
            $or: [
              { email: report.email, vin: report.vin },
              { email: report.email }, // Any purchase by this email
            ],
          });

          if (!hasPurchased) {
            await send24HourReminderEmail(report);
            remindersSent++;
            console.log(
              `[24h Reminder Job] Sent reminder to ${report.email} for VIN ${report.vin}`
            );
          } else {
            // Mark as sent so we don't check again
            report.twentyFourHourReminderSent = true;
            await report.save();
            console.log(
              `[24h Reminder Job] User ${report.email} already purchased, skipping`
            );
          }

          // Add 1 minute delay between emails (except for the last one)
          if (i < reports.length - 1) {
            console.log(
              `[24h Reminder Job] Waiting ${
                EMAIL_DELAY / 1000
              } seconds before next email...`
            );
            await delay(EMAIL_DELAY);
          }
        } catch (error) {
          console.error(
            `[24h Reminder Job] Error processing report for ${report.email}:`,
            error
          );
        }
      }

      console.log(
        `[24h Reminder Job] Finished processing. Sent: ${remindersSent}, Total candidates: ${reports.length}`
      );
    } catch (error) {
      console.error("[24h Reminder Job] Critical failure:", error);
    }
  });

  console.log(
    "24-hour reminder job started - running every hour at minute 30 with 1-minute delays"
  );
};

// Export for testing - runs every minute instead of every hour
// export const start24HourReminderJob = () => {
//   cron.schedule("* * * * *", async () => {
//     console.log("[24h Reminder Job - TESTING] Running...");

//     try {
//       // For testing: 2 minutes ago instead of 24 hours
//       const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

//       const reports = await UserReport.find({
//         createdAt: { $lte: twoMinutesAgo },
//         twentyFourHourReminderSent: false,
//       });

//       console.log(
//         `[24h Reminder Job - TESTING] Found ${reports.length} potential candidates`
//       );

//       let remindersSent = 0;

//       for (const report of reports) {
//         try {
//           const hasPurchased = await PaidUserReport.findOne({
//             $or: [
//               { email: report.email, vin: report.vin },
//               { email: report.email },
//             ],
//           });

//           if (!hasPurchased) {
//             await send24HourReminderEmail(report);
//             remindersSent++;
//             console.log(
//               `[24h Reminder Job - TESTING] Sent reminder to ${report.email} for VIN ${report.vin}`
//             );
//           } else {
//             report.twentyFourHourReminderSent = true;
//             await report.save();
//             console.log(
//               `[24h Reminder Job - TESTING] User ${report.email} already purchased, skipping`
//             );
//           }
//         } catch (error) {
//           console.error(
//             `[24h Reminder Job - TESTING] Error processing report for ${report.email}:`,
//             error
//           );
//         }
//       }

//       console.log(
//         `[24h Reminder Job - TESTING] Finished processing. Sent ${remindersSent} reminders out of ${reports.length} candidates.`
//       );
//     } catch (error) {
//       console.error("[24h Reminder Job - TESTING] Critical failure:", error);
//     }
//   });

//   console.log("24-hour reminder job started - TESTING MODE (every minute)");
// };
