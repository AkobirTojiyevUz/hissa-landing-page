import type { Language } from '../../app/i18n/translations';

export interface CategoryOut {
  slug: string;
  name: string;
  icon: string;
}

export interface PartnerOut {
  slug: string;
  name: string;
  category: string;
  logo_url: string;
  logo_fit: 'bleed' | 'inset' | string;
  rating: number;
  popular_products: string;
  plans: string[];
  max_months: number;
}

export interface BranchOut {
  slug: string;
  partner_slug: string;
  partner_name: string;
  name: string;
  category: string;
  lat: number;
  lng: number;
  address: string;
  district: string;
  city: string;
  phone: string;
  working_hours: string;
  plans: string[];
  tez_qr_available: boolean;
  popular_item: string;
  distance_m: number | null;
  walk_minutes: number | null;
}

export interface PlanOut {
  code: string;
  months: number;
  markup_percent: number;
}

export interface FaqOut {
  question: string;
  answer: string;
}

export type FaqAudience = 'shoppers' | 'merchants';

export interface StatOut {
  value: string;
  label: string;
}

export interface CalculatorSettingsOut {
  min?: number;
  max?: number;
  step?: number;
  presets?: number[];
}

export interface PublicSettingsOut {
  support_phone: string | null;
  app_store_url: string | null;
  google_play_url: string | null;
  calculator: CalculatorSettingsOut | null;
}

export interface SiteContentOut {
  stats: Record<string, StatOut>;
  settings: PublicSettingsOut;
}

interface SuccessEnvelope<T> {
  success: boolean;
  data: T;
  error?: {
    code?: string;
    message?: string;
  } | null;
}

export interface BranchesQueryParams {
  category?: string;
  q?: string;
  lat?: number;
  lng?: number;
}

const DEFAULT_REMOTE_API_ORIGIN = 'https://hissa.qrpay.uz';

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('qrpay.uz')) {
    return '/api';
  }
  return `${DEFAULT_REMOTE_API_ORIGIN}/api`;
}

export function resolveApiAssetUrl(assetPath: string): string {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('qrpay.uz')) {
    return normalized;
  }
  return `${DEFAULT_REMOTE_API_ORIGIN}${normalized}`;
}

export function toApiLocale(language: Language): string {
  return language === 'uz_lat' ? 'uz-Latn' : language;
}

function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function requestJson<T>(
  path: string,
  language: Language,
  signal?: AbortSignal,
): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'Accept-Language': toApiLocale(language),
      'X-Correlation-ID': createCorrelationId(),
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${path}`);
  }

  const payload = (await response.json()) as SuccessEnvelope<T>;
  if (!payload || !payload.success || payload.data === undefined) {
    throw new Error(payload?.error?.message || `Unexpected response envelope for ${path}`);
  }

  return payload.data;
}

// Catalog endpoints (4)

export function fetchCategories(language: Language, signal?: AbortSignal): Promise<CategoryOut[]> {
  return requestJson<CategoryOut[]>('/v1/categories', language, signal);
}

export function fetchPartners(language: Language, signal?: AbortSignal): Promise<PartnerOut[]> {
  return requestJson<PartnerOut[]>('/v1/partners', language, signal);
}

export function fetchBranches(
  params: BranchesQueryParams,
  language: Language,
  signal?: AbortSignal,
): Promise<BranchOut[]> {
  const search = new URLSearchParams();
  if (params.category && params.category !== 'all') {
    search.set('category', params.category);
  }
  if (params.q && params.q.trim()) {
    search.set('q', params.q.trim());
  }
  if (typeof params.lat === 'number' && Number.isFinite(params.lat)) {
    search.set('lat', String(params.lat));
  }
  if (typeof params.lng === 'number' && Number.isFinite(params.lng)) {
    search.set('lng', String(params.lng));
  }
  const qs = search.toString();
  return requestJson<BranchOut[]>(`/v1/branches${qs ? `?${qs}` : ''}`, language, signal);
}

export function fetchInstallmentPlans(language: Language, signal?: AbortSignal): Promise<PlanOut[]> {
  return requestJson<PlanOut[]>('/v1/installment-plans', language, signal);
}

// Content endpoints (2)

export function fetchFaqs(
  audience: FaqAudience,
  language: Language,
  signal?: AbortSignal,
): Promise<FaqOut[]> {
  const search = new URLSearchParams({ audience });
  return requestJson<FaqOut[]>(`/v1/faqs?${search.toString()}`, language, signal);
}

export function fetchSiteContent(language: Language, signal?: AbortSignal): Promise<SiteContentOut> {
  return requestJson<SiteContentOut>('/v1/site-content', language, signal);
}
