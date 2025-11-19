import cron from "node-cron";
import UserReport from "../models/userReport.model";
import { sendEmail } from "../models/email.model";
import { generateDiscountCode } from "../utils/generateDiscountCode";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const MAX_RETRIES = 3; // Retry up to 3 times per email
const BATCH_SIZE = 5; // Process max 5 emails per run
const EMAIL_DELAY = 60000; // 1 minute between emails

// Helper function to delay execution
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendReminderEmail(report: any) {
  const discountCode = generateDiscountCode();

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Still curious about your VIN (${report.vin}) report?</h2>
      <p>We've applied a special 10% discount just for you 🚗💨</p>
      <p style="margin-top: 20px; font-size: 1rem;">
        Hurry! This exclusive offer won't last long. Choose a plan below and your discount will be automatically applied at checkout:
      </p>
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
    </div>

      <div style="text-align: center; margin: 20px 0;">
        <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${
    report.email
  }&plan=basic&discount=true" style="background-color: #6c63ff; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block; text-decoration: none;">
          Buy Basic - <s>$1.99</s> $1.79
        </a>
        <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${
    report.email
  }&plan=standard&discount=true" style="background-color: #2196f3; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block; text-decoration: none;">
          Buy Standard - <s>$14.99</s> $13.49
        </a>
        <a href="${process.env.FRONTEND_URL}/en/select-plan?vin=${
    report.vin
  }&email=${
    report.email
  }&plan=premium&discount=true" style="background-color: #B22222; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block; text-decoration: none;">
          Buy Premium - <s>$24.99</s> $22.49
        </a>
      </div>

      <p style="margin-top: 20px; text-align: center;">Thanks for using China Vin History!</p>
      

  `;

  let attempt = 0;
  while (attempt < MAX_RETRIES) {
    try {
      await sendEmail(
        report.email,
        "Get a discount on your VIN report!",
        htmlContent
      );

      // Update user report after successful send
      report.discountCode = discountCode;
      report.discountGiven = true;
      report.reminderSent = true;
      await report.save();

      console.log(`[Reminder Job] Successfully sent email to ${report.email}`);
      return; // success, exit the retry loop
    } catch (error) {
      attempt++;
      console.error(
        `[Reminder Job] Failed attempt ${attempt} for ${report.email}`,
        error
      );

      if (attempt >= MAX_RETRIES) {
        console.error(
          `[Reminder Job] Giving up on ${report.email} after ${MAX_RETRIES} attempts.`
        );
      } else {
        await delay(60000); // wait 1 minute before retry
      }
    }
  }
}

export const startReminderJob = () => {
  cron.schedule("0 * * * *", async () => {
    console.log("[Reminder Job] 48 hours Running...");

    try {
      const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

      const reports = await UserReport.find({
        createdAt: { $lte: fortyEightHoursAgo },
        reminderSent: false,
      }).limit(BATCH_SIZE);

      console.log(
        `[Reminder Job] Processing ${reports.length} reminders (max ${BATCH_SIZE} per run)`
      );

      let successCount = 0;

      for (let i = 0; i < reports.length; i++) {
        const report = reports[i];

        try {
          await sendReminderEmail(report);
          successCount++;
        } catch (error) {
          console.error(
            `[Reminder Job] Error processing ${report.email}:`,
            error
          );
        }

        // Add 1 minute delay between emails (except for the last one)
        if (i < reports.length - 1) {
          console.log(
            `[Reminder Job] Waiting ${
              EMAIL_DELAY / 1000
            } seconds before next email...`
          );
          await delay(EMAIL_DELAY);
        }
      }

      console.log(
        `[Reminder Job] Finished processing. Success: ${successCount}, Total: ${reports.length}`
      );
    } catch (error) {
      console.error("[Reminder Job] Critical failure:", error);
    }
  });

  console.log("Reminder job started - running every hour with 1-minute delays");
};
// export const startReminderJob = () => {
//   // Changed from '0 * * * *' (hourly) to '* * * * *' (every minute)
//   cron.schedule('* * * * *', async () => {
//     console.log('[Reminder Job] Running...');

//     try {
//       // Changed from 48 hours to 2 minutes
//       const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

//       const reports = await UserReport.find({
//         createdAt: { $lte: twoMinutesAgo },
//         reminderSent: false,
//       });

//       for (const report of reports) {
//         await sendReminderEmail(report);
//       }

//       console.log(`[Reminder Job] Finished processing ${reports.length} reminders.`);

//     } catch (error) {
//       console.error("[Reminder Job] Critical failure:", error);
//     }
//   });
// };
