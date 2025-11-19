import nodemailer from "nodemailer";

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export const sendEmail = async (
  email: string,
  subject: string,
  htmlContent: string
) => {
  try {
    if (!isValidEmail(email)) {
      throw new Error(`Invalid email address: ${email}`);
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"China Vin History" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject,
      html: htmlContent,
    });

    console.log(`[sendEmail] Email successfully sent to ${email}`);
  } catch (error) {
    console.error(`[sendEmail] Failed to send email to ${email}:`, error);
    throw new Error(`Failed to send email to ${email}`);
  }
};
