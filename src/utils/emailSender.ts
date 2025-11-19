import nodemailer from "nodemailer";
import config from "../config";

export const sendVinReportByEmail = async (email: string, vin: string, reportData: any, plan: string) => {
  try {
    // Create email transporter
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: Number(config.smtpPort),
      secure: config.smtpSecure === 'true',
      auth: {
        user: config.smtpUser,
        pass: config.smtpPass,
      },
    });

    // Get report ID from the reportData
    const reportId = reportData?.report_id;
    
    // Construct the report URL
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const reportUrl = `${baseUrl}/en/report/report-details/${reportId}?paramEmail=${email}`;
    
    // Build a summary of key vehicle info to show in the email
    const vehicleInfo = reportData?.vehicle || {};
    
    // Create HTML email with a button to view the full report
    const htmlReport = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Your VIN Report</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background-color: #f8f8f8;
            padding: 20px;
            border-bottom: 3px solid #e63946;
            text-align: center;
          }
          .content {
            padding: 20px;
          }
          .vehicle-info {
            background-color: #f9f9f9;
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
          }
          .info-row {
            margin-bottom: 10px;
          }
          .label {
            font-weight: bold;
            margin-right: 10px;
          }
          .button-container {
            text-align: center;
            margin: 30px 0;
          }
          .button {
            display: inline-block;
            background-color: #e63946;
            color: white !important; /* Force white text color */
            text-decoration: none;
            padding: 12px 25px;
            border-radius: 5px;
            font-weight: bold;
            text-align: center;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 12px;
            text-align: center;
            color: #777;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Your VIN Report is Ready</h1>
        </div>
        
        <div class="content">
          <p>Thank you for using our VIN checking service. Below is a summary of your report:</p>
          
          <div class="vehicle-info">
            <div class="info-row"><span class="label">VIN:</span> ${vin}</div>
            <div class="info-row"><span class="label">Plan:</span> ${plan}</div>
            <div class="info-row"><span class="label">Vehicle:</span> ${vehicleInfo.name || 'N/A'}</div>
            <div class="info-row"><span class="label">Make:</span> ${vehicleInfo.brand_name || 'N/A'}</div>
            <div class="info-row"><span class="label">Model:</span> ${vehicleInfo.series_name || 'N/A'}</div>
            <div class="info-row"><span class="label">Year:</span> ${vehicleInfo.year || 'N/A'}</div>
          </div>
          
          <p>To view your complete report with detailed information about this vehicle, please click the button below:</p>
          
          <div class="button-container">
            <a href="${reportUrl}" class="button">View Full Report</a>
          </div>
          
          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p>${reportUrl}</p>
        </div>
        
        <div class="footer">
          <p>This email was sent to ${email}. If you did not request this report, please ignore this email.</p>
          <p>© ${new Date().getFullYear()} VIN Report Service. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    // Send the email
    await transporter.sendMail({
      from: `"VIN Report Service" <${config.smtpUser}>`,
      to: email,
      subject: `Your VIN Report for ${vin} is Ready`,
      html: htmlReport,
    });

    console.log(`Report email sent successfully to ${email} with report ID: ${reportId}`);
  } catch (error) {
    console.error("Error sending VIN report email:", error);
    throw error;
  }
};