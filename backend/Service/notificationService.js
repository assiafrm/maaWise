const mongoose = require("mongoose");
const Notification = require("../Modal/NotificationModal");

class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const getNotifications = async (user, query = {}) => {
  const filter = { user: user._id };

  if (query.unread === "true") {
    filter.isRead = false;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .select("_id type report message isRead createdAt"),
    Notification.countDocuments({ user: user._id, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

const markAsRead = async (user, id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ServiceError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findOne({ _id: id, user: user._id });
  if (!notification) {
    throw new ServiceError(404, "Notification not found.");
  }

  if (!notification.isRead) {
    notification.isRead = true;
    await notification.save();
  }

  return {
    _id: notification._id,
    type: notification.type,
    report: notification.report,
    message: notification.message,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  };
};

const markAllAsRead = async (user) => {
  const result = await Notification.updateMany(
    { user: user._id, isRead: false },
    { $set: { isRead: true } }
  );

  return result.modifiedCount;
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
