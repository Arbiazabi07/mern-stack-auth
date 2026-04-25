import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Facebook, Twitter, Instagram, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
    return (
        <footer className="bg-green-800 text-white mt-20">
            <div className="container mx-auto px-4 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div>
                        <div className="flex items-center space-x-2 mb-4">
                            <Leaf className="w-8 h-8" />
                            <span className="text-xl font-bold">GreenRoute</span>
                        </div>
                        <p className="text-green-200 text-sm">
                            Empowering artisans and greening the last mile delivery across India.
                        </p>
                        <div className="flex space-x-4 mt-4">
                            <Facebook className="w-5 h-5 hover:text-green-300 cursor-pointer" />
                            <Twitter className="w-5 h-5 hover:text-green-300 cursor-pointer" />
                            <Instagram className="w-5 h-5 hover:text-green-300 cursor-pointer" />
                        </div>
                    </div>
                    
                    <div>
                        <h3 className="font-semibold mb-4">Quick Links</h3>
                        <ul className="space-y-2 text-sm text-green-200">
                            <li><Link to="/marketplace" className="hover:text-white">Marketplace</Link></li>
                            <li><Link to="/artisans" className="hover:text-white">Meet Artisans</Link></li>
                            <li><Link to="/about" className="hover:text-white">About Us</Link></li>
                        </ul>
                    </div>
                    
                    <div>
                        <h3 className="font-semibold mb-4">Support</h3>
                        <ul className="space-y-2 text-sm text-green-200">
                            <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
                            <li><Link to="/shipping" className="hover:text-white">Shipping Info</Link></li>
                            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                        </ul>
                    </div>
                    
                    <div>
                        <h3 className="font-semibold mb-4">Contact Us</h3>
                        <ul className="space-y-2 text-sm text-green-200">
                            <li className="flex items-center space-x-2"><Mail className="w-4 h-4" /><span>support@greenroute.com</span></li>
                            <li className="flex items-center space-x-2"><Phone className="w-4 h-4" /><span>+91 98765 43210</span></li>
                            <li className="flex items-center space-x-2"><MapPin className="w-4 h-4" /><span>Bangalore, India</span></li>
                        </ul>
                    </div>
                </div>
                
                <div className="border-t border-green-700 mt-8 pt-8 text-center text-sm text-green-300">
                    <p>&copy; 2024 GreenRoute. All rights reserved. Empowering sustainable commerce.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;