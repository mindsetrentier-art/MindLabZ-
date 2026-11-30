import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  Snowflake,
} from 'lucide-react';

export const GMP_SOLUTION_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

/**
 * Maps Google Maps Platform Weather API `conditionType` strings to standard WMO weather codes
 * so icons and visual descriptors stay consistent across providers.
 */
export function mapGoogleConditionToWmoCode(conditionType?: string | null): number {
  const normalized = String(conditionType || '').toUpperCase().trim();
  if (!normalized) return 1;

  if (normalized === 'CLEAR') return 0;
  if (normalized === 'MOSTLY_CLEAR') return 1;
  if (normalized === 'PARTLY_CLOUDY') return 2;
  if (normalized === 'MOSTLY_CLOUDY' || normalized === 'CLOUDY') return 3;
  if (normalized.includes('FOG') || normalized.includes('MIST') || normalized.includes('HAZE')) return 45;
  if (normalized.includes('THUNDER') || normalized.includes('STORM') || normalized.includes('HAIL')) return 95;
  if (
    normalized.includes('SNOW') ||
    normalized.includes('SLEET') ||
    normalized.includes('FLURR') ||
    normalized.includes('BLIZZARD') ||
    normalized.includes('ICE')
  ) {
    return 73;
  }
  if (
    normalized.includes('RAIN') ||
    normalized.includes('SHOWER') ||
    normalized.includes('DRIZZLE')
  ) {
    return normalized.includes('HEAVY') ? 65 : 61;
  }
  if (normalized === 'WINDY' || normalized === 'BREEZY') return 2;
  return 1;
}

export function getWeatherVisuals(code: number, isDay = true) {
  if (code === 0) {
    return {
      labelFr: isDay ? 'Beau & Ensoleillé' : 'Nuit Claire & Étoilée',
      shortLabelFr: isDay ? 'Ensoleillé' : 'Ciel dégagé',
      conditionKey: 'sunny',
      conditionState: 'ensoleille' as const,
      icon: Sun,
      color: 'text-[#F59E0B]',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
      bgGlow: 'from-amber-400/20 to-orange-400/10',
    };
  }
  if (code === 1) {
    return {
      labelFr: isDay ? 'Beau temps (Voile léger)' : 'Nuit peu nuageuse',
      shortLabelFr: 'Beau temps',
      conditionKey: 'mostly-sunny',
      conditionState: 'beau' as const,
      icon: CloudSun,
      color: 'text-[#F59E0B]',
      badgeBg: 'bg-amber-50 text-amber-900 border-amber-200',
      bgGlow: 'from-amber-300/15 to-stone-400/10',
    };
  }
  if (code === 2) {
    return {
      labelFr: 'Partiellement nuageux',
      shortLabelFr: 'Éclaircies',
      conditionKey: 'partly-cloudy',
      conditionState: 'nuageux' as const,
      icon: CloudSun,
      color: 'text-[#EAB308]',
      badgeBg: 'bg-sky-50 text-sky-900 border-sky-200',
      bgGlow: 'from-amber-300/15 to-stone-400/10',
    };
  }
  if (code === 3) {
    return {
      labelFr: 'Nuageux & Ciel couvert',
      shortLabelFr: 'Nuageux',
      conditionKey: 'cloudy',
      conditionState: 'nuageux' as const,
      icon: Cloud,
      color: 'text-[#64748B]',
      badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
      bgGlow: 'from-slate-400/15 to-stone-400/10',
    };
  }
  if (code === 45 || code === 48) {
    return {
      labelFr: 'Brouillard & Brume',
      shortLabelFr: 'Brumeux',
      conditionKey: 'foggy',
      conditionState: 'nuageux' as const,
      icon: Cloud,
      color: 'text-[#78716C]',
      badgeBg: 'bg-stone-100 text-stone-700 border-stone-300',
      bgGlow: 'from-stone-400/15 to-stone-300/10',
    };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return {
      labelFr: 'Pluvieux & Averses',
      shortLabelFr: 'Pluvieux',
      conditionKey: 'rainy',
      conditionState: 'pluvieux' as const,
      icon: CloudRain,
      color: 'text-[#3B82F6]',
      badgeBg: 'bg-blue-50 text-blue-800 border-blue-200',
      bgGlow: 'from-blue-500/20 to-indigo-500/10',
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      labelFr: 'Chutes de neige',
      shortLabelFr: 'Neigeux',
      conditionKey: 'snowy',
      conditionState: 'neigeux' as const,
      icon: Snowflake,
      color: 'text-[#06B6D4]',
      badgeBg: 'bg-cyan-50 text-cyan-800 border-cyan-200',
      bgGlow: 'from-cyan-400/20 to-blue-400/10',
    };
  }
  if (code >= 95) {
    return {
      labelFr: 'Orageux & Éclairs',
      shortLabelFr: 'Orageux',
      conditionKey: 'stormy',
      conditionState: 'orageux' as const,
      icon: CloudLightning,
      color: 'text-[#8B5CF6]',
      badgeBg: 'bg-purple-50 text-purple-800 border-purple-200',
      bgGlow: 'from-purple-500/20 to-indigo-500/10',
    };
  }
  return {
    labelFr: 'Beau temps tempéré',
    shortLabelFr: 'Tempéré',
    conditionKey: 'mild',
    conditionState: 'beau' as const,
    icon: CloudSun,
    color: 'text-[#6C4CF1]',
    badgeBg: 'bg-purple-50 text-purple-800 border-purple-200',
    bgGlow: 'from-purple-400/15 to-indigo-400/10',
  };
}

