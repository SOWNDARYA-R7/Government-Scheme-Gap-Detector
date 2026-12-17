
const mongoose = require("mongoose");

const schemeSchema = new mongoose.Schema(
    {
        schemeCode: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        schemeName: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true
        },

        category: {
            type: String,
            default: "Senior Citizen Welfare"
        },

        minimumAge: {
            type: Number,
            required: true,
            min: 0
        },

        maximumAnnualIncome: {
            type: Number,
            required: true,
            min: 0
        },

        eligibleStates: [{
            type: String
        }],

        requiresNotReceivingSimilarPension: {
            type: Boolean,
            default: true
        },

        isActive: {
            type: Boolean,
            default: true
        },

        isPrototypeRule: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Scheme", schemeSchema);
