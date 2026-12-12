const announcementService = require("../Service/announcementService");

const handleError = (res, err, fallbackMessage) => {
  if (err && err.status) {
    const payload = {
      success: false,
      message: err.message,
    };
    if (err.invalidCodes) {
      payload.invalidCodes = err.invalidCodes;
    }
    return res.status(err.status).json(payload);
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// POST /api/announcements
const createAnnouncement = async (req, res) => {
  try {
    const announcement = await announcementService.createAnnouncement(req.user, req.body);
    return res.status(201).json({
      success: true,
      announcement,
    });
  } catch (err) {
    return handleError(res, err, "Server error while creating announcement.");
  }
};

// GET /api/announcements/mine
const getMyAnnouncements = async (req, res) => {
  try {
    const announcements = await announcementService.getMyAnnouncements(req.user, req.query);
    return res.status(200).json({
      success: true,
      announcements,
    });
  } catch (err) {
    return handleError(res, err, "Server error while fetching operator announcements.");
  }
};

// PUT /api/announcements/:id
const updateAnnouncement = async (req, res) => {
  try {
    const announcement = await announcementService.updateAnnouncement(
      req.user,
      req.params.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      announcement,
    });
  } catch (err) {
    return handleError(res, err, "Server error while updating announcement.");
  }
};

// DELETE /api/announcements/:id
const deleteAnnouncement = async (req, res) => {
  try {
    await announcementService.deleteAnnouncement(req.user, req.params.id);
    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully.",
    });
  } catch (err) {
    return handleError(res, err, "Server error while deleting announcement.");
  }
};

// GET /api/announcements
const getCitizenAnnouncements = async (req, res) => {
  try {
    const announcements = await announcementService.getCitizenAnnouncements(req.user, req.query);
    return res.status(200).json({
      success: true,
      announcements,
    });
  } catch (err) {
    return handleError(res, err, "Server error while fetching announcements.");
  }
};

module.exports = {
  createAnnouncement,
  getMyAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  getCitizenAnnouncements,
};
