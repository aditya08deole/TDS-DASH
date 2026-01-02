/**
 * Documentation and Discoverability System
 * 
 * Self-explanatory features preventing tribal knowledge and supporting operator turnover.
 */

import { create } from 'zustand';

/**
 * Documentation Entry
 */
export interface DocumentationEntry {
  id: string;
  title: string;
  content: string;
  category: DocumentationCategory;
  tags: string[];
  relatedEntries: string[];
  lastUpdated: string;
  searchKeywords: string[];
}

export type DocumentationCategory =
  | 'getting-started'
  | 'configuration'
  | 'alerts'
  | 'devices'
  | 'locations'
  | 'users'
  | 'incidents'
  | 'data-confidence'
  | 'troubleshooting'
  | 'api'
  | 'extensions';

/**
 * Contextual Help
 */
export interface ContextualHelp {
  elementId: string;
  title: string;
  description: string;
  learnMoreUrl?: string;
  videoUrl?: string;
  keyboardShortcuts?: Array<{
    keys: string[];
    description: string;
  }>;
  examples?: Array<{
    title: string;
    description: string;
    code?: string;
  }>;
}

/**
 * Guided Tour Step
 */
export interface TourStep {
  id: string;
  target: string; // CSS selector
  title: string;
  content: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  action?: () => void;
}

export interface GuidedTour {
  id: string;
  name: string;
  description: string;
  category: 'onboarding' | 'feature' | 'workflow';
  estimatedMinutes: number;
  steps: TourStep[];
  completionMessage: string;
}

/**
 * Changelog Entry
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  type: 'feature' | 'improvement' | 'fix' | 'breaking';
  title: string;
  description: string;
  impactLevel: 'low' | 'medium' | 'high';
  affectedAreas: string[];
  migrationGuide?: string;
}

/**
 * Quick Action
 */
export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon: string;
  category: string;
  action: () => void;
  requiredPermissions?: string[];
  searchKeywords: string[];
}

/**
 * Documentation Store
 */
interface DocumentationStore {
  entries: Map<string, DocumentationEntry>;
  contextualHelp: Map<string, ContextualHelp>;
  tours: Map<string, GuidedTour>;
  changelog: ChangelogEntry[];
  quickActions: QuickAction[];
  
  // Search
  searchDocs: (query: string) => DocumentationEntry[];
  searchHelp: (elementId: string) => ContextualHelp | undefined;
  searchActions: (query: string) => QuickAction[];
  
  // Tours
  startTour: (tourId: string) => void;
  completeTour: (tourId: string) => void;
  isCompletedTour: (tourId: string) => boolean;
  completedTours: Set<string>;
  
  // Changelog
  getLatestChanges: (count: number) => ChangelogEntry[];
  hasUnreadChanges: () => boolean;
  markChangelogRead: (version: string) => void;
  lastReadVersion: string | null;
}

export const useDocumentation = create<DocumentationStore>((set, get) => ({
  entries: new Map(),
  contextualHelp: new Map(),
  tours: new Map(),
  changelog: [],
  quickActions: [],
  completedTours: new Set(),
  lastReadVersion: null,
  
  searchDocs: (query: string) => {
    const entries = Array.from(get().entries.values());
    const lowerQuery = query.toLowerCase();
    
    return entries.filter(entry => 
      entry.title.toLowerCase().includes(lowerQuery) ||
      entry.content.toLowerCase().includes(lowerQuery) ||
      entry.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
      entry.searchKeywords.some(kw => kw.toLowerCase().includes(lowerQuery))
    );
  },
  
  searchHelp: (elementId: string) => {
    return get().contextualHelp.get(elementId);
  },
  
  searchActions: (query: string) => {
    const actions = get().quickActions;
    const lowerQuery = query.toLowerCase();
    
    return actions.filter(action =>
      action.label.toLowerCase().includes(lowerQuery) ||
      action.description.toLowerCase().includes(lowerQuery) ||
      action.searchKeywords.some(kw => kw.toLowerCase().includes(lowerQuery))
    );
  },
  
  startTour: (tourId: string) => {
    const tour = get().tours.get(tourId);
    if (!tour) return;
    
    // Implementation would trigger tour UI
    console.log(`Starting tour: ${tour.name}`);
  },
  
  completeTour: (tourId: string) => {
    set(state => ({
      completedTours: new Set(state.completedTours).add(tourId)
    }));
  },
  
  isCompletedTour: (tourId: string) => {
    return get().completedTours.has(tourId);
  },
  
  getLatestChanges: (count: number) => {
    return get().changelog.slice(0, count);
  },
  
  hasUnreadChanges: () => {
    const { changelog, lastReadVersion } = get();
    if (!lastReadVersion || changelog.length === 0) return false;
    
    return changelog[0].version !== lastReadVersion;
  },
  
  markChangelogRead: (version: string) => {
    set({ lastReadVersion: version });
  }
}));

