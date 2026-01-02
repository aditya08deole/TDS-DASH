/**
 * Operator Notes and Annotation System
 * 
 * Structured note system for incidents, devices, and locations
 * Preserves operational context across sessions and shift changes
 * 
 * Principle: "Write for the next operator, not yourself"
 * Notes must be timestamped, attributed, and actionable
 * 
 * Gentle structure encourages useful information over vague commentary
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Note Types
 * Different contexts for operational notes
 */
export type NoteEntityType = 
  | 'incident'
  | 'device'
  | 'location'
  | 'alert'
  | 'shift';  // General shift-level observations

/**
 * Note Category
 * Helps structure information
 */
export type NoteCategory =
  | 'observation'      // What was observed
  | 'action-taken'     // What was done
  | 'investigation'    // Analysis or troubleshooting
  | 'escalation'       // Escalation notes
  | 'resolution'       // How issue was resolved
  | 'workaround'       // Temporary fix applied
  | 'monitoring'       // Ongoing monitoring notes
  | 'handover';        // Specific handover instructions

/**
 * Operator Note
 */
export interface OperatorNote {
  noteId: string;
  
  // Attribution
  createdBy: string;
  createdAt: number;
  modifiedBy?: string;
  modifiedAt?: number;
  
  // Context
  entityType: NoteEntityType;
  entityId: string;
  category: NoteCategory;
  
  // Content
  title?: string;
  content: string;
  
  // Metadata
  shiftId?: string;
  importance: 'high' | 'medium' | 'low';
  
  // Flags
  requiresFollowup: boolean;
  followupDeadline?: number;
  followupCompletedBy?: string;
  followupCompletedAt?: number;
  
  // Visibility
  pinned: boolean;
  archived: boolean;
}

/**
 * Note Template
 * Structured prompts to encourage useful notes
 */
export interface NoteTemplate {
  templateId: string;
  name: string;
  category: NoteCategory;
  
  // Structured fields
  fields: {
    fieldId: string;
    label: string;
    placeholder: string;
    required: boolean;
    multiline: boolean;
  }[];
  
  // Example
  example?: string;
}

/**
 * Operator Notes Store
 */
interface OperatorNotesStore {
  notes: Map<string, OperatorNote>;
  templates: Map<string, NoteTemplate>;
  
  // Methods
  addNote: (note: Omit<OperatorNote, 'noteId' | 'createdAt' | 'modifiedAt' | 'pinned' | 'archived'>) => string;
  updateNote: (noteId: string, updates: Partial<OperatorNote>) => void;
  deleteNote: (noteId: string) => void;
  
  // Note management
  pinNote: (noteId: string) => void;
  unpinNote: (noteId: string) => void;
  archiveNote: (noteId: string) => void;
  
  // Followup
  markFollowupComplete: (noteId: string, operatorId: string) => void;
  
  // Queries
  getNotesForEntity: (entityType: NoteEntityType, entityId: string) => OperatorNote[];
  getRecentNotes: (limit: number) => OperatorNote[];
  getNotesRequiringFollowup: () => OperatorNote[];
  getPinnedNotes: () => OperatorNote[];
  getNotesByCategory: (category: NoteCategory) => OperatorNote[];
  getNotesByShift: (shiftId: string) => OperatorNote[];
  
  // Search
  searchNotes: (query: string) => OperatorNote[];
}

