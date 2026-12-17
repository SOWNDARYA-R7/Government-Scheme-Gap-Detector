const PRELIMINARY_NOTICE =
  "Preliminary rule-based screening only. This is not an official government eligibility decision; final approval requires verification by an authorised officer.";

const SCHEME_METADATA = {
  IGNOAPS: {
    schemeCode: "IGNOAPS",
    schemeName: "Indira Gandhi National Old Age Pension Scheme",
    authority: "Ministry of Rural Development (NSAP), Government of India",
    ruleNotes:
      "Requires age 60+, inclusion in Below Poverty Line (BPL) household, and destitute / no regular means of subsistence."
  },
  TN_OAP: {
    schemeCode: "TN_OAP",
    schemeName: "Tamil Nadu Old Age Pension Scheme (OAP)",
    authority: "Revenue & Social Welfare Department, Government of Tamil Nadu",
    ruleNotes:
      "Requires age 60+, permanent Tamil Nadu residency, destitute status, no capable adult legal relative supporting the applicant, and BPL / asset limits within state norms."
  }
};

function normalizeBooleanInput(value) {
  if (value === true || value === "true" || value === "yes") return true;
  if (value === false || value === "false" || value === "no") return false;
  return null;
}

function normalizePensionReceiptStatus(citizen) {
  const direct = citizen?.pensionReceiptStatus;
  if (["receiving", "not_receiving", "unknown"].includes(direct)) {
    return direct;
  }
  if (citizen?.currentPensionStatus === "enrolled") return "receiving";
  if (citizen?.currentPensionStatus === "not_enrolled") return "not_receiving";
  return "unknown";
}

function normalizeEligibilityStatus(status) {
  if (status === "potentially_eligible") return "eligible";
  if (status === "does_not_meet_known_criteria") return "not_eligible";
  if (status === "needs_verification") return "more_information_required";
  return status || "more_information_required";
}

function computeGapStatus(eligibilityStatus, pensionReceiptStatus) {
  const normalizedEligibility = normalizeEligibilityStatus(eligibilityStatus);
  const receipt = ["receiving", "not_receiving", "unknown"].includes(
    pensionReceiptStatus
  )
    ? pensionReceiptStatus
    : "unknown";

  if (normalizedEligibility === "not_eligible") {
    return "not_eligible";
  }

  if (
    normalizedEligibility === "more_information_required" ||
    normalizedEligibility === "manual_verification_required"
  ) {
    return "eligibility_incomplete";
  }

  if (normalizedEligibility === "eligible") {
    if (receipt === "not_receiving") return "eligible_not_receiving";
    if (receipt === "receiving") return "eligible_receiving";
    return "eligible_pension_unknown";
  }

  return "eligibility_incomplete";
}

function finalizeAssessment(meta, checks, ruleDetails, citizen) {
  const satisfiedRules = [];
  const unsatisfiedRules = [];
  const unverifiedRules = [];
  const missingInformation = [];
  const reasons = [];

  for (const item of ruleDetails) {
    if (item.check === "pass") {
      satisfiedRules.push(item.passLabel);
    } else if (item.check === "fail") {
      unsatisfiedRules.push(item.failLabel);
      reasons.push(item.failReason);
    } else {
      unverifiedRules.push(item.unknownLabel);
      missingInformation.push(item.missingPrompt);
    }
  }

  const hasFailed = unsatisfiedRules.length > 0;
  const hasUnknown = unverifiedRules.length > 0;

  let status;
  if (hasFailed) {
    status = "not_eligible";
  } else if (hasUnknown) {
    status = "more_information_required";
  } else {
    const docsMissing =
      citizen?.administrativeInfo?.requiredDocumentsAvailable === "no";
    const highDeclaredIncome =
      typeof citizen?.annualIncome === "number" &&
      Number.isFinite(citizen.annualIncome) &&
      citizen.annualIncome > 60000;

    if (docsMissing || highDeclaredIncome) {
      status = "manual_verification_required";
      if (docsMissing) {
        reasons.push(
          "Core scheme rules appear satisfied, but required supporting documents are marked unavailable and require officer verification."
        );
      }
      if (highDeclaredIncome) {
        reasons.push(
          "Declared annual income exceeds ₹60,000 alongside BPL/destitute declaration; manual officer verification is required."
        );
      }
    } else {
      status = "eligible";
    }
  }

  const pensionReceiptStatus = normalizePensionReceiptStatus(citizen);
  const gapStatus = computeGapStatus(status, pensionReceiptStatus);

  return {
    schemeCode: meta.schemeCode,
    schemeName: meta.schemeName,
    authority: meta.authority,
    status,
    checks,
    reasons,
    summary: {
      satisfiedRules,
      unsatisfiedRules,
      unverifiedRules,
      missingInformation,
      preliminaryNotice: PRELIMINARY_NOTICE
    },
    pensionReceiptStatus,
    gapStatus,
    requiresOfficerVerification: true
  };
}

