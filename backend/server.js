const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
const helmet = require("helmet");
const morgan = require("morgan");

dotenv.config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const eligibilityRoutes = require("./routes/eligibilityRoutes");
const citizenRoutes = require("./routes/citizenRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const mlRoutes = require("./routes/mlRoutes");
const {
  notFoundHandler,
  errorHandler
} = require("./middleware/errorMiddleware");

const app = express();

const allowedOrigins = (
  process.env.FRONTEND_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS policy."));
    },
    credentials: true
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use(morgan("dev"));

app.use("/api/auth", authRoutes);
app.use("/api/eligibility", eligibilityRoutes);
app.use("/api/citizens", citizenRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ml", mlRoutes);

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

app.get("/api/test-db", async (req, res, next) => {
  try {
    const mongoose = require("mongoose");
    const db = mongoose.connection.db;

    await db.collection("connection_tests").insertOne({
      message: "Government Scheme Gap Detector database connected",
      createdAt: new Date()
    });

    return res.status(200).json({
      success: true,
      message: "Document inserted successfully!"
    });
  } catch (error) {
    return next(error);
  }
});

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error(
      "WARNING: JWT_SECRET is not set. Authentication endpoints will reject token signing/verification until JWT_SECRET is configured."
    );
  }
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
