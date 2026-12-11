const mongoose = require("mongoose")

const leakReportSchema = new mongoose.Schema({
  reporter: { type: ObjectId, ref: 'User', required: true },
  description: { type: String, required: true, maxlength: 1000 },
  photo: { type: String, required: true },

  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },   // [lng, lat]
    accuracyM: Number
  },

  commune: { type: String, required: true },          // commune de la FUITE (code "1601")

  // statut géré par l'opérateur
  status: {
    type: String,
    enum: ['not_processed', 'in_progress', 'resolved', 'rejected'],
    default: 'not_processed'
  },
  operatorNote: String,
  statusUpdatedAt: Date,

  // avis des citoyens de la commune
  votes: [{
    user: { type: ObjectId, ref: 'User', required: true },
    value: { type: String, enum: ['confirm', 'deny'], required: true },
  }],
  confirmCount: { type: Number, default: 0 },

}, { timestamps: true });

leakReportSchema.index({ commune: 1, status: 1, createdAt: -1 });
leakReportSchema.index({ reporter: 1, createdAt: -1 });

const LeakReport = mongoose.model("LeakReport",leakReportSchema) 

module.exports = LeakReport
