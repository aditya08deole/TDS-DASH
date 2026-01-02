/**
 * Audit Trail System
 * 
 * Immutable, comprehensive audit logging for all system actions.
 * Every operation is attributed, timestamped, and reviewable.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuditEventType =
  | 'user_login' | 'user_logout' | 'user_action'
  | 'incident_acknowledged' | 'incident_resolved' | 'incident_escalated'
  | 'alert_dismissed' | 'alert_suppressed' | 'alert_unsuppressed'
  | 'config_changed' | 'threshold_modified' | 'device_added' | 'device_removed'
  | 'user_added' | 'user_removed' | 'role_changed' | 'permission_changed'
  | 'system_override' | 'manual_intervention' | 'scheduled_maintenance'
  | 'data_export' | 'report_generated' | 'backup_created'
  | 'system_error' | 'security_event' | 'api_access';

export type AuditSeverity = 'routine' | 'noteworthy' | 'significant' | 'critical';
export type AuditCategory = 'authentication' | 'incident' | 'configuration' | 'data' | 'security' | 'system';

export interface AuditEntry {
  id: string;
  timestamp: Date;
  
  // Event details
  eventType: AuditEventType;
  category: AuditCategory;
  severity: AuditSeverity;
  
  // Attribution
  userId: string;
  username: string;
  userRole: string;
  sessionId: string;
  ipAddress?: string;
  
  // Action details
  action: string;
  targetResource?: string;
  targetId?: string;
  
  // State changes
  previousValue?: unknown;
  newValue?: unknown;
  changeDescription?: string;
  
  // Context
  reason?: string;
  notes?: string;
  relatedIncidentId?: string;
  affectedDevices?: string[];
  
  // System state
  systemState: 'normal' | 'incident' | 'emergency';
  activeIncidentCount: number;
  
  // Compliance
  regulatorySignificance: boolean;
  requiresReview: boolean;
  reviewed: boolean;
  reviewedBy?: string;
  reviewedAt?: Date;
  
  // Integrity
  hash?: string; // For tamper detection
  previousEntryHash?: string;
}

export interface AuditSearchCriteria {
  startDate?: Date;
  endDate?: Date;
  userId?: string;
  eventType?: AuditEventType;
  category?: AuditCategory;
  severity?: AuditSeverity;
  targetResource?: string;
  searchText?: string;
  regulatoryOnly?: boolean;
  requiresReview?: boolean;
  unreviewed?: boolean;
}

export interface AuditReport {
  generatedAt: Date;
  generatedBy: string;
  period: { start: Date; end: Date };
  totalEntries: number;
  entriesByCategory: Record<AuditCategory, number>;
  entriesBySeverity: Record<AuditSeverity, number>;
  criticalEvents: AuditEntry[];
  unreviewedCount: number;
  regulatoryEvents: AuditEntry[];
  userActivity: { userId: string; username: string; actionCount: number }[];
}

interface AuditStore {
  // State
  entries: AuditEntry[];
  pendingReview: AuditEntry[];
  
  // Actions
  logEvent: (
    eventType: AuditEventType,
    action: string,
    details?: Partial<AuditEntry>
  ) => void;
  
  searchAudit: (criteria: AuditSearchCriteria) => AuditEntry[];
  
  markReviewed: (entryId: string, reviewedBy: string, notes?: string) => void;
  
  generateReport: (startDate: Date, endDate: Date, generatedBy: string) => AuditReport;
  
  exportAudit: (format: 'csv' | 'json', criteria?: AuditSearchCriteria) => string;
  
  getRecentActivity: (userId?: string, count?: number) => AuditEntry[];
  
  getIncidentTimeline: (incidentId: string) => AuditEntry[];
  
  getUserActions: (userId: string, startDate: Date, endDate: Date) => AuditEntry[];
  
  verifyIntegrity: () => { valid: boolean; tamperedEntries: string[] };
}

export const useAuditStore = create<AuditStore>()(
  persist(
    (set, get) => ({
      entries: [],
      pendingReview: [],
      
      logEvent: (eventType, action, details = {}) => {
        const now = new Date();
        const state = get();
        
        // Get current user from auth store (would be imported)
        const currentUser = {
          userId: 'system', // TODO: Get from auth
          username: 'System',
          userRole: 'system',
          sessionId: 'session-123'
        };
        
        // Determine category and severity
        const category = categorizeEvent(eventType);
        const severity = determineSeverity(eventType, details);
        
        // Get previous entry hash for chain integrity
        const previousEntry = state.entries[state.entries.length - 1];
        const previousEntryHash = previousEntry?.hash;
        
        const entry: AuditEntry = {
          id: `audit-${now.getTime()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: now,
          eventType,
          category,
          severity,
          action,
          systemState: 'normal', // TODO: Get from incident store
          activeIncidentCount: 0,
          regulatorySignificance: isRegulatorySignificant(eventType),
          requiresReview: severity === 'critical' || severity === 'significant',
          reviewed: false,
          previousEntryHash,
          ...currentUser,
          ...details
        };
        
        // Calculate hash for integrity
        entry.hash = calculateHash(entry);
        
        set(state => ({
          entries: [...state.entries, entry],
          pendingReview: entry.requiresReview 
            ? [...state.pendingReview, entry]
            : state.pendingReview
        }));
      },
      
      searchAudit: (criteria) => {
        const { entries } = get();
        
        return entries.filter(entry => {
          if (criteria.startDate && entry.timestamp < criteria.startDate) return false;
          if (criteria.endDate && entry.timestamp > criteria.endDate) return false;
          if (criteria.userId && entry.userId !== criteria.userId) return false;
          if (criteria.eventType && entry.eventType !== criteria.eventType) return false;
          if (criteria.category && entry.category !== criteria.category) return false;
          if (criteria.severity && entry.severity !== criteria.severity) return false;
          if (criteria.targetResource && entry.targetResource !== criteria.targetResource) return false;
          if (criteria.regulatoryOnly && !entry.regulatorySignificance) return false;
          if (criteria.requiresReview && !entry.requiresReview) return false;
          if (criteria.unreviewed && entry.reviewed) return false;
          
          if (criteria.searchText) {
            const searchLower = criteria.searchText.toLowerCase();
            const searchableText = `${entry.action} ${entry.username} ${entry.targetResource || ''} ${entry.notes || ''}`.toLowerCase();
            if (!searchableText.includes(searchLower)) return false;
          }
          
          return true;
        });
      },
      
      markReviewed: (entryId, reviewedBy, notes) => {
        set(state => ({
          entries: state.entries.map(entry =>
            entry.id === entryId
              ? {
                  ...entry,
                  reviewed: true,
                  reviewedBy,
                  reviewedAt: new Date(),
                  notes: notes || entry.notes
                }
              : entry
          ),
          pendingReview: state.pendingReview.filter(e => e.id !== entryId)
        }));
      },
      
      generateReport: (startDate, endDate, generatedBy) => {
        const entries = get().searchAudit({ startDate, endDate });
        
        const entriesByCategory = entries.reduce((acc, entry) => {
          acc[entry.category] = (acc[entry.category] || 0) + 1;
          return acc;
        }, {} as Record<AuditCategory, number>);
        
        const entriesBySeverity = entries.reduce((acc, entry) => {
          acc[entry.severity] = (acc[entry.severity] || 0) + 1;
          return acc;
        }, {} as Record<AuditSeverity, number>);
        
        const criticalEvents = entries.filter(e => e.severity === 'critical');
        const regulatoryEvents = entries.filter(e => e.regulatorySignificance);
        const unreviewedCount = entries.filter(e => e.requiresReview && !e.reviewed).length;
        
        const userActivity = Object.values(
          entries.reduce((acc, entry) => {
            if (!acc[entry.userId]) {
              acc[entry.userId] = {
                userId: entry.userId,
                username: entry.username,
                actionCount: 0
              };
            }
            acc[entry.userId].actionCount++;
            return acc;
          }, {} as Record<string, { userId: string; username: string; actionCount: number }>)
        );
        
        return {
          generatedAt: new Date(),
          generatedBy,
          period: { start: startDate, end: endDate },
          totalEntries: entries.length,
          entriesByCategory,
          entriesBySeverity,
          criticalEvents,
          unreviewedCount,
          regulatoryEvents,
          userActivity
        };
      },
      
      exportAudit: (format, criteria) => {
        const entries = criteria ? get().searchAudit(criteria) : get().entries;
        
        if (format === 'json') {
          return JSON.stringify(entries, null, 2);
        }
        
        // CSV export
        const headers = [
          'ID', 'Timestamp', 'Event Type', 'Category', 'Severity',
          'User ID', 'Username', 'Role', 'Action', 'Target Resource',
          'Previous Value', 'New Value', 'Notes', 'Regulatory'
        ];
        
        const rows = entries.map(e => [
          e.id,
          e.timestamp.toISOString(),
          e.eventType,
          e.category,
          e.severity,
          e.userId,
          e.username,
          e.userRole,
          e.action,
          e.targetResource || '',
          JSON.stringify(e.previousValue || ''),
          JSON.stringify(e.newValue || ''),
          e.notes || '',
          e.regulatorySignificance ? 'Yes' : 'No'
        ]);
        
        return [headers, ...rows].map(row => row.join(',')).join('\n');
      },
      
      getRecentActivity: (userId, count = 50) => {
        const { entries } = get();
        const filtered = userId 
          ? entries.filter(e => e.userId === userId)
          : entries;
        return filtered.slice(-count).reverse();
      },
      
      getIncidentTimeline: (incidentId) => {
        return get().entries.filter(e => e.relatedIncidentId === incidentId);
      },
      
      getUserActions: (userId, startDate, endDate) => {
        return get().searchAudit({ userId, startDate, endDate });
      },
      
      verifyIntegrity: () => {
        const { entries } = get();
        const tamperedEntries: string[] = [];
        
        for (let i = 1; i < entries.length; i++) {
          const current = entries[i];
          const previous = entries[i - 1];
          
          // Verify hash chain
          if (current.previousEntryHash !== previous.hash) {
            tamperedEntries.push(current.id);
          }
          
          // Verify current hash
          const expectedHash = calculateHash(current);
          if (current.hash !== expectedHash) {
            tamperedEntries.push(current.id);
          }
        }
        
        return {
          valid: tamperedEntries.length === 0,
          tamperedEntries
        };
      }
    }),
    {
      name: 'audit-trail',
      version: 1
    }
  )
);

// Helper functions
function categorizeEvent(eventType: AuditEventType): AuditCategory {
  if (eventType.includes('login') || eventType.includes('logout')) return 'authentication';
  if (eventType.includes('incident') || eventType.includes('alert')) return 'incident';
  if (eventType.includes('config') || eventType.includes('threshold') || eventType.includes('device')) return 'configuration';
  if (eventType.includes('export') || eventType.includes('report') || eventType.includes('backup')) return 'data';
  if (eventType.includes('security') || eventType.includes('permission') || eventType.includes('role')) return 'security';
  return 'system';
}

function determineSeverity(eventType: AuditEventType, details: Partial<AuditEntry>): AuditSeverity {
  if (eventType === 'system_override' || eventType === 'security_event') return 'critical';
  if (eventType.includes('escalated') || eventType === 'manual_intervention') return 'significant';
  if (eventType.includes('changed') || eventType.includes('modified')) return 'noteworthy';
  return 'routine';
}

function isRegulatorySignificant(eventType: AuditEventType): boolean {
  const significantEvents: AuditEventType[] = [
    'incident_acknowledged', 'incident_resolved', 'incident_escalated',
    'system_override', 'manual_intervention', 'config_changed',
    'threshold_modified', 'user_added', 'user_removed', 'role_changed',
    'data_export', 'security_event'
  ];
  return significantEvents.includes(eventType);
}

function calculateHash(entry: AuditEntry): string {
  const data = `${entry.id}|${entry.timestamp.toISOString()}|${entry.eventType}|${entry.userId}|${entry.action}`;
  // Simple hash for demonstration - use crypto in production
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}
