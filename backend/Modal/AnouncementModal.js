const mongoose = require("mongoose")

const announcementSchema = new mongoose.Schema({
  operator: { type: ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['water_cut', 'tip'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  communes: { type: [String], required: true },             // codes des communes ciblés (parmi celles de l'opérateur)
  startAt: Date,                                            // coupure : début
  endAt: Date,                                              // coupure : fin
}, { timestamps: true });

announcementSchema.index({ communes: 1, createdAt: -1 });

const Anoucement = mongoose.model("Anoucement", announcementSchema)

module.exports = Anoucement


