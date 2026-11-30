import { useId } from 'react';
import { CurrencyField } from './components';
import { rupiah } from './lib';

export type DiscountType = 'fixed' | 'percent';

export type DiscountPreset = {
  id: string;
  label: string;
  type: DiscountType;
  value: number;
  categoryIds?: string[];
  autoApply?: boolean;
  active?: boolean;
  maxDiscount?: number;
  startDate?: string;
  endDate?: string;
};

export type CartDiscountLine = {
  categoryId?: string | null;
  lineTotal: number;
};

export const PERCENT_PRESETS = [5, 10, 15, 20, 50, 100] as const;

export function isPresetActiveOnDate(
  preset: DiscountPreset,
  today = new Date().toISOString().slice(0, 10),
): boolean {
  if (preset.active === false) return false;
  if (preset.startDate && preset.startDate > today) return false;
  if (preset.endDate && preset.endDate < today) return false;
  return true;
}

export function evaluateCartDiscountPreset(
  preset: DiscountPreset,
  lines: ReadonlyArray<CartDiscountLine>,
  today = new Date().toISOString().slice(0, 10),
): {
  activeOnDate: boolean;
  applicable: boolean;
  eligibleSubtotal: number;
  discountTotal: number;
} {
  const activeOnDate = isPresetActiveOnDate(preset, today);
  if (!activeOnDate) {
    return {
      activeOnDate: false,
      applicable: false,
      eligibleSubtotal: 0,
      discountTotal: 0,
    };
  }
  const categoryIds = preset.categoryIds ?? [];
  const eligibleSubtotal =
    categoryIds.length > 0
      ? lines
          .filter(
            (line) =>
              Boolean(line.categoryId) &&
              categoryIds.includes(String(line.categoryId)),
          )
          .reduce((sum, line) => sum + line.lineTotal, 0)
      : lines.reduce((sum, line) => sum + line.lineTotal, 0);

  if (eligibleSubtotal <= 0) {
    return {
      activeOnDate: true,
      applicable: false,
      eligibleSubtotal: 0,
      discountTotal: 0,
    };
  }
  const raw =
    preset.type === 'percent'
      ? Math.round((eligibleSubtotal * preset.value) / 100)
      : Math.round(preset.value);
  const capped =
    preset.maxDiscount && preset.maxDiscount > 0
      ? Math.min(raw, Math.round(preset.maxDiscount))
      : raw;
  const discountTotal = Math.max(0, Math.min(capped, eligibleSubtotal));
  return {
    activeOnDate: true,
    applicable: discountTotal > 0,
    eligibleSubtotal,
    discountTotal,
  };
}

export function selectAutomaticCartDiscount(
  presets: ReadonlyArray<DiscountPreset>,
  lines: ReadonlyArray<CartDiscountLine>,
  today = new Date().toISOString().slice(0, 10),
): {
  preset: DiscountPreset;
  eligibleSubtotal: number;
  discountTotal: number;
} | null {
  let best: {
    preset: DiscountPreset;
    eligibleSubtotal: number;
    discountTotal: number;
  } | null = null;
  for (const preset of presets) {
    if (!preset.autoApply) continue;
    const result = evaluateCartDiscountPreset(preset, lines, today);
    if (!result.applicable) continue;
    if (!best || result.discountTotal > best.discountTotal) {
      best = {
        preset,
        eligibleSubtotal: result.eligibleSubtotal,
        discountTotal: result.discountTotal,
      };
    }
  }
  return best;
}

export function calculateDiscount(
  type: DiscountType,
  fixedValue: number,
  percentInput: string,
  subtotal: number,
  maxDiscount?: number,
): number {
  if (subtotal <= 0) return 0;
  let amount = 0;
  if (type === 'fixed') {
    amount = Math.min(
      subtotal,
      Math.max(0, Math.round(Number(fixedValue) || 0)),
    );
  } else {
    const pct = Number(percentInput);
    if (isNaN(pct) || pct <= 0 || pct > 100) return 0;
    amount = Math.min(subtotal, Math.round((subtotal * pct) / 100));
  }
  if (maxDiscount && maxDiscount > 0) {
    return Math.min(amount, Math.round(maxDiscount));
  }
  return amount;
}