export function getWindDescription(speedKmh: number) {
  if (speedKmh < 8) return { label: 'Vent très faible', level: 'calm', color: 'text-emerald-700' };
  if (speedKmh < 20) return { label: 'Brise légère', level: 'breeze', color: 'text-teal-700' };
  if (speedKmh < 35) return { label: 'Vent modéré', level: 'moderate', color: 'text-blue-700' };
  if (speedKmh < 50) return { label: 'Vent soutenu', level: 'strong', color: 'text-amber-700' };
  return { label: 'Fortes rafales', level: 'gale', color: 'text-rose-700' };
}

export function formatCardinalWindFr(cardinal?: string | null): string {
  if (!cardinal) return '';
  const map: Record<string, string> = {
    NORTH: 'N',
    NORTH_NORTHEAST: 'NNE',
    NORTHEAST: 'NE',
    EAST_NORTHEAST: 'ENE',
    EAST: 'E',
    EAST_SOUTHEAST: 'ESE',
    SOUTHEAST: 'SE',
    SOUTH_SOUTHEAST: 'SSE',
    SOUTH: 'S',
    SOUTH_SOUTHWEST: 'SSO',
    SOUTHWEST: 'SO',
    WEST_SOUTHWEST: 'OSO',
    WEST: 'O',
    WEST_NORTHWEST: 'ONO',
    NORTHWEST: 'NO',
    NORTH_NORTHWEST: 'NNO',
  };
  return map[cardinal.toUpperCase()] || cardinal;
}

export function formatMoonPhaseFr(phase?: string | null): string {
  if (!phase) return '';
  const map: Record<string, string> = {
    NEW_MOON: 'Nouvelle lune',
    WAXING_CRESCENT: 'Premier croissant',
    FIRST_QUARTER: 'Premier quartier',
    WAXING_GIBBOUS: 'Lune gibbeuse croissante',
    FULL_MOON: 'Pleine lune',
    WANING_GIBBOUS: 'Lune gibbeuse décroissante',
    LAST_QUARTER: 'Dernier quartier',
    WANING_CRESCENT: 'Dernier croissant',
  };
  return map[phase.toUpperCase()] || phase;
}

export function getAqiVisuals(aqi: number) {
  if (aqi <= 20) {
    return {
      levelFr: 'Excellent (Air Très Pur)',
      levelColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      barColor: 'bg-emerald-500',
      status: 'safe',
    };
  }
  if (aqi <= 40) {
    return {
      levelFr: 'Bon (Qualité Satisfaisante)',
      levelColor: 'text-teal-700',
      badgeBg: 'bg-teal-50 border-teal-200 text-teal-800',
      barColor: 'bg-teal-500',
      status: 'safe',
    };
  }
  if (aqi <= 60) {
    return {
      levelFr: 'Modéré (Acceptable)',
      levelColor: 'text-amber-700',
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      barColor: 'bg-amber-500',
      status: 'moderate',
    };
  }
  if (aqi <= 80) {
    return {
      levelFr: 'Dégradé (Pollution Sensible)',
      levelColor: 'text-orange-700',
      badgeBg: 'bg-orange-50 border-orange-200 text-orange-800',
      barColor: 'bg-orange-500',
      status: 'warning',
    };
  }
  return {
    levelFr: 'Mauvais (Pic de Pollution)',
    levelColor: 'text-rose-700',
    badgeBg: 'bg-rose-50 border-rose-200 text-rose-800',
    barColor: 'bg-rose-500',
    status: 'alert',
  };
}

