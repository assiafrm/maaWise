const notificationService = require("../Service/notificationService");

const handleError = (res, err, fallbackMessage) => {
  if (err && err.status) {
    return res.status(err.status).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// GET /api/notifications
const getNotifications = async (req, res) => {
  try {
    const { notifications, unreadCount } = await notificationService.getNotifications(
      req.user,
      req.query
    );
    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (err) {
    return handleError(res, err, "Server error while fetching notifications.");
  }
};

// PATCH /api/notifications/:id/read
const markAsRead = async (req, res) => {
  try {
    const notification = await notificationService.markAsRead(req.user, req.params.id);
    return res.status(200).json({
      success: true,
      notification,
    });
  } catch (err) {
    return handleError(res, err, "Server error while updating notification.");
  }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
  try {
    const modifiedCount = await notificationService.markAllAsRead(req.user);
    return res.status(200).json({
      success: true,
      modifiedCount,
    });
  } catch (err) {
    return handleError(res, err, "Server error while marking notifications as read.");
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
