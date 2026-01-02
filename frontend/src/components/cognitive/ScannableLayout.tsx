/**
 * Scanning-Optimized Layout System
 * 
 * Typography, spacing, and layout patterns designed for rapid comprehension
 * under fatigue and time pressure.
 * 
 * Principles:
 * - Strong visual hierarchy (operator scans top-to-bottom, left-to-right)
 * - Generous spacing around critical information
 * - Large, legible text for incident states
 * - Minimal font variation to reduce cognitive switching
 */

import React, { CSSProperties } from 'react';
import { TypographyGrammar, SpacingGrammar, ColorGrammar } from '../utils/visualGrammar';
import { useCognitiveLoad } from '../utils/cognitiveLoad';

/**
 * Scannable Heading
 * Clear visual hierarchy for rapid identification
 */
export interface ScannableHeadingProps {
  level: 1 | 2 | 3 | 4;
  children: React.ReactNode;
  priority?: 'critical' | 'high' | 'normal' | 'low';
  icon?: string;
  subtitle?: string;
}

export function ScannableHeading({
  level,
  children,
  priority = 'normal',
  icon,
  subtitle
}: ScannableHeadingProps) {
  const { isIncidentActive } = useCognitiveLoad();
  
  // During incidents, increase all heading sizes by 10%
  const sizeMultiplier = isIncidentActive ? 1.1 : 1.0;
  
  const styles: Record<number, CSSProperties> = {
    1: {
      fontSize: `calc(${TypographyGrammar.hierarchy.critical.size} * ${sizeMultiplier})`,
      fontWeight: TypographyGrammar.hierarchy.critical.weight,
      lineHeight: TypographyGrammar.hierarchy.critical.lineHeight,
      letterSpacing: TypographyGrammar.hierarchy.critical.letterSpacing,
      marginBottom: SpacingGrammar.critical.margin,
      color: priority === 'critical' ? ColorGrammar.severity.critical : ColorGrammar.neutral.text
    },
    2: {
      fontSize: `calc(${TypographyGrammar.hierarchy.primary.size} * ${sizeMultiplier})`,
      fontWeight: TypographyGrammar.hierarchy.primary.weight,
      lineHeight: TypographyGrammar.hierarchy.primary.lineHeight,
      letterSpacing: TypographyGrammar.hierarchy.primary.letterSpacing,
      marginBottom: SpacingGrammar.normal.margin,
      color: priority === 'critical' ? ColorGrammar.severity.critical : ColorGrammar.neutral.text
    },
    3: {
      fontSize: `calc(${TypographyGrammar.hierarchy.secondary.size} * ${sizeMultiplier})`,
      fontWeight: TypographyGrammar.hierarchy.secondary.weight,
      lineHeight: TypographyGrammar.hierarchy.secondary.lineHeight,
      letterSpacing: TypographyGrammar.hierarchy.secondary.letterSpacing,
      marginBottom: SpacingGrammar.normal.gap,
      color: ColorGrammar.neutral.text
    },
    4: {
      fontSize: `calc(${TypographyGrammar.hierarchy.body.size} * ${sizeMultiplier})`,
      fontWeight: TypographyGrammar.hierarchy.secondary.weight,
      lineHeight: TypographyGrammar.hierarchy.body.lineHeight,
      marginBottom: SpacingGrammar.normal.gap,
      color: ColorGrammar.neutral.text
    }
  };
  
  const Tag = `h${level}` as keyof JSX.IntrinsicElements;
  
  return (
    <div>
      <Tag style={{ ...styles[level], margin: 0, display: 'flex', alignItems: 'center', gap: SpacingGrammar.normal.gap }}>
        {icon && <span style={{ fontSize: `calc(${styles[level].fontSize} * 1.2)` }}>{icon}</span>}
        {children}
      </Tag>
      {subtitle && (
        <div style={{
          fontSize: TypographyGrammar.hierarchy.body.size,
          color: ColorGrammar.neutral.textSecondary,
          marginTop: '4px',
          fontWeight: TypographyGrammar.hierarchy.body.weight
        }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}

/**
 * Data Label-Value Pair
 * Optimized for scanning key information
 */
export interface DataLabelProps {
  label: string;
  value: React.ReactNode;
  priority?: 'critical' | 'high' | 'normal';
  unit?: string;
  layout?: 'horizontal' | 'vertical';
  helpText?: string;
}

export function DataLabel({
  label,
  value,
  priority = 'normal',
  unit,
  layout = 'vertical',
  helpText
}: DataLabelProps) {
  const { isIncidentActive } = useCognitiveLoad();
  
  const valueSize = priority === 'critical' 
    ? TypographyGrammar.hierarchy.critical.size
    : priority === 'high'
    ? TypographyGrammar.hierarchy.primary.size
    : TypographyGrammar.numeric.size;
  
  const labelSize = priority === 'critical'
    ? TypographyGrammar.hierarchy.secondary.size
    : TypographyGrammar.hierarchy.caption.size;
  
  const containerStyle: CSSProperties = layout === 'vertical'
    ? { display: 'flex', flexDirection: 'column', gap: '4px' }
    : { display: 'flex', alignItems: 'baseline', gap: SpacingGrammar.normal.gap };
  
  return (
    <div style={containerStyle}>
      <div style={{
        fontSize: labelSize,
        color: ColorGrammar.neutral.textSecondary,
        fontWeight: TypographyGrammar.hierarchy.body.weight,
        textTransform: 'uppercase',
        letterSpacing: '0.05em'
      }}>
        {label}
        {helpText && (
          <span 
            title={helpText}
            style={{
              marginLeft: '4px',
              cursor: 'help',
              opacity: 0.6
            }}
          >
            ⓘ
          </span>
        )}
      </div>
      
      <div style={{
        fontSize: valueSize,
        fontWeight: TypographyGrammar.numeric.weight,
        fontFamily: typeof value === 'number' ? TypographyGrammar.numeric.fontFamily : 'inherit',
        letterSpacing: typeof value === 'number' ? TypographyGrammar.numeric.letterSpacing : 'normal',
        color: priority === 'critical' ? ColorGrammar.severity.critical : ColorGrammar.neutral.text,
        display: 'flex',
        alignItems: 'baseline',
        gap: '0.25em'
      }}>
        <span>{value}</span>
        {unit && (
          <span style={{
            fontSize: `calc(${valueSize} * 0.7)`,
            color: ColorGrammar.neutral.textSecondary,
            fontWeight: TypographyGrammar.hierarchy.body.weight
          }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Scannable List
 * Bullet points optimized for rapid comprehension
 */
export interface ScannableListProps {
  items: Array<{
    text: string;
    priority?: 'critical' | 'high' | 'normal';
    icon?: string;
  }>;
  ordered?: boolean;
  compact?: boolean;
}

export function ScannableList({ items, ordered = false, compact = false }: ScannableListProps) {
  const spacing = compact ? SpacingGrammar.normal.gap : SpacingGrammar.normal.margin;
  const ListTag = ordered ? 'ol' : 'ul';
  
  return (
    <ListTag style={{
      margin: 0,
      paddingLeft: '1.5rem',
      listStyle: ordered ? 'decimal' : 'disc'
    }}>
      {items.map((item, index) => {
        const color = item.priority === 'critical' 
          ? ColorGrammar.severity.critical
          : item.priority === 'high'
          ? ColorGrammar.severity.high
          : ColorGrammar.neutral.text;
        
        return (
          <li 
            key={index}
            style={{
              fontSize: TypographyGrammar.hierarchy.body.size,
              lineHeight: TypographyGrammar.hierarchy.body.lineHeight,
              color: color,
              marginBottom: spacing,
              fontWeight: item.priority === 'critical' ? TypographyGrammar.hierarchy.secondary.weight : TypographyGrammar.hierarchy.body.weight
            }}
          >
            {item.icon && <span style={{ marginRight: SpacingGrammar.normal.gap }}>{item.icon}</span>}
            {item.text}
          </li>
        );
      })}
    </ListTag>
  );
}

/**
 * Key-Value Grid
 * Scannable grid layout for multiple data points
 */
export interface KeyValueGridProps {
  data: Array<{
    label: string;
    value: React.ReactNode;
    unit?: string;
    priority?: 'critical' | 'high' | 'normal';
  }>;
  columns?: 2 | 3 | 4;
}

export function KeyValueGrid({ data, columns = 3 }: KeyValueGridProps) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: SpacingGrammar.critical.gap,
      marginBottom: SpacingGrammar.normal.margin
    }}>
      {data.map((item, index) => (
        <DataLabel
          key={index}
          label={item.label}
          value={item.value}
          unit={item.unit}
          priority={item.priority}
          layout="vertical"
        />
      ))}
    </div>
  );
}

/**
 * Status Bar
 * Horizontal bar showing critical status information
 */
export interface StatusBarProps {
  items: Array<{
    label: string;
    value: React.ReactNode;
    status?: 'normal' | 'warning' | 'critical';
    icon?: string;
  }>;
}

export function StatusBar({ items }: StatusBarProps) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: SpacingGrammar.normal.padding,
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      marginBottom: SpacingGrammar.normal.margin
    }}>
      {items.map((item, index) => {
        const color = item.status === 'critical'
          ? ColorGrammar.severity.critical
          : item.status === 'warning'
          ? ColorGrammar.severity.medium
          : ColorGrammar.neutral.text;
        
        return (
          <div 
            key={index}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: SpacingGrammar.normal.gap
            }}
          >
            {item.icon && <span style={{ fontSize: '1.5rem' }}>{item.icon}</span>}
            <div>
              <div style={{
                fontSize: TypographyGrammar.hierarchy.caption.size,
                color: ColorGrammar.neutral.textSecondary,
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>
                {item.label}
              </div>
              <div style={{
                fontSize: TypographyGrammar.hierarchy.secondary.size,
                fontWeight: TypographyGrammar.hierarchy.secondary.weight,
                color: color
              }}>
                {item.value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Emphasized Block
 * Draws attention to critical information
 */
export interface EmphasizedBlockProps {
  children: React.ReactNode;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  icon?: string;
  title?: string;
}

export function EmphasizedBlock({ children, severity, icon, title }: EmphasizedBlockProps) {
  const colors = {
    info: ColorGrammar.severity.low,
    warning: ColorGrammar.severity.medium,
    critical: ColorGrammar.severity.critical,
    emergency: ColorGrammar.severity.emergency
  };
  
  const color = colors[severity];
  
  return (
    <div style={{
      background: `${color}15`,
      border: `2px solid ${color}`,
      borderRadius: '8px',
      padding: SpacingGrammar.critical.padding,
      marginBottom: SpacingGrammar.normal.margin
    }}>
      {(title || icon) && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: SpacingGrammar.normal.gap,
          marginBottom: SpacingGrammar.normal.gap
        }}>
          {icon && <span style={{ fontSize: '1.5rem' }}>{icon}</span>}
          {title && (
            <div style={{
              fontSize: TypographyGrammar.hierarchy.secondary.size,
              fontWeight: TypographyGrammar.hierarchy.secondary.weight,
              color: color
            }}>
              {title}
            </div>
          )}
        </div>
      )}
      
      <div style={{
        fontSize: TypographyGrammar.hierarchy.body.size,
        lineHeight: TypographyGrammar.hierarchy.body.lineHeight,
        color: ColorGrammar.neutral.text
      }}>
        {children}
      </div>
    </div>
  );
}

/**
 * Numbered Steps
 * Clear action sequence for procedures
 */
export interface NumberedStepsProps {
  steps: Array<{
    text: string;
    completed?: boolean;
    critical?: boolean;
  }>;
  title?: string;
}

export function NumberedSteps({ steps, title }: NumberedStepsProps) {
  return (
    <div>
      {title && (
        <ScannableHeading level={3}>{title}</ScannableHeading>
      )}
      
      <ol style={{
        margin: 0,
        padding: 0,
        listStyle: 'none',
        counterReset: 'step-counter'
      }}>
        {steps.map((step, index) => (
          <li 
            key={index}
            style={{
              display: 'flex',
              gap: SpacingGrammar.normal.gap,
              marginBottom: SpacingGrammar.normal.margin,
              counterIncrement: 'step-counter',
              opacity: step.completed ? 0.5 : 1
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: step.critical ? ColorGrammar.severity.critical : ColorGrammar.neutral.border,
              color: step.critical ? '#ffffff' : ColorGrammar.neutral.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: TypographyGrammar.hierarchy.secondary.weight,
              fontSize: TypographyGrammar.hierarchy.body.size,
              flexShrink: 0
            }}>
              {step.completed ? '✓' : index + 1}
            </div>
            
            <div style={{
              fontSize: step.critical ? TypographyGrammar.hierarchy.secondary.size : TypographyGrammar.hierarchy.body.size,
              lineHeight: TypographyGrammar.hierarchy.body.lineHeight,
              color: step.critical ? ColorGrammar.severity.critical : ColorGrammar.neutral.text,
              fontWeight: step.critical ? TypographyGrammar.hierarchy.secondary.weight : TypographyGrammar.hierarchy.body.weight,
              paddingTop: '4px'
            }}>
              {step.text}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Scannable Table
 * Table with strong visual hierarchy for rapid scanning
 */
export interface ScannableTableProps {
  headers: Array<{
    label: string;
    width?: string;
    align?: 'left' | 'center' | 'right';
  }>;
  rows: Array<{
    cells: React.ReactNode[];
    highlighted?: boolean;
    severity?: 'normal' | 'warning' | 'critical';
  }>;
}

export function ScannableTable({ headers, rows }: ScannableTableProps) {
  return (
    <div style={{
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: headers.map(h => h.width || '1fr').join(' '),
        background: ColorGrammar.neutral.surface,
        borderBottom: `1px solid ${ColorGrammar.neutral.border}`,
        padding: SpacingGrammar.normal.padding,
        gap: SpacingGrammar.normal.gap
      }}>
        {headers.map((header, index) => (
          <div 
            key={index}
            style={{
              fontSize: TypographyGrammar.hierarchy.caption.size,
              fontWeight: TypographyGrammar.hierarchy.secondary.weight,
              color: ColorGrammar.neutral.textSecondary,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              textAlign: header.align || 'left'
            }}
          >
            {header.label}
          </div>
        ))}
      </div>
      
      {/* Rows */}
      {rows.map((row, rowIndex) => {
        const bgColor = row.severity === 'critical'
          ? `${ColorGrammar.severity.critical}10`
          : row.severity === 'warning'
          ? `${ColorGrammar.severity.medium}08`
          : row.highlighted
          ? ColorGrammar.neutral.surface
          : 'transparent';
        
        return (
          <div 
            key={rowIndex}
            style={{
              display: 'grid',
              gridTemplateColumns: headers.map(h => h.width || '1fr').join(' '),
              padding: SpacingGrammar.normal.padding,
              gap: SpacingGrammar.normal.gap,
              borderBottom: rowIndex < rows.length - 1 ? `1px solid ${ColorGrammar.neutral.border}` : 'none',
              background: bgColor
            }}
          >
            {row.cells.map((cell, cellIndex) => (
              <div 
                key={cellIndex}
                style={{
                  fontSize: TypographyGrammar.hierarchy.body.size,
                  color: row.severity === 'critical' ? ColorGrammar.severity.critical : ColorGrammar.neutral.text,
                  textAlign: headers[cellIndex].align || 'left',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {cell}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Whitespace Wrapper
 * Ensures generous spacing around critical content
 */
export interface WhitespaceWrapperProps {
  children: React.ReactNode;
  priority: 'critical' | 'normal' | 'dense';
}

export function WhitespaceWrapper({ children, priority }: WhitespaceWrapperProps) {
  const padding = priority === 'critical'
    ? SpacingGrammar.critical.padding
    : priority === 'normal'
    ? SpacingGrammar.normal.padding
    : SpacingGrammar.dense.padding;
  
  return (
    <div style={{ padding }}>
      {children}
    </div>
  );
}
