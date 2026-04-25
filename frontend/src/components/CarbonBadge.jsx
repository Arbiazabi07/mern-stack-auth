import React from 'react';
import { Leaf } from 'lucide-react';

const CarbonBadge = ({ co2Saved, treesEquivalent }) => {
    return (
        <div className="bg-green-light rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
                <Leaf className="w-5 h-5 text-green-primary" />
                <h3 className="font-semibold text-green-primary">Environmental Impact</h3>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <p className="text-sm text-gray-600">CO₂ Saved</p>
                    <p className="text-xl font-bold text-green-primary">{co2Saved} kg</p>
                </div>
                <div>
                    <p className="text-sm text-gray-600">Trees Equivalent</p>
                    <p className="text-xl font-bold text-green-primary">{treesEquivalent} 🌳</p>
                </div>
            </div>
        </div>
    );
};

export default CarbonBadge;