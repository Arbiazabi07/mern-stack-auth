import React, { useState } from 'react';
import { useAuth } from '../context/authContext';
import { updateProfile } from '../api/authApi';
import { User, Mail, Phone, Briefcase, MapPin, FileText, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const Profile = () => {
    const { user, updateUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
        craft_type: user?.artisanProfile?.craft_type || '',
        village: user?.artisanProfile?.village || '',
        bio: user?.artisanProfile?.bio || '',
        pincode: user?.artisanProfile?.pincode || ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await updateProfile(formData);
            if (user?.role === 'ARTISAN') {
                updateUser({
                    name: formData.name,
                    phone: formData.phone,
                    artisanProfile: {
                        ...user?.artisanProfile,
                        craft_type: formData.craft_type,
                        village: formData.village,
                        bio: formData.bio,
                        pincode: formData.pincode
                    }
                });
            } else {
                updateUser({ name: formData.name, phone: formData.phone });
            }
            toast.success('Profile updated successfully!');
        } catch (error) {
            toast.error('Update failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-green-700 mb-2">My Profile</h1>
            <p className="text-gray-600 mb-8">Manage your account information</p>
            
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Full Name</label><div className="relative"><User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" className="w-full pl-10 pr-4 py-2 border rounded-lg" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Email</label><div className="relative"><Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="email" className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-100" value={user?.email} disabled /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Phone Number</label><div className="relative"><Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="tel" className="w-full pl-10 pr-4 py-2 border rounded-lg" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} /></div></div>
                    
                    {user?.role === 'ARTISAN' && (<><div><label className="block text-gray-700 text-sm font-semibold mb-2">Craft Type</label><div className="relative"><Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" className="w-full pl-10 pr-4 py-2 border rounded-lg" value={formData.craft_type} onChange={(e) => setFormData({...formData, craft_type: e.target.value})} /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Village/City</label><div className="relative"><MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" className="w-full pl-10 pr-4 py-2 border rounded-lg" value={formData.village} onChange={(e) => setFormData({...formData, village: e.target.value})} /></div></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Pincode (India)</label><div className="relative"><MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" /><input type="text" inputMode="numeric" maxLength={6} className="w-full pl-10 pr-4 py-2 border rounded-lg" placeholder="6-digit pincode for route and carbon estimates" value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} /></div><p className="text-xs text-gray-500 mt-1">Used with the buyer&apos;s checkout pincode to estimate delivery distance and CO₂.</p></div>
                    <div><label className="block text-gray-700 text-sm font-semibold mb-2">Bio / About You</label><div className="relative"><FileText className="absolute left-3 top-3 w-5 h-5 text-gray-400" /><textarea rows="4" className="w-full pl-10 pr-4 py-2 border rounded-lg" value={formData.bio} onChange={(e) => setFormData({...formData, bio: e.target.value})} /></div></div></>)}
                    
                    <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2"><Save size={18} /> {loading ? 'Saving...' : 'Save Changes'}</button>
                </form>
            </div>
        </div>
    );
};

export default Profile;