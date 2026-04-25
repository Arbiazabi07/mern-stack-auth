const db = require('../config/db');

const User = {
    create: async (userData) => {
        const { name, email, phone, password, role } = userData;
        const [result] = await db.query(
            'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
            [name, email, phone, password, role || 'BUYER']
        );
        return result.insertId;
    },
    findByEmail: async (email) => {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    },
    findById: async (id) => {
        const [rows] = await db.query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [id]);
        return rows[0];
    }
};
module.exports = User;
