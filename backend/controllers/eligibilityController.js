const Citizen = require("../models/Citizen");
const {
  evaluateSchemeEligibility,
  evaluateIGNOAPS,
  evaluateTamilNaduOAP,
  normalizePensionReceiptStatus
} = require("../services/eligibilityService");

const analyzeEligibility = (req, res, next) => {
  try {
    const {
      schemeCode,
      age,
      state,
      annualIncome,
      isDestitute,
      isBpl,
      hasSupportingAdultRelative,
      ownsAssetsAboveLimit,
      pensionReceiptStatus,
      administrativeInfo
    } = req.body || {};

    if (age !== undefined && age !== null && age !== "") {
      const numericAge = Number(age);
      if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 120) {
        return res.status(400).json({
          success: false,
          message: "Age must be a valid number between 0 and 120."
        });
      }
    }

    const result = evaluateSchemeEligibility(
      {
        age: age !== undefined && age !== null && age !== "" ? Number(age) : undefined,
        state,
        annualIncome:
          annualIncome !== undefined && annualIncome !== null && annualIncome !== ""
            ? Number(annualIncome)
            : undefined,
        isDestitute: typeof isDestitute === "boolean" ? isDestitute : null,
        isBpl: typeof isBpl === "boolean" ? isBpl : null,
        hasSupportingAdultRelative:
          typeof hasSupportingAdultRelative === "boolean"
            ? hasSupportingAdultRelative
            : null,
        ownsAssetsAboveLimit:
          typeof ownsAssetsAboveLimit === "boolean" ? ownsAssetsAboveLimit : null,
        pensionReceiptStatus,
        administrativeInfo
      },
      schemeCode || "IGNOAPS"
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

const assessEligibility = async (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.citizenId) {
      const citizen = await Citizen.findById(body.citizenId);
      if (!citizen) {
        return res.status(404).json({
          success: false,
          message: "Citizen not found."
        });
      }

      if (
        req.user.role === "citizen" &&
        citizen.submittedBy?.toString() !== req.user.id
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to assess this citizen record."
        });
      }

      const scheme = body.schemeCode || citizen.preferredScheme || "IGNOAPS";
      const assessment = evaluateSchemeEligibility(citizen, scheme);
      return res.status(200).json({
        success: true,
        citizenId: citizen._id,
        assessment
      });
    }

    const assessment = evaluateSchemeEligibility(
      {
        ...body,
        age:
          body.age !== undefined && body.age !== null && body.age !== ""
            ? Number(body.age)
            : undefined,
        annualIncome:
          body.annualIncome !== undefined &&
          body.annualIncome !== null &&
          body.annualIncome !== ""
            ? Number(body.annualIncome)
            : undefined
      },
      body.schemeCode || "IGNOAPS"
    );

    return res.status(200).json({
      success: true,
      assessment
    });
  } catch (error) {
    return next(error);
  }
};

const getCitizenEligibility = async (req, res, next) => {
  try {
    const { citizenId } = req.params;
    const citizen = await Citizen.findById(citizenId);

    if (!citizen) {
      return res.status(404).json({
        success: false,
        message: "Citizen not found."
      });
    }

    if (
      req.user.role === "citizen" &&
      citizen.submittedBy?.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this citizen's eligibility."
      });
    }

    const preferredScheme = citizen.preferredScheme || "IGNOAPS";
    const selectedAssessment = evaluateSchemeEligibility(citizen, preferredScheme);
    const ignoaps = evaluateIGNOAPS(citizen);
    const tnOap = evaluateTamilNaduOAP(citizen);

    return res.status(200).json({
      success: true,
      citizenId: citizen._id,
      citizenCode: citizen.citizenCode,
      preferredScheme,
      pensionReceiptStatus: normalizePensionReceiptStatus(citizen),
      selectedAssessment,
      schemes: {
        IGNOAPS: ignoaps,
        TN_OAP: tnOap
      },
      administrativeInfo: citizen.administrativeInfo || {}
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  analyzeEligibility,
  assessEligibility,
  getCitizenEligibility
};
