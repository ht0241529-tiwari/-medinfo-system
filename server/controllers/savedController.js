const SavedMedicine = require('../models/SavedMedicine');

// POST /api/saved — save a medicine
const saveMedicine = async (req, res, next) => {
  try {
    const { medicineId } = req.body;
    if (!medicineId) {
      return res.status(400).json({ success: false, message: 'medicineId is required.' });
    }

    const saved = await SavedMedicine.create({ userId: req.user.id, medicineId });
    await saved.populate('medicineId', 'name category source verified');
    res.status(201).json({ success: true, saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Medicine already saved.' });
    }
    next(error);
  }
};

// GET /api/saved — get all saved medicines
const getSavedMedicines = async (req, res, next) => {
  try {
    const saved = await SavedMedicine.find({ userId: req.user.id })
      .populate('medicineId')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, saved });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/saved/:id
const unsaveMedicine = async (req, res, next) => {
  try {
    const result = await SavedMedicine.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!result) {
      return res.status(404).json({ success: false, message: 'Saved medicine not found.' });
    }
    res.status(200).json({ success: true, message: 'Medicine removed from saved list.' });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/saved/medicine/:medicineId — unsave by medicineId
const unsaveByMedicineId = async (req, res, next) => {
  try {
    const result = await SavedMedicine.findOneAndDelete({ medicineId: req.params.medicineId, userId: req.user.id });
    if (!result) {
      return res.status(404).json({ success: false, message: 'Saved medicine not found.' });
    }
    res.status(200).json({ success: true, message: 'Medicine removed from saved list.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { saveMedicine, getSavedMedicines, unsaveMedicine, unsaveByMedicineId };
