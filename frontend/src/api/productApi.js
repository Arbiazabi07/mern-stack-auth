import api from './axios';

export const getProducts = async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await api.get(`/products?${params}`);
    return response.data;
};

export const getProductById = async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
};

export const getMyProducts = async () => {
    const response = await api.get('/products/my-products');
    return response.data;
};

export const createProduct = async (productData) => {
    const response = await api.post('/products', productData);
    return response.data;
};

export const updateProduct = async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
};

export const deleteProduct = async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
};

export const uploadProductImage = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/uploads/product-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};