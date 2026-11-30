
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const morgan = require("morgan");

const connectDB = require("./config/db");

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (req, res) => {
    res.json({
        message: "Government Scheme Gap Detector API",
        status: "Running"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend is working"
    });
});


app.get("/api/test-db", async (req, res) => {
    try {
        const mongoose = require("mongoose");

        const db = mongoose.connection.db;

        await db.collection("connection_tests").insertOne({
            message: "Government Scheme Gap Detector database connected",
            createdAt: new Date()
        });

        res.status(200).json({
            success: true,
            message: "Document inserted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Backend running on port ${PORT}`);
    });
};

startServer();
