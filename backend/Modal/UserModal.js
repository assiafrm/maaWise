const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['citizen', 'bulk_consumer', 'operator'],
    required: true,
  },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
 

  // citizen
  firstName:{
    type: String,
    required: function () { return this.role === 'citizen'; },
  },

  lastName:{
    type: String,
    required: function () { return this.role === 'citizen'; },
  },


  // bulk_consumer
  companyName: {
    type: String,
    required: function () { return this.role === 'bulk_consumer'; },
    validate: {
     validator: function (value) {
      return this.role === 'bulkCustomer' || value == null;
     },
     message: 'companyName is only allowed for bulkCustomer',
    },
  },

  // citizen + bulk_consumer : une seule commune (code "1601")
  commune: {
    type: String,
    required: function () { return this.role !== 'operator'; },
  },

  // operator
  operatorName: {
    type: String,
    required: function () { return this.role === 'operator'; },
  },

  // operator : plusieurs communes (codes "1601", "1602", ...)
  communes: {
    type: [String],
   
validator: function (v) {
  if (this.role === 'operator') return v && v.length > 0;
  return !v || v.length === 0;   // les autres rôles : vide obligatoire
},
message: 'communes : au moins une pour un opérateur, aucune pour les autres',

  },
}, { timestamps: true });

// un seul opérateur par commune
userSchema.index(
  { communes: 1 },
  { unique: true, partialFilterExpression: { role: 'operator' } }
);

const User = mongoose.model("User", userSchema)

module.exports = User