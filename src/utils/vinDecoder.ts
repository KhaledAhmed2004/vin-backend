import fetch from "node-fetch";

const VIN_API_BASE_URL = process.env.FRONTEND_URL || "http://localhost:3000";

export const getVinDetailsByVinNumber = async (
  vin: string,
  email: string
): Promise<{ success: boolean; data?: any }> => {
  try {
    const res = await fetch(`${VIN_API_BASE_URL}/api2/freevin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ vin, email }),
    });

    if (!res.ok) {
      console.error("VIN API Error:", res.statusText);
      return { success: false };
    }

    const data = await res.json();
    return { success: true, data };
  } catch (err) {
    console.error("VIN fetch error:", err);
    return { success: false };
  }
};
