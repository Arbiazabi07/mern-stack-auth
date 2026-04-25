import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCart } from '../context/cartContext';
import { getProductById } from '../api/productApi';
import { ShoppingCart, Leaf, Truck, Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import Loader from '../components/Loader';

const ProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);

    useEffect(() => {
        fetchProduct();
    }, [id]);

    const fetchProduct = async () => {
        try {
            const response = await getProductById(id);
            setProduct(response.product);
        } catch (error) {
            console.error('Error fetching product:', error);
            toast.error('Product not found');
            navigate('/marketplace');
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCart = () => {
        addToCart(product, quantity);
        toast.success(`${quantity} × ${product.name} added to cart!`);
    };

    if (loading) return <Loader />;
    if (!product) return null;

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Product Image */}
                <div className="bg-white rounded-lg shadow-md p-4">
                    <img
                        src={product.image_url || 'https://via.placeholder.com/500'}
                        alt={product.name}
                        className="w-full h-auto rounded-lg"
                    />
                </div>
                
                {/* Product Info */}
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">{product.name}</h1>
                    <p className="text-gray-500 mb-4">by {product.artisan_name}</p>
                    
                    <div className="flex items-center gap-2 mb-4">
                        <span className="badge-green">{product.category}</span>
                        <span className="badge-green">{product.craft_type}</span>
                    </div>
                    
                    <p className="text-3xl font-bold text-green-primary mb-4">₹{product.price}</p>
                    
                    <p className="text-gray-600 mb-6">{product.description}</p>
                    
                    <div className="flex items-center gap-4 mb-6">
                        <div className="flex items-center gap-2">
                            <label className="text-gray-700">Quantity:</label>
                            <select
                                value={quantity}
                                onChange={(e) => setQuantity(parseInt(e.target.value))}
                                className="border rounded-lg px-3 py-1"
                            >
                                {[...Array(Math.min(10, product.stock_quantity || 10)).keys()].map(i => (
                                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                                ))}
                            </select>
                        </div>
                        <button
                            onClick={handleAddToCart}
                            className="btn-primary flex items-center gap-2"
                        >
                            <ShoppingCart className="w-5 h-5" />
                            Add to Cart
                        </button>
                    </div>
                    
                    {/* Eco Features */}
                    <div className="bg-green-light rounded-lg p-4 space-y-3">
                        <div className="flex items-center gap-2">
                            <Leaf className="w-5 h-5 text-green-primary" />
                            <span className="text-sm">Handcrafted by rural artisans</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Truck className="w-5 h-5 text-green-primary" />
                            <span className="text-sm">Eco-friendly delivery options available</span>
                        </div>
                        {product.weight_kg && (
                            <div className="flex items-center gap-2">
                                <Heart className="w-5 h-5 text-green-primary" />
                                <span className="text-sm">Weight: {product.weight_kg} kg</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductDetail;