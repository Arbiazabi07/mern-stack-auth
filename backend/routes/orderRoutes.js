const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.post('/', authMiddleware, authorizeRoles('BUYER'), orderController.createOrder);
router.get('/my-orders', authMiddleware, authorizeRoles('BUYER'), orderController.getMyOrders);
router.get('/:id', authMiddleware, authorizeRoles('BUYER'), orderController.getOrderById);

module.exports = router;