export const useOperatorNotes = create<OperatorNotesStore>()(
  persist(
    (set, get) => ({
      notes: new Map(),
      templates: new Map(),
      
      addNote: (note) => {
        const now = Date.now();
        const noteId = `note-${now}-${Math.random().toString(36).substr(2, 9)}`;
        
        const newNote: OperatorNote = {
          noteId,
          createdAt: now,
          modifiedAt: now,
          pinned: false,
          archived: false,
          ...note
        };
        
        set(state => {
          const newNotes = new Map(state.notes);
          newNotes.set(noteId, newNote);
          return { notes: newNotes };
        });
        
        return noteId;
      },
      
      updateNote: (noteId, updates) => {
        set(state => {
          const newNotes = new Map(state.notes);
          const existing = newNotes.get(noteId);
          
          if (!existing) return state;
          
          newNotes.set(noteId, {
            ...existing,
            ...updates,
            modifiedAt: Date.now()
          });
          
          return { notes: newNotes };
        });
      },
      
      deleteNote: (noteId) => {
        set(state => {
          const newNotes = new Map(state.notes);
          newNotes.delete(noteId);
          return { notes: newNotes };
        });
      },
      
      pinNote: (noteId) => {
        get().updateNote(noteId, { pinned: true });
      },
      
      unpinNote: (noteId) => {
        get().updateNote(noteId, { pinned: false });
      },
      
      archiveNote: (noteId) => {
        get().updateNote(noteId, { archived: true, pinned: false });
      },
      
      markFollowupComplete: (noteId, operatorId) => {
        get().updateNote(noteId, {
          followupCompletedBy: operatorId,
          followupCompletedAt: Date.now()
        });
      },
      
      getNotesForEntity: (entityType, entityId) => {
        return Array.from(get().notes.values())
          .filter(n => n.entityType === entityType && n.entityId === entityId && !n.archived)
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      
      getRecentNotes: (limit) => {
        return Array.from(get().notes.values())
          .filter(n => !n.archived)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, limit);
      },
      
      getNotesRequiringFollowup: () => {
        return Array.from(get().notes.values())
          .filter(n => n.requiresFollowup && !n.followupCompletedAt && !n.archived)
          .sort((a, b) => (a.followupDeadline || 0) - (b.followupDeadline || 0));
      },
      
      getPinnedNotes: () => {
        return Array.from(get().notes.values())
          .filter(n => n.pinned && !n.archived)
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      
      getNotesByCategory: (category) => {
        return Array.from(get().notes.values())
          .filter(n => n.category === category && !n.archived)
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      
      getNotesByShift: (shiftId) => {
        return Array.from(get().notes.values())
          .filter(n => n.shiftId === shiftId && !n.archived)
          .sort((a, b) => b.createdAt - a.createdAt);
      },
      
      searchNotes: (query) => {
        const lowerQuery = query.toLowerCase();
        return Array.from(get().notes.values())
          .filter(n => 
            !n.archived &&
            (n.content.toLowerCase().includes(lowerQuery) ||
             n.title?.toLowerCase().includes(lowerQuery) ||
             n.createdBy.toLowerCase().includes(lowerQuery))
          )
          .sort((a, b) => b.createdAt - a.createdAt);
      }
    }),
    {
      name: 'operator-notes',
      partialize: (state) => ({
        notes: Array.from(state.notes.entries()),
        templates: Array.from(state.templates.entries())
      }),
      merge: (persisted: any, current) => ({
        ...current,
        notes: new Map(persisted?.notes || []),
        templates: new Map(persisted?.templates || [])
      })
    }
  )
);

/**
 * Standard Note Templates
 */
export const STANDARD_NOTE_TEMPLATES: NoteTemplate[] = [
  {
    templateId: 'action-taken',
    name: 'Action Taken',
    category: 'action-taken',
    fields: [
      {
        fieldId: 'action',
        label: 'What action was taken?',
        placeholder: 'Restarted device, adjusted threshold, contacted field team...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'reason',
        label: 'Why was this action necessary?',
        placeholder: 'Device unresponsive, false alarms, escalating values...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'result',
        label: 'What was the result?',
        placeholder: 'Device online, alerts stopped, waiting for field response...',
        required: false,
        multiline: false
      }
    ],
    example: 'Restarted Device-A42 after 30 minutes no data. Device reconnected successfully.'
  },
  {
    templateId: 'handover',
    name: 'Handover Note',
    category: 'handover',
    fields: [
      {
        fieldId: 'situation',
        label: 'Current situation?',
        placeholder: 'What is happening right now?',
        required: true,
        multiline: true
      },
      {
        fieldId: 'actions-taken',
        label: 'What has been done?',
        placeholder: 'Actions already completed',
        required: true,
        multiline: true
      },
      {
        fieldId: 'next-steps',
        label: 'What should the next operator do?',
        placeholder: 'Specific actions or monitoring required',
        required: true,
        multiline: true
      }
    ],
    example: 'TDS levels elevated at Site-7. Contacted field team at 14:30. Awaiting lab confirmation. Monitor readings every 30 min.'
  },
  {
    templateId: 'investigation',
    name: 'Investigation Note',
    category: 'investigation',
    fields: [
      {
        fieldId: 'symptom',
        label: 'What is the symptom or issue?',
        placeholder: 'Erratic readings, device offline, unexpected alert...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'investigation',
        label: 'What was investigated?',
        placeholder: 'Checked logs, contacted site, compared with nearby devices...',
        required: true,
        multiline: true
      },
      {
        fieldId: 'finding',
        label: 'What was found?',
        placeholder: 'Root cause or current hypothesis',
        required: false,
        multiline: true
      }
    ]
  },
  {
    templateId: 'workaround',
    name: 'Workaround Applied',
    category: 'workaround',
    fields: [
      {
        fieldId: 'problem',
        label: 'What problem is being worked around?',
        placeholder: 'Device malfunction, service unavailable...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'workaround',
        label: 'What is the temporary fix?',
        placeholder: 'Using alternate device, manual monitoring, adjusted settings...',
        required: true,
        multiline: true
      },
      {
        fieldId: 'duration',
        label: 'How long is this workaround expected?',
        placeholder: 'Until field team arrives, until service restored...',
        required: false,
        multiline: false
      }
    ]
  },
  {
    templateId: 'escalation',
    name: 'Escalation Note',
    category: 'escalation',
    fields: [
      {
        fieldId: 'escalated-to',
        label: 'Who was this escalated to?',
        placeholder: 'Manager, field supervisor, technical support...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'reason',
        label: 'Why was escalation necessary?',
        placeholder: 'Beyond operator authority, requires field response, critical severity...',
        required: true,
        multiline: true
      },
      {
        fieldId: 'response-expected',
        label: 'What response is expected?',
        placeholder: 'Callback, field visit, technical guidance...',
        required: false,
        multiline: false
      }
    ]
  },
  {
    templateId: 'monitoring',
    name: 'Monitoring Note',
    category: 'monitoring',
    fields: [
      {
        fieldId: 'monitoring-what',
        label: 'What is being monitored?',
        placeholder: 'TDS levels, device connectivity, specific sensor...',
        required: true,
        multiline: false
      },
      {
        fieldId: 'monitoring-why',
        label: 'Why is monitoring needed?',
        placeholder: 'Recent incident, mitigation applied, trend observed...',
        required: true,
        multiline: true
      },
      {
        fieldId: 'monitoring-until',
        label: 'Monitor until when or what condition?',
        placeholder: 'Values stabilize, field team confirms, 24 hours passes...',
        required: false,
        multiline: false
      }
    ]
  }
];

/**
 * Initialize Note Templates
 */
export function initializeNoteTemplates() {
  const { templates } = useOperatorNotes.getState();
  
  STANDARD_NOTE_TEMPLATES.forEach(template => {
    templates.set(template.templateId, template);
  });
  
  console.log('Note templates initialized:', STANDARD_NOTE_TEMPLATES.length);
}

/**
 * Note Quality Checks
 * Gentle nudges toward better notes
 */
export function checkNoteQuality(content: string): {
  quality: 'good' | 'acceptable' | 'needs-improvement';
  suggestions: string[];
} {
  const suggestions: string[] = [];
  
  // Too short
  if (content.length < 20) {
    suggestions.push('Consider adding more detail for the next operator');
  }
  
  // Too vague
  const vagueWords = ['something', 'issue', 'problem', 'thing', 'stuff'];
  const hasVagueWords = vagueWords.some(word => 
    content.toLowerCase().includes(word) && content.length < 50
  );
  if (hasVagueWords) {
    suggestions.push('Be more specific - what exactly happened?');
  }
  
  // Missing action
  const hasActionWords = ['did', 'tried', 'contacted', 'restarted', 'checked', 'adjusted'].some(
    word => content.toLowerCase().includes(word)
  );
  if (!hasActionWords && content.length > 30) {
    suggestions.push('Consider mentioning what action was taken');
  }
  
  // Good patterns
  const hasSpecifics = /\d+/.test(content);  // Contains numbers
  const hasNames = /[A-Z][a-z]+/.test(content);  // Contains proper nouns
  const reasonableLength = content.length >= 40 && content.length <= 500;
  
  const quality = 
    suggestions.length === 0 && hasSpecifics && reasonableLength ? 'good' :
    suggestions.length <= 1 ? 'acceptable' :
    'needs-improvement';
  
  return { quality, suggestions };
}

/**
 * Hook: Entity Notes
 */
export function useEntityNotes(entityType: NoteEntityType, entityId: string) {
  const notes = useOperatorNotes(state => state.getNotesForEntity(entityType, entityId));
  const addNote = useOperatorNotes(state => state.addNote);
  const pinned = notes.filter(n => n.pinned);
  const requiresFollowup = notes.filter(n => n.requiresFollowup && !n.followupCompletedAt);
  
  return {
    notes,
    pinnedNotes: pinned,
    followupNotes: requiresFollowup,
    count: notes.length,
    hasNotes: notes.length > 0,
    addNote: (note: Omit<OperatorNote, 'noteId' | 'createdAt' | 'modifiedAt' | 'pinned' | 'archived' | 'entityType' | 'entityId'>) => 
      addNote({ ...note, entityType, entityId })
  };
}

/**
 * Hook: Followup Notes
 */
export function useFollowupNotes() {
  const followupNotes = useOperatorNotes(state => state.getNotesRequiringFollowup());
  const markComplete = useOperatorNotes(state => state.markFollowupComplete);
  
  const overdue = followupNotes.filter(n => 
    n.followupDeadline && n.followupDeadline < Date.now()
  );
  
  return {
    followupNotes,
    overdueNotes: overdue,
    count: followupNotes.length,
    overdueCount: overdue.length,
    markComplete
  };
}
