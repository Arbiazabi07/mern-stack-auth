import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/authContext';
import { CartProvider } from './context/cartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Marketplace from './pages/Marketplace';
import Artisans from './pages/Artisans';
import ProductDetail from './pages/ProductDetail';
import ArtisanProfile from './pages/ArtisanProfile';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import BuyerDashboard from './pages/BuyerDashboard';
import ArtisanDashboard from './pages/ArtisanDashboard';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import './index.css';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <CartProvider>
                    <div className="min-h-screen flex flex-col bg-gray-50">
                        <Navbar />
                        <main className="flex-grow">
                            <Routes>
                                <Route path="/" element={<Home />} />
                                <Route path="/marketplace" element={<Marketplace />} />
                                <Route path="/artisans" element={<Artisans />} />
                                <Route path="/artisan/:id" element={<ArtisanProfile />} />
                                <Route path="/product/:id" element={<ProductDetail />} />
                                <Route path="/cart" element={<Cart />} />
                                <Route path="/login" element={<Login />} />
                                <Route path="/forgot-password" element={<ForgotPassword />} />
                                <Route path="/reset-password" element={<ResetPassword />} />
                                <Route path="/register" element={<Register />} />
                                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                                <Route path="/checkout" element={<ProtectedRoute roles={['BUYER']}><Checkout /></ProtectedRoute>} />
                                <Route path="/buyer/dashboard" element={<ProtectedRoute roles={['BUYER']}><BuyerDashboard /></ProtectedRoute>} />
                                <Route path="/artisan/dashboard" element={<ProtectedRoute roles={['ARTISAN']}><ArtisanDashboard /></ProtectedRoute>} />
                            </Routes>
                        </main>
                        <Footer />
                        <Toaster position="top-right" toastOptions={{ style: { background: '#2D5016', color: 'white' }, success: { icon: '🌿' } }} />
                    </div>
                </CartProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;