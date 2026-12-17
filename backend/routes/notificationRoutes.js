const express = require("express");
const router = express.Router();

const {
  getNotifications,
  markNotificationRead
} = require("../controllers/notificationController");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/", authenticate, authorizeRoles("citizen"), getNotifications);
router.patch("/:id/read", authenticate, authorizeRoles("citizen"), markNotificationRead);

module.exports = router;
