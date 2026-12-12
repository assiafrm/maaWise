const notificationService = require("../Service/notificationService");

const getNotifications = async (req, res) => {
  try {
    const { notifications, unreadCount } =
      await notificationService.getNotifications(req.user);

    res.status(200).json({ success: true, unreadCount, notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { getNotifications };