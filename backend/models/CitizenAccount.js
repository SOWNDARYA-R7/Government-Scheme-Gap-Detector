const mongoose = require("mongoose");

const citizenAccountSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address."]
    },
    mobileNumber: {
      type: String,
      trim: true,
      default: ""
    },
    role: {
      type: String,
      enum: ["citizen"],
      default: "citizen"
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("CitizenAccount", citizenAccountSchema);
