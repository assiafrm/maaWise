const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { roleMiddleware } = require("../Middleware/roleMiddleware");
const { getNotifications } = require("../Controller/notificationController");

const router = express.Router();

router.get("/", authMiddleware, roleMiddleware("citizen"), getNotifications);

module.exports = router;