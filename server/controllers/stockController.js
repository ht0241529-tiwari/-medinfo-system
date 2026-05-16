const Stock = require('../models/Stock');
const Pharmacy = require('../models/Pharmacy');

// POST /api/stock — add stock (medical_store only)
const addStock = async (req, res, next) => {
  try {
    const { pharmacyId, medicineId, quantity } = req.body;

    if (!pharmacyId || !medicineId || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'pharmacyId, medicineId, and quantity are required.' });
    }

    // Verify pharmacy belongs to this user
    const pharmacy = await Pharmacy.findOne({ _id: pharmacyId, ownerId: req.user.id });
    if (!pharmacy) {
      return res.status(403).json({ success: false, message: 'Unauthorized: pharmacy does not belong to you.' });
    }

    // Check if stock already exists
    const existing = await Stock.findOne({ pharmacyId, medicineId });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Stock entry already exists. Use PUT to update.' });
    }

    const stock = await Stock.create({ pharmacyId, medicineId, quantity: parseInt(quantity) });
    await stock.populate('medicineId', 'name category');

    res.status(201).json({ success: true, stock });
  } catch (error) {
    next(error);
  }
};

// PUT /api/stock/:id — update stock quantity
const updateStock = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    if (quantity === undefined) {
      return res.status(400).json({ success: false, message: 'Quantity is required.' });
    }

    const stock = await Stock.findById(req.params.id).populate('pharmacyId');
    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found.' });
    }

    // Verify ownership via pharmacy
    if (stock.pharmacyId.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    stock.quantity = parseInt(quantity);
    await stock.save(); // pre-save hook recalculates availability

    await stock.populate('medicineId', 'name category');
    res.status(200).json({ success: true, stock });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/stock/:id
const deleteStock = async (req, res, next) => {
  try {
    const stock = await Stock.findById(req.params.id).populate('pharmacyId');
    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found.' });
    }

    if (stock.pharmacyId.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    await stock.deleteOne();
    res.status(200).json({ success: true, message: 'Stock removed.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/stock/pharmacy/:pharmacyId
const getPharmacyStock = async (req, res, next) => {
  try {
    const stock = await Stock.find({ pharmacyId: req.params.pharmacyId })
      .populate('medicineId', 'name category source verified');
    res.status(200).json({ success: true, stock });
  } catch (error) {
    next(error);
  }
};

module.exports = { addStock, updateStock, deleteStock, getPharmacyStock };
