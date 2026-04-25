import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Leaf, User } from 'lucide-react';
import { useCart } from '../context/cartContext';

const ProductCard = ({ product }) => {
    const { addToCart } = useCart();

    const handleAddToCart = (e) => {
        e.preventDefault();
        addToCart(product, 1);
    };

    return (
        <Link to={`/product/${product.id}`} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition group">
            <div className="relative h-48 overflow-hidden">
                <img src={product.image_url || 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=400'} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                <div className="absolute top-2 right-2 bg-green-100 rounded-full p-1"><Leaf className="w-4 h-4 text-green-600" /></div>
            </div>
            <div className="p-4">
                <h3 className="font-semibold text-lg text-gray-800 group-hover:text-green-600 transition">{product.name}</h3>
                <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <User size={14} />
                    <span>by {product.artisan_name}</span>
                </div>
                {(product.artisan_craft || product.artisan_village) && (
                    <p className="text-xs text-gray-500 mt-1">
                        {product.artisan_craft || 'Artisan'} {product.artisan_village ? `- ${product.artisan_village}` : ''}
                    </p>
                )}
                <p className="text-green-600 font-bold text-xl mt-2">₹{product.price}</p>
                <p className="text-gray-500 text-sm mt-1 line-clamp-2">{product.description}</p>
                <div className="flex justify-between items-center mt-3">
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded">{product.category || 'Handicraft'}</span>
                    <button onClick={handleAddToCart} className="bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 transition"><ShoppingCart size={18} /></button>
                </div>
            </div>
        </Link>
    );
};

export default ProductCard;