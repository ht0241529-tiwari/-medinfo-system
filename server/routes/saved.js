const express = require('express');
const router = express.Router();
const { saveMedicine, getSavedMedicines, unsaveMedicine, unsaveByMedicineId } = require('../controllers/savedController');
const { verifyToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.use(verifyToken);
router.use(checkRole('customer'));

router.get('/', getSavedMedicines);
router.post('/', saveMedicine);
router.delete('/medicine/:medicineId', unsaveByMedicineId);
router.delete('/:id', unsaveMedicine);

module.exports = router;
