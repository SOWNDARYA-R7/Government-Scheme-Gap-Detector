const Citizen = require("../models/Citizen");

const VALID_RELATIONSHIPS = [
  "self",
  "grandmother",
  "grandfather",
  "family_member",
  "other"
];

const VALID_SCHEMES = ["IGNOAPS", "TN_OAP"];
const VALID_PENSION_STATUS = ["receiving", "not_receiving", "unknown"];
const VALID_ADMIN_ANSWERS = ["yes", "no", "unknown", "not_applicable"];
const VALID_PREV_STATUS = [
  "pending",
  "approved",
  "rejected",
  "unknown",
  "not_applicable"
];

function hasAadhaarPayload(body) {
  if (!body || typeof body !== "object") return false;
  return Object.keys(body).some((key) => /aadhaar|aadhar|uidai/i.test(key));
}

function maskMobile(mobile) {
  if (!mobile || typeof mobile !== "string") return "";
  const digits = mobile.replace(/\D/g, "");
  if (digits.length < 4) return "";
  return `${"*".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

function sanitizeCitizenForOfficer(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  obj.mobileNumber = maskMobile(obj.mobileNumber);
  return obj;
}

function normalizeAdminAnswer(val, defaultVal = "unknown") {
  const s = String(val || "").trim().toLowerCase();
  return VALID_ADMIN_ANSWERS.includes(s) ? s : defaultVal;
}

function sanitizeAdministrativeInfo(raw) {
  if (!raw || typeof raw !== "object") {
    return {};
  }

  let parsedDate = null;
  if (raw.applicationDate) {
    const d = new Date(raw.applicationDate);
    if (!Number.isNaN(d.getTime())) {
      parsedDate = d;
    }
  }

  const prevStatus = String(raw.previousApplicationStatus || "")
    .trim()
    .toLowerCase();

  return {
    hasPreviouslyApplied: normalizeAdminAnswer(raw.hasPreviouslyApplied, "unknown"),
    applicationDate: parsedDate,
    applicationReferenceNumber: raw.applicationReferenceNumber
      ? String(raw.applicationReferenceNumber).trim()
      : "",
    previousApplicationStatus: VALID_PREV_STATUS.includes(prevStatus)
      ? prevStatus
      : "not_applicable",
    wasRejected: normalizeAdminAnswer(raw.wasRejected, "not_applicable"),
    rejectionReason: raw.rejectionReason ? String(raw.rejectionReason).trim() : "",
    requiredDocumentsAvailable: normalizeAdminAnswer(
      raw.requiredDocumentsAvailable,
      "unknown"
    ),
    unsubmittedDocumentRequested: normalizeAdminAnswer(
      raw.unsubmittedDocumentRequested,
      "unknown"
    ),
    requestedDocumentDetails: raw.requestedDocumentDetails
      ? String(raw.requestedDocumentDetails).trim()
      : "",
    visitedGovernmentOffice: normalizeAdminAnswer(
      raw.visitedGovernmentOffice,
      "unknown"
    ),
    receivedGuidance: normalizeAdminAnswer(raw.receivedGuidance, "unknown"),
    guidanceDetails: raw.guidanceDetails ? String(raw.guidanceDetails).trim() : "",
    reportedDifficulty: raw.reportedDifficulty
      ? String(raw.reportedDifficulty).trim()
      : ""
  };
}

const registerCitizen = async (req, res, next) => {
  try {
    if (hasAadhaarPayload(req.body)) {
      return res.status(400).json({
        success: false,
        message:
          "Aadhaar numbers must not be submitted during preliminary eligibility screening."
      });
    }

    const {
      fullName,
      age,
      annualIncome,
      state,
      district,
      occupation,
      isDestitute,
      isBpl,
      hasSupportingAdultRelative,
      ownsAssetsAboveLimit,
      preferredScheme,
      pensionReceiptStatus,
      administrativeInfo,
      mobileNumber,
      gender,
      address,
      relationship,
      helperName,
      mpce_amount,
      living_arrangements,
      residence,
      we001,
      we004
    } = req.body;

    if (
      !fullName ||
      age === undefined ||
      age === null ||
      age === "" ||
      annualIncome === undefined ||
      annualIncome === null ||
      annualIncome === "" ||
      !state ||
      !district
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required citizen details."
      });
    }

    const numericAge = Number(age);
    const numericIncome = Number(annualIncome);

    if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 120) {
      return res.status(400).json({
        success: false,
        message: "Age must be between 0 and 120."
      });
    }

    if (!Number.isFinite(numericIncome) || numericIncome < 0) {
      return res.status(400).json({
        success: false,
        message: "Annual income must be a non-negative number."
      });
    }

    const cleanedMobile = mobileNumber ? String(mobileNumber).trim() : "";
    if (cleanedMobile && !/^[6-9]\d{9}$/.test(cleanedMobile)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid 10-digit mobile number."
      });
    }

    let numericMpce = null;
    if (mpce_amount !== undefined && mpce_amount !== null && mpce_amount !== "") {
      numericMpce = Number(mpce_amount);
      if (!Number.isFinite(numericMpce) || numericMpce < 0) {
        return res.status(400).json({
          success: false,
          message: "MPCE amount must be a non-negative number."
        });
      }
    }

    const safeRelationship = VALID_RELATIONSHIPS.includes(relationship)
      ? relationship
      : "self";
    const safeScheme = VALID_SCHEMES.includes(
      String(preferredScheme || "").toUpperCase()
    )
      ? String(preferredScheme).toUpperCase()
      : "IGNOAPS";
    const safePensionStatus = VALID_PENSION_STATUS.includes(pensionReceiptStatus)
      ? pensionReceiptStatus
      : "unknown";
    const legacyPensionStatus =
      safePensionStatus === "receiving"
        ? "enrolled"
        : safePensionStatus === "not_receiving"
          ? "not_enrolled"
          : "unknown";

    const citizenCode =
      "CIT-" + Date.now() + "-" + Math.floor(Math.random() * 1000);

    const citizen = await Citizen.create({
      citizenCode,
      submittedBy: req.user?.role === "citizen" ? req.user.id : null,
      relationship: safeRelationship,
      helperName: helperName ? String(helperName).trim() : "",
      preferredScheme: safeScheme,
      fullName: String(fullName).trim(),
      age: numericAge,
      gender: gender ? String(gender).trim() : "",
      mobileNumber: cleanedMobile,
      address: address ? String(address).trim() : "",
      annualIncome: numericIncome,
      mpce_amount: numericMpce,
      living_arrangements: living_arrangements
        ? String(living_arrangements).trim()
        : "",
      residence: residence ? String(residence).trim() : "",
      we001: we001 ? String(we001).trim() : "",
      we004: we004 ? String(we004).trim() : "",
      state: String(state).trim(),
      district: String(district).trim(),
      occupation: occupation ? String(occupation).trim() : "Not specified",
      isDestitute: typeof isDestitute === "boolean" ? isDestitute : null,
      isBpl: typeof isBpl === "boolean" ? isBpl : null,
      hasSupportingAdultRelative:
        typeof hasSupportingAdultRelative === "boolean"
          ? hasSupportingAdultRelative
          : null,
      ownsAssetsAboveLimit:
        typeof ownsAssetsAboveLimit === "boolean" ? ownsAssetsAboveLimit : null,
      pensionReceiptStatus: safePensionStatus,
      currentPensionStatus: legacyPensionStatus,
      administrativeInfo: sanitizeAdministrativeInfo(administrativeInfo)
    });

    return res.status(201).json({
      success: true,
      message: "Citizen registered successfully.",
      citizen
    });
  } catch (error) {
    return next(error);
  }
};

const getCitizens = async (req, res, next) => {
  try {
    const filter =
      req.user.role === "citizen" ? { submittedBy: req.user.id } : {};

    const citizens = await Citizen.find(filter).sort({ createdAt: -1 });

    const serialized =
      req.user.role === "citizen"
        ? citizens
        : citizens.map(sanitizeCitizenForOfficer);

    return res.status(200).json({
      success: true,
      count: serialized.length,
      citizens: serialized
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  registerCitizen,
  getCitizens,
  maskMobile,
  sanitizeCitizenForOfficer
};
