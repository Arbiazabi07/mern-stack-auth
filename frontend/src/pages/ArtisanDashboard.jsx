import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/authContext';
import { getMyProducts, createProduct, updateProduct, deleteProduct, uploadProductImage } from '../api/productApi';
import { getArtisanOrders, updateOrderStatus } from '../api/orderApi';
import { Plus, Trash2, Package, RefreshCw, Edit, Save, X, Truck, ShoppingBag, Leaf } from 'lucide-react';
import toast from 'react-hot-toast';

const ArtisanDashboard = () => {
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [formData, setFormData] = useState({
        name: '', description: '', price: '', stock_quantity: '', category: '', craft_type: '', image_url: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [productsRes, ordersRes] = await Promise.all([getMyProducts(), getArtisanOrders()]);
            setProducts(productsRes.products || []);
            setOrders(ordersRes.orders || []);
        } catch (error) {
            console.error('Error:', error);
            toast.error('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.price) {
            toast.error('Name and price are required');
            return;
        }
        
        try {
            let imageUrl = formData.image_url;
            if (imageFile) {
                setUploadingImage(true);
                try {
                    const uploadRes = await uploadProductImage(imageFile);
                    imageUrl = uploadRes.imageUrl;
                } catch (uploadErr) {
                    if (!imageUrl) {
                        throw new Error(uploadErr.response?.data?.message || 'Image upload failed. Add image URL fallback or configure Cloudinary.');
                    }
                    toast.error('Cloudinary upload failed. Using image URL fallback.');
                }
            }

            const payload = { ...formData, image_url: imageUrl };
            if (editingProduct) {
                await updateProduct(editingProduct.id, payload);
                toast.success('Product updated successfully!');
            } else {
                await createProduct(payload);
                toast.success('Product added successfully!');
            }
            setShowForm(false);
            setEditingProduct(null);
            setImageFile(null);
            setFormData({ name: '', description: '', price: '', stock_quantity: '', category: '', craft_type: '', image_url: '' });
            await fetchData();
        } catch (error) {
            toast.error(error.message || error.response?.data?.message || 'Operation failed');
        } finally {
            setUploadingImage(false);
        }
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            description: product.description || '',
            price: product.price,
            stock_quantity: product.stock_quantity || '',
            category: product.category || '',
            craft_type: product.craft_type || '',
            image_url: product.image_url || ''
        });
        setImageFile(null);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                await deleteProduct(id);
                toast.success('Product deleted');
                await fetchData();
            } catch (error) {
                toast.error('Delete failed');
            }
        }
    };

    const getStatusBadge = (status) => {
        const colors = { PENDING: 'bg-yellow-100 text-yellow-800', CONFIRMED: 'bg-blue-100 text-blue-800', DISPATCHED: 'bg-purple-100 text-purple-800', DELIVERED: 'bg-green-100 text-green-800', CANCELLED: 'bg-red-100 text-red-800' };
        return <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
    };

    const handleOrderStatusChange = async (orderId, status) => {
        try {
            const response = await updateOrderStatus(orderId, status);
            toast.success(response.message || 'Order status updated');
            await fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update order status');
        }
    };

    const totalRevenue = orders.reduce((sum, order) => sum + Number(order.unit_price || 0) * Number(order.quantity || 0), 0);
    const lowStockCount = products.filter((product) => Number(product.stock_quantity || 0) <= 5).length;

    if (loading) return <div className="text-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div><p className="mt-4 text-gray-600">Loading your dashboard...</p></div>;

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-8">
                <div><h1 className="text-3xl font-bold text-green-700">Artisan Dashboard</h1><p className="text-gray-600 mt-1">Manage your products and track orders</p></div>
                <div className="flex gap-3"><button onClick={fetchData} className="bg-gray-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-600"><RefreshCw size={18} /> Refresh</button><button onClick={() => { setShowForm(true); setEditingProduct(null); setImageFile(null); setFormData({ name: '', description: '', price: '', stock_quantity: '', category: '', craft_type: '', image_url: '' }); }} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700"><Plus size={18} /> Add Product</button></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-white rounded-lg shadow p-4"><p className="text-sm text-gray-500">Active Products</p><p className="text-2xl font-bold text-green-700">{products.length}</p></div>
                <div className="bg-white rounded-lg shadow p-4"><p className="text-sm text-gray-500">Orders Received</p><p className="text-2xl font-bold text-green-700">{orders.length}</p></div>
                <div className="bg-white rounded-lg shadow p-4"><p className="text-sm text-gray-500">Estimated Earnings</p><p className="text-2xl font-bold text-green-700">₹{totalRevenue.toFixed(2)}</p></div>
            </div>
            {lowStockCount > 0 && <div className="mb-8 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-yellow-800 text-sm">Low stock alert: {lowStockCount} product(s) are at 5 units or less.</div>}

            {showForm && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-8 border-l-4 border-green-500">
                    <h2 className="text-xl font-semibold mb-4">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><label className="block text-sm font-medium mb-1">Product Name *</label><input type="text" className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div>
                            <div><label className="block text-sm font-medium mb-1">Price (₹) *</label><input type="number" step="1" className="w-full p-2 border rounded-lg" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} required /></div>
                            <div><label className="block text-sm font-medium mb-1">Stock Quantity</label><input type="number" className="w-full p-2 border rounded-lg" value={formData.stock_quantity} onChange={(e) => setFormData({...formData, stock_quantity: e.target.value})} /></div>
                            <div><label className="block text-sm font-medium mb-1">Category</label><select className="w-full p-2 border rounded-lg" value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}><option value="">Select Category</option><option value="Handicraft">Handicraft</option><option value="Pottery">Pottery</option><option value="Textile">Textile</option><option value="Woodwork">Woodwork</option><option value="Jewelry">Jewelry</option><option value="Painting">Painting</option></select></div>
                            <div><label className="block text-sm font-medium mb-1">Craft Type</label><input type="text" className="w-full p-2 border rounded-lg" placeholder="e.g., Bamboo, Terracotta" value={formData.craft_type} onChange={(e) => setFormData({...formData, craft_type: e.target.value})} /></div>
                            <div><label className="block text-sm font-medium mb-1">Product Image (Optional)</label><input type="file" accept="image/*" className="w-full p-2 border rounded-lg" onChange={(e) => setImageFile(e.target.files?.[0] || null)} /><p className="text-xs text-gray-500 mt-1">Upload JPG, PNG, WEBP (max 5MB). If not uploaded, image URL below is used.</p></div>
                            <div><label className="block text-sm font-medium mb-1">Image URL Fallback</label><input type="text" className="w-full p-2 border rounded-lg" placeholder="https://..." value={formData.image_url} onChange={(e) => setFormData({...formData, image_url: e.target.value})} /></div>
                            <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Description</label><textarea rows="3" className="w-full p-2 border rounded-lg" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} /></div>
                        </div>
                        <div className="flex gap-2"><button type="submit" disabled={uploadingImage} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-60"><Save size={18} /> {uploadingImage ? 'Uploading image...' : editingProduct ? 'Update Product' : 'Add Product'}</button><button type="button" onClick={() => { setShowForm(false); setEditingProduct(null); setImageFile(null); }} className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 flex items-center gap-2"><X size={18} /> Cancel</button></div>
                    </form>
                </div>
            )}

            {/* Products Section */}
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Package className="w-6 h-6 text-green-600" />My Products ({products.length})</h2>
            {products.length === 0 ? (<div className="text-center py-12 bg-white rounded-lg shadow"><Package className="w-16 h-16 text-gray-400 mx-auto mb-4" /><p className="text-gray-500">No products yet. Click "Add Product" to get started.</p></div>) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                    {products.map(product => (
                        <div key={product.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                            <img src={product.image_url || 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=400'} alt={product.name} className="w-full h-48 object-cover" />
                            <div className="p-4">
                                <h3 className="font-semibold text-lg">{product.name}</h3>
                                <p className="text-green-600 font-bold text-xl mt-1">₹{product.price}</p>
                                <p className="text-sm text-gray-500">Stock: {product.stock_quantity || 0}</p>
                                <p className="text-sm text-gray-600 mt-2 line-clamp-2">{product.description || 'No description'}</p>
                                <div className="mt-2 flex gap-2"><span className="text-xs bg-gray-100 px-2 py-1 rounded">{product.category || 'Uncategorized'}</span>{product.craft_type && <span className="text-xs bg-gray-100 px-2 py-1 rounded">{product.craft_type}</span>}</div>
                                <div className="mt-2">
                                    <span className={`text-xs px-2 py-1 rounded-full ${Number(product.stock_quantity || 0) > 5 ? 'bg-green-100 text-green-700' : Number(product.stock_quantity || 0) > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                                        {Number(product.stock_quantity || 0) > 5 ? 'In Stock' : Number(product.stock_quantity || 0) > 0 ? 'Low Stock' : 'Out of Stock'}
                                    </span>
                                </div>
                                <div className="mt-4 flex gap-2"><button onClick={() => handleEdit(product)} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"><Edit size={16} /> Edit</button><button onClick={() => handleDelete(product.id)} className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2"><Trash2 size={16} /> Delete</button></div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Orders Section */}
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Truck className="w-6 h-6 text-green-600" />Orders on Your Products ({orders.length})</h2>
            {orders.length === 0 ? (<div className="text-center py-12 bg-white rounded-lg shadow"><ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" /><p className="text-gray-500">No orders yet. When customers buy your products, they'll appear here.</p></div>) : (
                <div className="space-y-4">
                    {orders.map((order, index) => (
                        <div key={`${order.id}-${order.product_name}-${index}`} className="bg-white rounded-lg shadow-md p-6">
                            <div className="flex justify-between items-start mb-4"><div><p className="text-sm text-gray-500">Order #{order.id}</p><p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p><p className="text-sm text-gray-500 mt-1">Buyer: {order.buyer_name}</p></div><div>{getStatusBadge(order.status)}</div></div>
                            <div className="border-t pt-4"><p className="font-semibold">Product: {order.product_name}</p><p className="text-sm text-gray-500">Quantity: {order.quantity} × ₹{order.unit_price}</p><p className="font-semibold mt-2">Total: ₹{order.total_amount}</p></div>
                            <div className="mt-4 bg-green-50 rounded-lg p-3"><div className="flex items-center gap-2"><Leaf className="w-4 h-4 text-green-600" /><p className="text-sm text-green-700">🌍 This order saved <strong>{order.carbon_saved_kg} kg</strong> of CO₂!</p></div></div>
                            {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {order.status === 'PENDING' && <button onClick={() => handleOrderStatusChange(order.id, 'CONFIRMED')} className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">Mark Confirmed</button>}
                                    {['PENDING', 'CONFIRMED'].includes(order.status) && <button onClick={() => handleOrderStatusChange(order.id, 'DISPATCHED')} className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm">Mark Dispatched</button>}
                                    <button onClick={() => handleOrderStatusChange(order.id, 'DELIVERED')} className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">Mark Delivered</button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ArtisanDashboard;