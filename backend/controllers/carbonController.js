const db = require('../config/db');

exports.calculateCarbon = async (req, res) => {
    try {
        const { distance_km, vehicle_type } = req.body;
        const emissionFactors = { AIR: 1500, TRUCK_DIESEL: 600, VAN: 300, BIKE_PETROL: 50, EV: 100 };
        const standardEmission = emissionFactors[vehicle_type] || 300;
        const standardCo2Kg = (standardEmission * distance_km) / 1000;
        const optimizedCo2Kg = (40 * distance_km) / 1000;
        const savingsKg = standardCo2Kg - optimizedCo2Kg;
        res.json({ success: true, data: { standardCo2Kg, optimizedCo2Kg, savingsKg, treesEquivalent: savingsKg / 21.7 } });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

exports.getCarbonSummary = async (req, res) => {
    try {
        const [result] = await db.query('SELECT SUM(carbon_saved_kg) as total_co2_saved FROM orders');
        const [orderCount] = await db.query('SELECT COUNT(*) as count FROM orders');
        const [artisanCount] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "ARTISAN"');
        res.json({ success: true, data: { co2Saved: result[0]?.total_co2_saved || 0, orders: orderCount[0].count, artisans: artisanCount[0].count } });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
