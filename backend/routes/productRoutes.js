const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Protected routes
router.get('/my-products', authMiddleware, authorizeRoles('ARTISAN'), productController.getMyProducts);
router.post('/', authMiddleware, authorizeRoles('ARTISAN'), upload.single('image'), productController.createProduct);
router.put('/:id', authMiddleware, authorizeRoles('ARTISAN'), upload.single('image'), productController.updateProduct);
router.delete('/:id', authMiddleware, authorizeRoles('ARTISAN'), productController.deleteProduct);

module.exports = router;