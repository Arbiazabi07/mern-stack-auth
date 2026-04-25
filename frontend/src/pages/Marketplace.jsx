import React, { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../api/productApi';
import { Search, Filter } from 'lucide-react';

const Marketplace = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedCraftType, setSelectedCraftType] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('newest');

    const categories = ['all', 'Handicraft', 'Pottery', 'Textile', 'Woodwork', 'Jewelry', 'Painting', 'Accessories'];
    const craftTypes = ['all', ...new Set(products.map((p) => p.craft_type).filter(Boolean))];

    useEffect(() => {
        fetchProducts();
    }, [selectedCategory, selectedCraftType, searchTerm, sortBy]);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const filters = {};
            if (selectedCategory !== 'all') filters.category = selectedCategory;
            if (selectedCraftType !== 'all') filters.craft_type = selectedCraftType;
            if (searchTerm) filters.search = searchTerm;
            if (sortBy) filters.sort = sortBy;
            const response = await getProducts(filters);
            setProducts(response.products || []);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-green-700 mb-2">Marketplace</h1>
            <p className="text-gray-600 mb-8">Discover unique handcrafted products from rural artisans</p>
            
            <div className="flex flex-wrap gap-4 mb-8">
                <div className="flex-1 min-w-[200px]">
                    <div className="relative"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" placeholder="Search products..." className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
                </div>
                <div className="flex items-center gap-2"><Filter className="w-5 h-5 text-gray-500" /><select className="border rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>{categories.map(cat => <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat}</option>)}</select></div>
                <div className="flex items-center gap-2"><select className="border rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500" value={selectedCraftType} onChange={(e) => setSelectedCraftType(e.target.value)}>{craftTypes.map(craft => <option key={craft} value={craft}>{craft === 'all' ? 'All Craft Types' : craft}</option>)}</select></div>
                <div className="flex items-center gap-2"><select className="border rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500" value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="newest">Newest First</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option></select></div>
            </div>

            <div className="text-sm text-gray-600 mb-4">
                Showing <span className="font-semibold">{products.length}</span> product{products.length === 1 ? '' : 's'}
            </div>
            
            {loading ? <div className="text-center py-12">Loading products...</div> : products.length === 0 ? <div className="text-center py-12"><p className="text-gray-500">No products found. Try adjusting your filters.</p></div> : <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>}
        </div>
    );
};

export default Marketplace;