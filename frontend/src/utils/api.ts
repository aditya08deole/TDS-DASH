import axios, { AxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/useAuthStore';

/**
 * Get authentication headers for API requests
 */
export const getAuthHeaders = (): Record<string, string> => {
  const user = useAuthStore.getState().user;
  
  if (!user) {
    return {};
  }
  
  return {
    'X-User-Name': user.username,
    'X-User-Role': user.role,
  };
};

/**
 * Create axios instance with auth headers
 */
export const createAuthenticatedRequest = () => {
  const headers = getAuthHeaders();
  
  return {
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
};

/**
 * Make authenticated GET request
 */
export const authenticatedGet = async <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const authConfig = createAuthenticatedRequest();
  const response = await axios.get<T>(url, { ...authConfig, ...config });
  return response.data;
};

/**
 * Make authenticated POST request
 */
export const authenticatedPost = async <T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> => {
  const authConfig = createAuthenticatedRequest();
  const response = await axios.post<T>(url, data, { ...authConfig, ...config });
  return response.data;
};

/**
 * Make authenticated PUT request
 */
export const authenticatedPut = async <T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> => {
  const authConfig = createAuthenticatedRequest();
  const response = await axios.put<T>(url, data, { ...authConfig, ...config });
  return response.data;
};

/**
 * Make authenticated DELETE request
 */
export const authenticatedDelete = async <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const authConfig = createAuthenticatedRequest();
  const response = await axios.delete<T>(url, { ...authConfig, ...config });
  return response.data;
};
