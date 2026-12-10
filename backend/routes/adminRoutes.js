const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  updateUserByAdmin,
  getAllProductsAdmin,
  moderateProduct,
  getAllRentalsAdmin,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUserByAdmin);
router.get('/products', getAllProductsAdmin);
router.patch('/products/:id/moderate', moderateProduct);
router.get('/rentals', getAllRentalsAdmin);

module.exports = router;
