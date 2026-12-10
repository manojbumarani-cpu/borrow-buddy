const express = require('express');
const {
  createRental,
  getMyBookings,
  getOwnerRequests,
  updateRentalStatus,
} = require('../controllers/rentalController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/', createRental);
router.get('/my-bookings', getMyBookings);
router.get('/owner-requests', getOwnerRequests);
router.patch('/:id/status', updateRentalStatus);

module.exports = router;
