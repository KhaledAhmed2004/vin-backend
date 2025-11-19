import { Request, Response } from "express";
import {
  getBasicReport,
  getStandardReport,
  requestPremiumReport,
  getPremiumReportResults as getPremiumReportResultsApi,
  checkMaintenanceStatus,
  lookupByLicensePlate,
  getMaintenanceBrandsInfo,
  VEHICLE_TYPE_CODES,
} from "../utils/globalVinApi";
import {
  translateAndConvertWithOpenAI,
  translateMaintenanceRecordsWithOpenAI,
  formatBasicReportWithTemplate,
  formatStandardReportWithTemplate,
  formatPremiumReportWithTemplate,
  formatPremiumInitialReportWithTemplate,
  formatPremiumFinalReportWithTemplate,
} from "../utils/openAiTranslationService";
// import { sendGlobalVinReportEmail } from "../utils/globalVinEmailService";
import UserReport from "../models/userReport.model";
import { PaidUserReport } from "../models/paidUserReport.model";
import RawData from "../models/rawData.model";
import { formatStandardReportWithTwoSteps } from "../utils/formatStandardReportWithOpenAi";
import { formatBasicReportKeepOriginalKeys } from "../utils/formatBasicReport";

/**
 * BASIC REPORT CONTROLLER
 * Generates a basic vehicle information report with smart caching, translation, and email
 */
export const generateBasicReport = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { vin, email, plan, discount } = req.body;

  if (!vin || !email || !plan) {
    return res.status(400).json({
      success: false,
      message: "VIN and email are required",
    });
  }

  try {
    console.log(
      `🔍 Processing basic report request for VIN: ${vin}, Email: ${email}`
    );

    // STEP 1: Check database cache first (SAVE MONEY!)
    const existingReport = await PaidUserReport.findOne({ vin, plan });
    if (existingReport) {
      console.log(
        `💰 Cache HIT! Using existing report for VIN: ${vin} (API call saved)`
      );

      // Check if this user already received this report
      const userReport = await PaidUserReport.findOne({ vin, email, plan });
      if (!userReport) {
        // Create entry for this user but reuse the same data
        const newUserReport = new PaidUserReport({
          email,
          vin,
          plan,
          reportData: existingReport.reportData,
          discount,
          status: "completed",
        });
        await newUserReport.save();
      }

      // Send email with cached data
      // try {
      //   await sendGlobalVinReportEmail(
      //     email,
      //     vin,
      //     existingReport.reportData,
      //     "basic"
      //   );
      //   console.log(`📧 Email sent successfully for cached report`);
      // } catch (emailError) {
      //   console.error("Email sending failed for cached report:", emailError);
      // }

      return res.status(200).json({
        success: true,
        message: "Basic report delivered successfully",
        data: userReport || existingReport,
        fromCache: true,
        apiCallSaved: true,
      });
    }

    // STEP 2: No cache found, call API (COSTS MONEY)
    console.log(`💸 Cache MISS! Making API call for VIN: ${vin}`);
    const reportResult = await getBasicReport(vin);

    if (!reportResult.success) {
      return res.status(400).json({
        success: false,
        message: reportResult.error || "Failed to generate basic report",
      });
    }
    console.log("saving raw data to database......");
    const rawData = new RawData({
      vin,
      type: "basic",
      data: reportResult.data,
    });
    await rawData.save();
    console.log("raw data saved to database......");

    // STEP 3: Format using template, translate Chinese to English AND Convert currency to USD using OpenAI GPT-4-mini
    console.log(
      `🤖 Processing with OpenAI GPT-4-mini using basic report template: formatting, translating, and converting currency...`
    );
    // const processedData = await formatBasicReportWithTemplate(
    //   reportResult.data
    // );
    const processedData = await formatBasicReportKeepOriginalKeys(
      reportResult.data
    );

    // STEP 5: Save to database (for future caching)
    const newReport = new PaidUserReport({
      email,
      vin,
      plan,
      reportData: {
        basic: processedData,
      },
      discount,
      status: "completed",
    });

    await newReport.save();
    console.log(`💾 Report saved to database for future caching`);

    // STEP 6: Send email with complete translated report
    // try {
    //   await sendGlobalVinReportEmail(email, vin, processedData, "basic");
    //   console.log(`📧 Email sent successfully with translated report`);
    // } catch (emailError) {
    //   console.error("Email sending failed:", emailError);
    //   // Don't fail the request if email fails
    // }

    return res.status(200).json({
      success: true,
      message: "Basic report generated, translated, and delivered successfully",
      data: newReport,
      reportType: "basic",
      fromCache: false,
      apiCallMade: true,
      processed: {
        translated: true,
        currencyConverted: true,
        emailSent: true,
      },
    });
  } catch (error) {
    console.error("Basic report generation error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while generating basic report",
    });
  }
};

