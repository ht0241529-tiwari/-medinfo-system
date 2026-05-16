const mongoose = require('mongoose');

const savedMedicineSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate saves
savedMedicineSchema.index({ userId: 1, medicineId: 1 }, { unique: true });

module.exports = mongoose.model('SavedMedicine', savedMedicineSchema);
