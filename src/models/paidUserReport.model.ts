import mongoose from "mongoose";

const paidUserReportSchema = new mongoose.Schema({
  email: { type: String, required: true },
  vin: { type: String, required: true },
  plan: { type: String, required: true },
  discount: { type: Boolean, default: false },
  reportData: { type: mongoose.Schema.Types.Mixed, required: true },
  paymentDetails: { type: mongoose.Schema.Types.Mixed, required: false },
  status: {
    type: String,
    enum: ["processing", "completed", "failed"],
    default: "completed", // for existing reports
  },
  reportId: {
    type: String, // GlobalVIN order IDs are strings
    required: false,
  },
  noDataFound: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const PaidUserReport = mongoose.model(
  "PaidUserReport",
  paidUserReportSchema
);
