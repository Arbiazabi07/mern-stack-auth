const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const carbonService = require('../services/carbonService');
const emailService = require('../services/emailService');

exports.createOrder = async (req, res) => {
    try {
        const { items, delivery_address, pincode, vehicle_type } = req.body;
        
        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'No items in order' });
        }
        
        // Calculate total and verify stock
        let totalAmount = 0;
        const orderItems = [];
        
        for (const item of items) {
            const product = await Product.findById(item.product_id);
            if (!product || !product.is_active) {
                return res.status(400).json({ success: false, message: `Product ${item.product_id} not available` });
            }
            if (product.stock_quantity < item.quantity) {
                return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}` });
            }
            
            const itemTotal = product.price * item.quantity;
            totalAmount += itemTotal;
            orderItems.push({
                product_id: item.product_id,
                quantity: item.quantity,
                unit_price: product.price,
                product_name: product.name
            });
        }
        
        // Calculate carbon impact
        const distance = carbonService.calculateDistance(pincode, '560001'); // Example pincode
        const carbonData = carbonService.calculateCarbonSavings(distance, vehicle_type, items.length);
        
        // Create order
        const orderId = await Order.create({
            buyer_id: req.user.id,
            total_amount: totalAmount,
            delivery_address,
            pincode,
            vehicle_type,
            distance_km: distance,
            estimated_co2_kg: carbonData.standardCo2Kg,
            optimized_co2_kg: carbonData.optimizedCo2Kg,
            carbon_saved_kg: carbonData.savingsKg
        });
        
        // Add order items
        for (const item of orderItems) {
            await Order.addOrderItem(orderId, item.product_id, item.quantity, item.unit_price);
            
            // Update stock
            const product = await Product.findById(item.product_id);
            await Product.update(item.product_id, { 
                stock_quantity: product.stock_quantity - item.quantity 
            });
        }
        
        // Get complete order
        const order = await Order.findById(orderId);
        const buyer = await User.findById(req.user.id);
        
        // Send email confirmation
        await emailService.sendOrderConfirmation(order, buyer, orderItems);
        
        res.status(201).json({ 
            success: true, 
            data: order,
            carbon_impact: carbonData
        });
        
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.findByBuyer(req.user.id);
        res.json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order || order.buyer_id !== req.user.id) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        res.json({ success: true, data: order });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};