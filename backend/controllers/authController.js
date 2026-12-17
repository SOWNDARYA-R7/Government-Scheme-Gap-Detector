const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const CitizenAccount = require("../models/CitizenAccount");
const OtpToken = require("../models/OtpToken");
const Officer = require("../models/Officer");
const { getJwtSecret } = require("../middleware/authMiddleware");
const {
  getEmailConfigStatus,
  sendOtpEmail
} = require("../services/emailService");

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "4h";
const COOKIE_MAX_AGE_MS = 4 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/"
  };
}

function hashOtp(otp, salt) {
  const secret = getJwtSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(`${salt}:${otp}`)
    .digest("hex");
}

function maskEmail(email) {
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return "***";
  }
  const [local, domain] = email.split("@");
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

function issueAuthCookie(res, payload) {
  const token = jwt.sign(payload, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN
  });
  res.cookie("access_token", token, getCookieOptions());
  return token;
}

const requestCitizenOtp = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    const emailStatus = getEmailConfigStatus();
    if (!emailStatus.configured) {
      return res.status(503).json({
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        message: `Email OTP service cannot send verification codes because Gmail SMTP credentials are not configured on the backend. (${emailStatus.reason})`
      });
    }

    const recentOtp = await OtpToken.findOne({
      email,
      consumed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (
      recentOtp &&
      Date.now() - new Date(recentOtp.createdAt).getTime() <
        OTP_RESEND_COOLDOWN_MS
    ) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS -
          (Date.now() - new Date(recentOtp.createdAt).getTime())) /
          1000
      );
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another OTP.`
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString("hex");
    const otpHash = hashOtp(otp, salt);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    const tokenDoc = await OtpToken.create({
      email,
      otpHash,
      salt,
      expiresAt
    });

    try {
      await sendOtpEmail(email, otp);
    } catch (emailErr) {
      await OtpToken.deleteOne({ _id: tokenDoc._id });
      return res.status(emailErr.statusCode || 502).json({
        success: false,
        message: emailErr.message || "Failed to deliver OTP email."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Verification OTP has been sent to your email address.",
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000)
    });
  } catch (error) {
    return next(error);
  }
};

const verifyCitizenOtp = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    const otp = String(req.body?.otp || "").trim();

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid 6-digit OTP."
      });
    }

    const tokenDoc = await OtpToken.findOne({
      email,
      consumed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (!tokenDoc) {
      return res.status(401).json({
        success: false,
        message: "OTP has expired or is invalid. Please request a new OTP."
      });
    }

    if (tokenDoc.attempts >= tokenDoc.maxAttempts) {
      return res.status(429).json({
        success: false,
        message:
          "Maximum OTP verification attempts exceeded. Please request a new OTP."
      });
    }

    const candidateHash = hashOtp(otp, tokenDoc.salt);
    const isMatch = crypto.timingSafeEqual(
      Buffer.from(candidateHash, "hex"),
      Buffer.from(tokenDoc.otpHash, "hex")
    );

    if (!isMatch) {
      tokenDoc.attempts += 1;
      await tokenDoc.save();
      const remaining = Math.max(0, tokenDoc.maxAttempts - tokenDoc.attempts);
      if (remaining === 0) {
        return res.status(429).json({
          success: false,
          message:
            "Maximum OTP verification attempts exceeded. Please request a new OTP."
        });
      }
      return res.status(401).json({
        success: false,
        message: "OTP has expired or is invalid. Please check the code and try again."
      });
    }

    tokenDoc.consumed = true;
    await tokenDoc.save();
    await OtpToken.deleteMany({
      email,
      _id: { $ne: tokenDoc._id }
    });

    const account = await CitizenAccount.findOneAndUpdate(
      { email },
      {
        email,
        role: "citizen",
        lastLoginAt: new Date()
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );

    issueAuthCookie(res, {
      id: account._id.toString(),
      role: "citizen"
    });

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      user: {
        id: account._id,
        role: "citizen",
        emailMasked: maskEmail(account.email),
        label: "Verified Citizen"
      }
    });
  } catch (error) {
    return next(error);
  }
};

const loginOfficer = async (req, res, next) => {
  try {
    const username = String(req.body?.username || "")
      .trim()
      .toLowerCase();
    const password = String(req.body?.password || "");

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Officer ID / username and password are required."
      });
    }

    const officer = await Officer.findOne({ username }).select("+passwordHash");
    if (!officer || !officer.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid officer credentials."
      });
    }

    const passwordMatches = await bcrypt.compare(password, officer.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid officer credentials."
      });
    }

    officer.lastLoginAt = new Date();
    await officer.save();

    issueAuthCookie(res, {
      id: officer._id.toString(),
      role: officer.role
    });

    return res.status(200).json({
      success: true,
      message: "Officer signed in successfully.",
      user: {
        id: officer._id,
        role: officer.role,
        username: officer.username,
        fullName: officer.fullName,
        department: officer.department,
        district: officer.district,
        label: officer.fullName
      }
    });
  } catch (error) {
    return next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    if (req.user.role === "citizen") {
      const account = await CitizenAccount.findById(req.user.id);
      if (!account) {
        return res.status(401).json({
          success: false,
          message: "Citizen account session is no longer valid."
        });
      }
      return res.status(200).json({
        success: true,
        user: {
          id: account._id,
          role: "citizen",
          emailMasked: maskEmail(account.email),
          label: "Verified Citizen"
        }
      });
    }

    const officer = await Officer.findById(req.user.id);
    if (!officer || !officer.isActive) {
      return res.status(401).json({
        success: false,
        message: "Officer session is no longer valid."
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: officer._id,
        role: officer.role,
        username: officer.username,
        fullName: officer.fullName,
        department: officer.department,
        district: officer.district,
        label: officer.fullName
      }
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res) => {
  res.clearCookie("access_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/"
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully."
  });
};

module.exports = {
  requestCitizenOtp,
  verifyCitizenOtp,
  loginOfficer,
  getMe,
  logout,
  hashOtp,
  maskEmail,
  OTP_TTL_MS,
  OTP_RESEND_COOLDOWN_MS
};
