const ML_API_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS) || 12000;

async function callMlEndpoint(path, citizenData, actionLabel) {
  try {
    const response = await fetch(`${ML_API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(citizenData),
      signal: AbortSignal.timeout(ML_TIMEOUT_MS)
    });

    let result = null;
    try {
      result = await response.json();
    } catch {
      result = null;
    }

    if (!response.ok) {
      throw new Error(
        result?.detail || `${actionLabel} request failed with HTTP ${response.status}.`
      );
    }

    return result;
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      const timeoutErr = new Error(`${actionLabel} timed out.`);
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    const serviceErr = new Error(`${actionLabel} service error: ${error.message}`);
    serviceErr.statusCode = 503;
    throw serviceErr;
  }
}

async function predictAdministrativeBarrier(citizenData) {
  return callMlEndpoint("/api/predict", citizenData, "ML prediction");
}

async function explainAdministrativeBarrier(citizenData) {
  return callMlEndpoint("/api/explain", citizenData, "ML explanation");
}

module.exports = {
  predictAdministrativeBarrier,
  explainAdministrativeBarrier
};
