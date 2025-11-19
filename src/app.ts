import express, { Application, Request, Response } from "express";
import cors from "cors";
import emailRoutes from "./routes/email.routes";
import authRoutes from "./routes/auth.routes";
import reportRoutes from "./routes/report.routes";
import vinRoutes from "./routes/vin.routes";
import stripeRoutes from "./routes/stripe.routes";
const app: Application = express();

// parsers
app.use(express.json());

const allowedOrigins = [
  "http://localhost:3000",
  "https://chinese-vin-decoder.vercel.app",
  "https://www.chinavehiclehistory.com",
  // Add more Vercel deployment URLs if needed
  /^https:\/\/.*\.vercel\.app$/,
]; // your frontend address

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);
// application routes
app.get("/", (req: Request, res: Response) => {
  res.send("China Vin History server working...");
});

app.use("/api/email", emailRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/vin", vinRoutes);
app.use("/api/stripe", stripeRoutes);
export default app;
