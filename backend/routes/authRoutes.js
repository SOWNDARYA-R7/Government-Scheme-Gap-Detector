const express = require("express");
const router = express.Router();

const {
  requestCitizenOtp,
  verifyCitizenOtp,
  loginOfficer,
  getMe,
  logout
} = require("../controllers/authController");
const { authenticate } = require("../middleware/authMiddleware");

function createIpRateLimiter({ windowMs, maxRequests, message }) {
  const buckets = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = buckets.get(key);

    if (!record || now - record.windowStart >= windowMs) {
      buckets.set(key, { windowStart: now, count: 1 });
      return next();
    }

    record.count += 1;
    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message
      });
    }

    return next();
  };
}

const otpRequestLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: "Too many OTP requests from this address. Please try again later."
});

const otpVerifyLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  message: "Too many OTP verification attempts. Please try again later."
});

const officerLoginLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: "Too many officer login attempts. Please try again later."
});

router.post("/citizen/request-otp", otpRequestLimiter, requestCitizenOtp);
router.post("/citizen/verify-otp", otpVerifyLimiter, verifyCitizenOtp);
router.post("/officer/login", officerLoginLimiter, loginOfficer);
router.get("/me", authenticate, getMe);
router.post("/logout", logout);

module.exports = router;