/**
 * Initialize documentation database
 */
export function initializeDocumentation() {
  const store = useDocumentation.getState();
  
  // Sample documentation entries
  const docs: DocumentationEntry[] = [
    {
      id: 'getting-started',
      title: 'Getting Started with the Platform',
      content: `Welcome to the IoT Monitoring Platform. This guide will help you get started with monitoring your water quality sensors and responding to incidents.`,
      category: 'getting-started',
      tags: ['beginner', 'overview'],
      relatedEntries: ['devices', 'alerts'],
      lastUpdated: '2024-01-15',
      searchKeywords: ['start', 'begin', 'intro', 'overview']
    },
    {
      id: 'incident-mode',
      title: 'Understanding Incident Mode',
      content: `Incident Mode is an emergency interface that activates automatically during critical situations. It simplifies the interface to show only essential information and guide operators through response procedures.`,
      category: 'incidents',
      tags: ['emergency', 'critical', 'incident'],
      relatedEntries: ['alerts', 'data-confidence'],
      lastUpdated: '2024-01-15',
      searchKeywords: ['emergency', '2am', 'crisis', 'critical']
    },
    {
      id: 'data-confidence',
      title: 'Data Confidence System',
      content: `The confidence system evaluates data reliability based on sensor health, calibration status, and reading patterns. Always check confidence indicators before making critical decisions.`,
      category: 'data-confidence',
      tags: ['reliability', 'trust', 'quality'],
      relatedEntries: ['devices', 'alerts'],
      lastUpdated: '2024-01-15',
      searchKeywords: ['trust', 'reliability', 'quality', 'confidence']
    }
  ];
  
  // Sample contextual help
  const help: ContextualHelp[] = [
    {
      elementId: 'confidence-indicator',
      title: 'Data Confidence',
      description: 'Indicates the reliability of sensor readings. High confidence means the sensor is working normally. Low confidence suggests you should verify readings before acting.',
      learnMoreUrl: '/docs/data-confidence',
      keyboardShortcuts: [
        { keys: ['i'], description: 'Toggle confidence details' }
      ],
      examples: [
        {
          title: 'High Confidence',
          description: 'Sensor calibrated recently, readings stable'
        },
        {
          title: 'Low Confidence',
          description: 'Sensor offline for >1 hour, or erratic readings'
        }
      ]
    },
    {
      elementId: 'incident-mode-banner',
      title: 'Incident Mode Active',
      description: 'The interface has simplified to show only critical information. Follow the numbered action steps for each incident.',
      keyboardShortcuts: [
        { keys: ['Escape'], description: 'Exit incident mode (if safe)' },
        { keys: ['a'], description: 'Acknowledge all resolved' }
      ]
    },
    {
      elementId: 'alert-group',
      title: 'Alert Grouping',
      description: 'Related alerts are automatically grouped to reduce noise. Expand to see individual alerts.',
      keyboardShortcuts: [
        { keys: ['g'], description: 'Toggle group expansion' },
        { keys: ['a'], description: 'Acknowledge entire group' }
      ]
    }
  ];
  
  // Sample guided tours
  const tours: GuidedTour[] = [
    {
      id: 'new-operator',
      name: 'New Operator Onboarding',
      description: 'Learn the basics of monitoring and responding to alerts',
      category: 'onboarding',
      estimatedMinutes: 10,
      steps: [
        {
          id: 'step-1',
          target: '#dashboard',
          title: 'Welcome to Your Dashboard',
          content: 'This is your main monitoring view. You can see all active devices and their current status.',
          position: 'bottom'
        },
        {
          id: 'step-2',
          target: '#device-list',
          title: 'Device Overview',
          content: 'Each device shows its location, current readings, and confidence level. Click any device for details.',
          position: 'right'
        },
        {
          id: 'step-3',
          target: '#alert-panel',
          title: 'Active Alerts',
          content: 'Critical situations appear here. Alerts are color-coded by severity and grouped by location.',
          position: 'left'
        },
        {
          id: 'step-4',
          target: '#confidence-indicator',
          title: 'Data Confidence',
          content: 'Always check this before acting on readings. Low confidence means you should verify the data.',
          position: 'bottom'
        }
      ],
      completionMessage: 'Great! You now know the basics. Try the "Responding to Alerts" tour next.'
    },
    {
      id: 'incident-response',
      name: 'Responding to Critical Incidents',
      description: 'Learn how to handle emergency situations',
      category: 'workflow',
      estimatedMinutes: 8,
      steps: [
        {
          id: 'step-1',
          target: '#incident-mode-banner',
          title: 'Incident Mode Activation',
          content: 'When critical situations occur, the interface simplifies automatically to help you focus.',
          position: 'bottom'
        },
        {
          id: 'step-2',
          target: '#incident-card',
          title: 'Incident Cards',
          content: 'Each incident shows: What happened, Where, Severity, and numbered Action steps to follow.',
          position: 'right'
        },
        {
          id: 'step-3',
          target: '#action-steps',
          title: 'Action Steps',
          content: 'Follow these steps in order. They are written in plain language for 2 AM emergencies.',
          position: 'bottom'
        }
      ],
      completionMessage: 'Excellent! You are now prepared to handle critical incidents.'
    }
  ];
  
  // Sample changelog
  const changelog: ChangelogEntry[] = [
    {
      version: '2.0.0',
      date: '2024-01-15',
      type: 'feature',
      title: 'Incident Mode',
      description: 'Added emergency interface for high-stress operations',
      impactLevel: 'high',
      affectedAreas: ['UI', 'Alerts', 'Incidents']
    },
    {
      version: '1.5.0',
      date: '2024-01-10',
      type: 'feature',
      title: 'Data Confidence System',
      description: 'Comprehensive reliability tracking for all sensor data',
      impactLevel: 'high',
      affectedAreas: ['Devices', 'Alerts', 'Analytics']
    },
    {
      version: '1.4.0',
      date: '2024-01-05',
      type: 'improvement',
      title: 'Alert Grouping',
      description: 'Intelligent grouping reduces alert fatigue',
      impactLevel: 'medium',
      affectedAreas: ['Alerts']
    }
  ];
  
  // Sample quick actions
  const quickActions: QuickAction[] = [
    {
      id: 'acknowledge-all',
      label: 'Acknowledge All Resolved',
      description: 'Clear all alerts that have returned to normal',
      icon: 'check-circle',
      category: 'alerts',
      action: () => console.log('Acknowledging all resolved'),
      searchKeywords: ['ack', 'clear', 'dismiss', 'resolve']
    },
    {
      id: 'add-device',
      label: 'Add New Device',
      description: 'Register a new monitoring device',
      icon: 'plus-circle',
      category: 'devices',
      action: () => console.log('Opening device registration'),
      requiredPermissions: ['devices.create'],
      searchKeywords: ['new', 'create', 'register', 'sensor']
    },
    {
      id: 'export-report',
      label: 'Export Incident Report',
      description: 'Generate PDF report of recent incidents',
      icon: 'download',
      category: 'reports',
      action: () => console.log('Exporting report'),
      requiredPermissions: ['reports.export'],
      searchKeywords: ['pdf', 'export', 'download', 'report']
    },
    {
      id: 'contact-support',
      label: 'Contact Support',
      description: 'Get help from technical support team',
      icon: 'help-circle',
      category: 'help',
      action: () => console.log('Opening support dialog'),
      searchKeywords: ['help', 'support', 'contact', 'assistance']
    }
  ];
  
  // Load into store
  docs.forEach(doc => store.entries.set(doc.id, doc));
  help.forEach(h => store.contextualHelp.set(h.elementId, h));
  tours.forEach(tour => store.tours.set(tour.id, tour));
  useDocumentation.setState({ 
    changelog,
    quickActions
  });
}

