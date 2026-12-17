
const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("../config/db");

const Citizen = require("../models/Citizen");
const Scheme = require("../models/Scheme");

const seedDatabase = async () => {
    try {
        await connectDB();

        // Create sample citizen
        await Citizen.findOneAndUpdate(
            { citizenCode: "CIT-001" },
            {
                citizenCode: "CIT-001",
                fullName: "Raman Kumar",
                age: 68,
                annualIncome: 85000,
                state: "Tamil Nadu",
                district: "Chennai",
                occupation: "Retired",
                currentPensionStatus: "unknown",
                verificationStatus: "pending"
            },
            { upsert: true, new: true, runValidators: true }
        );

        // Create sample scheme
        await Scheme.findOneAndUpdate(
            { schemeCode: "SENIOR-001" },
            {
                schemeCode: "SENIOR-001",
                schemeName: "Senior Citizen Welfare Pension",
                description:
                    "Prototype scheme for demonstrating senior citizen welfare eligibility detection.",
                category: "Senior Citizen Welfare",
                minimumAge: 60,
                maximumAnnualIncome: 100000,
                eligibleStates: ["Tamil Nadu"],
                requiresNotReceivingSimilarPension: true,
                isActive: true,
                isPrototypeRule: true
            },
            { upsert: true, new: true, runValidators: true }
        );

        console.log("Sample records inserted successfully!");

    } catch (error) {
        console.error("Seeding failed:", error.message);
    } finally {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
        process.exit();
    }
};

seedDatabase();
