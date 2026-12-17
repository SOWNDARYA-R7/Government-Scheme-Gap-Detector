const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || "").trim();
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not configured.");
  }
  return secret;
}

function extractToken(req) {
  if (req.cookies && req.cookies.access_token) {
    return req.cookies.access_token;
  }
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || !decoded.id || !decoded.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication session."
      });
    }

    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    return next();
  } catch (error) {
    if (error.message && error.message.includes("JWT_SECRET")) {
      return next(error);
    }
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid. Please log in again."
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource."
      });
    }

    return next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
  getJwtSecret
};
