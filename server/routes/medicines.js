const express = require('express');
const router = express.Router();
const { searchMedicines, getCategories, getMedicinesByCategory, getMedicineById, getSubstitutes } = require('../controllers/medicineController');
const { verifyToken } = require('../middleware/auth');

// Optional auth middleware (logs history if logged in)
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const jwt = require('jsonwebtoken');
    try {
      req.user = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    } catch (_) {}
  }
  next();
};

router.get('/categories', getCategories);
router.get('/search', optionalAuth, searchMedicines);
router.get('/', getMedicinesByCategory);
router.get('/:id', getMedicineById);
router.get('/:id/substitutes', getSubstitutes);

module.exports = router;
