const express = require("express");
const router = express.Router();

const {
  analyzeCitizen,
  getRecommendations,
  getRecommendationById,
  updateVerification
} = require("../controllers/recommendationController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

router.post(
  "/analyze/:citizenId",
  authenticate,
  authorizeRoles("citizen", "officer", "admin"),
  analyzeCitizen
);
router.get(
  "/",
  authenticate,
  authorizeRoles("citizen", "officer", "admin"),
  getRecommendations
);
router.get(
  "/:id",
  authenticate,
  authorizeRoles("citizen", "officer", "admin"),
  getRecommendationById
);
router.put(
  "/:id/verify",
  authenticate,
  authorizeRoles("officer", "admin"),
  updateVerification
);

module.exports = router;
