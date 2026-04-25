import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { Leaf, Mail, Lock, ArrowRight } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const result = await login(email, password);
        if (result.success) {
            navigate(result.role === 'ARTISAN' ? '/artisan/dashboard' : '/buyer/dashboard');
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-gray-100 py-12 px-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
                <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4"><Leaf className="w-8 h-8 text-green-600" /></div><h2 className="text-3xl font-bold text-green-700">Welcome Back</h2><p className="text-gray-600 mt-2">Sign in to continue your sustainable journey</p></div>
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Email Address</label><div className="relative"><Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="email" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Password</label><div className="relative"><Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="password" className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div></div>
                    <div className="flex items-center justify-between"><label className="flex items-center"><input type="checkbox" className="rounded border-gray-300 text-green-600" /><span className="ml-2 text-sm text-gray-600">Remember me</span></label><Link to="/forgot-password" className="text-sm text-green-600 hover:text-green-700">Forgot password?</Link></div>
                    <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2">{loading ? 'Signing in...' : 'Sign In'}{!loading && <ArrowRight className="w-4 h-4" />}</button>
                </form>
                <p className="text-center mt-6 text-gray-600">Don't have an account? <Link to="/register" className="text-green-600 font-semibold hover:text-green-700">Create Account</Link></p>
            </div>
        </div>
    );
};

export default Login;