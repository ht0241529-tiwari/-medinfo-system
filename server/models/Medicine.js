const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    genericName: { type: String, default: '', trim: true },
    uses: [{ type: String }],
    dosage: { type: String, default: 'Consult your doctor' },
    sideEffects: [{ type: String }],
    precautions: [{ type: String }],
    warnings: [{ type: String }],
    category: {
      type: String,
      enum: ['Pharmaceutical', 'Home Remedies', 'Ayurvedic'],
      default: 'Pharmaceutical',
    },
    source: { type: String, default: 'OpenFDA' },
    verified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index for faster searches
medicineSchema.index({ name: 'text' });

module.exports = mongoose.model('Medicine', medicineSchema);
