import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/cartContext';
import { createOrder } from '../api/orderApi';
import { estimateCheckoutCarbon } from '../api/carbonApi';
import { Leaf, Truck, TrendingDown, Award, Shield, Clock, MapPin, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

const Checkout = () => {
    const { cart, totalPrice, clearCart } = useCart();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [estimatedCarbonSaved, setEstimatedCarbonSaved] = useState(0);
    const [treesEquivalent, setTreesEquivalent] = useState(0);
    const [estimatedDistanceKm, setEstimatedDistanceKm] = useState(0);
    const [routeGroupSize, setRouteGroupSize] = useState(1);
    const [distanceModel, setDistanceModel] = useState('');
    const [routeOptimization, setRouteOptimization] = useState(null);
    const [routing, setRouting] = useState(null);
    const [formData, setFormData] = useState({
        delivery_address: '',
        pincode: '',
        phone: '',
        vehicle_type: 'EV',
        payment_method: 'COD'
    });

    useEffect(() => {
        if (cart.length === 0) navigate('/cart');
    }, [cart.length, navigate]);

    useEffect(() => {
        const previewCarbon = async () => {
            if (!formData.pincode || cart.length === 0) {
                setEstimatedCarbonSaved(0);
                setTreesEquivalent(0);
                setEstimatedDistanceKm(0);
                setRouteGroupSize(1);
                setDistanceModel('');
                setRouteOptimization(null);
                setRouting(null);
                return;
            }
            try {
                const response = await estimateCheckoutCarbon({
                    items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })),
                    pincode: formData.pincode,
                    delivery_address: formData.delivery_address,
                    vehicle_type: formData.vehicle_type
                });
                setEstimatedCarbonSaved(response.carbonSavedKg || 0);
                setTreesEquivalent(response.treesEquivalent || 0);
                setEstimatedDistanceKm(response.estimatedDistanceKm || 0);
                setRouteGroupSize(response.routeGroupSize || 1);
                setDistanceModel(response.distanceModel || '');
                setRouteOptimization(response.routeOptimization || null);
                setRouting(response.routing || null);
            } catch (error) {
                setEstimatedCarbonSaved(0);
                setTreesEquivalent(0);
                setEstimatedDistanceKm(0);
                setRouteGroupSize(1);
                setDistanceModel('');
                setRouteOptimization(null);
                setRouting(null);
            }
        };

        previewCarbon();
    }, [cart, formData.pincode, formData.delivery_address, formData.vehicle_type]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.delivery_address || !formData.pincode) { toast.error('Please fill all fields'); return; }
        
        setLoading(true);
        const orderData = {
            items: cart.map(item => ({ product_id: item.id, quantity: item.quantity })),
            delivery_address: formData.delivery_address,
            pincode: formData.pincode,
            vehicle_type: formData.vehicle_type,
            payment_method: formData.payment_method
        };
        
        try {
            const response = await createOrder(orderData);
            const emailMessage = response.emailMessage || (response.emailSent ? 'Order confirmation email sent.' : 'Order placed, but email could not be sent.');
            toast.success(`Order placed! 🌿 You saved ${response.carbonSaved} kg CO₂. ${emailMessage}`, { duration: 6000 });
            clearCart();
            setTimeout(() => navigate('/buyer/dashboard'), 1500);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Order failed');
        } finally { setLoading(false); }
    };

    if (cart.length === 0) return null;

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-green-700 mb-2">Checkout</h1>
            <p className="text-gray-600 mb-8">Complete your purchase and make a positive impact</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2"><MapPin className="w-5 h-5 text-green-600" /> Shipping Information</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <textarea className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-green-500" rows="3" placeholder="Delivery Address *" value={formData.delivery_address} onChange={(e) => setFormData({...formData, delivery_address: e.target.value})} required />
                            <div className="grid grid-cols-2 gap-4"><input type="text" inputMode="numeric" className="p-3 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="Delivery pincode (India) *" maxLength="6" value={formData.pincode} onChange={(e) => setFormData({...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6)})} required /><input type="tel" className="p-3 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="Phone Number" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} /></div>
                            <p className="text-xs text-gray-500">Buyer pincode is matched with each seller&apos;s profile pincode to estimate route distance and carbon impact.</p>
                            <div><label className="block text-gray-700 text-sm font-semibold mb-2">Payment</label><select className="w-full p-3 border rounded-lg" value={formData.payment_method} onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}><option value="COD">Cash on Delivery (COD)</option><option value="ONLINE" disabled>Pay online (coming soon)</option></select><p className="text-xs text-gray-500 mt-1">COD: pay the rider in cash when your package arrives.</p></div>
                            <div><label className="block text-gray-700 text-sm font-semibold mb-2">Delivery Vehicle</label><select className="w-full p-3 border rounded-lg" value={formData.vehicle_type} onChange={(e) => setFormData({...formData, vehicle_type: e.target.value})}><option value="EV">🚗 Electric Vehicle (Most Eco-friendly) 🌿</option><option value="VAN">🚐 Van (Standard Delivery)</option><option value="BIKE_PETROL">🛵 Bike (Fast Delivery)</option></select><div className="mt-2 p-2 bg-blue-50 rounded-lg"><div className="flex items-center gap-2"><Clock className="w-4 h-4 text-blue-600" /><p className="text-xs text-blue-700">Estimated delivery: {formData.vehicle_type === 'BIKE_PETROL' ? '2-3 days' : formData.vehicle_type === 'VAN' ? '3-5 days' : '4-6 days'}</p></div></div></div>
                            <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2 font-semibold">{loading ? <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> Processing Order...</> : <>Place Order <Truck className="w-5 h-5" /></>}</button>
                        </form>
                    </div>
                </div>
                
                <div className="lg:col-span-1">
                    <div className="space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6"><h2 className="text-xl font-semibold mb-4">Order Summary</h2><div className="space-y-3 mb-4 max-h-80 overflow-y-auto">{cart.map(item => (<div key={item.id} className="flex justify-between items-start pb-3 border-b"><div><p className="font-medium">{item.name}</p><p className="text-sm text-gray-500">Qty: {item.quantity}</p></div><p className="font-semibold">₹{item.price * item.quantity}</p></div>))}</div><div className="border-t pt-4"><div className="flex justify-between"><span>Subtotal</span><span>₹{totalPrice}</span></div><div className="flex justify-between"><span>Delivery Fee</span><span className="text-green-600">FREE</span></div><div className="flex justify-between text-lg font-bold pt-2 border-t"><span>Total</span><span className="text-green-600">₹{totalPrice}</span></div></div></div>
                        
                        <div className="bg-gradient-to-r from-green-50 to-emerald-100 rounded-lg p-6 border-2 border-green-200 shadow-lg"><div className="flex items-center gap-2 mb-4"><div className="bg-green-600 p-2 rounded-full"><Leaf className="w-5 h-5 text-white" /></div><h3 className="text-lg font-bold text-green-800">Your Positive Impact</h3></div>{routing?.missingPincode && routing?.lineItems?.length > 0 && (<div className="mb-3 p-3 bg-red-50 rounded-lg border border-red-200 text-xs text-red-900"><p className="font-semibold mb-2">Seller pincode missing in the database for this cart</p><p className="mb-2">Distance stays on the ~10 km fallback until the artisan account that owns each product saves a 6-digit pincode under <strong>Profile → Pincode</strong> and clicks <strong>Save</strong>, then refresh checkout.</p><ul className="list-disc pl-4 space-y-1">{routing.lineItems.filter((li) => !li.pincodeSaved).map((li) => (<li key={li.productId}>Product ID {li.productId} (seller user #{li.artisanId}): {!li.hasArtisanProfile ? 'no artisan profile row — re-save profile' : 'pincode empty — add 571432-style pincode and save'}</li>))}</ul></div>)}{routing?.productIdsQueried?.length === 0 && cart.length > 0 && (<div className="mb-3 p-2 bg-red-50 border border-red-200 text-xs text-red-800">Could not read product IDs from your cart. Try clearing the cart and adding the item again.</div>)}{distanceModel === 'PINCODE_SMART_ROUTE' && routeOptimization && (<div className="mb-3 p-3 bg-white/80 rounded-lg border border-emerald-200 flex gap-2 items-start"><Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" /><div><p className="text-sm font-semibold text-green-900">Smart route (road distance)</p><p className="text-xs text-gray-600 mt-1">Mean driving leg ~{routeOptimization.meanLegKm} km (OSRM, OpenStreetMap roads) · {routeOptimization.uniqueArtisanStops} seller origin(s) · {routeOptimization.roadSource || 'osrm'}. May differ slightly from Google Maps. {routeOptimization.geocodingNote || ''}</p></div></div>)}{distanceModel === 'HEURISTIC_FALLBACK' && formData.pincode?.length === 6 && !routing?.missingPincode && (<div className="mb-3 p-2 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900">Using fallback distance. Ensure seller pincodes exist, the backend can reach OpenStreetMap (Nominatim + OSRM), and DISABLE_EXTERNAL_ROUTING is not set in .env.</div>)}<div className="space-y-3"><div className="flex justify-between p-2 bg-white rounded-lg"><div className="flex items-center gap-2"><TrendingDown className="w-5 h-5 text-green-600" /><span>CO₂ Saved:</span></div><span className="font-bold text-green-700">{Number(estimatedCarbonSaved).toFixed(2)} kg</span></div><div className="flex justify-between p-2 bg-white rounded-lg"><div className="flex items-center gap-2"><Award className="w-5 h-5 text-green-600" /><span>Trees Equivalent:</span></div><span className="font-bold text-green-700">{Number(treesEquivalent).toFixed(2)} 🌳</span></div><div className="flex justify-between p-2 bg-white rounded-lg"><span>Estimated distance</span><span className="font-semibold text-gray-700">{Number(estimatedDistanceKm).toFixed(1)} km</span></div><div className="flex justify-between p-2 bg-white rounded-lg"><span>Pincode route group</span><span className="font-semibold text-gray-700">{routeGroupSize} order(s)</span></div><div className="mt-3 p-2 bg-green-200/30 rounded-lg"><p className="text-xs text-green-700 text-center">{formData.vehicle_type === 'EV' ? '⚡ EV + grouped pincode routing gives best CO₂ reduction.' : formData.vehicle_type === 'VAN' ? '🚐 Van delivery with pincode grouping still reduces emissions significantly.' : '🏍️ Bike is fastest, but grouped EV routes generally save more carbon.'}</p></div></div></div>
                        
                        <div className="bg-white rounded-lg shadow-md p-4"><div className="flex justify-around text-center"><div><Shield className="w-6 h-6 text-green-600 mx-auto mb-1" /><p className="text-xs text-gray-600">Secure Order</p></div><div><Leaf className="w-6 h-6 text-green-600 mx-auto mb-1" /><p className="text-xs text-gray-600">Carbon Neutral</p></div><div><Truck className="w-6 h-6 text-green-600 mx-auto mb-1" /><p className="text-xs text-gray-600">Eco Delivery</p></div></div></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;