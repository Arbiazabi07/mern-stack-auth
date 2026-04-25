import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getArtisanProfile } from '../api/artisanApi';
import ProductCard from '../components/ProductCard';
import { MapPin, Briefcase, Verified } from 'lucide-react';
import Loader from '../components/Loader';

const ArtisanProfile = () => {
    const { id } = useParams();
    const [artisan, setArtisan] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchArtisan();
    }, [id]);

    const fetchArtisan = async () => {
        try {
            const response = await getArtisanProfile(id);
            setArtisan(response.artisan || null);
            setProducts(response.products || []);
        } catch (error) {
            console.error('Error fetching artisan:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Loader />;
    if (!artisan) return <div className="container mx-auto px-4 py-12 text-center text-gray-500">Artisan profile not found.</div>;

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Artisan Header */}
            <div className="bg-white rounded-xl shadow-md p-6 mb-8">
                <div className="flex flex-col md:flex-row gap-6">
                    <img
                        src={artisan.profile_image_url || 'https://via.placeholder.com/150'}
                        alt={artisan.name}
                        className="w-32 h-32 rounded-full object-cover"
                    />
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <h1 className="text-3xl font-bold text-gray-800">{artisan.name}</h1>
                            {artisan.is_verified && (
                                <Verified className="w-6 h-6 text-blue-500" />
                            )}
                        </div>
                        <p className="text-gray-600 mb-4">{artisan.bio || 'No bio provided'}</p>
                        <div className="flex flex-wrap gap-4">
                            <div className="flex items-center gap-1 text-gray-500">
                                <Briefcase className="w-4 h-4" />
                                <span>{artisan.craft_type || 'Various Crafts'}</span>
                            </div>
                            {artisan.village && (
                                <div className="flex items-center gap-1 text-gray-500">
                                    <MapPin className="w-4 h-4" />
                                    <span>{artisan.village}, {artisan.district}, {artisan.state}</span>
                                </div>
                            )}
                        </div>
                        <div className="mt-4 flex gap-3">
                            <span className="text-sm bg-green-100 text-green-700 px-3 py-1 rounded-full">{products.length} active listings</span>
                            {artisan.is_verified && <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full">Verified artisan</span>}
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Products Section */}
            <h2 className="text-2xl font-bold text-green-700 mb-6">Products by {artisan.name}</h2>
            {products.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map(product => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 bg-white rounded-lg">
                    <p className="text-gray-500">No products available yet.</p>
                </div>
            )}
        </div>
    );
};

export default ArtisanProfile;