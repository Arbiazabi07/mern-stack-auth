class CarbonService {
    constructor() {
        this.EMISSION_FACTORS = {
            'AIR': 1500,
            'TRUCK_DIESEL': 600,
            'VAN': 300,
            'BIKE_PETROL': 50,
            'EV': 100
        };
        this.OPTIMIZED_BASELINE = 40; // g CO2 per km
        this.TREE_ABSORPTION_RATE = 21.7; // kg per year
    }

    calculateCarbonSavings(distanceKm, vehicleType, orderCount = 1) {
        const standardEmission = this.EMISSION_FACTORS[vehicleType] || 300;
        const standardCo2Kg = (standardEmission * distanceKm) / 1000;
        
        // Grouped delivery optimization
        const optimizedCo2Kg = (this.OPTIMIZED_BASELINE * distanceKm) / 1000;
        
        const savingsKg = standardCo2Kg - optimizedCo2Kg;
        const savingsPercentage = (savingsKg / standardCo2Kg) * 100;
        const treesEquivalent = savingsKg / this.TREE_ABSORPTION_RATE;
        
        return {
            standardCo2Kg: Math.round(standardCo2Kg * 100) / 100,
            optimizedCo2Kg: Math.round(optimizedCo2Kg * 100) / 100,
            savingsKg: Math.round(savingsKg * 100) / 100,
            savingsPercentage: Math.round(savingsPercentage * 100) / 100,
            treesEquivalent: Math.round(treesEquivalent * 100) / 100
        };
    }

    calculateDistance(pincode1, pincode2) {
        // This would integrate with a distance API
        // For now, return a mock distance
        return Math.random() * 100 + 10;
    }
}

module.exports = new CarbonService();