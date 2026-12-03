import React, { useState, useMemo } from 'react';
import { useI18n } from '../app/i18n/I18nContext';
import type { TranslationDictionary } from '../app/i18n/translations';
import { reveal } from '../app/motion/useScrollReveal';
import { SectionHeader } from '../shared/ui/SectionHeader';
import { Badge } from '../shared/ui/Badge';
import { Button } from '../shared/ui/Button';
import { useSiteData } from '../shared/api/SiteDataContext';
import { Calculator, Calendar, ChevronRight, CheckCircle2, Table2 } from 'lucide-react';
import confetti from 'canvas-confetti';

const DEFAULT_PRESETS = [1500000, 3000000, 6000000, 12000000, 20000000];

function getPlanLabels(
  months: number,
  code: string,
  markupPercent: number,
  calcText: TranslationDictionary['calculator'],
) {
  if (months === 3) {
    return {
      shortLabel: calcText.month3,
      title: calcText.plan3Months,
      badge: calcText.month3Badge,
    };
  }
  if (months === 6) {
    return {
      shortLabel: calcText.month6,
      title: calcText.plan6Months,
      badge: calcText.month6Badge,
    };
  }
  if (months === 12) {
    return {
      shortLabel: calcText.month12,
      title: calcText.plan12Months,
      badge: calcText.month12Badge,
    };
  }
  return {
    shortLabel: `${months}${calcText.monthPrefix}`,
    title: `${months}${calcText.monthPrefix} (${code})`,
    badge: markupPercent === 0 ? calcText.month3Badge : `+${markupPercent}%`,
  };
}

