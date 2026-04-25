const db = require('../config/db');

const Order = {
    create: async (data) => {
        const [result] = await db.query(
            'INSERT INTO orders (buyer_id, total_amount, delivery_address, pincode, vehicle_type, carbon_saved_kg) VALUES (?, ?, ?, ?, ?, ?)',
            [data.buyer_id, data.total_amount, data.delivery_address, data.pincode, data.vehicle_type, data.carbon_saved_kg]
        );
        return result.insertId;
    },
    addOrderItem: async (orderId, productId, quantity, unitPrice) => {
        const [result] = await db.query(
            'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
            [orderId, productId, quantity, unitPrice]
        );
        return result.insertId;
    },
    findByBuyer: async (buyerId) => {
        const [rows] = await db.query(
            'SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC',
            [buyerId]
        );
        return rows;
    },
    findById: async (id) => {
        const [order] = await db.query('SELECT * FROM orders WHERE id = ?', [id]);
        if (order.length === 0) return null;
        const [items] = await db.query(
            'SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?',
            [id]
        );
        return { ...order[0], items };
    }
};
module.exports = Order;
