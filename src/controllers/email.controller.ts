import { Request, Response } from "express";
import { generateEmailContent } from "../utils/emailContent";
import { sendEmail } from "../models/email.model";
import UserReport from "../models/userReport.model";
import { PaidUserReport } from "../models/paidUserReport.model";
import { getVinDetailsByVinNumber } from "../utils/vinDecoder"; // adjust path
import { sendVinReportByEmail } from "../utils/emailSender"; // adjust path
import { verifyPayPalPayment } from "../utils/paypal";
import { emailRequestSchema } from "../validators/email.validator";
import { z } from "zod";
import { getPaidVinDetailsByVinNumber } from "../utils/PaidvinDecoder";
import dotenv from "dotenv";
import path from "path";
import {
  translateWithOpenAI,
  formatBasicReportWithTemplate,
  formatStandardReportWithTemplate,
  formatPremiumReportWithTemplate,
} from "../utils/openAiTranslationService";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export const sendVinReport = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { email, vinNumber, reportData } = emailRequestSchema.parse(req.body);
    console.log("checking", email, vinNumber, reportData);
    const TranslatedVinResult = await translateWithOpenAI(reportData);
    console.log("reportData", reportData);
    console.log("TranslatedVinResult", TranslatedVinResult);
    const htmlContent = generateEmailContent(
      vinNumber,
      TranslatedVinResult,
      email
    );
    await sendEmail(email, `Your VIN Report for ${vinNumber}`, htmlContent);

    const existing = await UserReport.findOne({ email, vin: vinNumber });

    if (!existing) {
      await UserReport.create({
        email,
        vin: vinNumber,
        discountGiven: false,
        discountValue: 0,
        reportData: TranslatedVinResult,
      });
    }

    res.status(200).json({
      success: true,
      message: "VIN report sent and saved successfully",
    });
  } catch (error) {
    console.error("Error sending email or saving report:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        message: "Invalid request data",
        errors: error.errors,
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Failed to send email or save report" });
  }
};

// export const handlePaidReport = async (req: Request, res: Response): Promise<any> => {
//   const { email, vin, plan, discount } = req.body;
//   console.log("Incoming paid report request:", req.body);
//   try {
//     const vinResult = await getVinDetailsByVinNumber(vin, email);
//     if (!vinResult?.success) {
//       return res.status(400).json({ message: "Failed to fetch VIN data" });
//     }

//     await PaidUserReport.create({
//       email,
//       vin,
//       plan,
//       discount,
//       reportData: vinResult.data,
//     });

//     await sendVinReportByEmail(email, vin, vinResult.data,plan);

//     res.status(200).json({ message: "Paid report saved and emailed successfully." });
//   } catch (err) {
//     console.error("Error in handlePaidReport:", err);
//     res.status(500).json({ message: "Internal Server Error" });
//   }
// };

