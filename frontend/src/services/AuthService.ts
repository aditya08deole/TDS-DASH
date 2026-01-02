/**
 * Authentication Service - JWT-based secure authentication
 * Handles login, logout, session management, and token refresh
 */

const API_BASE_URL = '/api/v1/auth';

export interface User {
  username: string;
  role: 'admin' | 'viewer';
  fullName: string;
  email: string;
  permissions: string[];
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface SessionInfo {
  valid: boolean;
  user?: User;
  expires_at?: string;
}

class AuthService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiryTimeout: ReturnType<typeof setTimeout> | null = null;
  private sessionCheckInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Load tokens from localStorage on initialization
    this.accessToken = localStorage.getItem('access_token');
    this.refreshToken = localStorage.getItem('refresh_token');
    
    // Start session monitoring if tokens exist
    if (this.accessToken && this.refreshToken) {
      this.startSessionMonitoring();
    }
  }

  /**
   * Authenticate user and establish session
   */
  async login(credentials: LoginCredentials): Promise<User> {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Authentication failed');
      }

      const data: AuthResponse = await response.json();

      // Store tokens securely
      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token;
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('token_expires_in', data.expires_in.toString());

      // Start session monitoring
      this.startSessionMonitoring();

      return data.user;
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  }

  /**
   * Terminate session and clear tokens
   */
  async logout(): Promise<void> {
    try {
      if (this.refreshToken) {
        // Notify backend to invalidate session
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh_token: this.refreshToken }),
        });
      }
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      // Always clear local session
      this.clearSession();
    }
  }

  /**
   * Clear all session data
   */
  private clearSession(): void {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    localStorage.removeItem('token_expires_in');
    
    if (this.tokenExpiryTimeout) {
      clearTimeout(this.tokenExpiryTimeout);
      this.tokenExpiryTimeout = null;
    }
    
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
      this.sessionCheckInterval = null;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) {
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: this.refreshToken }),
      });

      if (!response.ok) {
        throw new Error('Token refresh failed');
      }

      const data = await response.json();
      
      this.accessToken = data.access_token;
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('token_expires_in', data.expires_in.toString());

      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.clearSession();
      return false;
    }
  }

  /**
   * Validate current session with backend
   */
  async validateSession(): Promise<SessionInfo> {
    if (!this.accessToken) {
      return { valid: false };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/session`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        return { valid: false };
      }

      const data: SessionInfo = await response.json();
      
      if (data.valid && data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      return data;
    } catch (error) {
      return { valid: false };
    }
  }

  /**
   * Start automatic session monitoring
   * Refreshes tokens before expiry and validates session periodically
   */
  private startSessionMonitoring(): void {
    // Check session validity every 5 minutes
    this.sessionCheckInterval = setInterval(async () => {
      const session = await this.validateSession();
      
      if (!session.valid) {
        console.warn('Session invalid, logging out');
        this.clearSession();
        window.location.href = '/login';
      }
    }, 5 * 60 * 1000);

    // Schedule token refresh before expiry (7 hours, giving 1 hour buffer)
    const refreshTime = 7 * 60 * 60 * 1000; // 7 hours
    this.tokenExpiryTimeout = setTimeout(async () => {
      const refreshed = await this.refreshAccessToken();
      
      if (!refreshed) {
        console.warn('Token refresh failed, logging out');
        window.location.href = '/login';
      } else {
        // Restart monitoring with new token
        this.startSessionMonitoring();
      }
    }, refreshTime);
  }

  /**
   * Get current access token
   */
  getAccessToken(): string | null {
    return this.accessToken || localStorage.getItem('access_token');
  }

  /**
   * Get current user from stored session
   */
  getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Check if current user has admin role
   */
  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  }

  /**
   * Check if user has specific permission
   */
  hasPermission(permission: string): boolean {
    const user = this.getCurrentUser();
    return user?.permissions.includes(permission) || false;
  }
}

// Export singleton instance
export const authService = new AuthService();
