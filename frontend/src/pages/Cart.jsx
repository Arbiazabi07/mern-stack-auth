import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/cartContext';
import { useAuth } from '../context/authContext';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus } from 'lucide-react';

const Cart = () => {
    const { cart, totalItems, totalPrice, updateQuantity, removeFromCart } = useCart();
    const { user } = useAuth();

    if (cart.length === 0) {
        return (<div className="container mx-auto px-4 py-16 text-center"><ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" /><h2 className="text-2xl font-semibold text-gray-700 mb-2">Your cart is empty</h2><p className="text-gray-500 mb-6">Looks like you haven't added any items yet</p><Link to="/marketplace" className="bg-green-600 text-white px-6 py-3 rounded-lg inline-flex items-center gap-2 hover:bg-green-700">Continue Shopping <ArrowRight className="w-4 h-4" /></Link></div>);
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-green-700 mb-8">Shopping Cart</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2"><div className="bg-white rounded-lg shadow-md p-6">{cart.map(item => (<div key={item.id} className="flex items-center gap-4 py-4 border-b last:border-0"><img src={item.image_url || 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=80'} alt={item.name} className="w-20 h-20 object-cover rounded-lg" /><div className="flex-1"><h3 className="font-semibold">{item.name}</h3><p className="text-sm text-gray-500">by {item.artisan_name}</p><p className="text-green-600 font-bold">₹{item.price}</p></div><div className="flex items-center gap-2"><button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200"><Minus size={16} /></button><span className="w-8 text-center">{item.quantity}</span><button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200"><Plus size={16} /></button><button onClick={() => removeFromCart(item.id)} className="ml-4 text-red-500 hover:text-red-700"><Trash2 size={18} /></button></div></div>))}</div></div>
                <div className="lg:col-span-1"><div className="bg-white rounded-lg shadow-md p-6 sticky top-24"><h2 className="text-xl font-semibold mb-4">Order Summary</h2><div className="space-y-2 mb-4"><div className="flex justify-between"><span>Subtotal ({totalItems} items)</span><span>₹{totalPrice}</span></div><div className="flex justify-between"><span>Delivery Fee</span><span className="text-green-600">FREE</span></div><div className="border-t pt-2 mt-2"><div className="flex justify-between font-bold"><span>Total</span><span className="text-green-600 text-xl">₹{totalPrice}</span></div></div></div><Link to={user ? "/checkout" : "/login"} className="block w-full bg-green-600 text-white text-center py-3 rounded-lg hover:bg-green-700 transition">Proceed to Checkout</Link><Link to="/marketplace" className="block text-center text-green-600 hover:text-green-700 mt-4">Continue Shopping</Link></div></div>
            </div>
        </div>
    );
};

export default Cart;