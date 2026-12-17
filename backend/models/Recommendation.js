const mongoose = require("mongoose");

const VERIFICATION_STATUS_ENUM = [
  "pending",
  "verified",
  "rejected",
  "additional_info_required",
  "referred_to_office"
];

const auditEntrySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: VERIFICATION_STATUS_ENUM,
      default: "pending"
    },
    status: {
      type: String,
      enum: VERIFICATION_STATUS_ENUM,
      required: true
    },
    remark: {
      type: String,
      trim: true,
      default: ""
    },
    recommendedNextSteps: {
      type: String,
      trim: true,
      default: ""
    },
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      default: null
    },
    officerName: {
      type: String,
      trim: true,
      default: ""
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Citizen",
      required: true
    },

    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CitizenAccount",
      default: null,
      index: true
    },

    schemeCode: {
      type: String,
      required: true
    },

    schemeName: {
      type: String,
      required: true
    },

    eligibilityStatus: {
      type: String,
      enum: [
        "eligible",
        "not_eligible",
        "more_information_required",
        "manual_verification_required",
        // Legacy values preserved for existing MongoDB records
        "potentially_eligible",
        "needs_verification",
        "does_not_meet_known_criteria"
      ],
      required: true
    },

    criteriaChecks: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },

    eligibilitySummary: {
      satisfiedRules: { type: [String], default: [] },
      unsatisfiedRules: { type: [String], default: [] },
      unverifiedRules: { type: [String], default: [] },
      missingInformation: { type: [String], default: [] },
      preliminaryNotice: {
        type: String,
        default:
          "Preliminary rule-based screening only. Final eligibility requires official government verification."
      }
    },

    reasons: [
      {
        type: String
      }
    ],

    pensionReceiptStatus: {
      type: String,
      enum: ["receiving", "not_receiving", "unknown"],
      default: "unknown"
    },

    gapStatus: {
      type: String,
      enum: [
        "eligible_not_receiving",
        "eligible_receiving",
        "eligible_pension_unknown",
        "not_eligible",
        "eligibility_incomplete"
      ],
      default: "eligibility_incomplete"
    },

    requiresOfficerVerification: {
      type: Boolean,
      default: true
    },

    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS_ENUM,
      default: "pending"
    },

    officerRemarks: {
      type: String,
      trim: true,
      default: ""
    },

    recommendedNextSteps: {
      type: String,
      trim: true,
      default: ""
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      default: null
    },

    verifiedByName: {
      type: String,
      trim: true,
      default: ""
    },

    verifiedAt: {
      type: Date,
      default: null
    },

    auditTrail: {
      type: [auditEntrySchema],
      default: []
    },

    // Decision-support snapshots only; strictly separate from rule-based eligibilityStatus
    mlPrediction: {
      prediction: { type: Number, default: null },
      prediction_label: { type: String, default: "" },
      barrier_probability: { type: Number, default: null },
      interpretation: { type: String, default: "" },
      assessedAt: { type: Date, default: null }
    },

    shapExplanation: {
      explanation_type: { type: String, default: "" },
      predicted_category: { type: String, default: "" },
      base_value: { type: Number, default: null },
      contributions: [
        {
          feature: { type: String },
          shap_value: { type: Number }
        }
      ],
      interpretation: { type: String, default: "" },
      warning: { type: String, default: "" },
      assessedAt: { type: Date, default: null }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Recommendation", recommendationSchema);
