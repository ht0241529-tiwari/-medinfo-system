const mongoose = require('mongoose');

const pharmacySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    pincode: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    phone: { type: String, required: true },
    openingTime: { type: String, default: '09:00' },
    closingTime: { type: String, default: '21:00' },
    isVisible: { type: Boolean, default: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ownerName: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pharmacy', pharmacySchema);
