import express from 'express';
import {
  createPaymentIntent,
  confirmPayment,
  handleWebhook,
} from '../controllers/stripe.controller';

const router = express.Router();

// Create payment intent
router.post('/create-payment-intent', createPaymentIntent);

// Confirm payment and generate report
router.post('/confirm-payment', confirmPayment);

// Webhook endpoint for async payment events
// Note: This endpoint requires raw body, so it should be registered before bodyParser middleware
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

export default router;
