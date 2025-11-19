import { Request, Response } from 'express';
import { stripe } from '../config/stripe';
import { PaidUserReport } from '../models/paidUserReport.model';

// Helper functions - these should match your existing email functions
// Import from your email utilities or define them here
const sendPaymentConfirmationEmail = async (
  email: string,
  vin: string,
  plan: string,
  amount: string,
  orderId: string
) => {
  // TODO: Import and use your existing sendPaymentConfirmationEmail function
  console.log(`📧 Payment confirmation email sent to ${email}`);
};

const sendReportViewEmail = async (
  email: string,
  vin: string,
  reportId: string,
  plan: string
) => {
  // TODO: Import and use your existing sendReportViewEmail function
  console.log(`📧 Report view email sent to ${email}`);
};

/**
 * Create Stripe Payment Intent
 */
export const createPaymentIntent = async (
  req: Request,
  res: Response
): Promise<any> => {
  try {
    const { amount, plan, vin, email, discount } = req.body;

    console.log('🔷 Creating Stripe payment intent:', {
      amount,
      plan,
      vin,
      email,
      discount,
    });

    // Validate inputs
    if (!amount || !plan || !vin || !email) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    // Convert amount to cents (Stripe requires smallest currency unit)
    const amountInCents = Math.round(amount * 100);

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      payment_method_types: ['card'], // Only allow credit/debit card payments
      metadata: {
        plan,
        vin,
        email,
        discount: discount ? 'true' : 'false',
      },
    });

    console.log('✅ Payment intent created:', paymentIntent.id);

    return res.status(200).json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error: any) {
    console.error('❌ Error creating payment intent:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to create payment intent',
    });
  }
};

/**
 * Confirm Payment and Generate Report
 * This follows the same logic as PayPal payment processing
 */
export const confirmPayment = async (
  req: Request,
  res: Response
): Promise<any> => {
  const { paymentIntentId, email, vin, plan, discount } = req.body;

  console.log('🔍 Processing Stripe paid report request:', {
    email,
    vin,
    plan,
    paymentIntentId,
  });

  try {
    // ① Verify payment with Stripe API
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: 'Payment not completed',
      });
    }

    const amountPaid = (paymentIntent.amount / 100).toFixed(2);
    const payerEmail = paymentIntent.receipt_email || email;

    console.log(`💳 Payment verified: $${amountPaid} for ${plan} report`);

    // ② Send payment confirmation email
    await sendPaymentConfirmationEmail(email, vin, plan, amountPaid, paymentIntentId);

    // ③ STEP 1: Check database cache first (SAVE MONEY!)
    let existingReport = null;
    existingReport = await PaidUserReport.findOne({ vin });

    // Cache logic for BASIC plan
    if (
      existingReport &&
      plan === 'basic' &&
      (existingReport.plan === 'basic' ||
        existingReport.plan === 'standard' ||
        existingReport.plan === 'premium')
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
          status: (existingReport as any).status || 'completed',
          reportId: (existingReport as any).reportId,
          paymentDetails: {
            orderId: paymentIntentId,
            amount: amountPaid,
            payerEmail,
            paymentMethod: 'stripe',
          },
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

    // Cache logic for STANDARD plan
    if (
      existingReport &&
      plan === 'standard' &&
      (existingReport.plan === 'standard' || existingReport.plan === 'premium')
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
          status: (existingReport as any).status || 'completed',
          reportId: (existingReport as any).reportId,
          paymentDetails: {
            orderId: paymentIntentId,
            amount: amountPaid,
            payerEmail,
            paymentMethod: 'stripe',
          },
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

    // Cache logic for PREMIUM plan
    if (existingReport && plan === 'premium' && existingReport.plan === 'premium') {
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
          reportData: existingReport.reportData,
          status: (existingReport as any).status || 'completed',
          reportId: (existingReport as any).reportId,
          paymentDetails: {
            orderId: paymentIntentId,
            amount: amountPaid,
            payerEmail,
            paymentMethod: 'stripe',
          },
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

    // ④ No cache found - Generate new report using vin.controller
    console.log(`🔨 Cache MISS. Generating new ${plan} report for VIN: ${vin}`);

    let reportResult;

    // Call appropriate report generation function based on plan
    switch (plan) {
      case 'basic':
        const { generateBasicReport } = await import('./vin.controller');
        const basicReq = { body: { vin, email, plan, discount } } as Request;
        const basicRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const basicResult = await generateBasicReport(basicReq, basicRes);
        if (basicResult.statusCode !== 200) {
          throw new Error('Failed to generate basic report');
        }
        reportResult = basicResult.data;
        break;

      case 'standard':
        const { generateStandardReport } = await import('./vin.controller');
        const standardReq = { body: { vin, email, plan, discount } } as Request;
        const standardRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const standardResult = await generateStandardReport(standardReq, standardRes);
        if (standardResult.statusCode !== 200) {
          throw new Error('Failed to generate standard report');
        }
        reportResult = standardResult.data;
        break;

      case 'premium':
        const { generatePremiumReport } = await import('./vin.controller');
        const premiumReq = { body: { vin, email, plan, discount } } as Request;
        const premiumRes = {
          status: (code: number) => ({
            json: (data: any) => ({ statusCode: code, data }),
          }),
        } as any;

        const premiumResult = await generatePremiumReport(premiumReq, premiumRes);
        if (premiumResult.statusCode !== 200) {
          throw new Error('Failed to generate premium report');
        }
        reportResult = premiumResult.data;
        break;

      default:
        throw new Error(`Invalid plan: ${plan}`);
    }

    // ⑤ Update the report with Stripe payment details
    const updatedReport = await PaidUserReport.findByIdAndUpdate(
      reportResult.data._id,
      {
        paymentDetails: {
          orderId: paymentIntentId,
          amount: amountPaid,
          payerEmail,
          paymentMethod: 'stripe',
        },
        discount: discount,
      },
      { new: true }
    );

    if (!updatedReport) {
      throw new Error('Failed to update report with payment details');
    }

    console.log(`✅ ${plan} report updated with Stripe payment details`);

    // ⑥ Send report email
    await sendReportViewEmail(email, vin, updatedReport._id.toString(), plan);

    // ⑦ Return response
    return res.status(200).json({
      success: true,
      message: `${
        plan.charAt(0).toUpperCase() + plan.slice(1)
      } report delivered successfully`,
      data: updatedReport,
      fromCache: false,
      reportUrl: `${process.env.FRONTEND_URL}/en/report/report-details/${updatedReport._id}?paramEmail=${email}`,
    });
  } catch (error: any) {
    console.error('❌ Error in Stripe confirmPayment:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal Server Error',
    });
  }
};

/**
 * Webhook Handler for Async Payment Events
 */
export const handleWebhook = async (
  req: Request,
  res: Response
): Promise<any> => {
  const sig = req.headers['stripe-signature'] as string;

  if (!sig) {
    return res.status(400).send('Missing stripe-signature header');
  }

  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('❌ Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle different event types
  console.log('📨 Received webhook event:', event.type);

  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      console.log('✅ Payment succeeded:', paymentIntent.id);
      // Additional processing if needed
      // For example, you could update payment status in database
      break;

    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object;
      console.log('❌ Payment failed:', failedPayment.id);
      // Send failure notification to customer if needed
      break;

    case 'payment_intent.canceled':
      const canceledPayment = event.data.object;
      console.log('🚫 Payment canceled:', canceledPayment.id);
      break;

    default:
      console.log(`⚠️ Unhandled event type: ${event.type}`);
  }

  // Return 200 to acknowledge receipt
  return res.json({ received: true });
};
