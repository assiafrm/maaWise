const mongoose = require("mongoose")

const notificationSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },   // destinataire
  type: { type: String, enum: ['report_confirmed', 'report_status'], required: true },
  report: { type: ObjectId, ref: 'LeakReport', required: true },
  message: { type: String, required: true },                // ex: "Votre rapport est en cours de traitement"
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model("Notification",notificationSchema)

module.exports = notificationSchema
