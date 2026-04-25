import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Briefcase, Verified } from 'lucide-react';

const ArtisanCard = ({ artisan }) => {
    return (
        <Link to={`/artisan/${artisan.id}`} className="bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all group">
            <div className="p-5">
                <div className="flex items-center gap-3 mb-3">
                    <img
                        src={artisan.profile_image_url || 'https://via.placeholder.com/60'}
                        alt={artisan.name}
                        className="w-16 h-16 rounded-full object-cover ring-2 ring-green-100"
                    />
                    <div>
                        <div className="flex items-center gap-1">
                            <h3 className="font-semibold text-gray-800 group-hover:text-green-700 transition">
                                {artisan.name}
                            </h3>
                            {artisan.is_verified && (
                                <Verified className="w-4 h-4 text-blue-500" />
                            )}
                        </div>
                        <p className="text-sm text-gray-500">{artisan.craft_type || 'Artisan'}</p>
                    </div>
                </div>
                
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {artisan.bio || 'Passionate about traditional crafts'}
                </p>
                
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                    <MapPin className="w-3 h-3" />
                    <span>{artisan.village || 'India'}</span>
                    <Briefcase className="w-3 h-3 ml-2" />
                    <span>{artisan.product_count || 0} products</span>
                </div>
                <span className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full ${artisan.is_verified ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                    {artisan.is_verified ? 'Verified Artisan' : 'Community Artisan'}
                </span>
            </div>
        </Link>
    );
};

export default ArtisanCard;