/**
 * STANDARD REPORT CONTROLLER
 * Generates a standard report with vehicle + insurance information + smart caching
 */
export const generateStandardReport = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { vin, email, plan = "standard", discount } = req.body;

  if (!vin || !email) {
    return res.status(400).json({
      success: false,
      message: "VIN and email are required",
    });
  }

  try {
    console.log(
      `🔍 Processing standard report request for VIN: ${vin}, Email: ${email}`
    );

    // STEP 1: Check database cache first (SAVE MONEY!)
    const existingReport = await PaidUserReport.findOne({
      vin,
      plan: "standard",
    });
    if (existingReport) {
      console.log(
        `💰 Cache HIT! Using existing standard report for VIN: ${vin} (API call saved)`
      );

      // Check if this user already received this report
      const userReport = await PaidUserReport.findOne({
        vin,
        email,
        plan: "standard",
      });
      if (!userReport) {
        // Create entry for this user but reuse the same data
        const newUserReport = new PaidUserReport({
          email,
          vin,
          plan: "standard",
          reportData: existingReport.reportData,
          status: "completed",
          reportId: existingReport.reportId,
          discount,
        });
        await newUserReport.save();
      }

      return res.status(200).json({
        success: true,
        message: "Standard report delivered successfully",
        data: userReport || existingReport,
        fromCache: true,
        apiCallSaved: true,
      });
    }

    // STEP 2: No cache found, call API (COSTS MONEY)
    console.log(
      `💸 Cache MISS! Making API call for standard report VIN: ${vin}`
    );

    let basisReportData = null;

    const isBasicReportExists = await PaidUserReport.findOne({
      vin,
      plan: "basic",
    });
    if (isBasicReportExists) {
      console.log("basic report found in database......");
      basisReportData = isBasicReportExists.reportData.basic;
    } else {
      const basicRaw = await getBasicReport(vin);
      if (!basicRaw.success) {
        return res.status(400).json({
          success: false,
          message: "Failed to generate basic report",
        });
      }
      const rawData = new RawData({
        vin,
        type: "basic",
        data: basicRaw.data,
      });
      await rawData.save();
      console.log("raw data saved from standard report to database......");

      console.log("processing basic report from standard call......");
      // const processedBasic = await formatBasicReportWithTemplate(basicRaw.data);
      const processedBasic = await formatBasicReportKeepOriginalKeys(
        basicRaw.data
      );
      basisReportData = processedBasic;
    }

    const reportResult = await getStandardReport(vin);

    if (!reportResult.success) {
      return res.status(400).json({
        success: false,
        message: "Failed to generate standard report",
      });
    }

    const rawDataStandard = new RawData({
      vin,
      type: "standard",
      data: reportResult.data,
    });
    await rawDataStandard.save();
    console.log("raw data saved from standard report to database......");

    // Check if no data was found (code 211702)
    if (reportResult.noDataFound) {
      console.log(
        `📋 No data found for VIN: ${vin} - returning no data report`
      );

      // STEP 5: Save to database with no data found status
      const newReport = new PaidUserReport({
        email,
        vin,
        plan: "standard",
        reportData: {
          basic: basisReportData,
          standard: reportResult.data, // Already contains "No Data Found" values
        },
        status: "completed",
        discount,
        noDataFound: true,
      });

      await newReport.save();
      console.log(`💾 No data standard report saved to database`);

      return res.status(200).json({
        success: true,
        message:
          "Standard report completed - no historical data found for this vehicle",
        data: newReport,
        reportType: "standard",
        fromCache: false,
        apiCallMade: true,
        noDataFound: true,
        processed: {
          translated: false, // No need to translate "No Data Found"
          currencyConverted: false,
          emailSent: true,
        },
      });
    }

    // STEP 3: Format using template, translate Chinese to English AND Convert currency to USD using OpenAI GPT-4-mini
    console.log(
      `🤖 Processing standard report with OpenAI GPT-4-mini using template: formatting, translating, and converting currency...`
    );

    // const processedData = await formatStandardReportWithTemplate(
    //   reportResult.data
    // );
    const processedData = await formatStandardReportWithTwoSteps(
      reportResult.data
    );

    // STEP 5: Save to database (for future caching)
    const newReport = new PaidUserReport({
      email,
      vin,
      plan: "standard",
      reportData: {
        basic: basisReportData,
        standard: processedData,
      },
      status: "completed",
      discount,
    });

    await newReport.save();
    console.log(`💾 Standard report saved to database for future caching`);

    // STEP 6: Send email with complete translated report
    // try {
    //   await sendGlobalVinReportEmail(email, vin, processedData, "standard");
    //   console.log(`📧 Email sent successfully with translated standard report`);
    // } catch (emailError) {
    //   console.error("Email sending failed:", emailError);
    //   // Don't fail the request if email fails
    // }

    return res.status(200).json({
      success: true,
      message:
        "Standard report generated, translated, and delivered successfully",
      data: newReport,
      reportType: "standard",
      fromCache: false,
      apiCallMade: true,
      processed: {
        translated: true,
        currencyConverted: true,
        emailSent: true,
      },
    });
  } catch (error) {
    console.error("Standard report generation error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while generating standard report",
    });
  }
};

