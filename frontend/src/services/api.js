import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json"
  }
});

function extractErrorMessage(error, fallbackMessage) {
  if (error.response) {
    const data = error.response.data;
    if (typeof data === "string" && data.includes("Cannot POST")) {
      return {
        message: "Requested backend endpoint is not configured.",
        status: 404,
        endpointMissing: true
      };
    }
    return {
      message: data?.message || data?.detail || fallbackMessage,
      status: error.response.status,
      code: data?.code || "",
      endpointMissing:
        error.response.status === 404 || error.response.status === 501
    };
  }
  if (error.request) {
    return {
      message:
        "Unable to reach the backend server. Please verify the Express backend is running.",
      status: 0,
      endpointMissing: false
    };
  }
  return {
    message: error.message || fallbackMessage,
    status: 0,
    endpointMissing: false
  };
}

export class ApiError extends Error {
  constructor(message, { status = 0, code = "", endpointMissing = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.endpointMissing = endpointMissing;
  }
}

async function request(fn, fallbackMessage) {
  try {
    const response = await fn();
    return response.data;
  } catch (error) {
    const info = extractErrorMessage(error, fallbackMessage);
    throw new ApiError(info.message, info);
  }
}

// Health Check
export function checkBackendHealth() {
  return request(
    () => apiClient.get("/health"),
    "Backend health check failed."
  );
}

// Authentication Endpoints
export function requestCitizenOtp(email) {
  return request(
    () => apiClient.post("/auth/citizen/request-otp", { email }),
    "OTP request failed."
  );
}

export function verifyCitizenOtp(email, otp) {
  return request(
    () => apiClient.post("/auth/citizen/verify-otp", { email, otp }),
    "OTP verification failed."
  );
}

export function loginOfficer(credentials) {
  return request(
    () => apiClient.post("/auth/officer/login", credentials),
    "Officer login failed."
  );
}

export function fetchCurrentUser() {
  return request(
    () => apiClient.get("/auth/me"),
    "Unable to verify active session."
  );
}

export function logoutSession() {
  return request(
    () => apiClient.post("/auth/logout"),
    "Unable to log out."
  );
}

// Citizen Registration & Retrieval
export function registerCitizen(citizenPayload) {
  return request(
    () => apiClient.post("/citizens", citizenPayload),
    "Unable to register citizen details."
  );
}

export function getCitizens() {
  return request(
    () => apiClient.get("/citizens"),
    "Unable to retrieve citizens."
  );
}

// Rule-Based Eligibility Analysis & Assessment
export function analyzeRuleEligibility(payload) {
  return request(
    () => apiClient.post("/eligibility/analyze", payload),
    "Unable to analyze rule-based eligibility."
  );
}

export function assessSchemeEligibility(payload) {
  return request(
    () => apiClient.post("/eligibility/assess", payload),
    "Unable to assess scheme eligibility."
  );
}

export function getCitizenEligibility(citizenId) {
  return request(
    () => apiClient.get(`/eligibility/${citizenId}`),
    "Unable to load citizen eligibility details."
  );
}

// Recommendations / Applications
export function analyzeAndSaveRecommendation(citizenId, schemeCode) {
  return request(
    () =>
      apiClient.post(
        `/recommendations/analyze/${citizenId}`,
        schemeCode ? { schemeCode } : {}
      ),
    "Unable to analyze and save eligibility recommendation."
  );
}

export function getRecommendations(filters = {}) {
  const params = {};
  if (typeof filters === "string") {
    if (filters !== "all") params.status = filters;
  } else if (filters && typeof filters === "object") {
    for (const [key, val] of Object.entries(filters)) {
      if (val && val !== "all") params[key] = val;
    }
  }
  return request(
    () => apiClient.get("/recommendations", { params }),
    "Unable to retrieve eligibility applications."
  );
}

export function getRecommendationById(id) {
  return request(
    () => apiClient.get(`/recommendations/${id}`),
    "Unable to retrieve application details."
  );
}

export function updateRecommendationVerification(
  recommendationId,
  verificationStatus,
  remarks,
  recommendedNextSteps = ""
) {
  return request(
    () =>
      apiClient.put(`/recommendations/${recommendationId}/verify`, {
        verificationStatus,
        remarks,
        recommendedNextSteps
      }),
    "Unable to update verification status."
  );
}

// Citizen Notifications
export function getNotifications() {
  return request(
    () => apiClient.get("/notifications"),
    "Unable to load notifications."
  );
}

export function markNotificationRead(notificationId) {
  return request(
    () => apiClient.patch(`/notifications/${notificationId}/read`),
    "Unable to update notification status."
  );
}

// ML Prediction & SHAP Explanation (Proxied through Express -> FastAPI)
export async function predictAdministrativeBarrier(mlPayload) {
  const data = await request(
    () => apiClient.post("/ml/predict", mlPayload),
    "ML administrative-barrier prediction failed."
  );
  const unwrapped = data.prediction?.prediction ?? data.prediction;
  if (!unwrapped) {
    throw new ApiError("ML service returned an empty prediction.");
  }
  return unwrapped;
}

export async function explainAdministrativeBarrier(mlPayload) {
  const data = await request(
    () => apiClient.post("/ml/explain", mlPayload),
    "SHAP explanation request failed."
  );
  if (!data.explanation || data.explanation.status !== "success") {
    throw new ApiError(
      "The ML service did not return a valid SHAP explanation."
    );
  }
  return data.explanation;
}

// Utility: Mask mobile numbers for officer-facing views
export function maskMobileNumber(mobile) {
  if (!mobile || typeof mobile !== "string") {
    return "Not recorded";
  }
  if (mobile.includes("*")) return mobile;
  const digits = mobile.replace(/\D/g, "");
  if (digits.length < 4) return "Not recorded";
  return `${"*".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}
