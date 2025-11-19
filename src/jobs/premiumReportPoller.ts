import cron from "node-cron";
import { PaidUserReport } from "../models/paidUserReport.model";
import { getPremiumReportResults } from "../utils/globalVinApi";
import { formatPremiumFinalReportWithTemplate } from "../utils/openAiTranslationService";
// import { sendGlobalVinReportEmail } from "../utils/globalVinEmailService";
import { sendEmail } from "../models/email.model";
import RawData from "../models/rawData.model";

/**
 * Background job to poll for premium report completion
 * Runs every 5 minutes to check processing reports
 */
const pollPremiumReports = async () => {
  try {
    console.log("Checking for pending premium reports...");

    // Find all processing premium reports
    const processingReports = await PaidUserReport.find({
      plan: "premium",
      status: "processing",
    });

    if (processingReports.length === 0) {
      console.log("No pending premium reports found");
      return;
    }

    console.log(`Found ${processingReports.length} pending premium reports`);

    // Check each report for completion
    for (const report of processingReports) {
      try {
        if (!report?.reportId) {
          console.log(`Report ${report._id} missing order ID, skipping`);
          continue;
        }

        const resultsResult = await getPremiumReportResults(report?.reportId);

        if (resultsResult.success && resultsResult.status === "completed") {
          console.log(
            `🎉 Premium report ${report.reportId} completed! Processing...`
          );

          const rawDataPremiumFinal = new RawData({
            vin: resultsResult.data.vin,
            type: "premium-final",
            data: resultsResult.data,
          });
          await rawDataPremiumFinal.save();
          console.log("raw data saved from premium final report to database......");

          // STEP 1: Process final maintenance data with premium_final template
          console.log(
            `🤖 Processing final premium report data with OpenAI GPT-4-mini using premium_final template...`
          );
          const processedFinalData = await formatPremiumFinalReportWithTemplate(
            resultsResult.data
          );

          // STEP 2: Update the report with completed maintenance data
          await PaidUserReport.findByIdAndUpdate(report._id, {
            status: "completed",
            $set: {
              "reportData.premium.initial.maintenance.status": "completed",
              "reportData.premium.final": processedFinalData,
            },
          });

          console.log(
            `💾 Premium report ${report.reportId} completed and updated with translations`
          );

          // STEP 3: Send completion notification email
          try {
            const updatedReport = await PaidUserReport.findById(report._id);
            if (updatedReport) {
              await sendReportViewEmailFinal(
                report.email,
                report.vin,
                updatedReport._id.toString(),
                "premium"
              );
              console.log(
                `📧 Completion email sent successfully for premium report ${report.reportId}`
              );
            }
          } catch (emailError) {
            console.error(
              `Email sending failed for premium report ${report.reportId}:`,
              emailError
            );
          }
        } else if (resultsResult.success && resultsResult.status === "failed") {
          // Mark as failed
          await PaidUserReport.findByIdAndUpdate(report._id, {
            status: "failed",
          });

          console.log(`Premium report ${report.reportId} marked as failed`);
             // STEP 3: Send completion notification email
             try {
              const updatedReport = await PaidUserReport.findById(report._id);
              if (updatedReport) {
                await sendReportViewEmailFinal(
                  report.email,
                  report.vin,
                  updatedReport._id.toString(),
                  "premium"
                );
                console.log(
                  `📧 Completion email sent successfully for premium report ${report.reportId}`
                );
              }
            } catch (emailError) {
              console.error(
                `Email sending failed for premium report ${report.reportId}:`,
                emailError
              );
            }   

        } else {
          console.log(`Premium report ${report.reportId} still processing`);
        }
      } catch (error) {
        console.error(`Error checking report ${report.reportId}:`, error);
      }
    }
  } catch (error) {
    console.error("Error in premium report polling job:", error);
  }
};

/**
 * Start the premium report polling job
 * Runs every 5 minutes
 */
export const startPremiumReportPoller = () => {
  // Run every 5 minutes
  cron.schedule("*/5 * * * *", pollPremiumReports);
  console.log("Premium report poller started - checking every 5 minutes");
};

const sendReportViewEmailFinal = async (
  email: string,
  vin: string,
  reportId: string,
  plan: string
) => {
  try {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const reportUrl = `${baseUrl}/en/report/report-details/${reportId}?paramEmail=${email}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Your ${plan.toUpperCase()} VIN Full  Report is Ready</title>
          <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
          }
          .container {
            background-color: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 30px;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
          }
          .content {
            padding: 20px 0;
          }
          .cta-button {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: bold;
            margin: 20px 0;
            text-align: center;
          }
          .cta-button:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
          }
          .info-box {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #667eea;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            text-align: center;
            color: #777;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚗 Your ${plan.toUpperCase()} VIN Full  Report is Ready!</h1>
          </div>
          
          <div class="content">
            <p>Hello,</p>
            
            <p>Great news! Your <strong>${plan.toUpperCase()}</strong> VIN report for <strong>${vin}</strong> has been successfully generated and is now available for viewing.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${reportUrl}" class="cta-button">
                📊 View Your Report Online
              </a>
            </div>
            
            <div class="info-box">
              <h3>📋 Report Details:</h3>
              <ul>
                <li><strong>VIN:</strong> ${vin}</li>
                <li><strong>Report Type:</strong> ${plan.toUpperCase()}</li>
                <li><strong>Generated:</strong> ${new Date().toLocaleDateString()}</li>
                <li><strong>Report ID:</strong> ${reportId}</li>
              </ul>
            </div>
            
            <p><strong>What's included in your ${plan} report:</strong></p>
            <ul>
              ${
                plan === "basic"
                  ? `
                <li>✅ Complete vehicle specifications</li>
                <li>✅ Manufacturing details</li>
                <li>✅ Technical specifications</li>
              `
                  : plan === "standard"
                  ? `
                <li>✅ Complete vehicle specifications</li>
                <li>✅ Insurance claims history</li>
                <li>✅ Risk assessment analysis</li>
                <li>✅ Market valuation</li>
              `
                  : `
                <li>✅ Complete vehicle specifications</li>
                <li>✅ Insurance claims history</li>
                <li>✅ Detailed maintenance records</li>
                <li>✅ Service history timeline</li>
                <li>✅ Vehicle condition analysis</li>
              `
              }
            </ul>
            
            <p>You can access your report anytime by clicking the button above or visiting the link below:</p>
            <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 5px;">
              <a href="${reportUrl}">${reportUrl}</a>
            </p>
            
            <p>Your report will remain accessible for future reference. You can also download a PDF copy directly from the report page.</p>
          </div>
          
          <div class="footer">
            <p>Thank you for choosing our VIN reporting service!</p>
            <p>© ${new Date().getFullYear()} VIN Report Service. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Use existing email infrastructure
    await sendEmail(
      email,
      `Your ${plan.toUpperCase()} Full VIN Report for ${vin} is Ready `,
      htmlContent
    );
   console.log("final report url",reportUrl )
    console.log(
      `📧 Report view email sent successfully to ${email} for ${plan} report`
    );
  } catch (error) {
    console.error("Error sending report view email:", error);
    throw error;
  }
};

/**
 * Manual trigger for checking premium reports
 */
export const triggerPremiumReportCheck = pollPremiumReports;