export const handlePaidReport = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { orderId, email, vin, plan, discount } = req.body;

  console.log("🔍 Processing paid report request:", {
    email,
    vin,
    plan,
    orderId,
  });

  try {
    // Verify PayPal payment first
    const orderDetails = await verifyPayPalPayment(orderId);
    if (orderDetails.status !== "COMPLETED") {
      return res.status(400).json({
        success: false,
        message: "Payment not completed",
      });
    }

    const amountPaid = orderDetails.purchase_units[0].amount.value;
    const payerEmail = orderDetails.payer.email_address;

    if (email !== payerEmail) {
      console.warn(
        "⚠️ Email mismatch - Payment email:",
        payerEmail,
        "Request email:",
        email
      );
    }

    // Send payment confirmation email
    await sendPaymentConfirmationEmail(email, vin, plan, amountPaid, orderId);
   
    console.log(`💳 Payment verified: $${amountPaid} for ${plan} report`);

    // STEP 1: Check database cache first (SAVE MONEY!)
    let existingReport = null;

    existingReport = await PaidUserReport.findOne({ vin });

    // if (plan === "basic") {
    //   // For basic reports, check UserReport first, then PaidUserReport
    //   existingReport =
    //     // (await UserReport.findOne({ vin })) ||
    //     await PaidUserReport.findOne({ vin, plan: "basic" });
    // } else {
    //   // For standard/premium, check PaidUserReport
    //   existingReport = await PaidUserReport.findOne({
    //     vin,
    //     plan,
    //     status:
    //       plan === "premium"
    //         ? "completed"
    //         : { $in: ["completed", "processing"] },
    //   });
    // }

    if (
      existingReport &&
      plan === "basic" &&
      (existingReport.plan === "basic" ||
        existingReport.plan === "standard" ||
        existingReport.plan === "premium")
    ) {
      console.log(
        `💰 Cache HIT! Using existing ${plan} report for VIN: ${vin} (API call saved)`
      );
      // Check if this user already has this report
      const userReport = await PaidUserReport.findOne({ vin, email, plan });
      let newUserReport = null;
      if (!userReport) {
        // Create entry for this user but reuse the same data
        newUserReport = new PaidUserReport({
          email,
          vin,
          plan,
          discount,
          reportData: { basic: existingReport.reportData.basic },
          status: (existingReport as any).status || "completed",
          reportId: (existingReport as any).reportId,
          paymentDetails: orderDetails,
        });
        await newUserReport.save();
        console.log(`💾 Created new user entry for cached report`);
      }

      // Send email with link to view report on website
      const reportToSend = userReport || newUserReport;
      reportToSend &&
        (await sendReportViewEmail(
          email,
          vin,
          reportToSend._id.toString(),
          plan
        ));

      return res.status(200).json({
        success: true,
        message: `${
          plan.charAt(0).toUpperCase() + plan.slice(1)
        } report delivered successfully`,
        data: reportToSend,
        fromCache: true,
        apiCallSaved: true,
        reportUrl: `${process.env.FRONTEND_URL}/en/report/report-details/${reportToSend?._id}?paramEmail=${email}`,
      });
    }
    if (
      existingReport &&
      plan === "standard" &&
      (existingReport.plan === "standard" || existingReport.plan === "premium")
    ) {
      console.log(
        `💰 Cache HIT! Using existing ${plan} report for VIN: ${vin} (API call saved)`
      );
      // Check if this user already has this report
      const userReport = await PaidUserReport.findOne({ vin, email, plan });
      let newUserReport = null;
      if (!userReport) {
        // Create entry for this user but reuse the same data
        newUserReport = new PaidUserReport({
          email,
          vin,
          plan,
          discount,
          reportData: {
            basic: existingReport.reportData.basic,
            standard: existingReport.reportData.standard,
          },
          status: (existingReport as any).status || "completed",
          reportId: (existingReport as any).reportId,
          paymentDetails: orderDetails,
        });
        await newUserReport.save();
        console.log(`💾 Created new user entry for cached report`);
      }

      // Send email with link to view report on website
      const reportToSend = userReport || newUserReport;
      reportToSend &&
        (await sendReportViewEmail(
          email,
          vin,
          reportToSend._id.toString(),
          plan
        ));

      return res.status(200).json({
        success: true,
        message: `${
          plan.charAt(0).toUpperCase() + plan.slice(1)
        } report delivered successfully`,
        data: reportToSend,
        fromCache: true,
        apiCallSaved: true,
        reportUrl: `${process.env.FRONTEND_URL}/en/report/report-details/${reportToSend?._id}?paramEmail=${email}`,
      });
    }
    if (
      existingReport &&
      plan === "premium" &&
      existingReport.plan === "premium" &&
      (existingReport as any).status === "completed"
    ) {
      console.log(
        `💰 Cache HIT! Using existing ${plan} report for VIN: ${vin} (API call saved)`
      );
      // Check if this user already has this report
      const userReport = await PaidUserReport.findOne({ vin, email, plan });
      let newUserReport = null;
      if (!userReport) {
        // Create entry for this user but reuse the same data
        newUserReport = new PaidUserReport({
          email,
          vin,
          plan,
          discount,
          reportData: {
            basic: existingReport.reportData.basic,
            standard: existingReport.reportData.standard,
            premium: existingReport.reportData.premium,
          },
          status: (existingReport as any).status || "completed",
          reportId: (existingReport as any).reportId,
          paymentDetails: orderDetails,
        });
        await newUserReport.save();
        console.log(`💾 Created new user entry for cached report`);
      }

      // Send email with link to view report on website
      const reportToSend = userReport || newUserReport;
      reportToSend &&
        (await sendReportViewEmail(
          email,
          vin,
          reportToSend._id.toString(),
          plan
        ));

      return res.status(200).json({
        success: true,
        message: `${
          plan.charAt(0).toUpperCase() + plan.slice(1)
        } report delivered successfully`,
        data: reportToSend,
        fromCache: true,
        apiCallSaved: true,
        reportUrl: `${process.env.FRONTEND_URL}/en/report/report-details/${reportToSend?._id}?paramEmail=${email}`,
      });
    }

    // STEP 2: No cache found, generate new report using GlobalVIN API
    console.log(`💸 Cache MISS! Generating new ${plan} report for VIN: ${vin}`);

    let reportResult;

    // Call appropriate GlobalVIN API endpoint based on plan
    switch (plan) {
      case "basic":
        const { generateBasicReport } = await import("./vin.controller");
        // Create a mock request/response to reuse existing logic
        const basicReq = { body: { vin, email, plan, discount } } as Request;
        const basicRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const basicResult = await generateBasicReport(basicReq, basicRes);
        if (basicResult.statusCode !== 200) {
          throw new Error("Failed to generate basic report");
        }
        reportResult = basicResult.data;
        break;

      case "standard":
        const { generateStandardReport } = await import("./vin.controller");
        const standardReq = { body: { vin, email, plan, discount } } as Request;
        const standardRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const standardResult = await generateStandardReport(
          standardReq,
          standardRes
        );
        if (standardResult.statusCode !== 200) {
          throw new Error("Failed to generate standard report");
        }
        reportResult = standardResult.data;
        break;

      case "premium":
        const { generatePremiumReport } = await import("./vin.controller");
        const premiumReq = { body: { vin, email, plan, discount } } as Request;
        const premiumRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const premiumResult = await generatePremiumReport(
          premiumReq,
          premiumRes
        );
        if (premiumResult.statusCode !== 200) {
          throw new Error("Failed to generate premium report");
        }
        reportResult = premiumResult.data;
        break;

      default:
        throw new Error(`Invalid plan: ${plan}`);
    }

    // STEP 3: Update the report with payment details
    const updatedReport = await PaidUserReport.findByIdAndUpdate(
      reportResult.data._id,
      {
        paymentDetails: orderDetails,
        discount: discount,
      },
      { new: true }
    );

    if (!updatedReport) {
      throw new Error("Failed to update report with payment details");
    }

    console.log(`✅ ${plan} report generated and payment recorded`);

    // STEP 4: Send email with link to view report on website
    await sendReportViewEmail(email, vin, updatedReport._id.toString(), plan);

    // STEP 5: Return success response
    const responseData: any = {
      success: true,
      message: `${
        plan.charAt(0).toUpperCase() + plan.slice(1)
      } report generated and payment verified successfully`,
      data: updatedReport,
      reportType: plan,
      fromCache: false,
      apiCallMade: true,
      paymentVerified: true,
      reportUrl: `${process.env.FRONTEND_URL}/en/report/report-details/${updatedReport._id}?paramEmail=${email}`,
    };

    // Add processing info for premium reports
    if (plan === "premium" && updatedReport.status === "processing") {
      responseData.message =
        "Premium report initiated. You'll receive an email when maintenance records are ready.";
      responseData.status = "processing";
      responseData.estimated_completion =
        updatedReport.reportData?.maintenance?.estimated_completion;
    }

    return res.status(200).json(responseData);
  } catch (err) {
    console.error("Error in handlePaidReport:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to process paid report request",
    });
  }
};

