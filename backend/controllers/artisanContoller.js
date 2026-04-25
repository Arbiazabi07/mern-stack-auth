const db = require('../config/db');
const User = require('../models/User');

exports.getArtisanProfile = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [profile] = await db.query(
            `SELECT u.id, u.name, u.email, u.phone, u.created_at,
                    ap.bio, ap.craft_type, ap.village, ap.district, 
                    ap.state, ap.pincode, ap.profile_image_url, ap.is_verified
             FROM users u 
             LEFT JOIN artisan_profiles ap ON u.id = ap.user_id 
             WHERE u.id = ? AND u.role = 'ARTISAN'`,
            [id]
        );
        
        if (profile.length === 0) {
            return res.status(404).json({ success: false, message: 'Artisan not found' });
        }
        
        // Get artisan's products
        const [products] = await db.query(
            'SELECT * FROM products WHERE artisan_id = ? AND is_active = true ORDER BY created_at DESC',
            [id]
        );
        
        res.json({ 
            success: true, 
            data: { ...profile[0], products } 
        });
    } catch (error) {
        console.error('Get artisan profile error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.updateArtisanProfile = async (req, res) => {
    try {
        const { bio, craft_type, village, district, state, pincode } = req.body;
        
        // Check if profile exists
        const [existing] = await db.query(
            'SELECT id FROM artisan_profiles WHERE user_id = ?',
            [req.user.id]
        );
        
        if (existing.length === 0) {
            // Create profile
            await db.query(
                `INSERT INTO artisan_profiles (user_id, bio, craft_type, village, district, state, pincode) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [req.user.id, bio, craft_type, village, district, state, pincode]
            );
        } else {
            // Update profile
            await db.query(
                `UPDATE artisan_profiles 
                 SET bio = ?, craft_type = ?, village = ?, district = ?, state = ?, pincode = ? 
                 WHERE user_id = ?`,
                [bio, craft_type, village, district, state, pincode, req.user.id]
            );
        }
        
        res.json({ success: true, message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Update artisan profile error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.getAllArtisans = async (req, res) => {
    try {
        const { page = 0, size = 12, craft_type } = req.query;
        
        let query = `
            SELECT u.id, u.name, u.email, ap.craft_type, ap.village, ap.district, 
                   ap.state, ap.profile_image_url, ap.is_verified,
                   COUNT(p.id) as product_count
            FROM users u 
            LEFT JOIN artisan_profiles ap ON u.id = ap.user_id 
            LEFT JOIN products p ON u.id = p.artisan_id AND p.is_active = true
            WHERE u.role = 'ARTISAN'
        `;
        const values = [];
        
        if (craft_type) {
            query += ' AND ap.craft_type = ?';
            values.push(craft_type);
        }
        
        query += ' GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
        values.push(parseInt(size), parseInt(page) * parseInt(size));
        
        const [artisans] = await db.query(query, values);
        
        const [countResult] = await db.query(
            'SELECT COUNT(*) as total FROM users WHERE role = "ARTISAN"',
            []
        );
        
        res.json({ 
            success: true, 
            data: {
                content: artisans,
                totalElements: countResult[0].total,
                size: parseInt(size),
                number: parseInt(page)
            }
        });
    } catch (error) {
        console.error('Get artisans error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};