export const CalculatorSection: React.FC = () => {
  const { t, formatMoney } = useI18n();
  const { installmentPlans, siteContent } = useSiteData();

  const calcConfig = siteContent.settings.calculator;
  const minAmount = calcConfig?.min ?? 300000;
  const maxAmount = calcConfig?.max ?? 25000000;
  const stepAmount = calcConfig?.step ?? 100000;
  const presets = calcConfig?.presets && calcConfig.presets.length > 0
    ? calcConfig.presets
    : DEFAULT_PRESETS;

  const [rawAmount, setAmount] = useState<number>(3000000);
  const [rawTerm, setTerm] = useState<number>(installmentPlans[0]?.months ?? 3);
  const [isCalculatedSuccess, setIsCalculatedSuccess] = useState<boolean>(false);

  const amount = Math.min(maxAmount, Math.max(minAmount, rawAmount));
  const activePlan =
    installmentPlans.find((p) => p.months === rawTerm) ?? installmentPlans[0];
  const term = activePlan?.months ?? rawTerm;

  const calculation = useMemo(() => {
    const months = activePlan?.months ?? term;
    const interestRate = (activePlan?.markup_percent ?? 0) / 100;
    const overpayment = Math.round(amount * interestRate);
    const totalAmount = amount + overpayment;
    const monthlyPayment = Math.round(totalAmount / months);

    const today = new Date();
    const schedule = Array.from({ length: months }, (_, i) => {
      const payDate = new Date(today);
      payDate.setDate(payDate.getDate() + (i + 1) * 30);
      return {
        month: i + 1,
        date: payDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
        amount: monthlyPayment,
      };
    });

    return {
      todayPayment: 0,
      monthlyPayment,
      totalAmount,
      overpayment,
      schedule,
    };
  }, [amount, term, activePlan]);

  const plansComparison = useMemo(() => {
    return installmentPlans.map((plan) => {
      const rate = plan.markup_percent / 100;
      const overpay = Math.round(amount * rate);
      const total = amount + overpay;
      const monthly = Math.round(total / plan.months);
      const labels = getPlanLabels(plan.months, plan.code, plan.markup_percent, t.calculator);
      return {
        code: plan.code,
        months: plan.months,
        shortLabel: labels.shortLabel,
        title: labels.title,
        today: 0,
        monthly,
        total,
        overpay,
        badge: labels.badge,
        isZero: plan.markup_percent === 0,
      };
    });
  }, [amount, installmentPlans, t.calculator]);

  const handleApply = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#FF655B', '#10B981', '#3B82F6', '#F59E0B'],
    });
    setIsCalculatedSuccess(true);
    setTimeout(() => {
      document.getElementById('app')?.scrollIntoView({ behavior: 'smooth' });
    }, 1200);
  };

  const activeBadge = activePlan
    ? getPlanLabels(activePlan.months, activePlan.code, activePlan.markup_percent, t.calculator).badge
    : t.calculator.month3Badge;

  return (
    <section id="calculator" className="py-20 md:py-28 relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(700px,100%)] h-[500px] bg-brand/5 dark:bg-brand/10 blur-[140px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <SectionHeader
          eyebrow={t.calculator.eyebrow}
          icon={<Calculator />}
          title={t.calculator.title}
          subtitle={t.calculator.subtitle}
        />

        {/* Calculator Main Widget Box */}
        <div {...reveal('zoom-in')} className="bg-surface rounded-[2.5rem] border border-line shadow-lift p-6 sm:p-10 lg:p-12 max-w-5xl mx-auto mb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

            {/* Left Controls: Amount Slider & Term Selector */}
            <div className="lg:col-span-7 space-y-8">

              {/* Amount Slider Block */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-ink-2">
                    {t.calculator.amountLabel}
                  </label>
                  <span className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
                    {formatMoney(amount)}
                  </span>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min={minAmount}
                  max={maxAmount}
                  step={stepAmount}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full h-3 bg-gray-100 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-brand"
                />

                {/* Min / Max Labels */}
                <div className="flex justify-between text-xs font-semibold text-gray-400">
                  <span>{formatMoney(minAmount)}</span>
                  <span>{formatMoney(maxAmount)}</span>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {presets.map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmount(preset)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        amount === preset
                          ? 'bg-brand text-white border-brand shadow-md shadow-brand/20'
                          : 'bg-gray-50 dark:bg-gray-800 text-ink-2 border-line hover:border-brand'
                      }`}
                    >
                      {formatMoney(preset)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Term Selector Block */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-ink-2">
                    {t.calculator.termLabel}
                  </label>
                  <Badge variant="brand" size="sm">
                    {activeBadge}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {installmentPlans.map((plan) => {
                    const labels = getPlanLabels(plan.months, plan.code, plan.markup_percent, t.calculator);
                    const tag = plan.markup_percent === 0 ? `${plan.code} (0%)` : plan.code;
                    return (
                      <button
                        key={plan.code}
                        onClick={() => setTerm(plan.months)}
                        className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                          term === plan.months
                            ? 'border-brand bg-brand/10 dark:bg-brand/15 text-ink shadow-md'
                            : 'border-line bg-gray-50 dark:bg-gray-800/40 text-ink-2 hover:border-gray-300'
                        }`}
                      >
                        <div className="text-base font-extrabold">{labels.shortLabel}</div>
                        <div className="text-[11px] font-semibold text-brand-ink mt-0.5">
                          {tag}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual Schedule Timeline */}
              <div className="pt-2">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand-ink" />
                  {t.calculator.scheduleTitle}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {calculation.schedule.slice(0, 3).map((item) => (
                    <div
                      key={item.month}
                      className="bg-surface-2 p-3 rounded-xl border border-line"
                    >
                      <div className="text-[10px] font-bold text-gray-400">
                        {item.month}{t.calculator.monthPrefix} · {item.date}
                      </div>
                      <div className="text-xs font-extrabold text-ink mt-1">
                        {formatMoney(item.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Summary Card */}
            <div className="lg:col-span-5 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-[#181F26] dark:to-[#13181E] p-6 sm:p-8 rounded-3xl border border-line space-y-6">

              <div className="space-y-4">
                {/* Due Today */}
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <span className="text-xs font-semibold text-ink-2">
                    {t.calculator.cardTodayPay}
                  </span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                    {t.calculator.zeroSum}
                  </span>
                </div>

                {/* Monthly Payment */}
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <span className="text-xs font-semibold text-ink-2">
                    {t.calculator.cardMonthlyPay}
                  </span>
                  <span className="text-xl font-black text-brand-ink">
                    {formatMoney(calculation.monthlyPayment)}
                  </span>
                </div>

                {/* Total Payment */}
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <span className="text-xs font-semibold text-ink-2">
                    {t.calculator.cardTotalPay}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {formatMoney(calculation.totalAmount)}
                  </span>
                </div>

                {/* Overpayment */}
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs font-semibold text-ink-2">
                    {t.calculator.cardOverpay}
                  </span>
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                    {calculation.overpayment === 0 ? '0 UZS (0%)' : formatMoney(calculation.overpayment)}
                  </span>
                </div>
              </div>

              {/* Apply CTA */}
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleApply}
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  className="w-full text-base py-4 font-bold shadow-xl shadow-brand/25"
                >
                  {t.calculator.applyCta}
                </Button>

                {isCalculatedSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold text-center animate-in fade-in">
                    {t.calculator.successToast}
                  </div>
                )}

                <p className="text-[10px] text-gray-400 text-center leading-normal">
                  {t.calculator.disclaimer}
                </p>
              </div>

            </div>

          </div>
        </div>

        {/* Side-by-Side Tariff Comparison (Qisqa tarif taqqoslash - 3 ta muddat bir qarashda) */}
        <div {...reveal('fade-up')} className="max-w-5xl mx-auto bg-surface rounded-3xl border border-line shadow-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2">
            <Table2 className="w-4 h-4 text-brand-ink" />
            <h3 className="text-sm sm:text-base font-bold text-ink">
              {t.calculator.comparePlansTitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plansComparison.map((plan, i) => {
              const isSelected = term === plan.months;
              return (
                <div key={plan.code} {...reveal('fade-up', i * 80)} className="h-full">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => setTerm(plan.months)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setTerm(plan.months);
                      }
                    }}
                    className={`h-full p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-brand bg-brand/5 dark:bg-brand/10 shadow-md ring-2 ring-brand/20'
                        : 'border-line bg-gray-50/50 dark:bg-[#181F26]/40 hover:border-gray-300'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-base font-extrabold text-ink">
                          {plan.title}
                        </span>
                        {plan.isZero && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            {t.calculator.recommended}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-line text-xs">
                        <div className="flex justify-between">
                          <span className="text-ink-3">{t.calculator.colToday}:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{t.calculator.zeroSum}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-3">{t.calculator.colMonthly}:</span>
                          <span className="font-extrabold text-brand-ink">{formatMoney(plan.monthly)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-3">{t.calculator.colTotal}:</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{formatMoney(plan.total)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-3">{t.calculator.colOverpay}:</span>
                          <span className={`font-bold ${plan.isZero ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-800 dark:text-gray-200'}`}>
                            {plan.overpay === 0 ? t.calculator.zeroOverpay : formatMoney(plan.overpay)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-3 border-t border-line flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-gray-400">{plan.badge}</span>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-brand-ink" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
};
