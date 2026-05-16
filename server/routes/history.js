const express = require('express');
const router = express.Router();
const { getHistory, clearHistory } = require('../controllers/historyController');
const { verifyToken } = require('../middleware/auth');

router.use(verifyToken);

router.get('/', getHistory);
router.delete('/', clearHistory);

module.exports = router;
