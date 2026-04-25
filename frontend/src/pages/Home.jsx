import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Truck, Users, ArrowRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../api/productApi';

const Home = () => {
    const [featuredProducts, setFeaturedProducts] = useState([]);
    const [stats, setStats] = useState({ artisans: 100, co2Saved: 2500, orders: 500 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchFeaturedProducts();
    }, []);

    const fetchFeaturedProducts = async () => {
        try {
            const response = await getProducts();
            setFeaturedProducts(response.products?.slice(0, 4) || []);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <section className="bg-gradient-to-r from-green-700 to-green-600 text-white py-20">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-5xl font-bold mb-6">Empowering Artisans. Greening the Last Mile.</h1>
                    <p className="text-xl mb-8">Connect directly with rural artisans and make sustainable choices that help preserve our planet.</p>
                    <div className="flex gap-4 justify-center">
                        <Link to="/marketplace" className="bg-white text-green-700 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition">Shop Now</Link>
                        <Link to="/register" className="border-2 border-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-green-700 transition">Join as Artisan</Link>
                    </div>
                </div>
            </section>

            <section className="py-12 bg-white">
                <div className="container mx-auto px-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                        <div><Users className="w-12 h-12 text-green-600 mx-auto mb-3" /><div className="text-3xl font-bold text-green-600">{stats.artisans}+</div><div className="text-gray-600">Artisans Empowered</div></div>
                        <div><Leaf className="w-12 h-12 text-green-600 mx-auto mb-3" /><div className="text-3xl font-bold text-green-600">{stats.co2Saved}kg</div><div className="text-gray-600">CO₂ Saved</div></div>
                        <div><Truck className="w-12 h-12 text-green-600 mx-auto mb-3" /><div className="text-3xl font-bold text-green-600">{stats.orders}+</div><div className="text-gray-600">Orders Delivered</div></div>
                    </div>
                </div>
            </section>

            <section className="py-16">
                <div className="container mx-auto px-4">
                    <div className="flex justify-between items-center mb-12">
                        <h2 className="text-3xl font-bold text-green-700">Featured Handcrafted Products</h2>
                        <Link to="/marketplace" className="text-green-600 hover:text-green-700 flex items-center gap-2">View All <ArrowRight size={18} /></Link>
                    </div>
                    {loading ? <div className="text-center py-12">Loading...</div> : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {featuredProducts.map(product => <ProductCard key={product.id} product={product} />)}
                        </div>
                    )}
                </div>
            </section>

            <section className="py-16 bg-gray-50">
                <div className="container mx-auto px-4">
                    <h2 className="text-3xl font-bold text-green-700 text-center mb-12">How GreenRoute Works</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="text-center"><div className="bg-green-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4 text-4xl">🎨</div><h3 className="text-xl font-semibold mb-2">Artisan Lists</h3><p className="text-gray-600">Artisans showcase their unique, sustainable products on our platform</p></div>
                        <div className="text-center"><div className="bg-green-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4 text-4xl">🌍</div><h3 className="text-xl font-semibold mb-2">GreenRoute Optimizes</h3><p className="text-gray-600">We optimize delivery routes to minimize carbon footprint</p></div>
                        <div className="text-center"><div className="bg-green-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4 text-4xl">📦</div><h3 className="text-xl font-semibold mb-2">Buyer Receives</h3><p className="text-gray-600">You receive authentic products and track your positive impact</p></div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;