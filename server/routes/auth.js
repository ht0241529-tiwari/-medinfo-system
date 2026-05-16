const express = require('express');
const router = express.Router();
const { signup, login, getMe, deleteAccount } = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', verifyToken, getMe);
router.delete('/me', verifyToken, deleteAccount);

module.exports = router;
