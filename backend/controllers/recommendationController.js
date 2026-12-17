const Citizen = require("../models/Citizen");
const Officer = require("../models/Officer");
const Recommendation = require("../models/Recommendation");

const {
  evaluateSchemeEligibility,
  computeGapStatus,
  normalizeEligibilityStatus,
  normalizePensionReceiptStatus
} = require("../services/eligibilityService");
const {
  createApplicationNotification
} = require("../services/notificationService");
const { maskMobile } = require("./citizenController");

const CITIZEN_POPULATE_FIELDS =
  "citizenCode fullName age gender mobileNumber address annualIncome mpce_amount living_arrangements residence we001 we004 state district occupation relationship helperName preferredScheme isDestitute isBpl hasSupportingAdultRelative ownsAssetsAboveLimit pensionReceiptStatus currentPensionStatus administrativeInfo verificationStatus";

function maskPopulatedCitizen(rec, role) {
  const obj = typeof rec.toObject === "function" ? rec.toObject() : { ...rec };
  if (role === "citizen") {
    // Keep citizen-owned ML & SHAP explanation snapshots while hiding internal officer account IDs/audit log
    delete obj.verifiedBy;
    delete obj.auditTrail;
  } else if (obj.citizen) {
    obj.citizen.mobileNumber = maskMobile(obj.citizen.mobileNumber);
  }
  return obj;
}

function deriveEffectiveFields(rec) {
  const elig = normalizeEligibilityStatus(rec.eligibilityStatus);
  const receipt =
    rec.pensionReceiptStatus ||
    normalizePensionReceiptStatus(rec.citizen || {});
  const gap = rec.gapStatus || computeGapStatus(elig, receipt);
  return { elig, receipt, gap };
}

function buildOfficerSummary(allRecs) {
  const summary = {
    total: allRecs.length,
    eligible: 0,
    eligibleNotReceiving: 0,
    eligibleReceiving: 0,
    eligiblePensionUnknown: 0,
    notEligible: 0,
    moreInfoOrIncomplete: 0,
    potentialBarrierCases: 0,
    pendingVerification: 0,
    verified: 0,
    rejected: 0,
    additionalInfoRequired: 0,
    referredToOffice: 0
  };

  for (const rec of allRecs) {
    const { elig, gap } = deriveEffectiveFields(rec);
    if (elig === "eligible") summary.eligible += 1;
    else if (elig === "not_eligible") summary.notEligible += 1;
    else summary.moreInfoOrIncomplete += 1;

    if (gap === "eligible_not_receiving") summary.eligibleNotReceiving += 1;
    else if (gap === "eligible_receiving") summary.eligibleReceiving += 1;
    else if (gap === "eligible_pension_unknown") summary.eligiblePensionUnknown += 1;

    if (rec.mlPrediction?.prediction === 1) {
      summary.potentialBarrierCases += 1;
    }

    if (rec.verificationStatus === "pending") summary.pendingVerification += 1;
    else if (rec.verificationStatus === "verified") summary.verified += 1;
    else if (rec.verificationStatus === "rejected") summary.rejected += 1;
    else if (rec.verificationStatus === "additional_info_required") {
      summary.additionalInfoRequired += 1;
    } else if (rec.verificationStatus === "referred_to_office") {
      summary.referredToOffice += 1;
    }
  }

  return summary;
}

// Analyze a saved citizen and create a recommendation/application
const analyzeCitizen = async (req, res, next) => {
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
        message: "You are not authorized to submit analysis for this citizen record."
      });
    }

    const schemeCode =
      req.body?.schemeCode || citizen.preferredScheme || "IGNOAPS";
    const result = evaluateSchemeEligibility(citizen, schemeCode);

    const ownerId =
      citizen.submittedBy ||
      (req.user.role === "citizen" ? req.user.id : null);

    const recommendation = await Recommendation.create({
      citizen: citizen._id,
      submittedBy: ownerId,
      schemeCode: result.schemeCode,
      schemeName: result.schemeName,
      eligibilityStatus: result.status,
      criteriaChecks: result.checks,
      eligibilitySummary: result.summary,
      reasons: result.reasons,
      pensionReceiptStatus: result.pensionReceiptStatus,
      gapStatus: result.gapStatus,
      requiresOfficerVerification: result.requiresOfficerVerification,
      auditTrail: [
        {
          previousStatus: "pending",
          status: "pending",
          remark: "Preliminary eligibility screening submitted.",
          updatedAt: new Date()
        }
      ]
    });

    if (ownerId) {
      await createApplicationNotification({
        recipientCitizenId: ownerId,
        recommendationId: recommendation._id,
        citizenId: citizen._id,
        type: "submitted",
        gapStatus: result.gapStatus,
        administrativeInfo: citizen.administrativeInfo
      });
    }

    const populated = await Recommendation.findById(recommendation._id).populate(
      "citizen",
      CITIZEN_POPULATE_FIELDS
    );

    return res.status(201).json({
      success: true,
      message: "Eligibility analyzed and recommendation saved.",
      recommendation: maskPopulatedCitizen(populated, req.user.role)
    });
  } catch (error) {
    return next(error);
  }
};

