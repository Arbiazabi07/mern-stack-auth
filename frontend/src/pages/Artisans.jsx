import React, { useEffect, useState } from 'react';
import ArtisanCard from './ArtisanCard';
import { getArtisans } from '../api/artisanApi';
import { Search, Filter, X } from 'lucide-react';

const Artisans = () => {
    const [artisans, setArtisans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('products_desc');
    const [selectedCraft, setSelectedCraft] = useState('all');
    const [verifiedOnly, setVerifiedOnly] = useState(false);

    useEffect(() => {
        fetchArtisans();
    }, []);

    const fetchArtisans = async () => {
        setLoading(true);
        try {
            const response = await getArtisans();
            setArtisans(response.artisans || []);
        } catch (error) {
            console.error('Failed to load artisans:', error);
        } finally {
            setLoading(false);
        }
    };

    const craftTypes = ['all', ...new Set(artisans.map((artisan) => artisan.craft_type).filter(Boolean))];

    const filteredArtisans = artisans.filter((artisan) => {
        const q = searchTerm.toLowerCase();
        const craftMatched = selectedCraft === 'all' || artisan.craft_type === selectedCraft;
        const verifiedMatched = !verifiedOnly || Boolean(artisan.is_verified);
        return (
            craftMatched &&
            verifiedMatched &&
            (
                artisan.name?.toLowerCase().includes(q) ||
                artisan.craft_type?.toLowerCase().includes(q) ||
                artisan.village?.toLowerCase().includes(q)
            )
        );
    }).sort((a, b) => {
        if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '');
        if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '');
        return Number(b.product_count || 0) - Number(a.product_count || 0);
    });

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mb-8 bg-gradient-to-r from-green-700 to-green-600 rounded-2xl p-8 text-white">
                <h1 className="text-3xl font-bold mb-2">Meet Our Artisans</h1>
                <p className="text-green-50">Explore verified makers, discover their craft domains, and shop directly from their stories.</p>
            </div>

            <div className="relative mb-4 max-w-xl">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by artisan name, craft type, or location"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
            </div>
            <div className="flex flex-wrap items-center gap-3 mb-8">
                <div className="flex items-center gap-2 text-gray-600 text-sm">
                    <Filter className="w-4 h-4" />
                    <span>Filters</span>
                </div>
                <select className="border rounded-lg px-3 py-2 text-sm bg-white" value={selectedCraft} onChange={(e) => setSelectedCraft(e.target.value)}>
                    {craftTypes.map((craft) => (
                        <option key={craft} value={craft}>{craft === 'all' ? 'All Craft Types' : craft}</option>
                    ))}
                </select>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 bg-white border rounded-lg px-3 py-2">
                    <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
                    Verified only
                </label>
                <select className="border rounded-lg px-3 py-2 text-sm bg-white" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="products_desc">Most Products</option>
                    <option value="name_asc">Name A-Z</option>
                    <option value="name_desc">Name Z-A</option>
                </select>
                <button
                    onClick={() => { setSearchTerm(''); setSelectedCraft('all'); setVerifiedOnly(false); setSortBy('products_desc'); }}
                    className="text-sm border rounded-lg px-3 py-2 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1"
                >
                    <X className="w-4 h-4" /> Reset
                </button>
                <p className="text-sm text-gray-600 ml-auto">Found {filteredArtisans.length} artisan{filteredArtisans.length === 1 ? '' : 's'}</p>
            </div>

            {loading ? (
                <div className="text-center py-12">Loading artisans...</div>
            ) : filteredArtisans.length === 0 ? (
                <div className="text-center py-12 text-gray-500">No artisans found for your search.</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredArtisans.map((artisan) => (
                        <ArtisanCard key={artisan.id} artisan={artisan} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Artisans;
