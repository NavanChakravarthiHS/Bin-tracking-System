import dotenv from "dotenv";

dotenv.config();

function parseOriginList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

export const env = {
  port: process.env.PORT ? Number(process.env.PORT) : 5000,
  mongoUri: process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : "",
  jwtSecret: process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : "",
  seedDefaultAdmin: String(process.env.SEED_DEFAULT_ADMIN || "").toLowerCase() === "true",
  textbeeApiKey: process.env.TEXTBEE_API_KEY || "",
  textbeeDeviceId: process.env.TEXTBEE_DEVICE_ID || "",
  textbeeBaseUrl: process.env.TEXTBEE_BASE_URL || "https://api.textbee.dev/api/v1",
  defaultCountryCode: process.env.DEFAULT_COUNTRY_CODE || "+91",
  frontendOrigins: parseOriginList(process.env.FRONTEND_ORIGIN),
  cronSecret: process.env.CRON_SECRET || "",
  blynkAuthToken: process.env.BLYNK_AUTH_TOKEN || "",
  blynkAuthTokenBin2:
    process.env.BLYNK_AUTH_TOKEN_BIN2 ||
    process.env.BLYNK_AUTH_TOKEN_BIN002 ||
    process.env.BLYNK_BIN002_AUTH_TOKEN ||
    "WSb0GD_9dtS8jY6qOYzuNQmgZyPp81K0",
  blynkApiUrl: process.env.BLYNK_API_URL || "https://blynk.cloud/external/api",
  isVercel: process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV),
};

export function assertRequiredEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGODB_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length) throw new Error(`Missing required env vars: ${missing.join(", ")}`);
}
