const express = require('express');
const router = express.Router();
const { addStock, updateStock, deleteStock, getPharmacyStock } = require('../controllers/stockController');
const { verifyToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.get('/pharmacy/:pharmacyId', getPharmacyStock);
router.post('/', verifyToken, checkRole('medical_store'), addStock);
router.put('/:id', verifyToken, checkRole('medical_store'), updateStock);
router.delete('/:id', verifyToken, checkRole('medical_store'), deleteStock);

module.exports = router;