export function validateDiscount(
  type: DiscountType,
  fixedValue: number,
  percentInput: string,
  subtotal: number,
  fixedError?: string,
): string {
  if (type === 'fixed') {
    if (fixedError) return fixedError;
    if (fixedValue < 0) return 'Diskon tidak boleh negatif.';
    if (subtotal > 0 && fixedValue > subtotal) {
      return 'Diskon melebihi subtotal.';
    }
    return '';
  }
  if (!percentInput.trim()) return '';
  const pct = Number(percentInput);
  if (isNaN(pct)) return 'Persentase diskon harus berupa angka.';
  if (pct < 0 || pct > 100)
    return 'Persentase diskon harus antara 0% dan 100%.';
  return '';
}

export interface DiscountControlProps {
  subtotal: number;
  discountType: DiscountType;
  fixedDiscount: number;
  percentInput: string;
  disabled?: boolean;
  onDiscountTypeChange: (type: DiscountType) => void;
  onFixedDiscountChange: (value: number) => void;
  onPercentInputChange: (value: string) => void;
  onFixedErrorChange?: (error: string) => void;
  /** Shown under whichever input (Rp or %) is active. */
  discountError?: string;
  presets?: Array<DiscountPreset>;
  categories?: ReadonlyArray<{ id: string; name: string }>;
  cartLines?: ReadonlyArray<CartDiscountLine>;
  selectedPresetId?: string;
  isAutoApplied?: boolean;
  onPresetSelect?: (id: string) => void;
  onClearDiscount?: () => void;
}

