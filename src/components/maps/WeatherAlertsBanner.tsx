import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { WeatherAlertItem } from '../../types/mapsWeather';
import {
  buildAlertsFingerprint,
  formatAlertSeverityFr,
  getAlertBannerVisuals,
  sortWeatherAlertsByPriority,
} from '../../utils/mapsWeatherHelpers';

interface WeatherAlertsBannerProps {
  alerts: WeatherAlertItem[];
  locationLabel: string;
  isLoading: boolean;
  lastUpdated: Date | null;
  errorMessage?: string | null;
  onRefreshAlerts: () => Promise<unknown> | void;
}

function formatShortTime(iso?: string | null): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const WeatherAlertsBanner: React.FC<WeatherAlertsBannerProps> = ({
  alerts,
  locationLabel,
  isLoading,
  lastUpdated,
  errorMessage,
  onRefreshAlerts,
}) => {
  const sortedAlerts = useMemo(() => sortWeatherAlertsByPriority(alerts), [alerts]);
  const fingerprint = useMemo(() => buildAlertsFingerprint(sortedAlerts), [sortedAlerts]);

  const [dismissedFingerprint, setDismissedFingerprint] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Auto-open details when a critical alert set appears, and reset dismissal on new fingerprint
  useEffect(() => {
    if (!fingerprint) {
      setIsExpanded(false);
      return;
    }
    if (fingerprint !== dismissedFingerprint) {
      const topSeverity = String(sortedAlerts[0]?.severity || '').toUpperCase();
      setIsExpanded(topSeverity === 'EXTREME' || topSeverity === 'SEVERE');
    }
  }, [fingerprint, dismissedFingerprint, sortedAlerts]);

  if (sortedAlerts.length === 0 || fingerprint === dismissedFingerprint) {
    return null;
  }

  const primary = sortedAlerts[0];
  const secondaryAlerts = sortedAlerts.slice(1);
  const sev = formatAlertSeverityFr(primary.severity);
  const visuals = getAlertBannerVisuals(primary.severity);

  return (
    <section
      role="region"
      aria-label="Alertes météorologiques en temps réel"
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs transition-colors ${visuals.surfaceClasses}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 shrink-0">
            {String(primary.severity).toUpperCase() === 'EXTREME' ? (
              <ShieldAlert className={`w-5 h-5 ${visuals.iconColor}`} />
            ) : (
              <AlertTriangle className={`w-5 h-5 ${visuals.iconColor}`} />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
              <span className={visuals.accentTextColor}>{sev.label}</span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span className="opacity-80">{visuals.priorityLabel}</span>
              {(primary.areaName || locationLabel) && (
                <>
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="opacity-85 truncate max-w-[240px]">
                    {primary.areaName || locationLabel}
                  </span>
                </>
              )}
              {sortedAlerts.length > 1 && (
                <>
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="tabular-nums opacity-85">
                    {sortedAlerts.length} alertes actives
                  </span>
                </>
              )}
              {primary.expirationTime && (
                <>
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="tabular-nums opacity-80">
                    Fin {formatShortTime(primary.expirationTime)}
                  </span>
                </>
              )}
            </div>

            <h2 className="text-sm sm:text-[15px] font-extrabold tracking-tight leading-snug">
              {primary.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => void onRefreshAlerts()}
            disabled={isLoading}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${visuals.buttonHoverClass}`}
            title="Actualiser les alertes en temps réel"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${visuals.buttonHoverClass}`}
          >
            <span>{isExpanded ? 'Masquer' : 'Détails'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setDismissedFingerprint(fingerprint)}
            aria-label="Fermer la bannière d'alerte"
            title="Masquer cette alerte"
            className={`min-h-[40px] min-w-[40px] rounded-xl inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer ${visuals.buttonHoverClass}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className={`mt-3 pt-3 border-t ${visuals.dividerClass} space-y-3 text-xs`}>
          {primary.description && (
            <p className="leading-relaxed opacity-90">{primary.description}</p>
          )}

          {primary.instruction.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 opacity-90">
              {primary.instruction.map((inst, idx) => (
                <li key={idx}>{inst}</li>
              ))}
            </ul>
          )}

          {secondaryAlerts.length > 0 && (
            <div className={`pt-2.5 border-t ${visuals.dividerClass} space-y-2`}>
              {secondaryAlerts.map((extra) => {
                const extraSev = formatAlertSeverityFr(extra.severity);
                return (
                  <div key={extra.alertId} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-bold">
                      <span>{extra.title}</span>
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <span className="text-[11px] font-semibold opacity-85">{extraSev.label}</span>
                      {extra.expirationTime && (
                        <>
                          <span aria-hidden="true" className="opacity-40">
                            ·
                          </span>
                          <span className="text-[11px] font-normal tabular-nums opacity-80">
                            Fin {formatShortTime(extra.expirationTime)}
                          </span>
                        </>
                      )}
                    </div>
                    {extra.description && (
                      <p className="text-[11.5px] opacity-85 leading-relaxed">
                        {extra.description}
                      </p>
                    )}
                    <p className="text-[11px] opacity-80">
                      Source :{' '}
                      <a
                        href={extra.dataSource.authorityUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold underline hover:opacity-100 inline-flex items-center gap-1"
                      >
                        <span>{extra.dataSource.name}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div
            className={`pt-2 border-t ${visuals.dividerClass} flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-85`}
          >
            <span>
              Source officielle :{' '}
              <a
                href={primary.dataSource.authorityUri}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline hover:opacity-100 inline-flex items-center gap-1"
              >
                <span>{primary.dataSource.name}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </span>
            <div className="flex items-center gap-2 tabular-nums">
              {errorMessage && <span>{errorMessage}</span>}
              {lastUpdated && (
                <span>
                  Vérifié à{' '}
                  {lastUpdated.toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
