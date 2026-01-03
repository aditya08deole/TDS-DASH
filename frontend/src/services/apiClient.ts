// API Client for Serverless Backend
// Handles authenticated requests with Firebase tokens

import { auth } from '../lib/firebase';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export class ApiClient {
  private async getAuthHeaders(): Promise<HeadersInit> {
    const user = auth.currentUser;
    
    if (!user) {
      return {
        'Content-Type': 'application/json'
      };
    }
    
    const token = await user.getIdToken();
    
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async get<T>(endpoint: string): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'GET',
      headers
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    
    return response.json();
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: data ? JSON.stringify(data) : undefined
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    
    return response.json();
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'PUT',
      headers,
      body: data ? JSON.stringify(data) : undefined
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    
    return response.json();
  }

  async delete<T>(endpoint: string): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      headers
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }
    
    return response.json();
  }
}

export const apiClient = new ApiClient();

// Specific API endpoints
export const sensorApi = {
  getLatest: () => apiClient.get('/sensor-data?range=latest'),
  getHistorical: (hours: number = 24) => 
    apiClient.get(`/sensor-data?range=historical&hours=${hours}`),
};

export const alertApi = {
  checkAlerts: () => apiClient.get('/check-alerts'),
  getConfig: () => apiClient.get('/alert-config'),
  updateConfig: (config: any) => apiClient.post('/alert-config', config),
  getHistory: (limit: number = 50) => apiClient.get(`/alert-history?limit=${limit}`),
};

export const recipientApi = {
  list: () => apiClient.get('/recipients'),
  add: (data: { telegram_chat_id: string; name: string; role?: string }) =>
    apiClient.post('/recipients', data),
  deactivate: (recipientId: string) =>
    apiClient.delete(`/recipients?recipient_id=${recipientId}`),
};

export const userApi = {
  getMe: () => apiClient.get('/users'),
  updateRole: (uid: string, role: string) =>
    apiClient.put('/users', { uid, role }),
};