// Retrieve saved recommendations with server-side ownership filtering and officer filters
const getRecommendations = async (req, res, next) => {
  try {
    if (req.user.role === "citizen") {
      const citizenRecs = await Recommendation.find({
        submittedBy: req.user.id
      })
        .populate("citizen", CITIZEN_POPULATE_FIELDS)
        .sort({ createdAt: -1 });

      const serialized = citizenRecs.map((rec) =>
        maskPopulatedCitizen(rec, req.user.role)
      );

      return res.status(200).json({
        success: true,
        count: serialized.length,
        recommendations: serialized
      });
    }

    // Officer / Admin: fetch all for accurate summary stats, then apply optional query filters
    const allRecommendations = await Recommendation.find()
      .populate("citizen", CITIZEN_POPULATE_FIELDS)
      .sort({ createdAt: -1 });

    const summary = buildOfficerSummary(allRecommendations);

    const {
      status,
      eligibilityStatus,
      pensionReceiptStatus,
      gapStatus,
      district,
      barrierCategory,
      search
    } = req.query || {};

    const filtered = allRecommendations.filter((rec) => {
      const effective = deriveEffectiveFields(rec);

      if (status && status !== "all" && rec.verificationStatus !== status) {
        return false;
      }

      if (
        eligibilityStatus &&
        eligibilityStatus !== "all" &&
        effective.elig !== eligibilityStatus
      ) {
        return false;
      }

      if (
        pensionReceiptStatus &&
        pensionReceiptStatus !== "all" &&
        effective.receipt !== pensionReceiptStatus
      ) {
        return false;
      }

      if (gapStatus && gapStatus !== "all" && effective.gap !== gapStatus) {
        return false;
      }

      if (
        district &&
        district !== "all" &&
        String(rec.citizen?.district || "").toLowerCase() !==
          String(district).trim().toLowerCase()
      ) {
        return false;
      }

      if (barrierCategory && barrierCategory !== "all") {
        if (barrierCategory === "barrier" && rec.mlPrediction?.prediction !== 1) {
          return false;
        }
        if (
          barrierCategory === "no_barrier" &&
          rec.mlPrediction?.prediction !== 0
        ) {
          return false;
        }
        if (
          barrierCategory === "unassessed" &&
          rec.mlPrediction?.prediction !== null &&
          rec.mlPrediction?.prediction !== undefined
        ) {
          return false;
        }
      }

      if (search && String(search).trim()) {
        const q = String(search).trim().toLowerCase();
        const haystack = [
          rec._id.toString(),
          rec.citizen?.citizenCode,
          rec.citizen?.fullName,
          rec.citizen?.district,
          rec.schemeName,
          rec.schemeCode
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const serialized = filtered.map((rec) =>
      maskPopulatedCitizen(rec, req.user.role)
    );

    return res.status(200).json({
      success: true,
      count: serialized.length,
      summary,
      recommendations: serialized
    });
  } catch (error) {
    return next(error);
  }
};

// Retrieve a single recommendation with strict citizen ownership enforcement
const getRecommendationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const recommendation = await Recommendation.findById(id).populate(
      "citizen",
      CITIZEN_POPULATE_FIELDS
    );

    if (!recommendation) {
      return res.status(404).json({
        success: false,
        message: "Application recommendation not found."
      });
    }

    if (
      req.user.role === "citizen" &&
      recommendation.submittedBy?.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this application."
      });
    }

    return res.status(200).json({
      success: true,
      recommendation: maskPopulatedCitizen(recommendation, req.user.role)
    });
  } catch (error) {
    return next(error);
  }
};

// Update officer verification status, remarks, recommended next steps, audit trail, and citizen notification
const updateVerification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { verificationStatus, remarks, recommendedNextSteps } = req.body || {};

    const allowedStatuses = [
      "verified",
      "rejected",
      "additional_info_required",
      "referred_to_office"
    ];

    if (!allowedStatuses.includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message:
          "Verification status must be verified, rejected, additional_info_required, or referred_to_office."
      });
    }

    const cleanedRemarks = String(remarks || "").trim();
    if (!cleanedRemarks) {
      return res.status(400).json({
        success: false,
        message: "Officer verification remark is required."
      });
    }

    const cleanedNextSteps = String(recommendedNextSteps || "").trim();

    const recommendation = await Recommendation.findById(id).populate(
      "citizen",
      CITIZEN_POPULATE_FIELDS
    );
    if (!recommendation) {
      return res.status(404).json({
        success: false,
        message: "Recommendation not found."
      });
    }

    const officer = await Officer.findById(req.user.id);
    const officerName = officer?.fullName || "Authorised Officer";
    const previousStatus = recommendation.verificationStatus || "pending";
    const now = new Date();

    recommendation.verificationStatus = verificationStatus;
    recommendation.officerRemarks = cleanedRemarks;
    recommendation.recommendedNextSteps = cleanedNextSteps;
    recommendation.verifiedBy = req.user.id;
    recommendation.verifiedByName = officerName;
    recommendation.verifiedAt = now;
    recommendation.auditTrail.push({
      previousStatus,
      status: verificationStatus,
      remark: cleanedRemarks,
      recommendedNextSteps: cleanedNextSteps,
      officerId: req.user.id,
      officerName,
      updatedAt: now
    });

    await recommendation.save();

    await Citizen.findByIdAndUpdate(recommendation.citizen?._id || recommendation.citizen, {
      verificationStatus
    });

    const ownerId = recommendation.submittedBy;
    if (ownerId) {
      const { gap } = deriveEffectiveFields(recommendation);
      await createApplicationNotification({
        recipientCitizenId: ownerId,
        recommendationId: recommendation._id,
        citizenId: recommendation.citizen?._id || recommendation.citizen,
        type: verificationStatus,
        gapStatus: gap,
        administrativeInfo: recommendation.citizen?.administrativeInfo,
        officerRemark: cleanedRemarks,
        recommendedNextSteps: cleanedNextSteps
      });
    }

    const updated = await Recommendation.findById(id).populate(
      "citizen",
      CITIZEN_POPULATE_FIELDS
    );

    return res.status(200).json({
      success: true,
      message: `Application marked as ${verificationStatus.replace(/_/g, " ")}.`,
      recommendation: maskPopulatedCitizen(updated, req.user.role)
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  analyzeCitizen,
  getRecommendations,
  getRecommendationById,
  updateVerification
};
