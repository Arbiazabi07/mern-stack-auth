const db = require('../config/db');

// Get all products
exports.getAllProducts = async (req, res) => {
    try {
        const { page = 0, size = 12, category, search } = req.query;
        let query = `SELECT p.*, u.name as artisan_name FROM products p 
                     JOIN users u ON p.artisan_id = u.id 
                     WHERE p.is_active = true`;
        const values = [];
        
        if (category) {
            query += ' AND p.category = ?';
            values.push(category);
        }
        if (search) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            values.push(`%${search}%`, `%${search}%`);
        }
        
        query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
        values.push(parseInt(size), parseInt(page) * parseInt(size));
        
        const [products] = await db.query(query, values);
        const [count] = await db.query('SELECT COUNT(*) as total FROM products WHERE is_active = true');
        
        res.json({ success: true, data: { content: products, totalElements: count[0].total } });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get single product
exports.getProductById = async (req, res) => {
    try {
        const [products] = await db.query(
            `SELECT p.*, u.name as artisan_name FROM products p 
             JOIN users u ON p.artisan_id = u.id WHERE p.id = ?`,
            [req.params.id]
        );
        if (products.length === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        res.json({ success: true, data: products[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create product (FIXED)
exports.createProduct = async (req, res) => {
    console.log('Create product request received');
    console.log('User:', req.user);
    console.log('Body:', req.body);
    
    try {
        const { name, description, price, stock_quantity, category, craft_type, weight_kg } = JSON.parse(req.body.product || req.body);
        
        if (!name || !price) {
            return res.status(400).json({ success: false, message: 'Name and price are required' });
        }
        
        const image_url = req.file ? `/uploads/${req.file.filename}` : null;
        
        const [result] = await db.query(
            `INSERT INTO products (artisan_id, name, description, price, stock_quantity, category, craft_type, image_url, weight_kg, is_active) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [req.user.id, name, description, price, stock_quantity || 0, category, craft_type, image_url, weight_kg]
        );
        
        const [newProduct] = await db.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
        
        res.status(201).json({ success: true, data: newProduct[0], message: 'Product created successfully' });
    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Update product
exports.updateProduct = async (req, res) => {
    try {
        const { name, description, price, stock_quantity, category, craft_type } = JSON.parse(req.body.product || req.body);
        
        await db.query(
            `UPDATE products SET name = ?, description = ?, price = ?, stock_quantity = ?, category = ?, craft_type = ? WHERE id = ? AND artisan_id = ?`,
            [name, description, price, stock_quantity, category, craft_type, req.params.id, req.user.id]
        );
        
        res.json({ success: true, message: 'Product updated successfully' });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Delete product
exports.deleteProduct = async (req, res) => {
    try {
        await db.query('UPDATE products SET is_active = false WHERE id = ? AND artisan_id = ?', [req.params.id, req.user.id]);
        res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get my products
exports.getMyProducts = async (req, res) => {
    try {
        const [products] = await db.query(
            'SELECT * FROM products WHERE artisan_id = ? AND is_active = true ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json({ success: true, data: products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};