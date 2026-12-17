const express = require("express");
const router = express.Router();

const {
  analyzeEligibility,
  assessEligibility,
  getCitizenEligibility
} = require("../controllers/eligibilityController");
const { authenticate } = require("../middleware/authMiddleware");

router.post("/analyze", authenticate, analyzeEligibility);
router.post("/assess", authenticate, assessEligibility);
router.get("/:citizenId", authenticate, getCitizenEligibility);

module.exports = router;
