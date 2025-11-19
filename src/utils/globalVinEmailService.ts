import nodemailer from "nodemailer";
import config from "../config";

// Local utility function to format USD amounts
const formatUsdAmount = (amount: string | number): string => {
  const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(numAmount)) return "$0.00";
  return `$${numAmount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const sendGlobalVinReportEmail = async (
  email: string,
  vin: string,
  reportData: any,
  reportType: "basic" | "standard" | "premium"
) => {
  try {
    // Create email transporter
    const transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: Number(config.smtpPort),
      secure: config.smtpSecure === "true",
      auth: {
        user: config.smtpUser,
        pass: config.smtpPass,
      },
    });

    // Generate HTML content based on report type
    const htmlContent = generateReportEmailHtml(vin, reportData, reportType);

    // Send the email
    await transporter.sendMail({
      from: `"VIN Report Service" <${config.smtpUser}>`,
      to: email,
      subject: `Your ${reportType.toUpperCase()} VIN Report for ${vin} is Ready`,
      html: htmlContent,
    });

    console.log(
      `${reportType} report email sent successfully to ${email} for VIN: ${vin}`
    );
  } catch (error) {
    console.error("Error sending GlobalVIN report email:", error);
    throw error;
  }
};

const generateReportEmailHtml = (
  vin: string,
  reportData: any,
  reportType: string
) => {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your ${reportType.toUpperCase()} VIN Report</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 800px;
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
          font-size: 28px;
        }
        .header p {
          margin: 10px 0 0 0;
          font-size: 16px;
          opacity: 0.9;
        }
        .section {
          margin-bottom: 30px;
          padding: 20px;
          background-color: #f9f9f9;
          border-radius: 8px;
          border-left: 4px solid #667eea;
        }
        .section h2 {
          color: #667eea;
          margin-top: 0;
          font-size: 20px;
          border-bottom: 2px solid #eee;
          padding-bottom: 10px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-top: 15px;
        }
        .info-item {
          background: white;
          padding: 15px;
          border-radius: 5px;
          border: 1px solid #e0e0e0;
        }
        .info-item .label {
          font-weight: bold;
          color: #555;
          font-size: 12px;
          text-transform: uppercase;
          margin-bottom: 5px;
        }
        .info-item .value {
          font-size: 16px;
          color: #333;
        }
        .price {
          color: #28a745;
          font-weight: bold;
        }
        .risk-low { color: #28a745; }
        .risk-medium { color: #ffc107; }
        .risk-high { color: #dc3545; }
        .maintenance-record {
          background: white;
          padding: 15px;
          margin-bottom: 10px;
          border-radius: 5px;
          border-left: 3px solid #17a2b8;
        }
        .upgrade-section {
          background: linear-gradient(135deg, #ff6b6b 0%, #ffa500 100%);
          color: white;
          padding: 25px;
          border-radius: 10px;
          text-align: center;
          margin: 30px 0;
        }
        .upgrade-buttons {
          margin-top: 20px;
        }
        .upgrade-buttons a {
          display: inline-block;
          background-color: rgba(255,255,255,0.2);
          color: white;
          padding: 12px 25px;
          text-decoration: none;
          border-radius: 25px;
          margin: 5px 10px;
          font-weight: bold;
          border: 2px solid rgba(255,255,255,0.3);
          transition: all 0.3s;
        }
        .upgrade-buttons a:hover {
          background-color: rgba(255,255,255,0.3);
          transform: translateY(-2px);
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 2px solid #eee;
          text-align: center;
          color: #777;
          font-size: 14px;
        }
        .currency-note {
          background-color: #e7f3ff;
          padding: 10px;
          border-radius: 5px;
          font-size: 12px;
          color: #0066cc;
          margin-top: 10px;
        }
        @media (max-width: 600px) {
          .info-grid {
            grid-template-columns: 1fr;
          }
          .upgrade-buttons a {
            display: block;
            margin: 10px 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🚗 Your ${reportType.toUpperCase()} VIN Report</h1>
          <p>Complete vehicle analysis for VIN: ${vin}</p>
        </div>
        
        ${generateVehicleSection(reportData)}
        ${
          reportType !== "basic"
            ? generateInsuranceSection(reportData.insurance)
            : ""
        }
        ${
          reportType === "premium"
            ? generateMaintenanceSection(reportData.maintenance)
            : ""
        }
        ${generateUpgradeSection(reportType, vin)}
        
        <div class="footer">
          <p>Report generated on ${new Date().toLocaleDateString()}</p>
          <p>This report was sent to ${vin}. All prices converted to USD for your convenience.</p>
          <p>© ${new Date().getFullYear()} GlobalVIN Report Service. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

const generateVehicleSection = (reportData: any) => {
  const vehicle = reportData;
  return `
    <div class="section">
      <h2>🚙 Vehicle Information</h2>
      <div class="info-grid">
        <div class="info-item">
          <div class="label">Brand</div>
          <div class="value">${vehicle.brand_name || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Series</div>
          <div class="value">${vehicle.series_name || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Model Name</div>
          <div class="value">${vehicle.name || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Year</div>
          <div class="value">${vehicle.year || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Engine Model</div>
          <div class="value">${vehicle.engine_model || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Displacement</div>
          <div class="value">${vehicle.displacement || "N/A"}L</div>
        </div>
        <div class="info-item">
          <div class="label">Transmission</div>
          <div class="value">${vehicle.gearbox || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Fuel Consumption</div>
          <div class="value">${vehicle.fuel_consumption || "N/A"}L/100km</div>
        </div>
        <div class="info-item">
          <div class="label">Length × Width × Height</div>
          <div class="value">${vehicle.dimensions?.length || "N/A"} × ${
    vehicle.dimensions?.width || "N/A"
  } × ${vehicle.dimensions?.height || "N/A"} mm</div>
        </div>
        <div class="info-item">
          <div class="label">Wheelbase</div>
          <div class="value">${vehicle.dimensions?.wheelbase || "N/A"} mm</div>
        </div>
        <div class="info-item">
          <div class="label">Manufacturer</div>
          <div class="value">${vehicle.manufacturer || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">MSRP Price</div>
          <div class="value price">${formatUsdAmount(
            vehicle.price || "0"
          )}</div>
        </div>
      </div>
      ${
        vehicle.price_original_cny
          ? `<div class="currency-note">💱 Original price: ${vehicle.price_original_cny} CNY</div>`
          : ""
      }
    </div>
  `;
};

const generateInsuranceSection = (insurance: any) => {
  if (!insurance) return "";

  const getRiskClass = (level: string) => {
    if (level?.toLowerCase().includes("low")) return "risk-low";
    if (level?.toLowerCase().includes("high")) return "risk-high";
    return "risk-medium";
  };

  return `
    <div class="section">
      <h2>🛡️ Insurance & Risk Analysis</h2>
      <div class="info-grid">
        <div class="info-item">
          <div class="label">Record Date</div>
          <div class="value">${insurance.record_date || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Market Price</div>
          <div class="value price">${formatUsdAmount(
            insurance.market_price || "0"
          )}</div>
        </div>
        <div class="info-item">
          <div class="label">Used Car Value</div>
          <div class="value price">${formatUsdAmount(
            insurance.used_car_price || "0"
          )}</div>
        </div>
        <div class="info-item">
          <div class="label">Vehicle Age</div>
          <div class="value">${insurance.car_age || "N/A"} months</div>
        </div>
        <div class="info-item">
          <div class="label">High Risk Vehicle</div>
          <div class="value">${
            insurance.is_highrisk_vehicle ? "Yes" : "No"
          }</div>
        </div>
        <div class="info-item">
          <div class="label">Major Accidents</div>
          <div class="value">${insurance.major_accident || "N/A"}</div>
        </div>
        <div class="info-item">
          <div class="label">Risk Level</div>
          <div class="value ${getRiskClass(insurance.isMajorAccident_level)}">${
    insurance.isMajorAccident_level || "N/A"
  }</div>
        </div>
        <div class="info-item">
          <div class="label">Total Claims</div>
          <div class="value">${insurance.total || "N/A"}</div>
        </div>
      </div>
      ${
        insurance.risk_assessment
          ? `
        <div style="margin-top: 15px; padding: 15px; background: #e8f4fd; border-radius: 5px;">
          <strong>Risk Assessment:</strong> ${insurance.risk_assessment}
        </div>
      `
          : ""
      }
    </div>
  `;
};

const generateMaintenanceSection = (maintenance: any) => {
  if (!maintenance) return "";

  if (maintenance.status === "processing") {
    return `
      <div class="section">
        <h2>🔧 Maintenance Records</h2>
        <div style="text-align: center; padding: 30px;">
          <p style="font-size: 18px; color: #667eea;">⏳ Maintenance records are being processed...</p>
          <p>Results typically available within 15 minutes.</p>
          <p><strong>Order ID:</strong> ${maintenance.order_id}</p>
        </div>
      </div>
    `;
  }

  const records = maintenance.records || [];
  const summary = maintenance.summary || {};

  return `
    <div class="section">
      <h2>🔧 Maintenance Records</h2>
      
      ${
        summary.total_records
          ? `
        <div class="info-grid" style="margin-bottom: 20px;">
          <div class="info-item">
            <div class="label">Total Records</div>
            <div class="value">${summary.total_records}</div>
          </div>
          <div class="info-item">
            <div class="label">Estimated Total Cost</div>
            <div class="value price">${formatUsdAmount(
              summary.estimated_total_cost || "0"
            )}</div>
          </div>
        </div>
        
        ${
          summary.vehicle_condition_flags
            ? `
          <div style="margin-bottom: 20px;">
            <h3>Vehicle Condition Flags:</h3>
            <div class="info-grid">
              <div class="info-item">
                <div class="label">Water Damage</div>
                <div class="value ${
                  summary.vehicle_condition_flags.water_damage
                    ? "risk-high"
                    : "risk-low"
                }">
                  ${
                    summary.vehicle_condition_flags.water_damage
                      ? "⚠️ Yes"
                      : "✅ No"
                  }
                </div>
              </div>
              <div class="info-item">
                <div class="label">Fire Damage</div>
                <div class="value ${
                  summary.vehicle_condition_flags.fire_damage
                    ? "risk-high"
                    : "risk-low"
                }">
                  ${
                    summary.vehicle_condition_flags.fire_damage
                      ? "⚠️ Yes"
                      : "✅ No"
                  }
                </div>
              </div>
              <div class="info-item">
                <div class="label">Structure Repaired</div>
                <div class="value ${
                  summary.vehicle_condition_flags.structure_repaired
                    ? "risk-medium"
                    : "risk-low"
                }">
                  ${
                    summary.vehicle_condition_flags.structure_repaired
                      ? "⚠️ Yes"
                      : "✅ No"
                  }
                </div>
              </div>
              <div class="info-item">
                <div class="label">Mileage Normal</div>
                <div class="value ${
                  summary.vehicle_condition_flags.mileage_normal
                    ? "risk-low"
                    : "risk-high"
                }">
                  ${
                    summary.vehicle_condition_flags.mileage_normal
                      ? "✅ Yes"
                      : "⚠️ No"
                  }
                </div>
              </div>
            </div>
          </div>
        `
            : ""
        }
      `
          : ""
      }
      
      ${
        records.length > 0
          ? `
        <h3>Maintenance History:</h3>
        ${records
          .map(
            (record: any) => `
          <div class="maintenance-record">
            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px;">
              <div>
                <div class="label">Service Date</div>
                <div class="value">${record.formatted_date || "N/A"}</div>
              </div>
              <div>
                <div class="label">Mileage</div>
                <div class="value">${record.kilometer || "N/A"} km</div>
              </div>
              <div>
                <div class="label">Cost</div>
                <div class="value price">${formatUsdAmount(
                  record.cost || "0"
                )}</div>
              </div>
            </div>
            <div style="margin-top: 10px;">
              <div class="label">Service Description</div>
              <div class="value">${record.content || "N/A"}</div>
            </div>
            <div style="margin-top: 5px;">
              <div class="label">Service Shop</div>
              <div class="value">${record.service_shop || "N/A"}</div>
            </div>
          </div>
        `
          )
          .join("")}
      `
          : "<p>No maintenance records found.</p>"
      }
    </div>
  `;
};

const generateUpgradeSection = (currentType: string, vin: string) => {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:3000";

  if (currentType === "basic") {
    return `
      <div class="upgrade-section">
        <h2>🔓 Unlock More Information</h2>
        <p>Get comprehensive insurance claims and maintenance records for this vehicle!</p>
        <div class="upgrade-buttons">
          <a href="${baseUrl}/select-plan?vin=${vin}&plan=standard">Upgrade to Standard - $14.99</a>
          <a href="${baseUrl}/select-plan?vin=${vin}&plan=premium">Upgrade to Premium - $24.99</a>
        </div>
      </div>
    `;
  } else if (currentType === "standard") {
    return `
      <div class="upgrade-section">
        <h2>🔓 Complete Your Report</h2>
        <p>Add detailed maintenance records and service history!</p>
        <div class="upgrade-buttons">
          <a href="${baseUrl}/select-plan?vin=${vin}&plan=premium">Upgrade to Premium - $24.99</a>
        </div>
      </div>
    `;
  }

  return `
    <div class="upgrade-section">
      <h2>✨ Thank You!</h2>
      <p>You have the most comprehensive report available. Share with friends!</p>
    </div>
  `;
};
