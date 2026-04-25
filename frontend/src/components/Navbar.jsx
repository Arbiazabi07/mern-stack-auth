import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { useCart } from '../context/cartContext';
import { Leaf, ShoppingBag, User, Menu, X, LogOut, Package, LayoutDashboard, Home, Store, Users } from 'lucide-react';

const Navbar = () => {
    const { user, logout } = useAuth();
    const { totalItems } = useCart();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="bg-white shadow-md sticky top-0 z-50">
            <div className="container mx-auto px-4">
                <div className="flex justify-between items-center h-16">
                    <Link to="/" className="flex items-center space-x-2">
                        <Leaf className="w-8 h-8 text-green-600" />
                        <span className="text-xl font-bold text-green-600">GreenRoute</span>
                    </Link>

                    <div className="hidden md:flex items-center space-x-6">
                        <Link to="/" className="text-gray-700 hover:text-green-600 flex items-center gap-1"><Home size={18} /> Home</Link>
                        <Link to="/marketplace" className="text-gray-700 hover:text-green-600 flex items-center gap-1"><Store size={18} /> Marketplace</Link>
                        <Link to="/artisans" className="text-gray-700 hover:text-green-600 flex items-center gap-1"><Users size={18} /> Artisans</Link>
                        
                        {user ? (
                            <>
                                <Link to={user.role === 'ARTISAN' ? '/artisan/dashboard' : '/buyer/dashboard'} className="text-gray-700 hover:text-green-600 flex items-center gap-1">
                                    {user.role === 'ARTISAN' ? <Package size={18} /> : <LayoutDashboard size={18} />}
                                    Dashboard
                                </Link>
                                <Link to="/profile" className="text-gray-700 hover:text-green-600 flex items-center gap-1"><User size={18} /> Profile</Link>
                                <Link to="/cart" className="relative">
                                    <ShoppingBag className="w-6 h-6 text-gray-700" />
                                    {totalItems > 0 && (
                                        <span className="absolute -top-2 -right-2 bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                            {totalItems}
                                        </span>
                                    )}
                                </Link>
                                <button onClick={handleLogout} className="text-red-600 hover:text-red-700 flex items-center gap-1"><LogOut size={18} /> Logout</button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="text-gray-700 hover:text-green-600">Login</Link>
                                <Link to="/register" className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">Sign Up</Link>
                            </>
                        )}
                    </div>

                    <button onClick={() => setIsOpen(!isOpen)} className="md:hidden">
                        {isOpen ? <X /> : <Menu />}
                    </button>
                </div>

                {isOpen && (
                    <div className="md:hidden py-4 border-t">
                        <div className="flex flex-col space-y-3">
                            <Link to="/" onClick={() => setIsOpen(false)}>Home</Link>
                            <Link to="/marketplace" onClick={() => setIsOpen(false)}>Marketplace</Link>
                            <Link to="/artisans" onClick={() => setIsOpen(false)}>Artisans</Link>
                            {user ? (
                                <>
                                    <Link to={user.role === 'ARTISAN' ? '/artisan/dashboard' : '/buyer/dashboard'} onClick={() => setIsOpen(false)}>Dashboard</Link>
                                    <Link to="/profile" onClick={() => setIsOpen(false)}>Profile</Link>
                                    <Link to="/cart" onClick={() => setIsOpen(false)}>Cart ({totalItems})</Link>
                                    <button onClick={() => { handleLogout(); setIsOpen(false); }} className="text-red-600 text-left">Logout</button>
                                </>
                            ) : (
                                <>
                                    <Link to="/login" onClick={() => setIsOpen(false)}>Login</Link>
                                    <Link to="/register" onClick={() => setIsOpen(false)}>Sign Up</Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
};

export default Navbar;