export function DiscountControl({
  subtotal,
  discountType,
  fixedDiscount,
  percentInput,
  disabled = false,
  onDiscountTypeChange,
  onFixedDiscountChange,
  onPercentInputChange,
  onFixedErrorChange,
  discountError: percentError,
  presets = [],
  categories = [],
  cartLines,
  selectedPresetId = '',
  isAutoApplied = false,
  onPresetSelect,
  onClearDiscount,
}: DiscountControlProps) {
  const percentInputId = useId();
  const categoryNameMap = new Map(categories.map((cat) => [cat.id, cat.name]));
  const linesForEval: ReadonlyArray<CartDiscountLine> = cartLines ?? [
    { categoryId: null, lineTotal: subtotal },
  ];
  const visiblePresets = presets.filter((preset) =>
    isPresetActiveOnDate(preset),
  );
  const selectedPreset = visiblePresets.find(
    (preset) => preset.id === selectedPresetId,
  );
  const selectedPresetEval = selectedPreset
    ? evaluateCartDiscountPreset(selectedPreset, linesForEval)
    : null;
  const effectiveSubtotal = selectedPresetEval
    ? selectedPresetEval.eligibleSubtotal
    : subtotal;
  const calculatedDiscount = selectedPresetEval
    ? selectedPresetEval.discountTotal
    : calculateDiscount(
        discountType,
        fixedDiscount,
        percentInput,
        effectiveSubtotal,
      );

  const handlePercentChange = (val: string) => {
    const sanitized = val.replace(/[^0-9.]/g, '');
    onPercentInputChange(sanitized);
  };

  const formatCategoryScope = (categoryIds?: string[]) => {
    if (!categoryIds?.length) return '';
    const names = categoryIds
      .map((id) => categoryNameMap.get(id))
      .filter(Boolean);
    return names.length > 0 ? names.join(', ') : 'Kategori terpilih';
  };

  return (
    <div className="discountBlock">
      {selectedPreset && (
        <div className="discountActiveBanner" role="status">
          <div>
            <strong>
              {isAutoApplied ? 'Diskon otomatis: ' : 'Preset aktif: '}
              {selectedPreset.label}
            </strong>
            <small>
              Potongan {rupiah(calculatedDiscount)}
              {selectedPreset.categoryIds?.length
                ? ` · Kategori ${formatCategoryScope(selectedPreset.categoryIds)} (Subtotal kategori ${rupiah(effectiveSubtotal)})`
                : ''}
            </small>
          </div>
          {onClearDiscount && (
            <button
              type="button"
              className="discountClearBtn"
              disabled={disabled}
              onClick={onClearDiscount}
            >
              Hapus diskon
            </button>
          )}
        </div>
      )}
      {visiblePresets.length > 0 && (
        <div
          className="namedDiscountPresets"
          role="group"
          aria-label="Preset diskon"
        >
          {visiblePresets.map((preset) => {
            const evalResult = evaluateCartDiscountPreset(preset, linesForEval);
            const hasCategoryFilter = Boolean(preset.categoryIds?.length);
            const categoryScope = formatCategoryScope(preset.categoryIds);
            const isUnavailable =
              hasCategoryFilter &&
              cartLines !== undefined &&
              evalResult.eligibleSubtotal <= 0;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selectedPresetId === preset.id}
                disabled={disabled || isUnavailable}
                onClick={() => onPresetSelect?.(preset.id)}
              >
                <strong>
                  {preset.label}
                  {preset.autoApply ? ' · Otomatis' : ''}
                </strong>
                <small>
                  {preset.type === 'percent'
                    ? `${preset.value}%`
                    : rupiah(preset.value)}
                  {preset.maxDiscount
                    ? ` (maks. ${rupiah(preset.maxDiscount)})`
                    : ''}
                  {categoryScope ? ` · ${categoryScope}` : ' · Semua menu'}
                </small>
              </button>
            );
          })}
        </div>
      )}
      <div className="discountHeader">
        <span className="discountLabel">Diskon manual</span>
        <div
          className="discountTypeSelector"
          role="radiogroup"
          aria-label="Tipe diskon"
        >
          <button
            type="button"
            role="radio"
            aria-checked={discountType === 'fixed'}
            className={discountType === 'fixed' ? 'selected' : ''}
            disabled={disabled}
            onClick={() => onDiscountTypeChange('fixed')}
          >
            Nominal (Rp)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={discountType === 'percent'}
            className={discountType === 'percent' ? 'selected' : ''}
            disabled={disabled}
            onClick={() => onDiscountTypeChange('percent')}
          >
            Persen (%)
          </button>
        </div>
      </div>

      {discountType === 'fixed' ? (
        <CurrencyField
          label="Nominal diskon (Rp)"
          name="discount"
          value={fixedDiscount}
          required={false}
          disabled={disabled}
          onChange={(value) => onFixedDiscountChange(Number(value || 0))}
          onErrorChange={onFixedErrorChange}
          error={percentError}
        />
      ) : (
        <div className="discountPercentSection">
          <label className="field" htmlFor={percentInputId}>
            <span>Persentase diskon (%)</span>
            <div className="percentInputWrapper">
              <input
                id={percentInputId}
                type="text"
                inputMode="decimal"
                name="discountPercent"
                placeholder="0"
                value={percentInput}
                disabled={disabled}
                onChange={(e) => handlePercentChange(e.target.value)}
                aria-invalid={!!percentError}
                aria-describedby={
                  percentError ? `${percentInputId}-error` : undefined
                }
              />
              <span className="percentSuffix" aria-hidden="true">
                %
              </span>
            </div>
            {percentError && (
              <small className="fieldError" id={`${percentInputId}-error`}>
                {percentError}
              </small>
            )}
          </label>

          <div
            className="percentPresets"
            role="group"
            aria-label="Preset persentase diskon"
          >
            {PERCENT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`percentPresetBtn ${
                  Number(percentInput) === preset ? 'active' : ''
                }`}
                disabled={disabled}
                onClick={() => handlePercentChange(String(preset))}
              >
                {preset}%
              </button>
            ))}
          </div>

          {calculatedDiscount > 0 && !percentError && (
            <div className="discountCalculatedPreview">
              <span>
                Potongan: <strong>{rupiah(calculatedDiscount)}</strong>
              </span>
              <small>
                ({percentInput}% dari subtotal{' '}
                {selectedPreset?.categoryIds?.length ? 'kategori ' : ''}
                {rupiah(effectiveSubtotal)})
              </small>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
