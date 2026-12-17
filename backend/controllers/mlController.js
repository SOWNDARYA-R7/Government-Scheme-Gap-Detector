const Recommendation = require("../models/Recommendation");
const {
  predictAdministrativeBarrier,
  explainAdministrativeBarrier
} = require("../services/mlService");

function getCitizenData(body) {
  const {
    age,
    mpce_amount,
    living_arrangements,
    residence,
    we001,
    we004
  } = body || {};

  if (
    age === undefined ||
    age === null ||
    age === "" ||
    mpce_amount === undefined ||
    mpce_amount === null ||
    mpce_amount === "" ||
    !living_arrangements ||
    !residence ||
    !we001 ||
    !we004
  ) {
    const err = new Error("All six ML features are required.");
    err.statusCode = 400;
    throw err;
  }

  const numericAge = Number(age);
  const numericMpce = Number(mpce_amount);

  if (!Number.isFinite(numericAge) || numericAge < 60 || numericAge > 120) {
    const err = new Error("Age must be between 60 and 120.");
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isFinite(numericMpce) || numericMpce < 0) {
    const err = new Error("MPCE amount must be a valid non-negative number.");
    err.statusCode = 400;
    throw err;
  }

  return {
    age: numericAge,
    mpce_amount: numericMpce,
    living_arrangements: String(living_arrangements),
    residence: String(residence),
    we001: String(we001),
    we004: String(we004)
  };
}

async function resolveOwnedRecommendation(recommendationId, user) {
  if (!recommendationId) return null;
  const rec = await Recommendation.findById(recommendationId);
  if (!rec) {
    const err = new Error("Referenced application recommendation not found.");
    err.statusCode = 404;
    throw err;
  }
  if (user.role === "citizen" && rec.submittedBy?.toString() !== user.id) {
    const err = new Error(
      "You are not authorized to attach ML assessments to this application."
    );
    err.statusCode = 403;
    throw err;
  }
  return rec;
}

const predictCitizen = async (req, res, next) => {
  try {
    const citizenData = getCitizenData(req.body);
    const rec = await resolveOwnedRecommendation(
      req.body?.recommendationId,
      req.user
    );

    const prediction = await predictAdministrativeBarrier(citizenData);

    const innerPrediction = prediction?.prediction || prediction;
    if (rec && innerPrediction) {
      rec.mlPrediction = {
        prediction: innerPrediction.prediction ?? null,
        prediction_label: innerPrediction.prediction_label || "",
        barrier_probability: innerPrediction.barrier_probability ?? null,
        interpretation: innerPrediction.interpretation || "",
        assessedAt: new Date()
      };
      await rec.save();
    }

    return res.status(200).json({
      success: true,
      prediction
    });
  } catch (error) {
    return next(error);
  }
};

const explainCitizen = async (req, res, next) => {
  try {
    const citizenData = getCitizenData(req.body);
    const rec = await resolveOwnedRecommendation(
      req.body?.recommendationId,
      req.user
    );

    const explanation = await explainAdministrativeBarrier(citizenData);

    if (rec && explanation?.status === "success") {
      rec.shapExplanation = {
        explanation_type: explanation.explanation_type || "",
        predicted_category: explanation.predicted_category || "",
        base_value: explanation.base_value ?? null,
        contributions: Array.isArray(explanation.contributions)
          ? explanation.contributions.map((item) => ({
              feature: String(item.feature),
              shap_value: Number(item.shap_value)
            }))
          : [],
        interpretation: explanation.interpretation || "",
        warning: explanation.warning || "",
        assessedAt: new Date()
      };
      await rec.save();
    }

    return res.status(200).json({
      success: true,
      explanation
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  predictCitizen,
  explainCitizen
};
