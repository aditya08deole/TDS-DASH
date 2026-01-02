/**
 * Stakeholder View Selector
 * 
 * Allows authorized users to switch between stakeholder views
 * Enforces permission checks and logs view transitions for audit
 */

import React, { useState } from 'react';
import { 
  useStakeholderStore, 
  useCurrentRole, 
  useRoleDefinition,
  useCanSwitchTo,
  StakeholderRole,
  ROLE_DEFINITIONS 
} from '../../utils/stakeholderRoles';

export const StakeholderViewSelector: React.FC = () => {
  const { currentRole, setRole, currentUser } = useStakeholderStore();
  const roleDef = useRoleDefinition();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [showReasonInput, setShowReasonInput] = useState(false);
  const [pendingRole, setPendingRole] = useState<StakeholderRole | null>(null);
  
  const canSwitchToOperator = useCanSwitchTo('operator');
  const canSwitchToAdmin = useCanSwitchTo('administrator');
  const canSwitchToDecisionMaker = useCanSwitchTo('decision_maker');
  const canSwitchToPublic = useCanSwitchTo('public');
  
  // Don't show selector if user can't switch to any other view
  const canSwitchToAny = canSwitchToOperator || canSwitchToAdmin || canSwitchToDecisionMaker || canSwitchToPublic;
  if (!canSwitchToAny || currentRole === 'public') {
    return null;
  }
  
  const handleRoleSelect = (targetRole: StakeholderRole) => {
    if (targetRole === currentRole) {
      setIsOpen(false);
      return;
    }
    
    // For sensitive view switches (to operator or admin), require reason
    if ((targetRole === 'operator' || targetRole === 'administrator') && currentRole !== targetRole) {
      setPendingRole(targetRole);
      setShowReasonInput(true);
      return;
    }
    
    // For less sensitive switches, proceed directly
    setRole(targetRole, 'View switch via selector');
    setIsOpen(false);
  };
  
  const handleReasonSubmit = () => {
    if (!pendingRole) return;
    
    const finalReason = reason.trim() || 'View switch via selector';
    setRole(pendingRole, finalReason);
    
    // Reset state
    setShowReasonInput(false);
    setPendingRole(null);
    setReason('');
    setIsOpen(false);
  };
  
  const handleReasonCancel = () => {
    setShowReasonInput(false);
    setPendingRole(null);
    setReason('');
  };
  
  return (
    <div className="stakeholder-view-selector">
      {/* Current Role Display */}
      <button 
        className="current-role-button"
        onClick={() => setIsOpen(!isOpen)}
        title="Switch view"
      >
        <span className="role-icon">{getRoleIcon(currentRole)}</span>
        <span className="role-label">{getRoleLabel(currentRole)}</span>
        <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
      </button>
      
      {/* Dropdown Menu */}
      {isOpen && (
        <div className="role-selector-dropdown">
          <div className="dropdown-header">
            <h4>Switch View</h4>
            <button className="close-btn" onClick={() => setIsOpen(false)}>×</button>
          </div>
          
          <div className="role-options">
            {/* Administrator View */}
            {canSwitchToAdmin && (
              <RoleOption
                role="administrator"
                currentRole={currentRole}
                onClick={() => handleRoleSelect('administrator')}
              />
            )}
            
            {/* Operator View */}
            {canSwitchToOperator && (
              <RoleOption
                role="operator"
                currentRole={currentRole}
                onClick={() => handleRoleSelect('operator')}
              />
            )}
            
            {/* Decision Maker View */}
            {canSwitchToDecisionMaker && (
              <RoleOption
                role="decision_maker"
                currentRole={currentRole}
                onClick={() => handleRoleSelect('decision_maker')}
              />
            )}
            
            {/* Public View */}
            {canSwitchToPublic && (
              <RoleOption
                role="public"
                currentRole={currentRole}
                onClick={() => handleRoleSelect('public')}
              />
            )}
          </div>
          
          <div className="dropdown-footer">
            <p className="help-text">
              {currentUser ? `Logged in as: ${currentUser.name}` : 'Not logged in'}
            </p>
          </div>
        </div>
      )}
      
      {/* Reason Input Modal */}
      {showReasonInput && pendingRole && (
        <div className="reason-modal-overlay" onClick={handleReasonCancel}>
          <div className="reason-modal" onClick={(e) => e.stopPropagation()}>
            <h3>View Switch Reason</h3>
            <p>
              You are about to switch to <strong>{getRoleLabel(pendingRole)}</strong>.
              Please provide a reason for this action (for audit purposes).
            </p>
            
            <textarea
              className="reason-input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Investigating incident #1234"
              rows={3}
              autoFocus
            />
            
            <div className="modal-actions">
              <button 
                className="cancel-btn"
                onClick={handleReasonCancel}
              >
                Cancel
              </button>
              <button 
                className="confirm-btn"
                onClick={handleReasonSubmit}
                disabled={!reason.trim()}
              >
                Confirm Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Individual Role Option
 */
const RoleOption: React.FC<{
  role: StakeholderRole;
  currentRole: StakeholderRole;
  onClick: () => void;
}> = ({ role, currentRole, onClick }) => {
  const isCurrent = role === currentRole;
  const roleInfo = ROLE_DEFINITIONS[role];
  
  return (
    <button
      className={`role-option ${isCurrent ? 'current' : ''}`}
      onClick={onClick}
      disabled={isCurrent}
    >
      <div className="role-option-header">
        <span className="role-icon">{getRoleIcon(role)}</span>
        <span className="role-name">{getRoleLabel(role)}</span>
        {isCurrent && <span className="current-badge">Current</span>}
      </div>
      
      <p className="role-description">{getRoleDescription(role)}</p>
      
      <div className="role-features">
        <span className="feature">
          📊 {roleInfo.presentation.complexityLevel} complexity
        </span>
        <span className="feature">
          🔄 {roleInfo.presentation.dataRefreshSeconds}s refresh
        </span>
        <span className="feature">
          📈 {roleInfo.presentation.informationDensity} density
        </span>
      </div>
    </button>
  );
};

/**
 * Get role icon
 */
function getRoleIcon(role: StakeholderRole): string {
  const icons: Record<StakeholderRole, string> = {
    operator: '🎛️',
    administrator: '⚙️',
    decision_maker: '📊',
    public: '🌐'
  };
  return icons[role];
}

/**
 * Get role label
 */
function getRoleLabel(role: StakeholderRole): string {
  const labels: Record<StakeholderRole, string> = {
    operator: 'Operator View',
    administrator: 'Administrator View',
    decision_maker: 'Decision Maker View',
    public: 'Public View'
  };
  return labels[role];
}

/**
 * Get role description
 */
function getRoleDescription(role: StakeholderRole): string {
  const descriptions: Record<StakeholderRole, string> = {
    operator: 'Detailed technical view with real-time data and full incident information',
    administrator: 'System configuration, user management, and comprehensive audit logs',
    decision_maker: 'High-level summaries, trends, and key performance indicators',
    public: 'General system status with non-sensitive information'
  };
  return descriptions[role];
}

/**
 * Role Permission Matrix Component
 * Shows what each role can access (useful for admin view)
 */
export const RolePermissionMatrix: React.FC = () => {
  const currentRole = useCurrentRole();
  
  // Only show to administrators
  if (currentRole !== 'administrator') {
    return null;
  }
  
  const capabilities = [
    'viewRawSensorData',
    'viewDetailedIncidents',
    'viewInternalAlerts',
    'viewDeviceIdentifiers',
    'viewOperatorNotes',
    'viewAuditLogs',
    'viewConfidenceScores',
    'acknowledgeIncidents',
    'modifySettings',
    'manageUsers'
  ];
  
  const roles: StakeholderRole[] = ['operator', 'administrator', 'decision_maker', 'public'];
  
  return (
    <div className="role-permission-matrix">
      <h3>Role Permission Matrix</h3>
      
      <table className="permission-table">
        <thead>
          <tr>
            <th>Capability</th>
            {roles.map(role => (
              <th key={role}>{getRoleLabel(role)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {capabilities.map(capability => (
            <tr key={capability}>
              <td className="capability-name">{formatCapabilityName(capability)}</td>
              {roles.map(role => {
                const hasCapability = (ROLE_DEFINITIONS[role].capabilities as any)[capability];
                return (
                  <td key={`${role}-${capability}`} className="permission-cell">
                    {hasCapability ? '✅' : '❌'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/**
 * Format capability name for display
 */
function formatCapabilityName(capability: string): string {
  return capability
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * View Switch Audit Log Component
 * Shows recent view switches for accountability
 */
export const ViewSwitchAuditLog: React.FC<{
  logs: Array<{
    timestamp: number;
    userId: string;
    userName: string;
    fromRole: StakeholderRole;
    toRole: StakeholderRole;
    reason: string;
  }>;
}> = ({ logs }) => {
  const currentRole = useCurrentRole();
  
  // Only show to administrators
  if (currentRole !== 'administrator') {
    return null;
  }
  
  return (
    <div className="view-switch-audit-log">
      <h3>View Switch Audit Log</h3>
      
      <div className="audit-log-list">
        {logs.length === 0 ? (
          <p className="no-logs">No view switches recorded</p>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} className="audit-log-entry">
              <div className="log-header">
                <span className="log-user">{log.userName}</span>
                <span className="log-time">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="log-details">
                <span className="log-switch">
                  {getRoleIcon(log.fromRole)} {getRoleLabel(log.fromRole)}
                  {' → '}
                  {getRoleIcon(log.toRole)} {getRoleLabel(log.toRole)}
                </span>
              </div>
              {log.reason && (
                <div className="log-reason">
                  <strong>Reason:</strong> {log.reason}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StakeholderViewSelector;
