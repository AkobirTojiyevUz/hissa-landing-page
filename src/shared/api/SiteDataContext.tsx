import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../app/i18n/I18nContext';
import { PARTNERS } from '../config/partners';
import { APP_LINKS } from '../config/appLinks';
import {
  fetchCategories,
  fetchInstallmentPlans,
  fetchPartners,
  fetchSiteContent,
  type CategoryOut,
  type PartnerOut,
  type PlanOut,
  type SiteContentOut,
} from './hissaApi';

const DEFAULT_PLANS: PlanOut[] = [
  { code: '0-0-3', months: 3, markup_percent: 0 },
  { code: '0-0-6', months: 6, markup_percent: 3 },
  { code: '0-0-12', months: 12, markup_percent: 6 },
];

const DEFAULT_CALC_SETTINGS = {
  min: 300000,
  max: 25000000,
  step: 100000,
  presets: [1500000, 3000000, 6000000, 12000000, 20000000],
};

interface SiteDataContextValue {
  categories: CategoryOut[];
  partners: PartnerOut[];
  installmentPlans: PlanOut[];
  siteContent: SiteContentOut;
  isLoading: boolean;
  focusedPartnerSlug: string | null;
  focusPartnerOnMap: (partnerSlug: string) => void;
  clearFocusedPartner: () => void;
}

const SiteDataContext = createContext<SiteDataContextValue | undefined>(undefined);

export const SiteDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, t } = useI18n();

  const fallbackCategories = useMemo<CategoryOut[]>(
    () => [
      { slug: 'electronics', name: t.stores.categoryLabels.electronics, icon: 'smartphone' },
      { slug: 'fashion', name: t.stores.categoryLabels.fashion, icon: 'shirt' },
      { slug: 'home', name: t.stores.categoryLabels.home, icon: 'sofa' },
      { slug: 'supermarket', name: t.stores.categoryLabels.supermarket, icon: 'shopping-cart' },
    ],
    [t],
  );

  const fallbackPartners = useMemo<PartnerOut[]>(
    () =>
      PARTNERS.map((partner) => ({
        slug: partner.id,
        name: partner.name,
        category: partner.category,
        logo_url: `/brands/${partner.id}.${partner.id === 'makro' ? 'svg' : 'png'}`,
        logo_fit: partner.logoFit,
        rating: Number(partner.rating),
        popular_products: t.stores.popularProducts[partner.id] ?? '',
        plans: partner.terms.split(' / '),
        max_months: partner.maxMonths,
      })),
    [t],
  );

  const fallbackSiteContent = useMemo<SiteContentOut>(
    () => ({
      stats: {
        hero_stat1: { value: t.hero.stat1Value, label: t.hero.stat1Label },
        hero_stat2: { value: t.hero.stat2Value, label: t.hero.stat2Label },
        hero_stat3: { value: t.hero.stat3Value, label: t.hero.stat3Label },
        hero_stat4: { value: t.hero.stat4Value, label: t.hero.stat4Label },
        merchant_stat1: { value: t.merchant.stat1Value, label: t.merchant.stat1Label },
        merchant_stat2: { value: t.merchant.stat2Value, label: t.merchant.stat2Label },
        merchant_stat3: { value: t.merchant.stat3Value, label: t.merchant.stat3Label },
        merchant_stat4: { value: t.merchant.stat4Value, label: t.merchant.stat4Label },
      },
      settings: {
        support_phone: t.footer.supportPhone,
        app_store_url: APP_LINKS.appStore,
        google_play_url: APP_LINKS.googlePlay,
        calculator: DEFAULT_CALC_SETTINGS,
      },
    }),
    [t],
  );

  const [apiCategories, setApiCategories] = useState<CategoryOut[] | null>(null);
  const [apiPartners, setApiPartners] = useState<PartnerOut[] | null>(null);
  const [apiPlans, setApiPlans] = useState<PlanOut[] | null>(null);
  const [apiSiteContent, setApiSiteContent] = useState<SiteContentOut | null>(null);
  const [loadedLanguage, setLoadedLanguage] = useState<string | null>(null);
  const [focusedPartnerSlug, setFocusedPartnerSlug] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      fetchCategories(language, controller.signal),
      fetchPartners(language, controller.signal),
      fetchInstallmentPlans(language, controller.signal),
      fetchSiteContent(language, controller.signal),
    ]).then(([catRes, partnerRes, planRes, contentRes]) => {
      if (controller.signal.aborted) return;

      if (catRes.status === 'fulfilled' && catRes.value.length > 0) {
        setApiCategories(catRes.value);
      }
      if (partnerRes.status === 'fulfilled' && partnerRes.value.length > 0) {
        setApiPartners(partnerRes.value);
      }
      if (planRes.status === 'fulfilled' && planRes.value.length > 0) {
        setApiPlans([...planRes.value].sort((a, b) => a.months - b.months));
      }
      if (contentRes.status === 'fulfilled') {
        setApiSiteContent(contentRes.value);
      }

      setLoadedLanguage(language);
    });

    return () => controller.abort();
  }, [language]);

  const isLoading = loadedLanguage !== language;

  const categories = apiCategories ?? fallbackCategories;
  const partners = apiPartners ?? fallbackPartners;
  const installmentPlans = apiPlans ?? DEFAULT_PLANS;

  const siteContent = useMemo<SiteContentOut>(() => {
    if (!apiSiteContent) return fallbackSiteContent;
    return {
      stats: {
        ...fallbackSiteContent.stats,
        ...apiSiteContent.stats,
      },
      settings: {
        support_phone: apiSiteContent.settings?.support_phone || fallbackSiteContent.settings.support_phone,
        app_store_url: apiSiteContent.settings?.app_store_url ?? fallbackSiteContent.settings.app_store_url,
        google_play_url: apiSiteContent.settings?.google_play_url ?? fallbackSiteContent.settings.google_play_url,
        calculator: {
          ...DEFAULT_CALC_SETTINGS,
          ...(apiSiteContent.settings?.calculator || {}),
        },
      },
    };
  }, [apiSiteContent, fallbackSiteContent]);

  const focusPartnerOnMap = (partnerSlug: string) => {
    setFocusedPartnerSlug(partnerSlug);
    const mapElement = document.getElementById('map');
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const clearFocusedPartner = () => setFocusedPartnerSlug(null);

  const value = useMemo<SiteDataContextValue>(
    () => ({
      categories,
      partners,
      installmentPlans,
      siteContent,
      isLoading,
      focusedPartnerSlug,
      focusPartnerOnMap,
      clearFocusedPartner,
    }),
    [categories, partners, installmentPlans, siteContent, isLoading, focusedPartnerSlug],
  );

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
};

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) {
    throw new Error('useSiteData must be used within a SiteDataProvider');
  }
  return ctx;
}
