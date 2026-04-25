import api from './axios';

export const getArtisans = async () => {
    const response = await api.get('/artisans');
    return response.data;
};

export const getArtisanById = async (id) => {
    const response = await api.get(`/artisans/${id}`);
    return response.data;
};

export const getArtisanProfile = getArtisanById;