/**
 * Tooltip Component Props
 */
export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  helpId?: string; // Links to contextual help
}

/**
 * Command Palette Hook
 */
export function useCommandPalette() {
  const { searchDocs, searchActions } = useDocumentation();
  
  return {
    search: (query: string) => {
      const docs = searchDocs(query);
      const actions = searchActions(query);
      
      return {
        documentation: docs.map(doc => ({
          type: 'documentation' as const,
          title: doc.title,
          description: doc.content.substring(0, 100) + '...',
          action: () => {
            // Open documentation viewer
            console.log(`Opening doc: ${doc.id}`);
          }
        })),
        actions: actions.map(action => ({
          type: 'action' as const,
          title: action.label,
          description: action.description,
          action: action.action
        }))
      };
    }
  };
}

/**
 * Inline Help Hook
 */
export function useInlineHelp(elementId: string) {
  const { searchHelp } = useDocumentation();
  const help = searchHelp(elementId);
  
  return {
    hasHelp: !!help,
    help,
    showHelp: () => {
      if (help) {
        // Implementation would show help popover
        console.log(`Showing help for: ${elementId}`);
      }
    }
  };
}

/**
 * Keyboard Shortcuts Registry
 */
export interface KeyboardShortcut {
  keys: string[];
  description: string;
  category: string;
  action: () => void;
}