/**
 * PREMIUM REPORT CONTROLLER
 * Initiates a premium report request (async with maintenance records) + smart caching
 */
export const generatePremiumReport = async (
  req: Request,
  res: Response
): Promise<any> => {
  const {
    vin,
    email,
    engine,
    license_plate,
    callback_url,
    plan = "premium",
    discount,
  } = req.body;

  if (!vin || !email) {
    return res.status(400).json({
      success: false,
      message: "VIN and email are required",
    });
  }

  try {
    console.log(
      `🔍 Processing premium report request for VIN: ${vin}, Email: ${email}`
    );

    // STEP 1: Check database cache for completed premium reports first (SAVE MONEY!)
    const existingCompletedReport = await PaidUserReport.findOne({
      vin,
      plan: "premium",
      status: "completed",
    });

    if (existingCompletedReport) {
      console.log(
        `💰 Cache HIT! Using existing completed premium report for VIN: ${vin} (API call saved)`
      );

      // Check if this user already received this report
      const userReport = await PaidUserReport.findOne({
        vin,
        email,
        plan: "premium",
      });
      if (!userReport) {
        // Create entry for this user but reuse the same data
        const newUserReport = new PaidUserReport({
          email,
          vin,
          plan: "premium",
          reportData: existingCompletedReport.reportData,
          status: "completed",
          reportId: existingCompletedReport.reportId,
        });
        await newUserReport.save();
      }

      // Send email with cached data
      // try {
      //   await sendGlobalVinReportEmail(
      //     email,
      //     vin,
      //     existingCompletedReport.reportData,
      //     "premium"
      //   );
      //   console.log(`📧 Email sent successfully for cached premium report`);
      // } catch (emailError) {
      //   console.error("Email sending failed for cached report:", emailError);
      // }

      return res.status(200).json({
        success: true,
        message: "Premium report delivered successfully",
        data: userReport || existingCompletedReport,
        fromCache: true,
        apiCallSaved: true,
      });
    }

    // STEP 2: Check if user already has a processing report for this VIN/email
    const existingProcessingReport = await PaidUserReport.findOne({
      vin,
      email,
      plan: "premium",
      status: "processing",
    });

    if (existingProcessingReport) {
      if (existingProcessingReport.status === "completed") {
        // Send email for completed report
        // try {
        //   await sendGlobalVinReportEmail(
        //     email,
        //     vin,
        //     existingProcessingReport.reportData,
        //     "premium"
        //   );
        //   console.log(`📧 Email sent for completed premium report`);
        // } catch (emailError) {
        //   console.error("Email sending failed:", emailError);
        // }

        return res.status(200).json({
          success: true,
          message: "Premium report already completed",
          data: existingProcessingReport,
          fromCache: true,
        });
      } else {
        return res.status(200).json({
          success: true,
          message: "Premium report is still processing",
          data: existingProcessingReport,
          status: "processing",
        });
      }
    }

    // STEP 3: No cache found, call API (COSTS MONEY)
    console.log(
      `💸 Cache MISS! Making API call for premium report VIN: ${vin}`
    );
    let basisReportData = null;
    let standardReportData = null;
    const isStandardReportExists = await PaidUserReport.findOne({
      vin,
      plan: "standard",
    });
    if (isStandardReportExists) {
      console.log("standard report found in database......");
      basisReportData = isStandardReportExists.reportData.basic;
      standardReportData = isStandardReportExists.reportData.standard;
    } else {
      const isBasicReportExists = await PaidUserReport.findOne({
        vin,
        plan: "basic",
      });
      if (isBasicReportExists) {
        console.log("basic report found in database......");
        basisReportData = isBasicReportExists.reportData.basic;
        const reportResult = await getStandardReport(vin);

        if (!reportResult.success) {
          return res.status(400).json({
            success: false,
            message: "Failed to generate standard report",
          });
        }

        const rawDataStandard = new RawData({
          vin,
          type: "standard",
          data: reportResult.data,
        });
        await rawDataStandard.save();
        console.log("raw data saved from premium report to database......");

        // Check if standard report has no data - skip premium processing
        if (reportResult.noDataFound) {
          console.log(
            `📋 No standard data found for VIN: ${vin} - skipping premium processing`
          );

          const newReport = new PaidUserReport({
            email,
            vin,
            plan: "premium",
            reportData: {
              basic: basisReportData,
              standard: reportResult.data,
              premium: {
                initial: {
                  vin,
                  vehicleFiveDetails: {
                    chassis_number: "No Data Found",
                    engine_number: "No Data Found",
                    brand_name: "No Data Found",
                    initial_registration_date: "No Data Found",
                    brand_model: "No Data Found",
                  },
                  maintenance: {
                    order_id: null,
                    brand_id: "No Data Found",
                    price: "No Data Found",
                    status: "no_data_found",
                    message: "No maintenance data available for this vehicle",
                  },
                },
              },
            },
            status: "completed",
            discount,
            noDataFound: true,
          });

          await newReport.save();
          console.log(`💾 No data premium report saved to database`);

          return res.status(200).json({
            success: true,
            message:
              "Premium report completed - no historical data found for this vehicle",
            data: newReport,
            reportType: "premium",
            fromCache: false,
            apiCallMade: true,
            noDataFound: true,
            processed: {
              translated: false,
              currencyConverted: false,
              emailSent: true,
            },
          });
        }

        console.log("processing standard report from premium call......");

        // const processedData = await formatStandardReportWithTemplate(
        //   reportResult.data
        // );
        const processedData = await formatStandardReportWithTwoSteps(
          reportResult.data
        );

        standardReportData = processedData;
      } else {
        const basicRaw = await getBasicReport(vin);
        if (!basicRaw.success) {
          return res.status(400).json({
            success: false,
            message: "Failed to generate basic report",
          });
        }
        const rawDataBasic = new RawData({
          vin,
          type: "basic",
          data: basicRaw.data,
        });
        await rawDataBasic.save();
        console.log("raw data saved from basic report to database......");

        console.log("processing basic report from premium call......");
        // const processedBasic = await formatBasicReportWithTemplate(
        //   basicRaw.data
        // );
        const processedBasic = await formatBasicReportKeepOriginalKeys(
          basicRaw.data
        );
        basisReportData = processedBasic;
        const standardRaw = await getStandardReport(vin);
        if (!standardRaw.success) {
          return res.status(400).json({
            success: false,
            message: "Failed to generate standard report",
          });
        }
        const rawDataStandard = new RawData({
          vin,
          type: "standard",
          data: standardRaw.data,
        });
        await rawDataStandard.save();
        console.log("raw data saved from standard report to database......");

        // Check if standard report has no data - skip premium processing
        if (standardRaw.noDataFound) {
          console.log(
            `📋 No standard data found for VIN: ${vin} - skipping premium processing`
          );

          const newReport = new PaidUserReport({
            email,
            vin,
            plan: "premium",
            reportData: {
              basic: processedBasic,
              standard: standardRaw.data,
              premium: {
                initial: {
                  vin,
                  vehicleFiveDetails: {
                    chassis_number: "No Data Found",
                    engine_number: "No Data Found",
                    brand_name: "No Data Found",
                    initial_registration_date: "No Data Found",
                    brand_model: "No Data Found",
                  },
                  maintenance: {
                    order_id: null,
                    brand_id: "No Data Found",
                    price: "No Data Found",
                    status: "no_data_found",
                    message: "No maintenance data available for this vehicle",
                  },
                },
              },
            },
            status: "completed",
            discount,
            noDataFound: true,
          });

          await newReport.save();
          console.log(`💾 No data premium report saved to database`);

          return res.status(200).json({
            success: true,
            message:
              "Premium report completed - no historical data found for this vehicle",
            data: newReport,
            reportType: "premium",
            fromCache: false,
            apiCallMade: true,
            noDataFound: true,
            processed: {
              translated: false,
              currencyConverted: false,
              emailSent: true,
            },
          });
        }

        console.log("processing standard report from premium call......");
        // const processedStandard = await formatStandardReportWithTemplate(
        //   standardRaw.data
        // );
        const processedStandard = await formatStandardReportWithTwoSteps(
          standardRaw.data
        );

        standardReportData = processedStandard;
      }
    }

    const reportResult = await requestPremiumReport(vin, {
      license_plate,
    });

    if (!reportResult.success) {
      return res.status(400).json({
        success: false,
        message: "Failed to request premium report",
      });
    }

    const rawDataPremium = new RawData({
      vin,
      type: "premium-initial",
      data: reportResult.data,
    });
    await rawDataPremium.save();
    console.log("raw data saved from premium report to database......");

    // Check if premium report has no data found
    if (reportResult.noDataFound) {
      console.log(
        `📋 No premium data found for VIN: ${vin} - returning no data report`
      );

      const newReport = new PaidUserReport({
        email,
        vin,
        plan: "premium",
        reportData: {
          basic: basisReportData,
          standard: standardReportData,
          premium: (reportResult.data as any)?.premium || {
            initial: {
              vin,
              vehicleFiveDetails: {
                chassis_number: "No Data Found",
                engine_number: "No Data Found",
                brand_name: "No Data Found",
                initial_registration_date: "No Data Found",
                brand_model: "No Data Found",
              },
              maintenance: {
                order_id: null,
                brand_id: "No Data Found",
                price: "No Data Found",
                status: "no_data_found",
                message: "No maintenance data available for this vehicle",
              },
            },
          },
        },
        status: "completed",
        discount,
        noDataFound: true,
      });

      await newReport.save();
      console.log(`💾 No data premium report saved to database`);

      return res.status(200).json({
        success: true,
        message:
          "Premium report completed - no maintenance data found for this vehicle",
        data: newReport,
        reportType: "premium",
        fromCache: false,
        apiCallMade: true,
        noDataFound: true,
        processed: {
          translated: false,
          currencyConverted: false,
          emailSent: true,
        },
      });
    }

    // STEP 4: Process each section of the premium report with templates
    console.log(
      `🤖 Processing only premium report sections with OpenAI GPT-4-mini using templates...`
    );

    // Prepare data for initial premium template
    const initialPremiumData = {
      vin,
      vehicleFiveDetails:
        (reportResult.data as any)?.premium?.vehicleFiveDetails || {},
      maintenance: (reportResult.data as any)?.premium?.maintenance || {},
      license_plate,
      engine: (reportResult.data as any)?.premium?.vehicleFiveDetails
        ?.engine_number,
    };

    const processedPremium = await formatPremiumInitialReportWithTemplate(
      initialPremiumData
    );

    const processedData = {
      basic: basisReportData,
      standard: standardReportData,
      premium: {
        initial: processedPremium,
      },
    };

    // Extract order_id safely
    const orderId = "order_id" in reportResult ? reportResult.order_id : null;

    // STEP 5: Save to database with processing status
    const newReport = new PaidUserReport({
      email,
      vin,
      plan: "premium",
      reportData: processedData,
      status: "processing",
      reportId: orderId,
    });

    await newReport.save();
    console.log(`💾 Premium report saved to database with processing status`);

    // STEP 6: Send initial email notification about processing
    // try {
    //   await sendGlobalVinReportEmail(email, vin, processedData, "premium");
    //   console.log(
    //     `📧 Initial premium report email sent (processing notification)`
    //   );
    // } catch (emailError) {
    //   console.error("Email sending failed:", emailError);
    //   // Don't fail the request if email fails
    // }

    return res.status(200).json({
      success: true,
      message: "Premium report request initiated successfully",
      data: newReport,
      reportType: "premium",
      status: "processing",
      order_id: orderId,
      estimated_completion:
        processedData.premium?.initial?.maintenance?.estimated_completion,
      fromCache: false,
      apiCallMade: true,
      processed: {
        translated: true,
        currencyConverted: true,
        emailSent: true,
      },
    });
  } catch (error) {
    console.error("Premium report generation error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while requesting premium report",
    });
  }
};

