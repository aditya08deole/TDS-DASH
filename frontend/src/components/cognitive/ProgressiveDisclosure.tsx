/**
 * Progressive Disclosure Components
 * 
 * Information layering: Glance → Summary → Detailed → Analytical
 * Operator chooses depth through intentional interaction
 * 
 * Principle: Show the minimum needed to make a decision, reveal more on demand
 */

import React, { useState } from 'react';
import { useCognitiveLoad, ElementPriority } from './cognitiveLoad';
import { ColorGrammar, IconGrammar, TypographyGrammar, SpacingGrammar } from './visualGrammar';

/**
 * Progressive Card Component
 * Displays information in layers based on operator interaction
 */
export interface ProgressiveCardProps<T> {
  data: T;
  priority: ElementPriority;
  
  // Required views
  glanceView: (data: T) => React.ReactNode;      // 1-line summary
  summaryView: (data: T) => React.ReactNode;     // 3-5 line overview
  detailedView: (data: T) => React.ReactNode;    // Full context
  analyticalView?: (data: T) => React.ReactNode; // Deep dive (optional)
  
  // Metadata
  title: string;
  icon?: string;
  onExpand?: () => void;
  onCollapse?: () => void;
}

export function ProgressiveCard<T>({
  data,
  priority,
  glanceView,
  summaryView,
  detailedView,
  analyticalView,
  title,
  icon,
  onExpand,
  onCollapse
}: ProgressiveCardProps<T>) {
  const [expansionLevel, setExpansionLevel] = useState<'glance' | 'summary' | 'detailed' | 'analytical'>('summary');
  const { shouldShowElement, currentDensity } = useCognitiveLoad();
  
  // Hide low-priority elements if cognitive load is high
  if (!shouldShowElement(priority)) {
    return null;
  }
  
  // Force glance view during incidents
  const effectiveLevel = currentDensity === 'glance' ? 'glance' : expansionLevel;
  
  const expand = () => {
    const levels = ['glance', 'summary', 'detailed', 'analytical'] as const;
    const currentIndex = levels.indexOf(effectiveLevel);
    
    if (currentIndex < levels.length - 1) {
      const nextLevel = levels[currentIndex + 1];
      setExpansionLevel(nextLevel);
      onExpand?.();
    }
  };
  
  const collapse = () => {
    const levels = ['glance', 'summary', 'detailed', 'analytical'] as const;
    const currentIndex = levels.indexOf(effectiveLevel);
    
    if (currentIndex > 0) {
      const prevLevel = levels[currentIndex - 1];
      setExpansionLevel(prevLevel);
      onCollapse?.();
    }
  };
  
  const canExpand = effectiveLevel === 'glance' || 
                    effectiveLevel === 'summary' || 
                    (effectiveLevel === 'detailed' && analyticalView);
  const canCollapse = effectiveLevel !== 'glance';
  
  return (
    <div 
      style={{
        background: ColorGrammar.neutral.surface,
        border: `1px solid ${ColorGrammar.neutral.border}`,
        borderRadius: '6px',
        padding: effectiveLevel === 'glance' ? SpacingGrammar.normal.padding : SpacingGrammar.critical.padding,
        marginBottom: SpacingGrammar.normal.margin
      }}
    >
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: effectiveLevel === 'glance' ? '0' : SpacingGrammar.normal.gap
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: SpacingGrammar.normal.gap }}>
          {icon && <span>{icon}</span>}
          <h3 style={{
            fontSize: effectiveLevel === 'glance' ? TypographyGrammar.hierarchy.body.size : TypographyGrammar.hierarchy.secondary.size,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight,
            color: ColorGrammar.neutral.text
          }}>
            {title}
          </h3>
        </div>
        
        {/* Expansion controls (only if not forced to glance) */}
        {currentDensity !== 'glance' && (
          <div style={{ display: 'flex', gap: '4px' }}>
            {canCollapse && (
              <button 
                onClick={collapse}
                aria-label="Show less"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: ColorGrammar.neutral.textSecondary,
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ▲
              </button>
            )}
            {canExpand && (
              <button 
                onClick={expand}
                aria-label="Show more"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: ColorGrammar.neutral.textSecondary,
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ▼
              </button>
            )}
          </div>
        )}
      </div>
      
      {/* Content based on expansion level */}
      <div>
        {effectiveLevel === 'glance' && glanceView(data)}
        {effectiveLevel === 'summary' && summaryView(data)}
        {effectiveLevel === 'detailed' && detailedView(data)}
        {effectiveLevel === 'analytical' && analyticalView && analyticalView(data)}
      </div>
    </div>
  );
}

