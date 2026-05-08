import axios from 'axios';
import { cacheGetJSON, cacheSetJSON } from './cache';

export interface ResolvedLocation {
  country_code: string;
  country_name: string;
  city: string;
  source: 'gps' | 'ip' | 'default';
}

const DEFAULT_LOCATION: ResolvedLocation = {
  country_code: 'US',
  country_name: 'United States',
  city: 'Unknown',
  source: 'default',
};

export const resolveFromCoords = async (
  lat: number,
  lng: number,
): Promise<ResolvedLocation> => {
  const cacheKey = `loc:gps:${lat.toFixed(2)}:${lng.toFixed(2)}`;
  const cached = await cacheGetJSON<ResolvedLocation>(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon: lng, format: 'json' },
      headers: { 'User-Agent': 'mealapp/1.0' },
      timeout: 5000,
    });
    const addr = data?.address ?? {};
    const result: ResolvedLocation = {
      country_code: (addr.country_code ?? '').toUpperCase() || DEFAULT_LOCATION.country_code,
      country_name: addr.country ?? DEFAULT_LOCATION.country_name,
      city: addr.city ?? addr.town ?? addr.village ?? addr.state ?? 'Unknown',
      source: 'gps',
    };
    await cacheSetJSON(cacheKey, result, 86400);
    return result;
  } catch {
    return DEFAULT_LOCATION;
  }
};

export const resolveFromIP = async (ip: string): Promise<ResolvedLocation> => {
  const cacheKey = `loc:ip:${ip}`;
  const cached = await cacheGetJSON<ResolvedLocation>(cacheKey);
  if (cached) return cached;

  try {
    const { data } = await axios.get(`http://ip-api.com/json/${ip}`, { timeout: 5000 });
    if (data.status !== 'success') return DEFAULT_LOCATION;
    const result: ResolvedLocation = {
      country_code: data.countryCode,
      country_name: data.country,
      city: data.city,
      source: 'ip',
    };
    await cacheSetJSON(cacheKey, result, 86400);
    return result;
  } catch {
    return DEFAULT_LOCATION;
  }
};

export const resolveLocation = async (input: {
  lat?: number;
  lng?: number;
  ip?: string;
}): Promise<ResolvedLocation> => {
  if (typeof input.lat === 'number' && typeof input.lng === 'number') {
    return resolveFromCoords(input.lat, input.lng);
  }
  if (input.ip) {
    return resolveFromIP(input.ip);
  }
  return DEFAULT_LOCATION;
};