/**
 * GET PREMIUM REPORT STATUS
 */
export const getPremiumReportStatus = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { orderId } = req.params;
  const { email } = req.query;

  if (!orderId || !email) {
    return res.status(400).json({
      success: false,
      message: "Order ID and email are required",
    });
  }

  try {
    // Check database first
    const report = await PaidUserReport.findOne({
      reportId: orderId,
      email: email as string,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    if (report.status === "completed") {
      return res.status(200).json({
        success: true,
        status: "completed",
        data: report,
      });
    }

    // Check current status from GlobalVIN API
    const statusResult = await checkMaintenanceStatus(orderId);

    if (!statusResult.success) {
      return res.status(400).json({
        success: false,
        message: "Failed to check report status",
      });
    }

    // Check if statusResult.data exists before accessing its properties
    if (!statusResult.data) {
      return res.status(400).json({
        success: false,
        message: "Invalid status response from API",
      });
    }

    return res.status(200).json({
      success: true,
      status: statusResult.data.status,
      progress: statusResult.data.progress,
      records_found: statusResult.data.records_found,
      order_id: orderId,
    });
  } catch (error) {
    console.error("Premium report status check error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while checking report status",
    });
  }
};

/**
 * GET PREMIUM REPORT RESULTS
 */
export const getPremiumReportResults = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { orderId } = req.params;
  const { email } = req.query;

  if (!orderId || !email) {
    return res.status(400).json({
      success: false,
      message: "Order ID and email are required",
    });
  }

  try {
    // Check if we have completed results in database
    const report = await PaidUserReport.findOne({
      reportId: orderId,
      email: email as string,
      status: "completed",
    });

    if (report) {
      return res.status(200).json({
        success: true,
        message: "Premium report completed",
        data: report,
      });
    }

    // Fetch latest results from GlobalVIN API
    const resultsResult = await getPremiumReportResultsApi(orderId);

    if (!resultsResult.success) {
      return res.status(400).json({
        success: false,
        message: resultsResult.error || "Failed to fetch report results",
      });
    }

    if (resultsResult.status === "completed") {
      console.log(`🎉 Premium report completed for order: ${orderId}`);

      // STEP 1: Process final maintenance data with premium_final template
      console.log(
        `🤖 Processing final premium report data with OpenAI GPT-4-mini using premium_final template...`
      );

      const rawDataPremiumFinal = new RawData({
        vin: resultsResult.data.vin,
        type: "premium-final",
        data: resultsResult.data,
      });
      await rawDataPremiumFinal.save();
      console.log("raw data saved from premium final report to database......");

      const processedFinalData = await formatPremiumFinalReportWithTemplate(
        resultsResult.data
      );

      // STEP 3: Update database with completed results
      const updatedReport = await PaidUserReport.findOneAndUpdate(
        { reportId: orderId, email: email as string },
        {
          status: "completed",
          $set: {
            "reportData.premium.initial.maintenance.status": "completed",
            "reportData.premium.final": processedFinalData,
          },
        },
        { new: true }
      );

      console.log(
        `💾 Premium report updated in database with translated maintenance data`
      );

      // STEP 4: Send completion email with full translated report
      // try {
      //   await sendGlobalVinReportEmail(
      //     email as string,
      //     updatedReport?.vin || "Unknown",
      //     updatedReport?.reportData,
      //     "premium"
      //   );
      //   console.log(`📧 Completion email sent successfully for premium report`);
      // } catch (emailError) {
      //   console.error(
      //     "Email sending failed for completed premium report:",
      //     emailError
      //   );
      // }

      return res.status(200).json({
        success: true,
        message:
          "Premium report completed, translated, and delivered successfully",
        data: updatedReport,
        maintenance_data: processedFinalData,
        processed: {
          translated: true,
          currencyConverted: true,
          emailSent: true,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Premium report still processing",
      status: resultsResult.status,
    });
  } catch (error) {
    console.error("Premium report results error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching report results",
    });
  }
};

