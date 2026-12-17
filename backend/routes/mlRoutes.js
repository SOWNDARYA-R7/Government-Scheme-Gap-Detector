const express = require("express");
const router = express.Router();

const {
  predictCitizen,
  explainCitizen
} = require("../controllers/mlController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

// ML prediction (citizens allowed only on their own recommendations via mlController ownership check)
router.post(
  "/predict",
  authenticate,
  authorizeRoles("citizen", "officer", "admin"),
  predictCitizen
);

// SHAP explanation (citizens allowed only on their own recommendations via mlController ownership check)
router.post(
  "/explain",
  authenticate,
  authorizeRoles("citizen", "officer", "admin"),
  explainCitizen
);

module.exports = router;
