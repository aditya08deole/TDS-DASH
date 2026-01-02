/**
 * Incident Mode Panel
 * 
 * Dedicated emergency UI panel for incident mode.
 * Optimized for 2 AM, high-stress operation.
 */

import React from 'react';
import { AlertTriangle, MapPin, Clock, TrendingUp, TrendingDown, Minus, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { useIncidentModeStore, useEmergencySummary } from '../../store/useIncidentModeStore';

export function IncidentModePanel() {
  const summary = useEmergencySummary();
  const { mode, exitIncidentMode, config } = useIncidentModeStore();
  
  if (!mode?.isActive || !summary) return null;
  
  const handleExit = () => {
    const username = 'Current User'; // TODO: Get from auth store
    if (mode.canExit) {
      exitIncidentMode('manual-acknowledgment', username, 'Operator confirmed resolution');
    }
  };
  
  // Pulsing animation for critical severity
  const shouldPulse = config.usePulsing && summary.howSevere.level === 'emergency';
  
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-gray-900 shadow-2xl">
      {/* Emergency header banner */}
      <div 
        className={`
          px-6 py-3 flex items-center justify-between
          ${summary.howSevere.level === 'emergency' 
            ? 'bg-red-900 border-b-4 border-red-500' 
            : 'bg-orange-900 border-b-4 border-orange-500'
          }
          ${shouldPulse ? 'animate-pulse-slow' : ''}
        `}
      >
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-7 h-7 text-white" />
          <div>
            <div className="text-white font-bold text-lg uppercase tracking-wide">
              {summary.howSevere.level === 'emergency' ? 'EMERGENCY INCIDENT' : 'CRITICAL INCIDENT'}
            </div>
            <div className="text-white/90 text-sm">
              Incident Mode Active - {mode.activationReason}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Exit button (if allowed) */}
          {mode.canExit && (
            <button
              onClick={handleExit}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded font-medium transition-colors"
            >
              Exit Incident Mode
            </button>
          )}
          {!mode.canExit && mode.exitConditions.manualAcknowledgmentRequired && (
            <div className="text-white/80 text-sm">
              Admin acknowledgment required to exit
            </div>
          )}
        </div>
      </div>
      
      {/* Main incident summary */}
      <div className="px-6 py-5 bg-gray-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column: Primary information */}
          <div className="space-y-4">
            {/* WHAT IS WRONG */}
            <div>
              <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-1">
                What is wrong
              </div>
              <div className={`text-white font-semibold ${config.increaseTextSize ? 'text-2xl' : 'text-xl'}`}>
                {summary.whatIsWrong}
              </div>
            </div>
            
            {/* WHERE */}
            <div>
              <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-1">
                Where
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-5 h-5 text-blue-400 mt-1 flex-shrink-0" />
                <div>
                  <div className={`text-white font-medium ${config.increaseTextSize ? 'text-lg' : 'text-base'}`}>
                    {summary.whereIsIt.locationName}
                  </div>
                  <div className="text-gray-300 text-sm">
                    {summary.whereIsIt.physicalContext}
                  </div>
                </div>
              </div>
            </div>
            
            {/* HOW SEVERE */}
            <div>
              <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-1">
                How severe
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`
                    px-3 py-1 rounded text-xs font-bold uppercase
                    ${summary.howSevere.level === 'emergency' 
                      ? 'bg-red-500 text-white' 
                      : 'bg-orange-500 text-white'
                    }
                  `}>
                    {summary.howSevere.level}
                  </span>
                  <span className="text-white font-medium">
                    {summary.howSevere.scope}
                  </span>
                </div>
                <div className="text-gray-300 text-sm">
                  {summary.howSevere.impactDescription}
                </div>
              </div>
            </div>
            
            {/* SINCE WHEN */}
            <div>
              <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-1">
                Since when
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-5 h-5 text-yellow-400 mt-1 flex-shrink-0" />
                <div>
                  <div className={`text-white font-medium ${config.increaseTextSize ? 'text-lg' : 'text-base'}`}>
                    {summary.sinceWhen.elapsedTime} ago
                  </div>
                  <div className="text-gray-300 text-sm flex items-center gap-2">
                    {summary.sinceWhen.trendSummary}
                    {summary.sinceWhen.trendSummary.toLowerCase().includes('worsening') && (
                      <TrendingDown className="w-4 h-4 text-red-400" />
                    )}
                    {summary.sinceWhen.trendSummary.toLowerCase().includes('improving') && (
                      <TrendingUp className="w-4 h-4 text-green-400" />
                    )}
                    {summary.sinceWhen.trendSummary.toLowerCase().includes('stable') && (
                      <Minus className="w-4 h-4 text-blue-400" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right column: Operator guidance */}
          <div className="space-y-4">
            {/* Data confidence warning (if low) */}
            {summary.dataConfidence.useWithCaution && (
              <div className="bg-yellow-900/30 border border-yellow-600 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-yellow-300 font-semibold text-sm mb-1">
                      Data Confidence Warning
                    </div>
                    <div className="text-yellow-200 text-sm">
                      {summary.dataConfidence.warning}
                    </div>
                    {summary.dataConfidence.lastVerifiedAt && (
                      <div className="text-yellow-300/80 text-xs mt-1">
                        Last verified: {new Date(summary.dataConfidence.lastVerifiedAt).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* WHAT THIS MEANS */}
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="text-gray-300 text-xs uppercase tracking-wide font-semibold mb-2">
                What this means
              </div>
              <div className={`text-gray-100 ${config.increaseTextSize ? 'text-base leading-relaxed' : 'text-sm'}`}>
                {summary.whatThisMeans}
              </div>
            </div>
            
            {/* SUGGESTED NEXT STEPS */}
            <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4">
              <div className="text-blue-300 text-xs uppercase tracking-wide font-semibold mb-3">
                Suggested next steps
              </div>
              <ol className="space-y-2">
                {summary.suggestedNextSteps.map((step, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center mt-0.5">
                      {index + 1}
                    </span>
                    <span className={`text-blue-100 ${config.increaseTextSize ? 'text-base' : 'text-sm'}`}>
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            
            {/* Regulatory implications (if any) */}
            {summary.regulatoryImplications && (
              <div className="bg-purple-900/30 border border-purple-600 rounded-lg p-3">
                <div className="text-purple-300 text-xs font-semibold mb-1">
                  Regulatory Note
                </div>
                <div className="text-purple-200 text-xs">
                  {summary.regulatoryImplications}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Bottom status bar */}
        <div className="mt-4 pt-4 border-t border-gray-700 flex items-center justify-between text-sm">
          <div className="flex items-center gap-6 text-gray-400">
            <div>
              Activated: {new Date(mode.activatedAt).toLocaleTimeString()}
            </div>
            <div>
              By: {mode.activatedBy}
            </div>
            {summary.affectedPopulation && (
              <div>
                Population at risk: {summary.affectedPopulation.toLocaleString()}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            {/* Exit condition indicators */}
            <div className="flex items-center gap-2 text-xs">
              {mode.exitConditions.allIncidentsResolved ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className="w-4 h-4 text-gray-500" />
              )}
              <span className={mode.exitConditions.allIncidentsResolved ? 'text-green-400' : 'text-gray-500'}>
                All resolved
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              {mode.exitConditions.criticalIncidentsCleared ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <XCircle className="w-4 h-4 text-gray-500" />
              )}
              <span className={mode.exitConditions.criticalIncidentsCleared ? 'text-green-400' : 'text-gray-500'}>
                Critical cleared
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Incident Mode Layout Wrapper
 * 
 * Wraps the main dashboard and applies layout transformations
 */
export function IncidentModeLayout({ children }: { children: React.ReactNode }) {
  const isIncidentMode = useIncidentModeStore(state => state.mode?.isActive ?? false);
  const config = useIncidentModeStore(state => state.config);
  
  return (
    <div className={`
      ${isIncidentMode ? 'incident-mode-active' : ''}
      ${config.increaseTextSize ? 'text-scale-110' : ''}
      ${config.hideSecondaryUI ? 'hide-secondary-ui' : ''}
    `}>
      <IncidentModePanel />
      
      <div className={`
        ${isIncidentMode ? 'mt-[280px]' : ''}
        transition-all duration-300
      `}>
        {children}
      </div>
    </div>
  );
}
