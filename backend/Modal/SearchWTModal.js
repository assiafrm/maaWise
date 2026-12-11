const mongoose = require("mongoose")

const searchSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },

  sector: {
    type: String,
    enum: ['agriculture', 'collectivites', 'industrie', 'btp', 'lavage_auto', 'sport_loisirs', 'hotellerie'],
    required: true,
  },
  waterType: {
    type: String,
    enum: ['treated_wastewater', 'rainwater', 'greywater', 'industrial_recycled'],
    required: true,
  },
  quantityM3PerDay: { type: Number, required: true, min: 1 },

  commune: { type: String, required: true },   // code "1601"

  // facultatif : absent si l'utilisateur ne partage pas sa position
  gps: { lat: Number, lng: Number },

  // les 4-5 meilleures stations, copiées au moment de la recherche
  results: [{
    stationId: String,            // id dans stations.json (pas un ObjectId)
    name: String,
    commune: String,
    phone: String,
    availableM3PerDay: Number,    // volume du type d'eau demandé
    distanceM: Number,
    lat: Number,
    lng: Number,
  }],
  resultsCount: { type: Number, default: 0 },
}, { timestamps: true });

searchSchema.index({ user: 1, createdAt: -1 });



const SearchWT = mongoose.model("SearchWT",searchSchema)

module.exports = searchSchema