const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { roleMiddleware } = require("../Middleware/roleMiddleware");
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
} = require("../Controller/notificationController");

const router = express.Router();

router.get("/", authMiddleware, roleMiddleware("citizen"), getNotifications);
router.patch("/read-all", authMiddleware, roleMiddleware("citizen"), markAllAsRead);
router.patch("/:id/read", authMiddleware, roleMiddleware("citizen"), markAsRead);

module.exports = router;
