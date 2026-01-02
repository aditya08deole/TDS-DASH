/**
 * Graceful Degradation System
 * 
 * Handles dependency failures professionally, explains what is unavailable,
 * and maintains core functionality during outages.
 */

export interface ServiceStatus {
  service: string;
  status: 'operational' | 'degraded' | 'offline';
  lastCheck: Date;
  message: string;
  affectedFeatures: string[];
  workaround?: string;
  estimatedRestoration?: Date;
}

export interface DegradationMode {
  mode: 'full' | 'degraded-read' | 'degraded-write' | 'critical-only' | 'offline';
  reason: string;
  explanation: string;
  availableFeatures: string[];
  unavailableFeatures: string[];
  operatorGuidance: string;
  technicalGuidance?: string;
}

/**
 * Check service health and determine degradation mode
 */
export class DegradationManager {
  private serviceStatuses: Map<string, ServiceStatus> = new Map();
  
  /**
   * Register service health check
   */
  checkService(
    service: string,
    healthCheck: () => Promise<boolean>
  ): Promise<ServiceStatus> {
    return healthCheck()
      .then(healthy => {
        const status: ServiceStatus = {
          service,
          status: healthy ? 'operational' : 'offline',
          lastCheck: new Date(),
          message: healthy ? 'Service operational' : 'Service unavailable',
          affectedFeatures: healthy ? [] : this.getAffectedFeatures(service)
        };
        
        this.serviceStatuses.set(service, status);
        return status;
      })
      .catch(error => {
        const status: ServiceStatus = {
          service,
          status: 'offline',
          lastCheck: new Date(),
          message: `Service check failed: ${error.message}`,
          affectedFeatures: this.getAffectedFeatures(service)
        };
        
        this.serviceStatuses.set(service, status);
        return status;
      });
  }
  
  /**
   * Determine current degradation mode based on service statuses
   */
  getDegradationMode(): DegradationMode {
    const authOffline = this.serviceStatuses.get('authentication')?.status === 'offline';
    const dataOffline = this.serviceStatuses.get('data-source')?.status === 'offline';
    const backendOffline = this.serviceStatuses.get('backend-api')?.status === 'offline';
    const mapOffline = this.serviceStatuses.get('map-service')?.status === 'offline';
    
    // Critical: No authentication
    if (authOffline && !this.hasCachedCredentials()) {
      return {
        mode: 'offline',
        reason: 'Authentication service unavailable',
        explanation: 'Cannot verify operator identity. System access restricted for security.',
        availableFeatures: ['View cached status summary'],
        unavailableFeatures: ['All monitoring functions', 'Incident acknowledgment', 'Configuration changes'],
        operatorGuidance: 'Contact system administrator. Authentication must be restored before normal operations.',
        technicalGuidance: 'Check auth service health, verify network connectivity, review auth service logs.'
      };
    }
    
    // Degraded: Auth working but with cached credentials
    if (authOffline && this.hasCachedCredentials()) {
      return {
        mode: 'degraded-write',
        reason: 'Authentication service degraded (using cached credentials)',
        explanation: 'System operating with local authentication. Some security features limited.',
        availableFeatures: ['View all data', 'Acknowledge incidents', 'Monitor devices'],
        unavailableFeatures: ['User management', 'Role changes', 'Password changes'],
        operatorGuidance: 'Normal monitoring available. User management functions temporarily unavailable.',
        technicalGuidance: 'Auth service offline. Cached credentials valid for 4 hours. Restore auth service soon.'
      };
    }
    
    // Degraded: Data source offline
    if (dataOffline) {
      return {
        mode: 'degraded-read',
        reason: 'Data source unavailable',
        explanation: 'Live sensor data not available. Displaying last known good values with timestamps.',
        availableFeatures: ['View historical data', 'View last known values', 'Review incidents', 'Access audit logs'],
        unavailableFeatures: ['Live monitoring', 'New incident detection', 'Real-time alerts'],
        operatorGuidance: 'Monitor for data restoration. Last known values shown with age indicators. Do not trust stale values.',
        technicalGuidance: 'Check ThingSpeak API health, verify API keys, check network connectivity to data source.'
      };
    }
    
    // Degraded: Backend API offline
    if (backendOffline) {
      return {
        mode: 'degraded-read',
        reason: 'Backend API unavailable',
        explanation: 'Analysis services offline. Displaying cached data only.',
        availableFeatures: ['View cached dashboard', 'View recent incidents', 'Access local data'],
        unavailableFeatures: ['Incident analysis', 'Alert generation', 'Data export', 'Reports'],
        operatorGuidance: 'Frontend still operational with cached data. New analysis unavailable until backend restored.',
        technicalGuidance: 'Check backend service health, verify API endpoints, review backend logs.'
      };
    }
    
    // Minor degradation: Map service offline
    if (mapOffline) {
      return {
        mode: 'degraded-read',
        reason: 'Map visualization unavailable',
        explanation: 'Map tiles cannot load. Geographic view disabled.',
        availableFeatures: ['All monitoring features', 'List views', 'Charts', 'Alerts'],
        unavailableFeatures: ['Map dashboard', 'Geographic visualization'],
        operatorGuidance: 'Use list view or location dashboard instead of map. All other features normal.',
        workaround: 'Switch to Location Dashboard for device status by location.'
      };
    }
    
    // Full operational
    return {
      mode: 'full',
      reason: 'All services operational',
      explanation: 'System operating normally.',
      availableFeatures: ['All features'],
      unavailableFeatures: [],
      operatorGuidance: 'System fully operational.'
    };
  }
  