function evaluateIGNOAPS(citizen = {}) {
  const ageVal =
    typeof citizen.age === "number" && Number.isFinite(citizen.age)
      ? citizen.age
      : null;
  const isDestitute = normalizeBooleanInput(citizen.isDestitute);
  const isBpl = normalizeBooleanInput(citizen.isBpl);

  const checks = {
    age: ageVal === null ? "unknown" : ageVal >= 60 ? "pass" : "fail",
    destitution:
      isDestitute === true ? "pass" : isDestitute === false ? "fail" : "unknown",
    bplStatus: isBpl === true ? "pass" : isBpl === false ? "fail" : "unknown"
  };

  const ruleDetails = [
    {
      check: checks.age,
      passLabel: "Age >= 60 years (IGNOAPS minimum age satisfied)",
      failLabel: "Age < 60 years (below IGNOAPS minimum age of 60)",
      failReason: "Applicant is below 60 years of age.",
      unknownLabel: "Applicant age not confirmed",
      missingPrompt: "Confirm applicant age (must be 60 years or older)."
    },
    {
      check: checks.bplStatus,
      passLabel: "Below Poverty Line (BPL) household status confirmed",
      failLabel: "Not in a Below Poverty Line (BPL) household",
      failReason: "IGNOAPS requires Below Poverty Line (BPL) household status.",
      unknownLabel: "BPL household status unverified",
      missingPrompt: "Confirm whether the applicant belongs to a BPL household (MPCE alone does not establish BPL)."
    },
    {
      check: checks.destitution,
      passLabel: "Destitute / no regular means of subsistence confirmed",
      failLabel: "Destitution condition not met",
      failReason: "Applicant does not meet the destitution / no-regular-subsistence requirement.",
      unknownLabel: "Destitution status unverified",
      missingPrompt: "Confirm destitution status (living alone does not establish destitution)."
    }
  ];

  return finalizeAssessment(SCHEME_METADATA.IGNOAPS, checks, ruleDetails, citizen);
}

