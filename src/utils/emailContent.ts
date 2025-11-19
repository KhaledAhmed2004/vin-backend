export function generateEmailContent(
  vinNumber: string,
  reportData: any,
  email: string
) {
  const baseUrl = `${process.env.FRONTEND_URL}/en/select-plan`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1>Your China Vin History Report</h1>
      <p>VIN: <strong>${vinNumber}</strong></p>

      <h2>Vehicle Details</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Vehicle name</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
          "*****"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Brand name</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
          reportData.brand_name || "*****"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Manufacturer</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
          reportData.manufacturer || "*****"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Size</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
         "******"
        }</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Year</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${
         "*****"
        }</td></tr>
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


      <p style="margin-top: 20px;">Want to unlock the full report? Choose a plan below:</p>

      <div style="text-align: center; margin: 20px 0;">
        <a href="${baseUrl}?vin=${vinNumber}&email=${email}&plan=basic" style="background-color: #6c63ff; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block;text-decoration: none;">Buy Basic - $1.99</a>
        <a href="${baseUrl}?vin=${vinNumber}&email=${email}&plan=standard" style="background-color: #2196f3; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block;text-decoration: none;">Buy Standard - $14.99</a>
        <a href="${baseUrl}?vin=${vinNumber}&email=${email}&plan=premium" style="background-color: #B22222; color: white; padding: 10px 20px; border-radius: 5px; margin: 10px; display: inline-block;text-decoration: none;">Buy Premium - $24.99</a>
      </div>

    
      <p style="margin-top: 20px;">Thank you for using China Vin History!</p>
    </div>
  `;
}
