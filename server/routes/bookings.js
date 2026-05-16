const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { createBooking, getPharmacyBookings, updateBookingStatus, getMyBookings } = require('../controllers/bookingController');

router.post('/', verifyToken, createBooking);
router.get('/pharmacy', verifyToken, getPharmacyBookings);
router.get('/mine', verifyToken, getMyBookings);
router.patch('/:id/status', verifyToken, updateBookingStatus);

module.exports = router;
