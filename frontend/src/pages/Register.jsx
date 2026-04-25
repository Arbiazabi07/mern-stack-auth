import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { Leaf, User, Mail, Phone, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const Register = () => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        name: '', email: '', phone: '', password: '', confirmPassword: '', role: 'BUYER',
        craft_type: '', village: '', bio: '', pincode: ''
    });
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        if (formData.role === 'ARTISAN' && (!formData.craft_type || !formData.village || !formData.bio || !formData.pincode)) {
            toast.error('Please fill craft type, village, bio, and 6-digit pincode for artisan signup');
            return;
        }
        if (formData.role === 'ARTISAN' && !/^\d{6}$/.test(String(formData.pincode).replace(/\D/g, '').slice(0, 6))) {
            toast.error('Artisan pincode must be a valid 6-digit Indian pincode');
            return;
        }
        setLoading(true);
        const result = await register(formData);
        if (result.success) navigate('/login');
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-gray-100 py-12 px-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
                <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4"><Leaf className="w-8 h-8 text-green-600" /></div><h2 className="text-3xl font-bold text-green-700">Join GreenRoute</h2><p className="text-gray-600 mt-2">Start your sustainable journey today</p></div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Full Name *</label><div className="relative"><User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="John Doe" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Email Address *</label><div className="relative"><Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="email" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="you@example.com" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Phone Number</label><div className="relative"><Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="tel" className="w-full pl-10 pr-4 py-2 border rounded-lg" placeholder="9876543210" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Password *</label><div className="relative"><Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="password" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="Create a password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} required /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Confirm Password *</label><div className="relative"><Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="password" className="w-full pl-10 pr-4 py-2 border rounded-lg" placeholder="Confirm your password" value={formData.confirmPassword} onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})} required /></div></div>
                    
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">I want to join as</label><div className="grid grid-cols-2 gap-3"><button type="button" className={`py-2 rounded-lg border transition ${formData.role === 'BUYER' ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 text-gray-600'}`} onClick={() => setFormData({...formData, role: 'BUYER'})}>🛍️ Buyer</button><button type="button" className={`py-2 rounded-lg border transition ${formData.role === 'ARTISAN' ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 text-gray-600'}`} onClick={() => setFormData({...formData, role: 'ARTISAN'})}>🎨 Artisan</button></div></div>
                    
                    {formData.role === 'ARTISAN' && (<><div><label className="block text-gray-700 text-sm font-semibold mb-2">Craft Type *</label><input type="text" className="w-full p-2 border rounded-lg" placeholder="e.g., Pottery, Handicraft, Weaving" value={formData.craft_type} onChange={(e) => setFormData({...formData, craft_type: e.target.value})} required /></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Village/City *</label><input type="text" className="w-full p-2 border rounded-lg" placeholder="Your location" value={formData.village} onChange={(e) => setFormData({...formData, village: e.target.value})} required /></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Pincode (India) *</label><input type="text" inputMode="numeric" maxLength={6} className="w-full p-2 border rounded-lg" placeholder="6-digit delivery pincode" value={formData.pincode} onChange={(e) => setFormData({...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6)})} required /></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Bio / About You *</label><textarea rows="3" className="w-full p-2 border rounded-lg" placeholder="Tell buyers about your craft and story..." value={formData.bio} onChange={(e) => setFormData({...formData, bio: e.target.value})} required /></div></>)}
                    
                    <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2 mt-4">{loading ? 'Creating Account...' : 'Create Account'}{!loading && <ArrowRight className="w-4 h-4" />}</button>
                </form>
                <p className="text-center mt-6 text-gray-600">Already have an account? <Link to="/login" className="text-green-600 font-semibold">Sign In</Link></p>
            </div>
        </div>
    );
};

export default Register;