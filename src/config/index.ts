import dotenv from "dotenv";
import path from "path";

import serviceAccount from "./serviceAccountKey.json";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
  port: process.env.PORT,
  mongoUri: process.env.MONGO_URI,
  dbName: process.env.MONGO_DB_NAME,
  bcryptSalt: process.env.BCRYPT_SALT_ROUNDS,
  jwtSecret: process.env.JWT_SECRET!,
  paypalClientId: process.env.PAYPAL_CLIENT_ID,
  paypalSecret: process.env.PAYPAL_SECRET,
  serviceAccount,
  smtpHost: process.env.SMTP_HOST,
  smtpPort: process.env.SMTP_PORT,
  smtpSecure: process.env.SMTP_SECURE,
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  emailFrom: process.env.EMAIL_FROM,
  nodeEnv: process.env.NODE_ENV,
  vinApiKey: process.env.VIN_API_KEY,
  vinBaseUrl: process.env.VIN_API_BASE_URL,
  globalVinApiKey: process.env.GLOBALVIN_API_KEY,
  paypalApi: process.env.PAYPAL_API,
  
};
