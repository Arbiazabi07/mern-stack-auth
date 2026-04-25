import api from './axios';

export const getCarbonSummary = async () => {
    const response = await api.get('/carbon/summary');
    return response.data;
};

export const estimateCheckoutCarbon = async (payload) => {
    const response = await api.post('/carbon/estimate', payload);
    return response.data;
};