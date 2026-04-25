import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/authContext';
import { getMyOrders, cancelOrder } from '../api/orderApi';
import { Package, Truck, CheckCircle, Clock, Leaf, TrendingDown, Award, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';

const BuyerDashboard = () => {
    const { user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [totalCarbonSaved, setTotalCarbonSaved] = useState(0);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const response = await getMyOrders();
            setOrders(response.orders || []);
            const total = (response.orders || []).reduce((sum, order) => sum + (parseFloat(order.carbon_saved_kg) || 0), 0);
            setTotalCarbonSaved(total);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusIcon = (status) => {
        switch(status) {
            case 'PENDING': return <Clock className="w-5 h-5 text-yellow-500" />;
            case 'CONFIRMED': return <CheckCircle className="w-5 h-5 text-blue-500" />;
            case 'DISPATCHED': return <Truck className="w-5 h-5 text-purple-500" />;
            case 'DELIVERED': return <CheckCircle className="w-5 h-5 text-green-500" />;
            case 'CANCELLED': return <Package className="w-5 h-5 text-red-500" />;
            default: return <Package className="w-5 h-5 text-gray-500" />;
        }
    };

    const handleCancelOrder = async (orderId) => {
        if (!window.confirm('Are you sure you want to cancel this order?')) return;
        try {
            const response = await cancelOrder(orderId);
            setOrders((prev) => prev.map((order) => (order.id === orderId ? { ...order, status: 'CANCELLED' } : order)));
            toast.success(response.message || 'Order cancelled');
            await fetchOrders();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not cancel order');
        }
    };

    const getStatusClass = (status) => {
        if (status === 'PENDING') return 'bg-yellow-100 text-yellow-700';
        if (status === 'CONFIRMED') return 'bg-blue-100 text-blue-700';
        if (status === 'DISPATCHED') return 'bg-purple-100 text-purple-700';
        if (status === 'DELIVERED') return 'bg-green-100 text-green-700';
        if (status === 'CANCELLED') return 'bg-red-100 text-red-700';
        return 'bg-gray-100 text-gray-700';
    };

    if (loading) return <div className="text-center py-12">Loading dashboard...</div>;

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-green-700 mb-2">My Dashboard</h1>
            <p className="text-gray-600 mb-8">Welcome back, {user?.name}! 🌿</p>
            
            {/* Carbon Impact Card */}
            <div className="bg-gradient-to-r from-green-600 to-green-500 rounded-2xl shadow-xl p-6 mb-8 text-white">
                <div className="flex items-center gap-3 mb-4"><div className="bg-white/20 p-3 rounded-full"><Leaf className="w-8 h-8" /></div><h2 className="text-2xl font-bold">Your Environmental Impact</h2></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white/10 rounded-xl p-4"><div className="flex items-center gap-2 mb-2"><TrendingDown className="w-5 h-5" /><span>Total CO₂ Saved</span></div><p className="text-3xl font-bold">{totalCarbonSaved.toFixed(2)} kg</p></div>
                    <div className="bg-white/10 rounded-xl p-4"><div className="flex items-center gap-2 mb-2"><Award className="w-5 h-5" /><span>Trees Equivalent</span></div><p className="text-3xl font-bold">{(totalCarbonSaved / 21.7).toFixed(1)} 🌳</p></div>
                    <div className="bg-white/10 rounded-xl p-4"><div className="flex items-center gap-2 mb-2"><ShoppingBag className="w-5 h-5" /><span>Orders Placed</span></div><p className="text-3xl font-bold">{orders.length}</p></div>
                </div>
                <div className="mt-4 p-3 bg-white/20 rounded-lg text-center"><p className="text-sm">🌍 Every order on GreenRoute helps reduce carbon emissions and supports rural artisans!</p></div>
            </div>
            
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Package className="w-6 h-6 text-green-600" />My Orders</h2>
            
            {orders.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg shadow"><Package className="w-16 h-16 text-gray-400 mx-auto mb-4" /><p className="text-gray-500">No orders yet. Start shopping!</p><a href="/marketplace" className="inline-block mt-4 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">Browse Products</a></div>
            ) : (
                <div className="space-y-4">
                    {orders.map(order => (
                        <div key={order.id} className="bg-white rounded-lg shadow-md p-6">
                            <div className="flex justify-between items-start mb-4"><div><p className="text-sm text-gray-500">Order #{order.id}</p><p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p></div><div className={`flex items-center gap-2 px-2 py-1 rounded-full text-sm ${getStatusClass(order.status)}`}>{getStatusIcon(order.status)}<span className="font-medium">{order.status}</span></div></div>
                            <div className="border-t pt-4"><p className="font-semibold">Total: ₹{order.total_amount}</p><p className="text-sm text-gray-500">Items: {order.total_items || 0}</p>{order.payment_method && (<p className="text-sm text-gray-600 mt-1">Payment: {order.payment_method === 'COD' ? 'Cash on Delivery' : order.payment_method}</p>)}</div>
                            {['PENDING', 'CONFIRMED'].includes(order.status) && (
                                <div className="mt-4">
                                    <button onClick={() => handleCancelOrder(order.id)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                                        Cancel Order
                                    </button>
                                </div>
                            )}
                            {order.carbon_saved_kg > 0 && (<div className="mt-4 bg-green-50 rounded-lg p-3"><div className="flex items-center gap-2"><Leaf className="w-4 h-4 text-green-600" /><p className="text-sm text-green-700">🌍 You saved <strong>{order.carbon_saved_kg} kg</strong> of CO₂ with this order!</p></div></div>)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default BuyerDashboard;