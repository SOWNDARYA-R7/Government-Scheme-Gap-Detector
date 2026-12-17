const mongoose = require("mongoose");

const ADMIN_ANSWER_ENUM = ["yes", "no", "unknown", "not_applicable"];

const administrativeInfoSchema = new mongoose.Schema(
  {
    hasPreviouslyApplied: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "unknown"
    },
    applicationDate: {
      type: Date,
      default: null
    },
    applicationReferenceNumber: {
      type: String,
      trim: true,
      default: ""
    },
    previousApplicationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "unknown", "not_applicable"],
      default: "not_applicable"
    },
    wasRejected: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "not_applicable"
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: ""
    },
    requiredDocumentsAvailable: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "unknown"
    },
    unsubmittedDocumentRequested: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "unknown"
    },
    requestedDocumentDetails: {
      type: String,
      trim: true,
      default: ""
    },
    visitedGovernmentOffice: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "unknown"
    },
    receivedGuidance: {
      type: String,
      enum: ADMIN_ANSWER_ENUM,
      default: "unknown"
    },
    guidanceDetails: {
      type: String,
      trim: true,
      default: ""
    },
    reportedDifficulty: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { _id: false }
);

const citizenSchema = new mongoose.Schema(
  {
    citizenCode: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CitizenAccount",
      default: null,
      index: true
    },

    relationship: {
      type: String,
      enum: ["self", "grandmother", "grandfather", "family_member", "other"],
      default: "self"
    },

    helperName: {
      type: String,
      trim: true,
      default: ""
    },

    preferredScheme: {
      type: String,
      enum: ["IGNOAPS", "TN_OAP"],
      default: "IGNOAPS"
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    age: {
      type: Number,
      required: true,
      min: 0,
      max: 120
    },

    gender: {
      type: String,
      trim: true,
      default: ""
    },

    mobileNumber: {
      type: String,
      trim: true,
      default: ""
    },

    address: {
      type: String,
      trim: true,
      default: ""
    },

    annualIncome: {
      type: Number,
      required: true,
      min: 0
    },

    mpce_amount: {
      type: Number,
      min: 0,
      default: null
    },

    living_arrangements: {
      type: String,
      trim: true,
      default: ""
    },

    residence: {
      type: String,
      trim: true,
      default: ""
    },

    we001: {
      type: String,
      trim: true,
      default: ""
    },

    we004: {
      type: String,
      trim: true,
      default: ""
    },

    state: {
      type: String,
      required: true,
      trim: true
    },

    district: {
      type: String,
      required: true,
      trim: true
    },

    occupation: {
      type: String,
      default: "Not specified"
    },

    isDestitute: {
      type: Boolean,
      default: null
    },

    isBpl: {
      type: Boolean,
      default: null
    },

    hasSupportingAdultRelative: {
      type: Boolean,
      default: null
    },

    ownsAssetsAboveLimit: {
      type: Boolean,
      default: null
    },

    pensionReceiptStatus: {
      type: String,
      enum: ["receiving", "not_receiving", "unknown"],
      default: "unknown"
    },

    // Kept for backwards compatibility with existing MongoDB records
    currentPensionStatus: {
      type: String,
      enum: ["enrolled", "not_enrolled", "unknown"],
      default: "unknown"
    },

    administrativeInfo: {
      type: administrativeInfoSchema,
      default: () => ({})
    },

    verificationStatus: {
      type: String,
      enum: [
        "pending",
        "verified",
        "rejected",
        "additional_info_required",
        "referred_to_office"
      ],
      default: "pending"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Citizen", citizenSchema);
