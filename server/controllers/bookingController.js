const Booking = require('../models/Booking');
const Pharmacy = require('../models/Pharmacy');
const Stock = require('../models/Stock');

// POST /api/bookings — customer creates a booking
const createBooking = async (req, res, next) => {
  try {
    const { pharmacyId, medicineId, quantity } = req.body;

    if (!pharmacyId || !medicineId || !quantity || quantity < 1) {
      return res.status(400).json({ success: false, message: 'pharmacyId, medicineId and quantity are required.' });
    }

    const pharmacy = await Pharmacy.findById(pharmacyId).populate('ownerId', 'name');
    if (!pharmacy) return res.status(404).json({ success: false, message: 'Pharmacy not found.' });

    const booking = await Booking.create({
      userId: req.user.id,
      pharmacyId,
      medicineId,
      quantity: parseInt(quantity),
    });

    const populated = await booking.populate([
      { path: 'userId', select: 'name email' },
      { path: 'medicineId', select: 'name genericName' },
      { path: 'pharmacyId', select: 'name address phone ownerId' },
    ]);

    // Emit socket notification to the pharmacy owner
    const io = req.app.get('io');
    if (io) {
      io.to(`pharmacy-${pharmacyId}`).emit('new-booking', {
        booking: populated,
        message: `📦 New booking from ${populated.userId.name} for ${populated.medicineId.name} x${quantity}`,
      });
    }

    res.status(201).json({ success: true, booking: populated });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/pharmacy — store owner gets their bookings
const getPharmacyBookings = async (req, res, next) => {
  try {
    const pharmacy = await Pharmacy.findOne({ ownerId: req.user.id });
    if (!pharmacy) return res.status(404).json({ success: false, message: 'No pharmacy found.' });

    const bookings = await Booking.find({ pharmacyId: pharmacy._id })
      .populate('userId', 'name email')
      .populate('medicineId', 'name genericName')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/bookings/:id/status — store owner updates booking status
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const pharmacy = await Pharmacy.findOne({ ownerId: req.user.id });
    if (!pharmacy) return res.status(403).json({ success: false, message: 'Unauthorized.' });

    const booking = await Booking.findOne({ _id: req.params.id, pharmacyId: pharmacy._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    // Logical Check: If moving TO 'Accepted' from a different status, deduct stock
    if (status === 'Accepted' && booking.status !== 'Accepted') {
       const stock = await Stock.findOne({ pharmacyId: pharmacy._id, medicineId: booking.medicineId });
       
       if (!stock) {
         return res.status(400).json({ success: false, message: 'No inventory record found for this medicine in your store.' });
       }

       if (stock.quantity < booking.quantity) {
         return res.status(400).json({ 
           success: false, 
           message: `Insufficient stock. You only have ${stock.quantity} units, but customer requested ${booking.quantity}.` 
         });
       }

       // Deduct stock
       stock.quantity -= booking.quantity;
       await stock.save();
    }

    // Logic for Reversing (Optional but good practice)
    // If a pharmacy REJECTS an already ACCEPTED booking, we should probably add the stock back
    if (status === 'Rejected' && booking.status === 'Accepted') {
       const stock = await Stock.findOne({ pharmacyId: pharmacy._id, medicineId: booking.medicineId });
       if (stock) {
          stock.quantity += booking.quantity;
          await stock.save();
       }
    }

    booking.status = status;
    await booking.save();

    // Notify customer
    const io = req.app.get('io');
    if (io) {
      io.to(`user-${booking.userId}`).emit('booking-updated', { bookingId: booking._id, status });
    }

    res.status(200).json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/mine — customer gets their own bookings
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate('medicineId', 'name genericName')
      .populate('pharmacyId', 'name address phone')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBooking, getPharmacyBookings, updateBookingStatus, getMyBookings };