// Helper function to send payment confirmation email
const sendPaymentConfirmationEmail = async (
  email: string,
  vin: string,
  plan: string,
  amountPaid: string,
  orderId: string
) => {
  try {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Payment Confirmation - VIN Report Order</title>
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
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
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
          .success-icon {
            font-size: 48px;
            margin-bottom: 10px;
          }
          .content {
            padding: 20px 0;
          }
          .payment-details {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #28a745;
          }
          .status-badge {
            display: inline-block;
            background-color: #28a745;
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-weight: bold;
            font-size: 14px;
            margin: 10px 0;
          }
          .next-steps {
            background-color: #e3f2fd;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            border-left: 4px solid #2196f3;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            text-align: center;
            color: #777;
            font-size: 14px;
          }
          .highlight {
            background-color: #fff3cd;
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="success-icon">✅</div>
            <h1>Payment Confirmed!</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px;">Your VIN report order has been successfully processed</p>
          </div>
          
          <div class="content">
            <p>Dear Customer,</p>
            
            <p>Thank you for your purchase! We've successfully received your payment and your VIN report is now being prepared.</p>
            
            <div class="status-badge">
              ✅ PAYMENT RECEIVED
            </div>
            
            <div class="payment-details">
              <h3>💳 Payment Details:</h3>
              <ul style="list-style: none; padding: 0;">
                <li><strong>Order ID:</strong> <span class="highlight">${orderId}</span></li>
                <li><strong>Amount Paid:</strong> <span class="highlight">$${amountPaid} USD</span></li>
                <li><strong>Report Type:</strong> <span class="highlight">${plan.toUpperCase()}</span></li>
                <li><strong>VIN Number:</strong> <span class="highlight">${vin}</span></li>
                <li><strong>Payment Date:</strong> <span class="highlight">${new Date().toLocaleDateString()}</span></li>
                <li><strong>Payment Time:</strong> <span class="highlight">${new Date().toLocaleTimeString()}</span></li>
              </ul>
            </div>
            
            <div class="next-steps">
              <h3>📋 What Happens Next:</h3>
              <ol>
                <li><strong>Report Generation:</strong> Our system is now generating your comprehensive VIN report</li>
                <li><strong>Quality Check:</strong> The report will undergo automated quality verification</li>
                <li><strong>Email Delivery:</strong> You'll receive another email with your complete report shortly</li>
                ${
                  plan === "premium"
                    ? "<li><strong>Premium Processing:</strong> Detailed maintenance records may take additional time to compile</li>"
                    : ""
                }
              </ol>
            </div>
            
            <p><strong>Estimated Delivery Time:</strong></p>
            <ul>
              <li>📊 <strong>Basic Reports:</strong> Within 10-20 minutes</li>
              <li>📈 <strong>Standard Reports:</strong> Within 30-40 minutes</li>
              <li>🔬 <strong>Premium Reports:</strong> Within 0.5-48 hours (Up to 30 mins within working hours , Up to 24 hours on working days, Up to 48 hours on weekends)</li>
            </ul>
            
            <p>If you don't receive your report within the expected timeframe, please don't hesitate to contact our support team with your Order ID: <strong>${orderId}</strong></p>
            
            <p><strong>Need Help?</strong> Our customer support team is available 24/7 to assist you with any questions or concerns.</p>
          </div>
          
          <div class="footer">
            <p><strong>Thank you for choosing our VIN reporting service!</strong></p>
            <p>This is an automated confirmation email. Please keep this for your records.</p>
            <p>© ${new Date().getFullYear()} VIN Report Service. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send the payment confirmation email
    await sendEmail(
      email,
      `Payment Confirmed - ${plan.toUpperCase()} VIN Report Order #${orderId}`,
      htmlContent
    );

    console.log(
      `📧 Payment confirmation email sent successfully to ${email} for order ${orderId}\n`
    );
  } catch (error) {
    console.error("Error sending payment confirmation email:", error);
    // Don't throw error here as payment processing should continue even if email fails
  }
};

// Helper function to send email with website link
const sendReportViewEmail = async (
  email: string,
  vin: string,
  reportId: string,
  plan: string
) => {
  try {
    const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const reportUrl = `${baseUrl}/en/report/report-details/${reportId}?paramEmail=${email}`;
    console.log("reportUrl", reportUrl);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Your ${plan.toUpperCase()} VIN Report is Ready</title>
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
            <h1>🚗 Your ${plan.toUpperCase()} VIN Report is Ready!</h1>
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
      `Your ${plan.toUpperCase()} VIN Report for ${vin} is Ready`,
      htmlContent
    );

    console.log(
      `📧 Report view email sent successfully to ${email} for ${plan} report`
    );
  } catch (error) {
    console.error("Error sending report view email:", error);
    throw error;
  }
};
