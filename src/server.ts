import app from "./app";
import config from "./config";
import connectDB from "./config/db";
import { startReminderJob } from "./jobs/reminder.job";
import { startPremiumReportPoller } from "./jobs/premiumReportPoller";
import { start24HourReminderJob } from "./jobs/twentyFourHourReminder.job";

async function main() {
  try {
    await connectDB();

    // Start server
    app.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
    });

    // Start the reminder job after DB connects
    startReminderJob();

    // Start the 24-hour reminder job
    start24HourReminderJob();

    // Start the premium report polling job
    startPremiumReportPoller();
  } catch (error) {
    console.error("Server startup failed:", error);
  }
}

main();
