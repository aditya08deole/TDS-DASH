/**
 * Navigation Transition Wrapper
 * Handles view entry/exit animations
 */

import React, { useEffect, useState } from 'react';
import { useViewTransition } from '../../services/motion/useNavigationMotion';
import '../../styles/navigationMotion.css';

interface ViewTransitionProps {
  children: React.ReactNode;
  isActive: boolean;
  direction?: 'up' | 'down' | 'left' | 'right';
  onExitComplete?: () => void;
}

export const ViewTransition: React.FC<ViewTransitionProps> = ({
  children,
  isActive,
  direction = 'down',
  onExitComplete
}) => {
  const [shouldRender, setShouldRender] = useState(isActive);
  const transitionRef = useViewTransition(isActive, direction);

  useEffect(() => {
    if (isActive) {
      setShouldRender(true);
    } else {
      // Delay unmount until exit animation completes
      const timer = setTimeout(() => {
        setShouldRender(false);
        onExitComplete?.();
      }, 300); // Match exit duration
      return () => clearTimeout(timer);
    }
  }, [isActive, onExitComplete]);

  if (!shouldRender) return null;

  return (
    <div ref={transitionRef} className="view-transition-container">
      {children}
    </div>
  );
};

/**
 * Breadcrumb Navigation Component
 */
interface BreadcrumbItem {
  label: string;
  path: string;
}

interface BreadcrumbNavProps {
  items: BreadcrumbItem[];
  onNavigate: (path: string) => void;
}

export const BreadcrumbNav: React.FC<BreadcrumbNavProps> = ({
  items,
  onNavigate
}) => {
  const handleClick = (path: string, e: React.MouseEvent) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    
    // Animate highlight
    import('../../services/motion/navigationMotion').then(({ animateBreadcrumbHighlight }) => {
      animateBreadcrumbHighlight(target);
    });
    
    setTimeout(() => onNavigate(path), 100);
  };

  return (
    <nav className="breadcrumb-nav" aria-label="Breadcrumb">
      <ol className="breadcrumb-list">
        {items.map((item, index) => (
          <li key={item.path} className="breadcrumb-item">
            {index < items.length - 1 ? (
              <>
                <a
                  href={item.path}
                  onClick={(e) => handleClick(item.path, e)}
                  className="breadcrumb-link"
                >
                  {item.label}
                </a>
                <span className="breadcrumb-separator">/</span>
              </>
            ) : (
              <span className="breadcrumb-current" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};

/**
 * Animated Dropdown Component
 */
interface AnimatedDropdownProps {
  isOpen: boolean;
  trigger: React.ReactNode;
  children: React.ReactNode;
}

export const AnimatedDropdown: React.FC<AnimatedDropdownProps> = ({
  isOpen,
  trigger,
  children
}) => {
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dropdownRef.current) {
      import('../../services/motion/navigationMotion').then(({ animateDropdown }) => {
        animateDropdown(dropdownRef.current!, isOpen);
      });
    }
  }, [isOpen]);

  return (
    <div className="animated-dropdown">
      {trigger}
      <div ref={dropdownRef} className="dropdown-content" style={{ display: 'none' }}>
        {children}
      </div>
    </div>
  );
};
