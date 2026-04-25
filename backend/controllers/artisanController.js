const db = require('../config/db');

exports.getArtisanProfile = async (req, res) => {
    try {
        const { id } = req.params;
        const [profile] = await db.query(
            `SELECT u.id, u.name, u.email, u.phone, ap.bio, ap.craft_type, ap.village, ap.district, ap.state, ap.profile_image_url 
             FROM users u LEFT JOIN artisan_profiles ap ON u.id = ap.user_id 
             WHERE u.id = ? AND u.role = 'ARTISAN'`,
            [id]
        );
        if (profile.length === 0) {
            return res.status(404).json({ success: false, message: 'Artisan not found' });
        }
        const [products] = await db.query('SELECT * FROM products WHERE artisan_id = ? AND is_active = true', [id]);
        res.json({ success: true, data: { ...profile[0], products } });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.updateArtisanProfile = async (req, res) => {
    try {
        const { bio, craft_type, village, district, state, pincode } = req.body;
        const [existing] = await db.query('SELECT id FROM artisan_profiles WHERE user_id = ?', [req.user.id]);
        if (existing.length === 0) {
            await db.query(`INSERT INTO artisan_profiles (user_id, bio, craft_type, village, district, state, pincode) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [req.user.id, bio, craft_type, village, district, state, pincode]);
        } else {
            await db.query(`UPDATE artisan_profiles SET bio = ?, craft_type = ?, village = ?, district = ?, state = ?, pincode = ? WHERE user_id = ?`,
                [bio, craft_type, village, district, state, pincode, req.user.id]);
        }
        res.json({ success: true, message: 'Profile updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.getAllArtisans = async (req, res) => {
    try {
        const { page = 0, size = 12 } = req.query;
        const [artisans] = await db.query(
            `SELECT u.id, u.name, ap.craft_type, ap.village, ap.district, ap.state, ap.profile_image_url 
             FROM users u LEFT JOIN artisan_profiles ap ON u.id = ap.user_id WHERE u.role = 'ARTISAN' 
             LIMIT ? OFFSET ?`,
            [parseInt(size), parseInt(page) * parseInt(size)]
        );
        const [countResult] = await db.query('SELECT COUNT(*) as total FROM users WHERE role = "ARTISAN"');
        res.json({ success: true, data: { content: artisans, totalElements: countResult[0].total } });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
