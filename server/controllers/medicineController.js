const axios = require('axios');
const Medicine = require('../models/Medicine');
const SearchHistory = require('../models/SearchHistory');

// Normalize OpenFDA response to our schema
const normalizeMedicine = (result, name) => {
  const openfda = result.openfda || {};
  const brandName = (openfda.brand_name && openfda.brand_name[0]) || name;
  const genericName = (openfda.generic_name && openfda.generic_name[0]) || '';

  const uses = result.indications_and_usage
    ? result.indications_and_usage
    : result.purpose
    ? result.purpose
    : ['No usage information available'];

  const sideEffects = result.adverse_reactions
    ? result.adverse_reactions
    : result.warnings_and_cautions
    ? result.warnings_and_cautions
    : ['No side effects information available'];

  const precautions = result.precautions
    ? result.precautions
    : result.do_not_use
    ? result.do_not_use
    : ['Consult your doctor before use'];

  const warnings = result.warnings
    ? result.warnings
    : result.boxed_warning
    ? result.boxed_warning
    : [];

  const dosage = result.dosage_and_administration
    ? result.dosage_and_administration[0]
    : 'Follow prescription directions';

  return {
    name: brandName,
    genericName,
    uses: Array.isArray(uses) ? uses : [uses],
    dosage: Array.isArray(dosage) ? dosage[0] : dosage,
    sideEffects: Array.isArray(sideEffects) ? sideEffects : [sideEffects],
    precautions: Array.isArray(precautions) ? precautions : [precautions],
    warnings: Array.isArray(warnings) ? warnings : warnings ? [warnings] : [],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  };
};

// Fetch from OpenFDA with multiple fallback strategies
const fetchFromOpenFDA = async (name) => {
  const strategies = [
    `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(name)}"&limit=5`,
    `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(name)}"&limit=5`,
    `https://api.fda.gov/drug/label.json?search=openfda.brand_name:${encodeURIComponent(name)}&limit=5`,
    `https://api.fda.gov/drug/label.json?search=openfda.generic_name:${encodeURIComponent(name)}&limit=5`,
  ];

  for (const url of strategies) {
    try {
      const response = await axios.get(url, { timeout: 8000 });
      if (response.data && response.data.results && response.data.results.length > 0) {
        return response.data.results;
      }
    } catch (err) {
      // Try next strategy
    }
  }
  return null;
};

// GET /api/medicines/search?name=<query>
const searchMedicines = async (req, res, next) => {
  try {
    const { name } = req.query;
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Medicine name is required.' });
    }

    const searchTerm = name.trim();

    // Log search history for authenticated users
    if (req.user) {
      await SearchHistory.create({ userId: req.user.id, medicineName: searchTerm });
    }

    // Check cache first
    const cached = await Medicine.find({
      name: { $regex: new RegExp(searchTerm, 'i') },
    }).limit(5);

    if (cached.length > 0) {
      return res.status(200).json({ success: true, medicines: cached, source: 'cache' });
    }

    // Fetch from OpenFDA
    const fdaResults = await fetchFromOpenFDA(searchTerm);

    if (!fdaResults) {
      return res.status(404).json({
        success: false,
        message: `Medicine "${searchTerm}" not found in OpenFDA database.`,
      });
    }

    // Normalize and save to cache
    const normalized = fdaResults.map((r) => normalizeMedicine(r, searchTerm));
    const savedMedicines = [];

    for (const med of normalized) {
      const existing = await Medicine.findOne({ name: { $regex: new RegExp(`^${med.name}$`, 'i') } });
      if (existing) {
        savedMedicines.push(existing);
      } else {
        const saved = await Medicine.create(med);
        savedMedicines.push(saved);
      }
    }

    res.status(200).json({ success: true, medicines: savedMedicines, source: 'OpenFDA' });
  } catch (error) {
    next(error);
  }
};

// GET /api/medicines/categories
const getCategories = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      categories: ['Pharmaceutical', 'Home Remedies', 'Ayurvedic'],
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/medicines?category=<cat>
const getMedicinesByCategory = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const medicines = await Medicine.find(filter).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, medicines });
  } catch (error) {
    next(error);
  }
};

// GET /api/medicines/:id
const getMedicineById = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }
    res.status(200).json({ success: true, medicine });
  } catch (error) {
    next(error);
  }
};

// GET /api/medicines/:id/substitutes
const getSubstitutes = async (req, res, next) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'Medicine not found.' });
    }

    if (!medicine.genericName) {
      return res.status(200).json({ success: true, substitutes: [] });
    }

    const genericName = medicine.genericName.split(',')[0].trim();
    const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(genericName)}"&limit=10`;

    const response = await axios.get(url, { timeout: 8000 });
    const results = (response.data && response.data.results) || [];

    const substitutes = results
      .map((r) => {
        const openfda = r.openfda || {};
        return {
          name: (openfda.brand_name && openfda.brand_name[0]) || (openfda.generic_name && openfda.generic_name[0]),
          manufacturer: openfda.manufacturer_name && openfda.manufacturer_name[0],
          strength: r.active_ingredient && r.active_ingredient[0],
          // Mocking price for comparison
          price: Math.floor(Math.random() * (200 - 50 + 1) + 50),
        };
      })
      .filter((s) => s.name && s.name.toLowerCase() !== medicine.name.toLowerCase())
      // Remove duplicates
      .filter((v, i, a) => a.findIndex((t) => t.name === v.name) === i);

    res.status(200).json({ success: true, substitutes });
  } catch (error) {
    // If FDA fails or returns 404, just return empty list instead of crashing
    res.status(200).json({ success: true, substitutes: [] });
  }
};

module.exports = { searchMedicines, getCategories, getMedicinesByCategory, getMedicineById, getSubstitutes };
