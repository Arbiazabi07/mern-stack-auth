import api from './axios';

export const calculateCarbon = async (data) => {
    const response = await api.post('/carbon/calculate', data);
    return response.data;
};

export const getCarbonSummary = async () => {
    const response = await api.get('/carbon/summary');
    return response.data;
};
