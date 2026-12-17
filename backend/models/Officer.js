const mongoose = require("mongoose");

const officerSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["officer", "admin"],
      default: "officer"
    },
    department: {
      type: String,
      default: "Social Welfare Department",
      trim: true
    },
    district: {
      type: String,
      default: "All",
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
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

module.exports = mongoose.model("Officer", officerSchema);
