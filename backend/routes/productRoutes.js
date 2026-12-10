const express = require('express');
const {
  getProducts,
  getMyListings,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { uploadProductImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getProducts);
router.get('/my/listings', protect, getMyListings);
router.get('/:id', getProductById);
router.post('/', protect, uploadProductImage.single('image'), createProduct);
router.put('/:id', protect, uploadProductImage.single('image'), updateProduct);
router.delete('/:id', protect, deleteProduct);

module.exports = router;
