import React, { createContext, useState, useContext, useEffect } from 'react';
import { login as loginApi, register as registerApi, getMe } from '../api/authApi';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const response = await getMe();
                    setUser(response.user);
                } catch (err) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                }
            }
            setLoading(false);
        };
        loadUser();
    }, []);

    const register = async (userData) => {
        try {
            const payload = {
                ...userData,
                name: userData.name?.trim(),
                email: userData.email?.trim().toLowerCase(),
                phone: userData.phone?.trim(),
                craft_type: userData.craft_type?.trim(),
                village: userData.village?.trim(),
                bio: userData.bio?.trim(),
                pincode: userData.pincode?.trim()
            };
            const response = await registerApi(payload);
            toast.success('Registration successful! Please login.');
            return { success: true };
        } catch (error) {
            toast.error(error.response?.data?.message || 'Registration failed');
            return { success: false };
        }
    };

    const login = async (email, password) => {
        try {
            const response = await loginApi({ email: email?.trim().toLowerCase(), password });
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            setUser(response.user);
            toast.success(`Welcome back, ${response.user.name}! 🌿`);
            return { success: true, role: response.user.role };
        } catch (error) {
            toast.error(error.response?.data?.message || 'Login failed');
            return { success: false };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        toast.success('Logged out successfully');
    };

    const updateUser = (updatedData) => {
        setUser(prev => ({ ...prev, ...updatedData }));
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...storedUser, ...updatedData }));
    };

    return (
        <AuthContext.Provider value={{ user, loading, register, login, logout, updateUser }}>
            {children}
        </AuthContext.Provider>
    );
};