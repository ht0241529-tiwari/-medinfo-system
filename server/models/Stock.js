const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema(
  {
    pharmacyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pharmacy',
      required: true,
    },
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
    },
    quantity: { type: Number, required: true, min: 0 },
    availability: {
      type: String,
      enum: ['Available', 'Limited', 'Out of Stock'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

// Auto-calculate availability before save
stockSchema.pre('save', function (next) {
  if (this.quantity > 10) this.availability = 'Available';
  else if (this.quantity > 0) this.availability = 'Limited';
  else this.availability = 'Out of Stock';
  next();
});

// Also handle findOneAndUpdate
stockSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.quantity !== undefined) {
    if (update.quantity > 10) update.availability = 'Available';
    else if (update.quantity > 0) update.availability = 'Limited';
    else update.availability = 'Out of Stock';
  }
  next();
});

module.exports = mongoose.model('Stock', stockSchema);
