import React from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';

const CartItem = ({ item, onUpdateQuantity, onRemove }) => {
    return (
        <div className="flex items-center gap-4 py-4 border-b">
            <img 
                src={item.image_url || 'https://via.placeholder.com/80'} 
                alt={item.name}
                className="w-20 h-20 object-cover rounded-lg"
            />
            <div className="flex-1">
                <h3 className="font-semibold text-gray-800">{item.name}</h3>
                <p className="text-sm text-gray-500">by {item.artisan_name}</p>
                <p className="text-green-primary font-bold mt-1">₹{item.price}</p>
            </div>
            <div className="flex items-center gap-2">
                <button 
                    onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                    className="p-1 rounded hover:bg-gray-100"
                >
                    <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center">{item.quantity}</span>
                <button 
                    onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    className="p-1 rounded hover:bg-gray-100"
                >
                    <Plus className="w-4 h-4" />
                </button>
                <button 
                    onClick={() => onRemove(item.id)}
                    className="p-1 rounded hover:bg-red-100 ml-2"
                >
                    <Trash2 className="w-4 h-4 text-red-500" />
                </button>
            </div>
        </div>
    );
};

export default CartItem;