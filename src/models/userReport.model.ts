// models/userReport.model.ts
import mongoose from "mongoose";

const userReportSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    vin: { type: String, required: true },
    discountGiven: { type: Boolean, default: false },
    discountCode: { type: Number, default: 0 },
    reminderSent: { type: Boolean, default: false }, // For 48-hour discount reminder
    twentyFourHourReminderSent: { type: Boolean, default: false }, // For 24-hour purchase reminder
    reportData: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

// userReportSchema.index({ email: 1, vin: 1 });
const UserReport = mongoose.model("UserReport", userReportSchema);
export default UserReport;
