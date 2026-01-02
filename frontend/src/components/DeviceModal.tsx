import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle, CheckCircle, Loader, MapPin } from 'lucide-react';
import { authenticatedPost, authenticatedPut, authenticatedGet } from '../utils/api';

const DEVICE_TYPES = [
  { value: 'tank', label: 'Water Tank', icon: '🏗️' },
  { value: 'borewell', label: 'Borewell', icon: '🚰' },
  { value: 'meter', label: 'Flow Meter', icon: '⚡' },
  { value: 'pipeline', label: 'Pipeline', icon: '🔧' },
  { value: 'sensor', label: 'Sensor', icon: '📡' }
];

interface CreateDeviceModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateDeviceModal: React.FC<CreateDeviceModalProps> = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'sensor',
    position_lat: 17.4451,
    position_lng: 78.3489,
    location_description: '',
    device_id: '',
    sim_number: '',
    thingspeak_channel_id: '',
    thingspeak_read_api_key: '',
    thingspeak_field_tds: 1,
    thingspeak_field_temperature: 2,
    thingspeak_field_voltage: 3,
    thresholds: {
      tds_max: 500,
      temperature_max: 35,
      voltage_min: 3.3
    }
  });

  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [validationSuccess, setValidationSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Client-side validation
    const clientErrors: string[] = [];
    if (!formData.name.trim()) clientErrors.push('Device name is required');
    if (!formData.device_id.trim()) clientErrors.push('Device ID is required');
    if (!formData.thingspeak_channel_id.trim()) clientErrors.push('ThingSpeak Channel ID is required');
    if (!formData.thingspeak_read_api_key.trim()) clientErrors.push('ThingSpeak Read API Key is required');
    if (formData.position_lat < -90 || formData.position_lat > 90) clientErrors.push('Invalid latitude');
    if (formData.position_lng < -180 || formData.position_lng > 180) clientErrors.push('Invalid longitude');

    if (clientErrors.length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setErrors([]);

    try {
      const response = await authenticatedPost('/devices', formData);
      setValidationSuccess(true);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (err: any) {
      const errorDetail = err.response?.data?.detail;
      if (errorDetail) {
        if (typeof errorDetail === 'string') {
          setErrors([errorDetail]);
        } else if (errorDetail.errors) {
          setErrors(Array.isArray(errorDetail.errors) ? errorDetail.errors : [errorDetail.message]);
        } else {
          setErrors([errorDetail.message || 'Failed to create device']);
        }
      } else {
        setErrors([err.message || 'Failed to create device']);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: 'var(--bg-primary)',
        borderRadius: '16px',
        maxWidth: '800px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto',
        border: '1px solid var(--border-default)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--border-default)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          backgroundColor: 'var(--bg-primary)',
          zIndex: 1
        }}>
          <div>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 900,
              color: 'var(--text-primary)',
              marginBottom: '4px'
            }}>
              Deploy New Device
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Configure a new physical IoT device for infrastructure monitoring
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary)',
              borderRadius: '8px'
            }}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          {/* Errors */}
          {errors.length > 0 && (
            <div style={{
              padding: '16px',
              backgroundColor: 'var(--status-error-bg)',
              border: '1px solid var(--status-error-border)',
              borderRadius: '12px',
              marginBottom: '24px'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'start',
                gap: '12px'
              }}>
                <AlertCircle className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--status-error-text)' }} />
                <div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    color: 'var(--status-error-text)',
                    marginBottom: '8px'
                  }}>
                    Validation Failed
                  </div>
                  <ul style={{
                    margin: 0,
                    paddingLeft: '20px',
                    fontSize: '13px',
                    color: 'var(--status-error-text)'
                  }}>
                    {errors.map((error, idx) => (
                      <li key={idx}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Success */}
          {validationSuccess && (
            <div style={{
              padding: '16px',
              backgroundColor: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
              borderRadius: '12px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <CheckCircle className="w-5 h-5" style={{ color: 'var(--status-success-text)' }} />
              <span style={{
                fontSize: '14px',
                fontWeight: 700,
                color: 'var(--status-success-text)'
              }}>
                Device created and validated successfully!
              </span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Basic Info */}
            <div style={{ gridColumn: '1 / -1' }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginBottom: '16px',
                paddingBottom: '8px',
                borderBottom: '2px solid var(--border-default)'
              }}>
                Basic Information
              </h3>
            </div>

            <FormField label="Device Name" required>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Main Tank - Building A"
                style={inputStyle}
                required
              />
            </FormField>

            <FormField label="Device Type" required>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                style={inputStyle}
                required
              >
                {DEVICE_TYPES.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Device ID" required>
              <input
                type="text"
                value={formData.device_id}
                onChange={(e) => setFormData({ ...formData, device_id: e.target.value })}
                placeholder="e.g., EVARA-TDS-001"
                style={inputStyle}
                required
              />
            </FormField>

            <FormField label="SIM Number">
              <input
                type="text"
                value={formData.sim_number}
                onChange={(e) => setFormData({ ...formData, sim_number: e.target.value })}
                placeholder="Optional"
                style={inputStyle}
              />
            </FormField>

            <FormField label="Location Description" style={{ gridColumn: '1 / -1' }}>
              <textarea
                value={formData.location_description}
                onChange={(e) => setFormData({ ...formData, location_description: e.target.value })}
                placeholder="e.g., Ground floor, northwest corner, adjacent to pump room"
                style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }}
              />
            </FormField>

            {/* Geographic Position */}
            <div style={{ gridColumn: '1 / -1', marginTop: '12px' }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginBottom: '16px',
                paddingBottom: '8px',
                borderBottom: '2px solid var(--border-default)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <MapPin className="w-5 h-5" />
                Geographic Coordinates
              </h3>
            </div>

            <FormField label="Latitude" required>
              <input
                type="number"
                step="0.000001"
                value={formData.position_lat}
                onChange={(e) => setFormData({ ...formData, position_lat: parseFloat(e.target.value) })}
                style={inputStyle}
                required
              />
            </FormField>

            <FormField label="Longitude" required>
              <input
                type="number"
                step="0.000001"
                value={formData.position_lng}
                onChange={(e) => setFormData({ ...formData, position_lng: parseFloat(e.target.value) })}
                style={inputStyle}
                required
              />
            </FormField>

            {/* ThingSpeak Configuration */}
            <div style={{ gridColumn: '1 / -1', marginTop: '12px' }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginBottom: '16px',
                paddingBottom: '8px',
                borderBottom: '2px solid var(--border-default)'
              }}>
                ThingSpeak Data Source
              </h3>
            </div>

            <FormField label="Channel ID" required>
              <input
                type="text"
                value={formData.thingspeak_channel_id}
                onChange={(e) => setFormData({ ...formData, thingspeak_channel_id: e.target.value })}
                placeholder="e.g., 2713286"
                style={inputStyle}
                required
              />
            </FormField>

            <FormField label="Read API Key" required>
              <input
                type="text"
                value={formData.thingspeak_read_api_key}
                onChange={(e) => setFormData({ ...formData, thingspeak_read_api_key: e.target.value })}
                placeholder="e.g., EHEK3A1XD48TY98B"
                style={inputStyle}
                required
              />
            </FormField>

            <FormField label="TDS Field Number">
              <input
                type="number"
                min="1"
                max="8"
                value={formData.thingspeak_field_tds}
                onChange={(e) => setFormData({ ...formData, thingspeak_field_tds: parseInt(e.target.value) })}
                style={inputStyle}
              />
            </FormField>

            <FormField label="Temperature Field Number">
              <input
                type="number"
                min="1"
                max="8"
                value={formData.thingspeak_field_temperature}
                onChange={(e) => setFormData({ ...formData, thingspeak_field_temperature: parseInt(e.target.value) })}
                style={inputStyle}
              />
            </FormField>

            <FormField label="Voltage Field Number">
              <input
                type="number"
                min="1"
                max="8"
                value={formData.thingspeak_field_voltage}
                onChange={(e) => setFormData({ ...formData, thingspeak_field_voltage: parseInt(e.target.value) })}
                style={inputStyle}
              />
            </FormField>

            {/* Thresholds */}
            <div style={{ gridColumn: '1 / -1', marginTop: '12px' }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                marginBottom: '16px',
                paddingBottom: '8px',
                borderBottom: '2px solid var(--border-default)'
              }}>
                Alert Thresholds
              </h3>
            </div>

            <FormField label="TDS Max (PPM)">
              <input
                type="number"
                value={formData.thresholds.tds_max}
                onChange={(e) => setFormData({
                  ...formData,
                  thresholds: { ...formData.thresholds, tds_max: parseInt(e.target.value) }
                })}
                style={inputStyle}
              />
            </FormField>

            <FormField label="Temperature Max (°C)">
              <input
                type="number"
                value={formData.thresholds.temperature_max}
                onChange={(e) => setFormData({
                  ...formData,
                  thresholds: { ...formData.thresholds, temperature_max: parseInt(e.target.value) }
                })}
                style={inputStyle}
              />
            </FormField>

            <FormField label="Voltage Min (V)">
              <input
                type="number"
                step="0.1"
                value={formData.thresholds.voltage_min}
                onChange={(e) => setFormData({
                  ...formData,
                  thresholds: { ...formData.thresholds, voltage_min: parseFloat(e.target.value) }
                })}
                style={inputStyle}
              />
            </FormField>
          </div>

          {/* Actions */}
          <div style={{
            marginTop: '32px',
            paddingTop: '24px',
            borderTop: '1px solid var(--border-default)',
            display: 'flex',
            gap: '12px',
            justifyContent: 'flex-end'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 700,
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                borderRadius: '10px',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.5 : 1
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || validationSuccess}
              style={{
                padding: '12px 32px',
                fontSize: '14px',
                fontWeight: 700,
                border: 'none',
                background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))',
                color: 'white',
                borderRadius: '10px',
                cursor: (submitting || validationSuccess) ? 'not-allowed' : 'pointer',
                opacity: (submitting || validationSuccess) ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {submitting ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Validating & Creating...
                </>
              ) : validationSuccess ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Created!
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Create & Validate Device
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const FormField: React.FC<{
  label: string;
  required?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ label, required, children, style }) => (
  <div style={style}>
    <label style={{
      display: 'block',
      fontSize: '13px',
      fontWeight: 700,
      color: 'var(--text-secondary)',
      marginBottom: '8px'
    }}>
      {label}
      {required && <span style={{ color: 'var(--status-error-text)', marginLeft: '4px' }}>*</span>}
    </label>
    {children}
  </div>
);

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  fontSize: '14px',
  backgroundColor: 'var(--bg-tertiary)',
  border: '1px solid var(--border-default)',
  borderRadius: '8px',
  color: 'var(--text-primary)',
  outline: 'none',
  transition: 'all 0.2s',
  fontFamily: 'inherit'
};
