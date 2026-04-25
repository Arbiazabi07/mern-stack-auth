const db = require('../config/db');

const Product = {
    create: async (data) => {
        const [result] = await db.query(
            'INSERT INTO products (artisan_id, name, description, price, stock_quantity, category, craft_type, image_url, weight_kg) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [data.artisan_id, data.name, data.description, data.price, data.stock_quantity, data.category, data.craft_type, data.image_url, data.weight_kg]
        );
        return result.insertId;
    },
    findAll: async (filters = {}, page = 0, size = 12) => {
        let query = 'SELECT p.*, u.name as artisan_name FROM products p JOIN users u ON p.artisan_id = u.id WHERE p.is_active = true';
        const values = [];
        if (filters.category) { query += ' AND p.category = ?'; values.push(filters.category); }
        if (filters.search) { query += ' AND (p.name LIKE ? OR p.description LIKE ?)'; values.push(`%${filters.search}%`, `%${filters.search}%`); }
        query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
        values.push(parseInt(size), parseInt(page) * parseInt(size));
        const [rows] = await db.query(query, values);
        const [count] = await db.query('SELECT COUNT(*) as total FROM products WHERE is_active = true');
        return { content: rows, totalElements: count[0].total };
    },
    findById: async (id) => {
        const [rows] = await db.query('SELECT p.*, u.name as artisan_name FROM products p JOIN users u ON p.artisan_id = u.id WHERE p.id = ?', [id]);
        return rows[0];
    },
    findByArtisan: async (artisanId) => {
        const [rows] = await db.query('SELECT * FROM products WHERE artisan_id = ? AND is_active = true', [artisanId]);
        return rows;
    },
    update: async (id, updates) => {
        const [result] = await db.query('UPDATE products SET ? WHERE id = ?', [updates, id]);
        return result.affectedRows > 0;
    },
    delete: async (id) => {
        const [result] = await db.query('UPDATE products SET is_active = false WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
};
module.exports = Product;
