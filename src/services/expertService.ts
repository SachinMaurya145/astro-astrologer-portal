import apiClient from './apiClient';

export const expertService = {
  getProfile: async (id: string) => {
    const response = await apiClient.get(`/astrologers/${id}`);
    return response.data;
  },

  updateStatus: async (id: string, status: string) => {
    const response = await apiClient.put(`/astrologers/${id}`, { status });
    return response.data;
  },

  updateProfile: async (id: string, data: any) => {
    const response = await apiClient.put(`/astrologers/${id}`, data);
    return response.data;
  },

  getSessions: async (id: string) => {
    const response = await apiClient.get(`/consultations/expert/${id}`);
    return response.data;
  },

  getChatHistory: async (sessionId: string) => {
    const response = await apiClient.get(`/consultations/${sessionId}/messages`);
    return response.data;
  },

  getSessionById: async (sessionId: string) => {
    const response = await apiClient.get(`/consultations/${sessionId}`);
    return response.data;
  },

  endConsultation: async (sessionId: string) => {
    const response = await apiClient.post(`/consultations/${sessionId}/end`);
    return response.data;
  },

  acceptConsultation: async (sessionId: string) => {
    const response = await apiClient.post(`/consultations/${sessionId}/accept`);
    return response.data;
  },

  rejectConsultation: async (sessionId: string) => {
    const response = await apiClient.post(`/consultations/${sessionId}/reject`);
    return response.data;
  },
  
  resetAll: async () => {
    const response = await apiClient.post('/consultations/admin/reset-all');
    return response.data;
  }
};
