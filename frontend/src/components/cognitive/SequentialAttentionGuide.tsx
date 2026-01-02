/**
 * Sequential Attention Guide Component
 * 
 * Guides reading order with staggered entry
 * Reduces missed information during stress
 */

import React from 'react';
import { useSequentialAttention } from '../../services/motion/useCognitiveMotion';
import '../../styles/cognitiveMotion.css';

interface SequentialAttentionGuideProps {
  children: React.ReactNode;
  /** Trigger sequence automatically on mount */
  autoTrigger?: boolean;
  className?: string;
}

/**
 * Sequential Attention Container
 * 
 * Usage:
 * ```tsx
 * <SequentialAttentionGuide autoTrigger>
 *   <div data-layer-priority="1" data-layer-required>Title</div>
 *   <div data-layer-priority="2" data-layer-required>Status</div>
 *   <div data-layer-priority="3">Details</div>
 *   <div data-layer-priority="4">Actions</div>
 * </SequentialAttentionGuide>
 * ```
 */
export const SequentialAttentionGuide: React.FC<SequentialAttentionGuideProps> = ({
  children,
  autoTrigger = false,
  className = ''
}) => {
  const { containerRef, registerLayer, triggerSequence, isSequencing } = useSequentialAttention();
  const registeredRef = React.useRef(false);

  // Register layers from children
  React.useEffect(() => {
    if (!containerRef.current || registeredRef.current) return;

    const layerElements = containerRef.current.querySelectorAll('[data-layer-priority]');
    layerElements.forEach((element) => {
      const htmlElement = element as HTMLElement;
      const priority = parseInt(htmlElement.getAttribute('data-layer-priority') || '0', 10);
      const isRequired = htmlElement.hasAttribute('data-layer-required');
      const id = htmlElement.getAttribute('data-layer-id') || `layer-${priority}`;

      registerLayer(id, htmlElement, priority, isRequired);
    });

    registeredRef.current = true;

    // Auto-trigger if enabled
    if (autoTrigger) {
      setTimeout(() => triggerSequence(), 100);
    }
  }, [registerLayer, triggerSequence, autoTrigger]);

  return (
    <div
      ref={containerRef}
      className={`sequential-attention-guide ${isSequencing ? 'sequencing' : ''} ${className}`}
      data-cognitive-motion
    >
      {children}
    </div>
  );
};

/**
 * Sequential Layer Component
 * 
 * Individual layer in reading sequence
 */
interface SequentialLayerProps {
  priority: number;
  required?: boolean;
  layerId?: string;
  children: React.ReactNode;
  className?: string;
}

export const SequentialLayer: React.FC<SequentialLayerProps> = ({
  priority,
  required = false,
  layerId,
  children,
  className = ''
}) => {
  return (
    <div
      data-layer-priority={priority}
      data-layer-id={layerId || `layer-${priority}`}
      data-layer-required={required || undefined}
      className={`sequential-layer ${required ? 'required-reading' : ''} ${className}`}
    >
      {children}
      {required && (
        <span className="required-indicator" aria-label="Required information">
          *
        </span>
      )}
    </div>
  );
};

/**
 * Incident Detail View with Sequential Guidance
 * 
 * Pre-configured for incident display
 */
interface IncidentDetailViewProps {
  incident: {
    id: string;
    title: string;
    severity: string;
    location: string;
    timestamp: string;
    description?: string;
    diagnostics?: React.ReactNode;
    recommendedActions?: React.ReactNode;
  };
  autoTrigger?: boolean;
}

export const IncidentDetailView: React.FC<IncidentDetailViewProps> = ({
  incident,
  autoTrigger = true
}) => {
  return (
    <SequentialAttentionGuide autoTrigger={autoTrigger} className="incident-detail-view">
      {/* Layer 1: Primary Identifier - What happened */}
      <SequentialLayer priority={1} required layerId={`${incident.id}-title`}>
        <div className="incident-title">
          <h2>{incident.title}</h2>
          <span className="incident-id">#{incident.id}</span>
        </div>
      </SequentialLayer>

      {/* Layer 2: Severity - How bad */}
      <SequentialLayer priority={2} required layerId={`${incident.id}-severity`}>
        <div className={`incident-severity severity-${incident.severity.toLowerCase()}`}>
          <span className="severity-label">Severity:</span>
          <span className="severity-value">{incident.severity}</span>
        </div>
      </SequentialLayer>

      {/* Layer 3: Spatial Context - Where */}
      <SequentialLayer priority={3} required layerId={`${incident.id}-location`}>
        <div className="incident-location">
          <span className="location-label">Location:</span>
          <span className="location-value">{incident.location}</span>
          <span className="location-timestamp">{incident.timestamp}</span>
        </div>
      </SequentialLayer>

      {/* Layer 4: Description - Why */}
      {incident.description && (
        <SequentialLayer priority={4} layerId={`${incident.id}-description`}>
          <div className="incident-description">
            <p>{incident.description}</p>
          </div>
        </SequentialLayer>
      )}

      {/* Layer 5: Diagnostics - Details */}
      {incident.diagnostics && (
        <SequentialLayer priority={5} layerId={`${incident.id}-diagnostics`}>
          <div className="incident-diagnostics">
            <h3>Diagnostics</h3>
            {incident.diagnostics}
          </div>
        </SequentialLayer>
      )}

      {/* Layer 6: Actions - What to do */}
      {incident.recommendedActions && (
        <SequentialLayer priority={6} layerId={`${incident.id}-actions`}>
          <div className="incident-actions">
            <h3>Recommended Actions</h3>
            {incident.recommendedActions}
          </div>
        </SequentialLayer>
      )}
    </SequentialAttentionGuide>
  );
};

export default SequentialAttentionGuide;
