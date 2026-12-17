const express = require("express");
const router = express.Router();

const {
  registerCitizen,
  getCitizens
} = require("../controllers/citizenController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

router.post("/", authenticate, authorizeRoles("citizen"), registerCitizen);
router.get("/", authenticate, authorizeRoles("citizen", "officer", "admin"), getCitizens);

module.exports = router;
