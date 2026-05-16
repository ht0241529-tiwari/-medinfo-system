const express = require('express');
const router = express.Router();
const { createPharmacy, updatePharmacy, getMyPharmacy, getNearbyPharmacies, getAllPharmacies } = require('../controllers/pharmacyController');
const { verifyToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.get('/nearby', getNearbyPharmacies);
router.get('/my', verifyToken, checkRole('medical_store'), getMyPharmacy);
router.get('/', getAllPharmacies);
router.post('/', verifyToken, checkRole('medical_store'), createPharmacy);
router.put('/:id', verifyToken, checkRole('medical_store'), updatePharmacy);

module.exports = router;