function evaluateTamilNaduOAP(citizen = {}) {
  const ageVal =
    typeof citizen.age === "number" && Number.isFinite(citizen.age)
      ? citizen.age
      : null;
  const stateStr = String(citizen.state || "").trim().toLowerCase();
  const isDestitute = normalizeBooleanInput(citizen.isDestitute);
  const isBpl = normalizeBooleanInput(citizen.isBpl);
  const hasSupportingRelative = normalizeBooleanInput(
    citizen.hasSupportingAdultRelative
  );
  const ownsAssetsAboveLimit = normalizeBooleanInput(
    citizen.ownsAssetsAboveLimit
  );

  let residencyCheck = "unknown";
  if (stateStr) {
    residencyCheck = stateStr === "tamil nadu" ? "pass" : "fail";
  }

  let familySupportCheck = "unknown";
  if (hasSupportingRelative === false) familySupportCheck = "pass";
  else if (hasSupportingRelative === true) familySupportCheck = "fail";

  let bplOrAssetCheck = "unknown";
  if (isBpl === false || ownsAssetsAboveLimit === true) {
    bplOrAssetCheck = "fail";
  } else if (isBpl === true && ownsAssetsAboveLimit === false) {
    bplOrAssetCheck = "pass";
  }

  const checks = {
    age: ageVal === null ? "unknown" : ageVal >= 60 ? "pass" : "fail",
    tamilNaduResidency: residencyCheck,
    destitution:
      isDestitute === true ? "pass" : isDestitute === false ? "fail" : "unknown",
    familySupport: familySupportCheck,
    bplOrAssetLimit: bplOrAssetCheck
  };

  const ruleDetails = [
    {
      check: checks.age,
      passLabel: "Age >= 60 years (Tamil Nadu OAP minimum age satisfied)",
      failLabel: "Age < 60 years (below Tamil Nadu OAP minimum age of 60)",
      failReason: "Applicant is below 60 years of age.",
      unknownLabel: "Applicant age not confirmed",
      missingPrompt: "Confirm applicant age (60 years or older)."
    },
    {
      check: checks.tamilNaduResidency,
      passLabel: "Tamil Nadu residency confirmed",
      failLabel: "Not a resident of Tamil Nadu",
      failReason: "Tamil Nadu OAP requires permanent residency in Tamil Nadu.",
      unknownLabel: "State of residence not provided",
      missingPrompt: "Confirm permanent state of residence (Tamil Nadu)."
    },
    {
      check: checks.destitution,
      passLabel: "Destitute status confirmed",
      failLabel: "Destitution criterion not met",
      failReason: "Tamil Nadu OAP requires destitute status with no regular means of subsistence.",
      unknownLabel: "Destitution status unverified",
      missingPrompt: "Confirm destitute status."
    },
    {
      check: checks.familySupport,
      passLabel: "No capable adult legal relative supporting the applicant",
      failLabel: "Has capable adult legal relative (18+) for support",
      failReason:
        "Tamil Nadu OAP guidelines exclude applicants with capable adult legal relatives supporting them.",
      unknownLabel: "Adult relative support status unverified",
      missingPrompt:
        "Confirm whether the applicant has any adult legal relative (18+) capable of supporting them."
    },
    {
      check: checks.bplOrAssetLimit,
      passLabel: "BPL household status & state asset threshold satisfied",
      failLabel: "BPL or fixed-asset threshold not met",
      failReason:
        "Tamil Nadu OAP requires BPL status and fixed assets within prescribed state limits.",
      unknownLabel: "BPL or asset threshold status unverified",
      missingPrompt:
        "Confirm both BPL status and whether fixed assets exceed Tamil Nadu OAP limits."
    }
  ];

  return finalizeAssessment(SCHEME_METADATA.TN_OAP, checks, ruleDetails, citizen);
}

function evaluateSchemeEligibility(citizen, schemeCode = "IGNOAPS") {
  const code = String(schemeCode || citizen?.preferredScheme || "IGNOAPS")
    .trim()
    .toUpperCase();
  if (code === "TN_OAP" || code === "OAP") {
    return evaluateTamilNaduOAP(citizen);
  }
  return evaluateIGNOAPS(citizen);
}

function evaluateOldAgePensionEligibility(citizen) {
  return evaluateSchemeEligibility(
    citizen,
    citizen?.preferredScheme || "IGNOAPS"
  );
}

module.exports = {
  SCHEME_METADATA,
  PRELIMINARY_NOTICE,
  evaluateIGNOAPS,
  evaluateTamilNaduOAP,
  evaluateSchemeEligibility,
  evaluateOldAgePensionEligibility,
  computeGapStatus,
  normalizeEligibilityStatus,
  normalizePensionReceiptStatus
};