export function getPollenRiskVisuals(
  grass: number,
  birch: number,
  olive: number,
  ragweed: number,
  alder: number,
  upiMax?: number | null
) {
  if (typeof upiMax === 'number' && Number.isFinite(upiMax)) {
    if (upiMax <= 0) {
      return {
        risk: 'Nul' as const,
        color: 'text-emerald-700',
        badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        advice: 'Aucun risque allergène détecté dans l’atmosphère.',
      };
    }
    if (upiMax === 1) {
      return {
        risk: 'Faible' as const,
        color: 'text-teal-700',
        badgeBg: 'bg-teal-50 border-teal-200 text-teal-800',
        advice: 'Niveau pollinique très faible. Conditions idéales en extérieur.',
      };
    }
    if (upiMax === 2) {
      return {
        risk: 'Modéré' as const,
        color: 'text-amber-700',
        badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
        advice: 'Présence modérée de pollens. Aérez tôt le matin ou après la pluie si vous êtes sensible.',
      };
    }
    if (upiMax === 3) {
      return {
        risk: 'Élevé' as const,
        color: 'text-orange-700',
        badgeBg: 'bg-orange-50 border-orange-200 text-orange-800',
        advice: 'Forte concentration pollinique. Limitez les activités intenses en plein air l’après-midi.',
      };
    }
    return {
      risk: 'Très élevé' as const,
      color: 'text-rose-700',
      badgeBg: 'bg-rose-50 border-rose-200 text-rose-800',
      advice: 'Alerte pollinique maximale. Portez des lunettes et rincez vos cheveux le soir.',
    };
  }

  const maxConcentration = Math.max(grass, birch, olive, ragweed, alder);
  if (maxConcentration === 0) {
    return {
      risk: 'Nul' as const,
      color: 'text-emerald-700',
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      advice: 'Aucun risque allergène détecté dans l’atmosphère.',
    };
  }
  if (maxConcentration < 10) {
    return {
      risk: 'Faible' as const,
      color: 'text-teal-700',
      badgeBg: 'bg-teal-50 border-teal-200 text-teal-800',
      advice: 'Traces mineures de pollens. Risque très faible pour les personnes sensibles.',
    };
  }
  if (maxConcentration < 45) {
    return {
      risk: 'Modéré' as const,
      color: 'text-amber-700',
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      advice: 'Présence modérée. Aérez tôt le matin ou après la pluie si vous êtes allergique.',
    };
  }
  if (maxConcentration < 90) {
    return {
      risk: 'Élevé' as const,
      color: 'text-orange-700',
      badgeBg: 'bg-orange-50 border-orange-200 text-orange-800',
      advice: 'Forte concentration pollinique. Évitez les activités intenses en plein air l’après-midi.',
    };
  }
  return {
    risk: 'Très élevé' as const,
    color: 'text-rose-700',
    badgeBg: 'bg-rose-50 border-rose-200 text-rose-800',
    advice: 'Alerte pollinique maximale. Portez des lunettes de soleil et rincez vos cheveux le soir.',
  };
}

export function getGoogleWeatherIconUrl(iconBaseUri?: string | null): string | null {
  if (!iconBaseUri || typeof iconBaseUri !== 'string') return null;
  if (iconBaseUri.endsWith('.svg') || iconBaseUri.endsWith('.png')) return iconBaseUri;
  return `${iconBaseUri}.svg`;
}

export function formatAlertSeverityFr(severity?: string | null): {
  label: string;
  classes: string;
} {
  const s = String(severity || '').toUpperCase();
  if (s === 'EXTREME') {
    return {
      label: 'Alerte Extrême',
      classes: 'bg-rose-100 text-rose-900 border-rose-300',
    };
  }
  if (s === 'SEVERE') {
    return {
      label: 'Vigilance Sévère',
      classes: 'bg-orange-100 text-orange-900 border-orange-300',
    };
  }
  if (s === 'MODERATE') {
    return {
      label: 'Vigilance Modérée',
      classes: 'bg-amber-100 text-amber-900 border-amber-300',
    };
  }
  return {
    label: 'Information Météo',
    classes: 'bg-sky-100 text-sky-900 border-sky-300',
  };
}

export function dispatchGmpQuotaExceededIfNeeded(payload: any, httpStatus?: number): boolean {
  const isQuotaHttp = httpStatus === 429;
  const isQuotaBody = Boolean(payload?.quotaExceeded);
  if (isQuotaHttp || isQuotaBody) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return true;
  }
  return false;
}