  /**
   * Generate professional error message
   */
  generateErrorMessage(
    error: Error,
    context: string
  ): { title: string; message: string; actions: string[] } {
    // Network errors
    if (error.message.includes('Failed to fetch') || error.message.includes('Network')) {
      return {
        title: 'Network Connection Issue',
        message: `Unable to ${context} due to network connectivity issue. This is not a system failure.`,
        actions: [
          'Verify your network connection',
          'Check if other network services are accessible',
          'Contact IT support if issue persists',
          'System will automatically retry when connection restored'
        ]
      };
    }
    
    // Authentication errors
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      return {
        title: 'Authentication Required',
        message: 'Your session has expired or credentials are invalid. Please re-authenticate.',
        actions: [
          'Click "Re-authenticate" to log in again',
          'Ensure your credentials are current',
          'Contact administrator if unable to authenticate'
        ]
      };
    }
    
    // Permission errors
    if (error.message.includes('403') || error.message.includes('Forbidden')) {
      return {
        title: 'Insufficient Permissions',
        message: `Your user role does not permit ${context}. This operation requires elevated privileges.`,
        actions: [
          'Contact your supervisor or administrator',
          'Request appropriate role assignment if needed',
          'Review system permissions documentation'
        ]
      };
    }
    
    // Server errors
    if (error.message.includes('500') || error.message.includes('503')) {
      return {
        title: 'Backend Service Unavailable',
        message: `Unable to ${context} because backend service is temporarily unavailable. This is not your fault.`,
        actions: [
          'Wait a few minutes and try again',
          'Check system status dashboard',
          'Contact technical support if issue persists',
          'System will automatically recover when service restored'
        ]
      };
    }
    
    // Data errors
    if (error.message.includes('Data') || error.message.includes('Parse')) {
      return {
        title: 'Data Processing Issue',
        message: `Unable to ${context} due to unexpected data format. This may indicate a data source issue.`,
        actions: [
          'Verify data source is operational',
          'Check recent configuration changes',
          'Review data quality indicators',
          'Contact technical support with error details'
        ]
      };
    }
    
    // Generic fallback
    return {
      title: 'Operation Failed',
      message: `Unable to ${context}. Technical details: ${error.message}`,
      actions: [
        'Note the error details below',
        'Try again in a few moments',
        'Contact technical support if issue persists',
        'Include error details when reporting issue'
      ]
    };
  }
  
  /**
   * Get affected features for a service
   */
  private getAffectedFeatures(service: string): string[] {
    const featureMap: Record<string, string[]> = {
      'authentication': ['Login', 'User management', 'Permission changes'],
      'data-source': ['Live monitoring', 'Real-time alerts', 'Current sensor readings'],
      'backend-api': ['Incident analysis', 'Alert generation', 'Data export', 'Reports'],
      'map-service': ['Map dashboard', 'Geographic visualization'],
      'notification-service': ['Email alerts', 'Telegram notifications']
    };
    
    return featureMap[service] || ['Unknown features'];
  }
  
  /**
   * Check if cached credentials are available
   */
  private hasCachedCredentials(): boolean {
    // Check localStorage for cached auth token
    const token = localStorage.getItem('auth_token');
    const tokenExpiry = localStorage.getItem('auth_token_expiry');
    
    if (!token || !tokenExpiry) return false;
    
    const expiry = new Date(tokenExpiry);
    return expiry > new Date();
  }
}

export const degradationManager = new DegradationManager();
