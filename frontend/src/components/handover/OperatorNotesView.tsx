/**
 * Operator Notes UI Components
 * 
 * Interface for adding, viewing, and managing operational notes
 * Attached to incidents, devices, or locations
 * 
 * Gentle structure encourages useful information
 * "Write for the next operator, not yourself"
 */

import React, { useState } from 'react';
import { 
  useEntityNotes,
  useOperatorNotes,
  OperatorNote,
  NoteCategory,
  NoteEntityType,
  STANDARD_NOTE_TEMPLATES,
  checkNoteQuality
} from '../../utils/operatorNotes';

interface OperatorNotesViewProps {
  entityType: NoteEntityType;
  entityId: string;
  operatorId: string;
}

export function OperatorNotesView({ entityType, entityId, operatorId }: OperatorNotesViewProps) {
  const { notes, pinnedNotes, followupNotes, addNote } = useEntityNotes(entityType, entityId);
  const [showAddNote, setShowAddNote] = useState(false);
  
  return (
    <div style={{
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div>
          <h3 style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: 600,
            color: '#1f2937'
          }}>
            Operator Notes
          </h3>
          <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
            {notes.length} note{notes.length !== 1 ? 's' : ''}
            {followupNotes.length > 0 && ` • ${followupNotes.length} require follow-up`}
          </div>
        </div>
        
        <button
          onClick={() => setShowAddNote(true)}
          style={{
            padding: '8px 16px',
            backgroundColor: '#3b82f6',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span style={{ fontSize: '16px' }}>+</span>
          <span>Add Note</span>
        </button>
      </div>
      
      {/* Pinned Notes */}
      {pinnedNotes.length > 0 && (
        <div style={{
          padding: '16px 20px',
          backgroundColor: '#fffbeb',
          borderBottom: '1px solid #fde68a'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#92400e',
            marginBottom: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            📌 Pinned Notes
          </div>
          
          {pinnedNotes.map(note => (
            <NoteCard key={note.noteId} note={note} operatorId={operatorId} />
          ))}
        </div>
      )}
      
      {/* Notes List */}
      <div style={{ padding: '16px 20px' }}>
        {notes.length === 0 ? (
          <div style={{
            padding: '32px',
            textAlign: 'center',
            color: '#9ca3af',
            fontSize: '14px'
          }}>
            No notes yet. Add context for the next operator.
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            {notes.filter(n => !n.pinned).map(note => (
              <NoteCard key={note.noteId} note={note} operatorId={operatorId} />
            ))}
          </div>
        )}
      </div>
      
      {/* Add Note Modal */}
      {showAddNote && (
        <AddNoteModal
          entityType={entityType}
          entityId={entityId}
          operatorId={operatorId}
          onAdd={(note) => {
            addNote(note);
            setShowAddNote(false);
          }}
          onCancel={() => setShowAddNote(false)}
        />
      )}
    </div>
  );
}

/**
 * Note Card Component
 */
interface NoteCardProps {
  note: OperatorNote;
  operatorId: string;
}

function NoteCard({ note, operatorId }: NoteCardProps) {
  const { pinNote, unpinNote, updateNote } = useOperatorNotes();
  const [expanded, setExpanded] = useState(false);
  
  const categoryColors: Record<NoteCategory, string> = {
    'observation': '#6b7280',
    'action-taken': '#3b82f6',
    'investigation': '#8b5cf6',
    'escalation': '#dc2626',
    'resolution': '#22c55e',
    'workaround': '#f59e0b',
    'monitoring': '#14b8a6',
    'handover': '#f97316'
  };
  
  const color = categoryColors[note.category];
  
  const isOwnNote = note.createdBy === operatorId;
  const requiresFollowup = note.requiresFollowup && !note.followupCompletedAt;
  const followupOverdue = note.followupDeadline && note.followupDeadline < Date.now();
  
  return (
    <div style={{
      border: `1px solid ${requiresFollowup ? '#fde68a' : '#e5e7eb'}`,
      backgroundColor: requiresFollowup ? '#fffbeb' : '#fff',
      borderRadius: '6px',
      padding: '12px 16px'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '8px'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <div style={{
              padding: '3px 8px',
              backgroundColor: color + '20',
              border: `1px solid ${color}`,
              color: color,
              borderRadius: '10px',
              fontSize: '11px',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}>
              {note.category.replace('-', ' ')}
            </div>
            
            {note.importance === 'high' && (
              <div style={{
                padding: '3px 8px',
                backgroundColor: '#dc2626',
                color: '#fff',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 600
              }}>
                HIGH
              </div>
            )}
            
            {requiresFollowup && (
              <div style={{
                padding: '3px 8px',
                backgroundColor: followupOverdue ? '#dc2626' : '#f59e0b',
                color: '#fff',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: 600
              }}>
                {followupOverdue ? '⚠ OVERDUE' : 'FOLLOWUP'}
              </div>
            )}
          </div>
          
          <div style={{ fontSize: '13px', color: '#6b7280' }}>
            {note.createdBy} • {new Date(note.createdAt).toLocaleString()}
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => note.pinned ? unpinNote(note.noteId) : pinNote(note.noteId)}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '18px',
              cursor: 'pointer',
              padding: '4px'
            }}
            title={note.pinned ? 'Unpin' : 'Pin'}
          >
            {note.pinned ? '📌' : '📍'}
          </button>
        </div>
      </div>
      
      {/* Title */}
      {note.title && (
        <div style={{
          fontSize: '15px',
          fontWeight: 600,
          color: '#1f2937',
          marginBottom: '8px'
        }}>
          {note.title}
        </div>
      )}
      
      {/* Content */}
      <div style={{
        fontSize: '14px',
        color: '#374151',
        lineHeight: '1.6',
        whiteSpace: 'pre-wrap'
      }}>
        {expanded || note.content.length < 200 
          ? note.content 
          : `${note.content.substring(0, 200)}...`}
      </div>
      
      {note.content.length > 200 && (
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: 'none',
            border: 'none',
            color: '#3b82f6',
            fontSize: '13px',
            cursor: 'pointer',
            marginTop: '8px',
            padding: 0,
            fontWeight: 500
          }}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
      
      {/* Followup */}
      {requiresFollowup && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#fef3c7',
          border: '1px solid #fde68a',
          borderRadius: '4px',
          fontSize: '13px'
        }}>
          <div style={{ fontWeight: 600, marginBottom: '4px', color: '#92400e' }}>
            Follow-up Required
          </div>
          {note.followupDeadline && (
            <div style={{ color: '#92400e' }}>
              Deadline: {new Date(note.followupDeadline).toLocaleString()}
            </div>
          )}
          
          {isOwnNote && (
            <button
              onClick={() => updateNote(note.noteId, {
                followupCompletedBy: operatorId,
                followupCompletedAt: Date.now()
              })}
              style={{
                marginTop: '8px',
                padding: '6px 12px',
                backgroundColor: '#22c55e',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ✓ Mark Complete
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Add Note Modal
 */
interface AddNoteModalProps {
  entityType: NoteEntityType;
  entityId: string;
  operatorId: string;
  onAdd: (note: Omit<OperatorNote, 'noteId' | 'createdAt' | 'modifiedAt' | 'pinned' | 'archived'>) => void;
  onCancel: () => void;
}

function AddNoteModal({ entityType, entityId, operatorId, onAdd, onCancel }: AddNoteModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [category, setCategory] = useState<NoteCategory>('observation');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [importance, setImportance] = useState<'high' | 'medium' | 'low'>('medium');
  const [requiresFollowup, setRequiresFollowup] = useState(false);
  const [followupDeadline, setFollowupDeadline] = useState('');
  
  const quality = checkNoteQuality(content);
  
  const handleSubmit = () => {
    if (!content.trim()) return;
    
    onAdd({
      createdBy: operatorId,
      entityType,
      entityId,
      category,
      title: title.trim() || undefined,
      content: content.trim(),
      importance,
      requiresFollowup,
      followupDeadline: followupDeadline ? new Date(followupDeadline).getTime() : undefined
    });
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}
    onClick={onCancel}
    >
      <div 
        style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          maxWidth: '700px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <h2 style={{
            margin: 0,
            fontSize: '20px',
            fontWeight: 600,
            color: '#1f2937'
          }}>
            Add Operator Note
          </h2>
          <div style={{ fontSize: '14px', color: '#6b7280', marginTop: '4px' }}>
            Write for the next operator, not yourself
          </div>
        </div>
        
        {/* Templates */}
        <div style={{
          padding: '20px 24px',
          backgroundColor: '#f9fafb',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#6b7280',
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Use Template (Optional)
          </div>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '8px'
          }}>
            {STANDARD_NOTE_TEMPLATES.map(template => (
              <button
                key={template.templateId}
                onClick={() => {
                  setSelectedTemplate(template.templateId);
                  setCategory(template.category);
                }}
                style={{
                  padding: '10px 12px',
                  backgroundColor: selectedTemplate === template.templateId ? '#dbeafe' : '#fff',
                  border: `2px solid ${selectedTemplate === template.templateId ? '#3b82f6' : '#e5e7eb'}`,
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                {template.name}
              </button>
            ))}
          </div>
          
          {selectedTemplate && (
            <div style={{
              marginTop: '12px',
              padding: '10px 12px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '4px',
              fontSize: '13px',
              color: '#1e40af'
            }}>
              <span style={{ fontWeight: 600 }}>Example: </span>
              {STANDARD_NOTE_TEMPLATES.find(t => t.templateId === selectedTemplate)?.example}
            </div>
          )}
        </div>
        
        {/* Form */}
        <div style={{ padding: '20px 24px' }}>
          {/* Category */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '6px'
            }}>
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NoteCategory)}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              <option value="observation">Observation</option>
              <option value="action-taken">Action Taken</option>
              <option value="investigation">Investigation</option>
              <option value="escalation">Escalation</option>
              <option value="resolution">Resolution</option>
              <option value="workaround">Workaround</option>
              <option value="monitoring">Monitoring</option>
              <option value="handover">Handover</option>
            </select>
          </div>
          
          {/* Title (optional) */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '6px'
            }}>
              Title (Optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief summary..."
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            />
          </div>
          
          {/* Content */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '6px'
            }}>
              Note Content *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What happened? What action was taken? What should the next operator know?"
              rows={6}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
            
            {/* Quality Feedback */}
            {content.length > 0 && (
              <div style={{
                marginTop: '8px',
                padding: '8px 12px',
                backgroundColor: quality.quality === 'good' ? '#f0fdf4' :
                                quality.quality === 'acceptable' ? '#fffbeb' : '#fef2f2',
                border: `1px solid ${quality.quality === 'good' ? '#bbf7d0' :
                                     quality.quality === 'acceptable' ? '#fde68a' : '#fecaca'}`,
                borderRadius: '4px',
                fontSize: '12px'
              }}>
                {quality.quality === 'good' && <span style={{ color: '#15803d' }}>✓ Good note</span>}
                {quality.quality === 'acceptable' && <span style={{ color: '#92400e' }}>Note quality: Acceptable</span>}
                {quality.quality === 'needs-improvement' && (
                  <div>
                    <div style={{ color: '#991b1b', fontWeight: 600, marginBottom: '4px' }}>
                      Consider improving:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '20px', color: '#991b1b' }}>
                      {quality.suggestions.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Importance */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '6px'
            }}>
              Importance
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['high', 'medium', 'low'] as const).map(level => (
                <button
                  key={level}
                  onClick={() => setImportance(level)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: importance === level ? '#dbeafe' : '#fff',
                    border: `2px solid ${importance === level ? '#3b82f6' : '#e5e7eb'}`,
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
          
          {/* Follow-up */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={requiresFollowup}
                onChange={(e) => setRequiresFollowup(e.target.checked)}
              />
              <span>Requires Follow-up</span>
            </label>
            
            {requiresFollowup && (
              <div style={{ marginTop: '10px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '6px'
                }}>
                  Follow-up Deadline
                </label>
                <input
                  type="datetime-local"
                  value={followupDeadline}
                  onChange={(e) => setFollowupDeadline(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px'
                  }}
                />
              </div>
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px'
        }}>
          <button
            onClick={onCancel}
            style={{
              padding: '10px 20px',
              backgroundColor: '#fff',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          
          <button
            onClick={handleSubmit}
            disabled={!content.trim()}
            style={{
              padding: '10px 20px',
              backgroundColor: content.trim() ? '#3b82f6' : '#d1d5db',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: content.trim() ? 'pointer' : 'not-allowed'
            }}
          >
            Add Note
          </button>
        </div>
      </div>
    </div>
  );
}
