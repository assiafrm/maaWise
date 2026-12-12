const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const { roleMiddleware } = require("../Middleware/roleMiddleware");
const { uploadMiddleware } = require("../Middleware/UploadMiddleware.js");
const {
  createReport,
  getMyReports,
  getNeighbourReports,
  voteReport,
  deleteReport,
  getOperatorReports,
  getReportsMap,
  getReportById,
  updateReportStatus,
} = require("../Controller/reportController");

const router = express.Router();

const handlePhotoUpload = (req, res, next) => {
  uploadMiddleware.single("photo")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload.",
      });
    }
    return next();
  });
};

router.post("/", authMiddleware, roleMiddleware("citizen"), handlePhotoUpload, createReport);
router.get("/mine", authMiddleware, roleMiddleware("citizen"), getMyReports);
router.get("/neighbours", authMiddleware, roleMiddleware("citizen"), getNeighbourReports);
router.get("/map", authMiddleware, roleMiddleware("operator"), getReportsMap);
router.get("/", authMiddleware, roleMiddleware("operator"), getOperatorReports);
router.post("/:id/vote", authMiddleware, roleMiddleware("citizen"), voteReport);
router.patch("/:id/status", authMiddleware, roleMiddleware("operator"), updateReportStatus);
router.get("/:id", authMiddleware, roleMiddleware("operator", "citizen"), getReportById);
router.delete("/:id", authMiddleware, roleMiddleware("citizen"), deleteReport);

module.exports = router;
