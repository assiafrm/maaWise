const Notification = require("../Modal/NotificationModal");

const REPORT_TYPES = ["report_confirmed", "report_status"];

const getNotifications = async (user) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: user._id })
      .sort({ createdAt: -1 })
      .populate("announcement", "startAt endAt")
      .lean(),
    Notification.countDocuments({ user: user._id, isRead: false }),
  ]);

  const items = notifications.map((n) => {
    const base = {
      _id: n._id,
      type: n.type,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    };

    // report notifications
    if (REPORT_TYPES.includes(n.type)) {
      return { ...base, report: n.report };
    }

    // announcement notifications (water_cut, tip)
    const announcement = n.announcement;
    const item = {
      ...base,
      title: n.title,
      announcement: announcement ? announcement._id : null,
    };

    if (n.type === "water_cut") {
      item.startAt = announcement ? announcement.startAt : null;
      item.endAt = announcement ? announcement.endAt : null;
    }

    return item;
  });

  return { notifications: items, unreadCount };
};

module.exports = { getNotifications };