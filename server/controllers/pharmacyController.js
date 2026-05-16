const Pharmacy = require('../models/Pharmacy');
const Stock = require('../models/Stock');

// Haversine formula to calculate distance between two coordinates in km
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Smart ranking comparator
const availabilityOrder = { Available: 0, Limited: 1, 'Out of Stock': 2 };

const rankPharmacies = (a, b) => {
  // 1. Sort by availability
  const availDiff = availabilityOrder[a.stockInfo.availability] - availabilityOrder[b.stockInfo.availability];
  if (availDiff !== 0) return availDiff;
  // 2. Sort by distance
  if (a.distance !== b.distance) return a.distance - b.distance;
  // 3. Sort by rating descending
  return b.rating - a.rating;
};

// POST /api/pharmacies — create pharmacy profile (medical_store only)
const createPharmacy = async (req, res, next) => {
  try {
    const { name, address, city, pincode, latitude, longitude, phone, ownerName, openingTime, closingTime } = req.body;

    if (!name || !address || !city || !pincode || latitude === undefined || longitude === undefined || !phone) {
      return res.status(400).json({ success: false, message: 'All pharmacy fields are required.' });
    }

    // Check if owner already has a pharmacy
    const existing = await Pharmacy.findOne({ ownerId: req.user.id });
    if (existing) {
      return res.status(409).json({ success: false, message: 'You already have a pharmacy profile.' });
    }

    const pharmacy = await Pharmacy.create({
      ownerId: req.user.id,
      name,
      address,
      city,
      pincode,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      phone,
      openingTime,
      closingTime,
      ownerName: ownerName || req.user.name,
    });

    res.status(201).json({ success: true, pharmacy });
  } catch (error) {
    next(error);
  }
};

// PUT /api/pharmacies/:id — update pharmacy
const updatePharmacy = async (req, res, next) => {
  try {
    const pharmacy = await Pharmacy.findOne({ _id: req.params.id, ownerId: req.user.id });
    if (!pharmacy) {
      return res.status(404).json({ success: false, message: 'Pharmacy not found or unauthorized.' });
    }

    const { name, address, city, pincode, phone, latitude, longitude, openingTime, closingTime } = req.body;
    if (name) pharmacy.name = name;
    if (address) pharmacy.address = address;
    if (city) pharmacy.city = city;
    if (pincode) pharmacy.pincode = pincode;
    if (phone) pharmacy.phone = phone;
    if (latitude !== undefined) pharmacy.latitude = parseFloat(latitude);
    if (longitude !== undefined) pharmacy.longitude = parseFloat(longitude);
    if (openingTime) pharmacy.openingTime = openingTime;
    if (closingTime) pharmacy.closingTime = closingTime;
    if (req.body.isVisible !== undefined) pharmacy.isVisible = req.body.isVisible;

    await pharmacy.save();
    res.status(200).json({ success: true, pharmacy });
  } catch (error) {
    next(error);
  }
};

// GET /api/pharmacies/my — get current user's pharmacy
const getMyPharmacy = async (req, res, next) => {
  try {
    const pharmacy = await Pharmacy.findOne({ ownerId: req.user.id });
    if (!pharmacy) {
      return res.status(404).json({ success: false, message: 'No pharmacy profile found.' });
    }
    res.status(200).json({ success: true, pharmacy });
  } catch (error) {
    next(error);
  }
};

// GET /api/pharmacies/nearby?lat=<lat>&lon=<lon>&medicine=<name>
const getNearbyPharmacies = async (req, res, next) => {
  try {
    const { lat, lon, medicine } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ success: false, message: 'Latitude and longitude are required.' });
    }

    const userLat = parseFloat(lat);
    const userLon = parseFloat(lon);

    // Get all pharmacies
    let pharmacies = await Pharmacy.find();

    // Filter by medicine stock if provided
    let pharmacyResults = [];

    for (const pharmacy of pharmacies) {
      const distance = haversineDistance(userLat, userLon, pharmacy.latitude, pharmacy.longitude);

      // Only include within 50km
      if (distance > 50) continue;

      let stockInfo = { availability: 'Out of Stock', quantity: 0 };

      if (medicine) {
        const Medicine = require('../models/Medicine');
        const med = await Medicine.findOne({ name: { $regex: new RegExp(medicine, 'i') } });

        if (med) {
          const stock = await Stock.findOne({ pharmacyId: pharmacy._id, medicineId: med._id });
          if (stock) {
            stockInfo = { availability: stock.availability, quantity: stock.quantity, medicineId: med._id };
          }
        }
      } else {
        // If no medicine filter, just show all pharmacies with a default stock status
        stockInfo = { availability: 'Available', quantity: 0 };
      }

      const now = new Date();
      const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const isOpen = currentStr >= (pharmacy.openingTime || '09:00') && currentStr < (pharmacy.closingTime || '21:00');

      pharmacyResults.push({
        ...pharmacy.toObject(),
        distance: Math.round(distance * 10) / 10,
        isOpen,
        stockInfo,
      });
    }

    // Sort using smart ranking
    pharmacyResults.sort(rankPharmacies);

    res.status(200).json({ success: true, pharmacies: pharmacyResults });
  } catch (error) {
    next(error);
  }
};

// GET /api/pharmacies — get all pharmacies
const getAllPharmacies = async (req, res, next) => {
  try {
    const pharmacies = await Pharmacy.find().populate('ownerId', 'name email');
    res.status(200).json({ success: true, pharmacies });
  } catch (error) {
    next(error);
  }
};

module.exports = { createPharmacy, updatePharmacy, getMyPharmacy, getNearbyPharmacies, getAllPharmacies };
