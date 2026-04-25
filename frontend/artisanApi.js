import api from './axios';

export const getArtisans = async (filters = {}, page = 0, size = 12) => {
    const params = new URLSearchParams({ page, size, ...filters });
    const response = await api.get(`/artisans?${params}`);
    return response.data;
};

export const getArtisanProfile = async (id) => {
    const response = await api.get(`/artisans/${id}`);
    return response.data;
};

export const updateArtisanProfile = async (profileData) => {
    const response = await api.put('/artisans/profile', profileData);
    return response.data;
};