export const KeyboardShortcuts: KeyboardShortcut[] = [
  {
    keys: ['Ctrl', 'K'],
    description: 'Open command palette',
    category: 'Navigation',
    action: () => console.log('Open command palette')
  },
  {
    keys: ['?'],
    description: 'Show keyboard shortcuts',
    category: 'Help',
    action: () => console.log('Show shortcuts')
  },
  {
    keys: ['a'],
    description: 'Acknowledge selected alert',
    category: 'Alerts',
    action: () => console.log('Acknowledge alert')
  },
  {
    keys: ['i'],
    description: 'Toggle incident mode',
    category: 'Incidents',
    action: () => console.log('Toggle incident mode')
  },
  {
    keys: ['m'],
    description: 'Focus map view',
    category: 'Navigation',
    action: () => console.log('Focus map')
  },
  {
    keys: ['d'],
    description: 'Go to dashboard',
    category: 'Navigation',
    action: () => console.log('Go to dashboard')
  },
  {
    keys: ['Escape'],
    description: 'Close modal or exit mode',
    category: 'Navigation',
    action: () => console.log('Escape')
  }
];

/**
 * Feature Announcement
 */
export interface FeatureAnnouncement {
  id: string;
  version: string;
  title: string;
  description: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaAction?: () => void;
  isDismissed: boolean;
}

interface AnnouncementStore {
  announcements: FeatureAnnouncement[];
  dismissAnnouncement: (id: string) => void;
  getPendingAnnouncements: () => FeatureAnnouncement[];
}

export const useAnnouncements = create<AnnouncementStore>((set, get) => ({
  announcements: [
    {
      id: 'incident-mode-launch',
      version: '2.0.0',
      title: 'New: Incident Mode',
      description: 'Emergency interface designed for high-stress 2 AM operations. Activates automatically during critical situations.',
      ctaLabel: 'Take Tour',
      ctaAction: () => {
        useDocumentation.getState().startTour('incident-response');
      },
      isDismissed: false
    },
    {
      id: 'data-confidence-launch',
      version: '1.5.0',
      title: 'New: Data Confidence System',
      description: 'Know when to trust your readings. Comprehensive reliability tracking for all sensors.',
      ctaLabel: 'Learn More',
      ctaAction: () => {
        console.log('Open confidence docs');
      },
      isDismissed: false
    }
  ],
  
  dismissAnnouncement: (id) => {
    set(state => ({
      announcements: state.announcements.map(a =>
        a.id === id ? { ...a, isDismissed: true } : a
      )
    }));
  },
  
  getPendingAnnouncements: () => {
    return get().announcements.filter(a => !a.isDismissed);
  }
}));

/**
 * Migration Guide
 */
export interface MigrationStep {
  version: string;
  title: string;
  description: string;
  steps: Array<{
    action: string;
    details: string;
    required: boolean;
  }>;
  estimatedMinutes: number;
}

export const MigrationGuides: MigrationStep[] = [
  {
    version: '2.0.0',
    title: 'Upgrading to Incident Mode',
    description: 'No action required. Incident Mode activates automatically when needed.',
    steps: [
      {
        action: 'Optional: Review incident mode settings',
        details: 'Configure auto-activation thresholds in Settings > Incidents',
        required: false
      },
      {
        action: 'Optional: Train operators',
        details: 'Use the "Incident Response" guided tour to familiarize team with new interface',
        required: false
      }
    ],
    estimatedMinutes: 5
  }
];
