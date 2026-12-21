function normalizeBaseUrl(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

const runtimeBaseUrl =
  typeof window !== "undefined" ? window.ECOTRACK_API_BASE_URL : "";

export const API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_BASE_URL || runtimeBaseUrl
);
