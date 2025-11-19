import axios from 'axios';
import config from '../config';

const PAYPAL_CLIENT = config.paypalClientId!;
const PAYPAL_SECRET = config.paypalSecret!;
const PAYPAL_API = config.paypalApi || 'https://api-m.paypal.com';

console.log("PAYPAL_API", PAYPAL_API);

// const PAYPAL_API = 'https://api-m.sandbox.paypal.com'; // for testing
// For production, change to: https://api-m.paypal.com

export const verifyPayPalPayment = async (orderId: string) => {
  try {
    // Step 1: Get OAuth token from PayPal
    const authResponse = await axios.post(
      `${PAYPAL_API}/v1/oauth2/token`,
      'grant_type=client_credentials',
      {
        auth: {
          username: PAYPAL_CLIENT,
          password: PAYPAL_SECRET,
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const accessToken = authResponse.data.access_token;
    if (!accessToken) {
      throw new Error("Failed to retrieve PayPal access token");
    }

    // Step 2: Use access token to get order details
    const orderResponse = await axios.get(
      `${PAYPAL_API}/v2/checkout/orders/${orderId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return orderResponse.data;
    
  } catch (error) {
    console.error("Error verifying PayPal payment:", error);
    throw new Error("Failed to verify PayPal payment. Please try again later.");
  }
};
