/**
 * API Client for making HTTP requests to the backend
 * Uses axios with JWT authentication and automatic token refresh
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

export interface ApiResponse {
  code: number;
  success: boolean;
  message: string;
  type: string;
  data?: any;
}

// Token refresh state
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

// Get access token from global auth context (stored in memory)
const getAccessToken = (): string | null => {
  if (typeof window !== 'undefined' && (window as any).__getAccessToken__) {
    return (window as any).__getAccessToken__();
  }
  return null;
};

// Trigger token refresh
const refreshToken = (): Promise<string> => {
  if (typeof window !== 'undefined' && (window as any).__refreshToken__) {
    return (window as any).__refreshToken__();
  }
  return Promise.reject(new Error('Token refresh not available'));
};

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  withCredentials: true, // Allow cookies for refresh token
});

// Request interceptor - inject JWT token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();

    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle 401 and refresh token
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError & { config?: InternalAxiosRequestConfig & { _retry?: boolean } }) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;

      isRefreshing = true;

      try {
        // Try to refresh the token
        await refreshToken();

        // Get new token
        const newToken = getAccessToken();

        // Process queued requests
        processQueue(null, newToken);

        // Retry original request with new token
        if (originalRequest.headers && newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh failed, reject all queued requests
        processQueue(refreshError as Error, null);

        // Redirect to login or handle auth failure
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// HTTP Manager class for API calls
export class HttpManager {
  private static client = apiClient;

  // Generic request method
  private static async request<T>(
    endpoint: string,
    method: string,
    params?: T
  ): Promise<ApiResponse> {
    const response = await this.client({
      url: endpoint,
      method,
      data: params && ['POST', 'PUT', 'PATCH'].includes(method) ? params : undefined,
      params: params && method === 'GET' ? params : undefined,
    });

    return response.data as ApiResponse;
  }

  // Auth APIs
  static async login(params: {
    username: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<ApiResponse> {
    return this.request('/api/auth/login', 'POST', params);
  }

  static async register(params: {
    username: string;
    email: string;
    password: string;
    company?: string;
  }): Promise<ApiResponse> {
    return this.request('/api/auth/register', 'POST', params);
  }

  static async logout(): Promise<ApiResponse> {
    return this.request('/api/auth/logout', 'POST');
  }

  static async refreshToken(): Promise<ApiResponse> {
    return this.request('/api/auth/refresh', 'POST');
  }

  static async getCurrentUser(): Promise<ApiResponse> {
    return this.request('/api/auth/me', 'GET');
  }

  // Employee APIs
  static async getAllEmployee(): Promise<ApiResponse> {
    return this.request('/api/employees', 'GET');
  }

  static async searchContact(query: string): Promise<ApiResponse> {
    return this.request(`/api/employees/search`, 'GET', { q: query });
  }

  static async addEmployee(params: {
    id: number;
    name: string;
    mail: string;
    code: number;
    duty: string;
  }): Promise<ApiResponse> {
    return this.request('/api/employees', 'POST', params);
  }

  static async deleteEmployee(id: number): Promise<ApiResponse> {
    return this.request(`/api/employees/${id}`, 'DELETE');
  }

  // Contact APIs
  static async getAllContact(): Promise<ApiResponse> {
    return this.request('/api/contacts', 'GET');
  }

  static async addContact(params: {
    contact_id: number;
    name: string;
    mail: string;
    phone_number: string;
    duties: number;
  }): Promise<ApiResponse> {
    return this.request('/api/contacts', 'POST', params);
  }

  static async deleteContact(id: number): Promise<ApiResponse> {
    return this.request(`/api/contacts/${id}`, 'DELETE');
  }

  static async generateContactPdf(): Promise<ArrayBuffer> {
    const response = await this.client.get('/api/contacts/pdf', {
      responseType: 'arraybuffer',
    });
    return response.data as ArrayBuffer;
  }

  // Salary APIs
  static async addSalary(params: {
    employeeId: number;
    year: number;
    month: number;
    paymentDate: string | null;
    baseSalary: number;
    overtimeAllowance: number;
    commutingAllowance: number;
    healthInsurance: number;
    pension: number;
    employmentInsurance: number;
    incomeTax: number;
    residentTax: number;
  }): Promise<ApiResponse> {
    return this.request('/api/salary', 'POST', params);
  }

  static async searchSalaryByYearAndMonth(
    year: number,
    month: number
  ): Promise<ApiResponse> {
    return this.request(`/api/salary/search`, 'GET', { year, month });
  }
}

export default apiClient;