/**
 * LICENSE PLATE LOOKUP
 */
export const lookupByPlate = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { license_plate, vehicle_type } = req.body;

  if (!license_plate || !vehicle_type) {
    return res.status(400).json({
      success: false,
      message: "License plate and vehicle type are required",
    });
  }

  try {
    const lookupResult = await lookupByLicensePlate(
      license_plate,
      vehicle_type
    );

    if (!lookupResult.success) {
      return res.status(400).json({
        success: false,
        message: lookupResult.error || "Failed to lookup license plate",
      });
    }

    return res.status(200).json({
      success: true,
      message: "License plate lookup successful",
      data: lookupResult.data,
    });
  } catch (error) {
    console.error("License plate lookup error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during license plate lookup",
    });
  }
};

/**
 * GET MAINTENANCE BRANDS INFO
 */
export const getMaintenanceBrands = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const brandsResult = await getMaintenanceBrandsInfo();

    if (!brandsResult.success) {
      return res.status(400).json({
        success: false,
        message:
          brandsResult.error || "Failed to fetch maintenance brands info",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Maintenance brands info retrieved",
      data: brandsResult.data,
      vehicle_type_codes: VEHICLE_TYPE_CODES,
    });
  } catch (error) {
    console.error("Maintenance brands info error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching maintenance brands info",
    });
  }
};
