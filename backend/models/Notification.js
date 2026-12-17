const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipientCitizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CitizenAccount",
      required: true,
      index: true
    },
    recommendation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recommendation",
      required: true
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Citizen",
      required: true
    },
    type: {
      type: String,
      enum: [
        "submitted",
        "verified",
        "rejected",
        "additional_info_required",
        "referred_to_office",
        "status_updated"
      ],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    officerRemark: {
      type: String,
      trim: true,
      default: ""
    },
    recommendedNextSteps: {
      type: String,
      trim: true,
      default: ""
    },
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    },
    deliveryChannel: {
      type: String,
      enum: ["portal"],
      default: "portal"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Notification", notificationSchema);
