const mongoose = require("mongoose")

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  type: {
    type: String,
    enum: ['report_confirmed', 'report_status', 'water_cut', 'tip'],
    required: true,
  },

  // seulement pour report_confirmed et report_status
  report: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LeakReport',
    required: function () { return ['report_confirmed', 'report_status'].includes(this.type); },
  },

  // seulement pour water_cut et tip
  announcement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Anoucement',
    required: function () { return ['water_cut', 'tip'].includes(this.type); },
  },

  title: String,   // titre de l'annonce (water_cut et tip)
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ announcement: 1 });

const Notification = mongoose.model("Notification", notificationSchema)

module.exports = Notification