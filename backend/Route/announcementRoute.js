const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { roleMiddleware } = require("../Middleware/roleMiddleware");
const {
  createAnnouncement,
  getMyAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  getCitizenAnnouncements,
} = require("../Controller/announcementController");

const router = express.Router();

router.post("/", authMiddleware, roleMiddleware("operator"), createAnnouncement);
router.get("/mine", authMiddleware, roleMiddleware("operator"), getMyAnnouncements);
router.put("/:id", authMiddleware, roleMiddleware("operator"), updateAnnouncement);
router.delete("/:id", authMiddleware, roleMiddleware("operator"), deleteAnnouncement);
router.get("/", authMiddleware, roleMiddleware("citizen"), getCitizenAnnouncements);

module.exports = router;