/**
 * Drill-Down View
 * Start with high-level, allow operator to drill into specifics
 */
export interface DrillDownViewProps<TItem> {
  items: TItem[];
  renderSummary: (items: TItem[]) => React.ReactNode;
  renderItem: (item: TItem, index: number) => React.ReactNode;
  summaryLabel: string;
  itemsLabel: string;
  maxItemsInSummary?: number;
}

export function DrillDownView<TItem>({
  items,
  renderSummary,
  renderItem,
  summaryLabel,
  itemsLabel,
  maxItemsInSummary = 5
}: DrillDownViewProps<TItem>) {
  const [isDrilledDown, setIsDrilledDown] = useState(false);
  const { currentDensity } = useCognitiveLoad();
  
  // Force summary during glance mode
  const showSummary = currentDensity === 'glance' || !isDrilledDown;
  
  return (
    <div>
      {showSummary ? (
        <div>
          {/* Summary view */}
          <div style={{ marginBottom: SpacingGrammar.normal.margin }}>
            {renderSummary(items)}
          </div>
          
          {/* Drill-down button */}
          {items.length > 0 && currentDensity !== 'glance' && (
            <button
              onClick={() => setIsDrilledDown(true)}
              style={{
                background: ColorGrammar.neutral.surface,
                border: `1px solid ${ColorGrammar.neutral.border}`,
                color: ColorGrammar.neutral.text,
                padding: '8px 16px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: TypographyGrammar.hierarchy.body.size
              }}
            >
              View {items.length} {itemsLabel} →
            </button>
          )}
        </div>
      ) : (
        <div>
          {/* Individual items view */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: SpacingGrammar.normal.margin
          }}>
            <h3 style={{
              fontSize: TypographyGrammar.hierarchy.secondary.size,
              fontWeight: TypographyGrammar.hierarchy.secondary.weight,
              color: ColorGrammar.neutral.text
            }}>
              {items.length} {itemsLabel}
            </h3>
            
            <button
              onClick={() => setIsDrilledDown(false)}
              style={{
                background: 'transparent',
                border: `1px solid ${ColorGrammar.neutral.border}`,
                color: ColorGrammar.neutral.textSecondary,
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: TypographyGrammar.hierarchy.caption.size
              }}
            >
              ← Back to summary
            </button>
          </div>
          
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: SpacingGrammar.normal.gap 
          }}>
            {items.map((item, index) => (
              <div key={index}>
                {renderItem(item, index)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Expandable Section
 * Hides non-critical information until operator requests it
 */
export interface ExpandableSectionProps {
  title: string;
  priority: ElementPriority;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  icon?: string;
}

export function ExpandableSection({
  title,
  priority,
  children,
  defaultExpanded = false,
  icon
}: ExpandableSectionProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const { shouldShowElement, currentDensity } = useCognitiveLoad();
  
  // Hide low-priority sections
  if (!shouldShowElement(priority)) {
    return null;
  }
  
  // Force collapse during glance mode
  const effectiveExpanded = currentDensity === 'glance' ? false : isExpanded;
  
  return (
    <div style={{
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      overflow: 'hidden',
      marginBottom: SpacingGrammar.normal.margin
    }}>
      {/* Header (always visible) */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        disabled={currentDensity === 'glance'}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: ColorGrammar.neutral.surface,
          border: 'none',
          padding: SpacingGrammar.normal.padding,
          cursor: currentDensity === 'glance' ? 'not-allowed' : 'pointer',
          textAlign: 'left'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: SpacingGrammar.normal.gap }}>
          {icon && <span>{icon}</span>}
          <span style={{
            fontSize: TypographyGrammar.hierarchy.secondary.size,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight,
            color: ColorGrammar.neutral.text
          }}>
            {title}
          </span>
        </div>
        
        <span style={{ color: ColorGrammar.neutral.textSecondary }}>
          {effectiveExpanded ? '▲' : '▼'}
        </span>
      </button>
      
      {/* Content (expandable) */}
      {effectiveExpanded && (
        <div style={{ padding: SpacingGrammar.normal.padding }}>
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Layered Information Panel
 * Automatically shows appropriate detail level based on cognitive load
 */
export interface LayeredPanelProps {
  glanceContent: React.ReactNode;
  summaryContent: React.ReactNode;
  detailedContent: React.ReactNode;
  analyticalContent?: React.ReactNode;
  allowManualOverride?: boolean;
}

export function LayeredPanel({
  glanceContent,
  summaryContent,
  detailedContent,
  analyticalContent,
  allowManualOverride = true
}: LayeredPanelProps) {
  const { currentDensity, setDensity } = useCognitiveLoad();
  const [manualOverride, setManualOverride] = useState(false);
  
  const content = {
    glance: glanceContent,
    summary: summaryContent,
    detailed: detailedContent,
    analytical: analyticalContent || detailedContent
  };
  
  return (
    <div>
      {/* Manual density controls (if allowed) */}
      {allowManualOverride && !manualOverride && (
        <div style={{ 
          display: 'flex', 
          gap: SpacingGrammar.normal.gap,
          marginBottom: SpacingGrammar.normal.margin,
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={() => setDensity('glance')}
            style={{
              padding: '4px 8px',
              background: currentDensity === 'glance' ? ColorGrammar.neutral.border : 'transparent',
              border: `1px solid ${ColorGrammar.neutral.border}`,
              borderRadius: '4px',
              color: ColorGrammar.neutral.text,
              fontSize: TypographyGrammar.hierarchy.caption.size,
              cursor: 'pointer'
            }}
          >
            Glance
          </button>
          <button
            onClick={() => setDensity('summary')}
            style={{
              padding: '4px 8px',
              background: currentDensity === 'summary' ? ColorGrammar.neutral.border : 'transparent',
              border: `1px solid ${ColorGrammar.neutral.border}`,
              borderRadius: '4px',
              color: ColorGrammar.neutral.text,
              fontSize: TypographyGrammar.hierarchy.caption.size,
              cursor: 'pointer'
            }}
          >
            Summary
          </button>
          <button
            onClick={() => setDensity('detailed')}
            style={{
              padding: '4px 8px',
              background: currentDensity === 'detailed' ? ColorGrammar.neutral.border : 'transparent',
              border: `1px solid ${ColorGrammar.neutral.border}`,
              borderRadius: '4px',
              color: ColorGrammar.neutral.text,
              fontSize: TypographyGrammar.hierarchy.caption.size,
              cursor: 'pointer'
            }}
          >
            Detailed
          </button>
          {analyticalContent && (
            <button
              onClick={() => setDensity('analytical')}
              style={{
                padding: '4px 8px',
                background: currentDensity === 'analytical' ? ColorGrammar.neutral.border : 'transparent',
                border: `1px solid ${ColorGrammar.neutral.border}`,
                borderRadius: '4px',
                color: ColorGrammar.neutral.text,
                fontSize: TypographyGrammar.hierarchy.caption.size,
                cursor: 'pointer'
              }}
            >
              Analytical
            </button>
          )}
        </div>
      )}
      
      {/* Content at current density level */}
      <div>
        {content[currentDensity]}
      </div>
    </div>
  );
}

/**
 * Summary-First List
 * Shows aggregate statistics before individual items
 */
export interface SummaryFirstListProps<TItem> {
  items: TItem[];
  getSummary: (items: TItem[]) => {
    total: number;
    critical: number;
    categories: Record<string, number>;
  };
  renderItem: (item: TItem, index: number) => React.ReactNode;
  title: string;
}

export function SummaryFirstList<TItem>({
  items,
  getSummary,
  renderItem,
  title
}: SummaryFirstListProps<TItem>) {
  const [showItems, setShowItems] = useState(false);
  const summary = getSummary(items);
  const { currentDensity } = useCognitiveLoad();
  
  return (
    <div>
      {/* Summary (always visible) */}
      <div style={{
        background: ColorGrammar.neutral.surface,
        border: `1px solid ${ColorGrammar.neutral.border}`,
        borderRadius: '6px',
        padding: SpacingGrammar.normal.padding,
        marginBottom: SpacingGrammar.normal.margin
      }}>
        <h3 style={{
          fontSize: TypographyGrammar.hierarchy.secondary.size,
          fontWeight: TypographyGrammar.hierarchy.secondary.weight,
          color: ColorGrammar.neutral.text,
          marginBottom: SpacingGrammar.normal.gap
        }}>
          {title}
        </h3>
        
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: SpacingGrammar.normal.gap
        }}>
          <div>
            <div style={{
              fontSize: TypographyGrammar.numeric.size,
              fontWeight: TypographyGrammar.numeric.weight,
              fontFamily: TypographyGrammar.numeric.fontFamily,
              color: ColorGrammar.neutral.text
            }}>
              {summary.total}
            </div>
            <div style={{
              fontSize: TypographyGrammar.hierarchy.caption.size,
              color: ColorGrammar.neutral.textSecondary
            }}>
              Total
            </div>
          </div>
          
          {summary.critical > 0 && (
            <div>
              <div style={{
                fontSize: TypographyGrammar.numeric.size,
                fontWeight: TypographyGrammar.numeric.weight,
                fontFamily: TypographyGrammar.numeric.fontFamily,
                color: ColorGrammar.severity.critical
              }}>
                {summary.critical}
              </div>
              <div style={{
                fontSize: TypographyGrammar.hierarchy.caption.size,
                color: ColorGrammar.neutral.textSecondary
              }}>
                Critical
              </div>
            </div>
          )}
          
          {Object.entries(summary.categories).map(([category, count]) => (
            <div key={category}>
              <div style={{
                fontSize: TypographyGrammar.numeric.size,
                fontWeight: TypographyGrammar.numeric.weight,
                fontFamily: TypographyGrammar.numeric.fontFamily,
                color: ColorGrammar.neutral.text
              }}>
                {count}
              </div>
              <div style={{
                fontSize: TypographyGrammar.hierarchy.caption.size,
                color: ColorGrammar.neutral.textSecondary
              }}>
                {category}
              </div>
            </div>
          ))}
        </div>
        
        {/* Toggle button */}
        {items.length > 0 && currentDensity !== 'glance' && (
          <button
            onClick={() => setShowItems(!showItems)}
            style={{
              marginTop: SpacingGrammar.normal.margin,
              background: 'transparent',
              border: `1px solid ${ColorGrammar.neutral.border}`,
              color: ColorGrammar.neutral.text,
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: TypographyGrammar.hierarchy.body.size
            }}
          >
            {showItems ? '▲ Hide details' : `▼ Show ${items.length} items`}
          </button>
        )}
      </div>
      
      {/* Individual items (expandable) */}
      {showItems && (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: SpacingGrammar.normal.gap 
        }}>
          {items.map((item, index) => (
            <div key={index}>
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
