import { useId } from 'react';
import { CurrencyField } from './components';
import { rupiah } from './lib';

export type DiscountType = 'fixed' | 'percent';

export const PERCENT_PRESETS = [5, 10, 15, 20, 50, 100] as const;

export function calculateDiscount(
  type: DiscountType,
  fixedValue: number,
  percentInput: string,
  subtotal: number,
): number {
  if (subtotal <= 0) return 0;
  if (type === 'fixed') {
    return Math.max(0, Math.round(Number(fixedValue) || 0));
  }
  const pct = Number(percentInput);
  if (isNaN(pct) || pct <= 0 || pct > 100) return 0;
  return Math.min(subtotal, Math.round((subtotal * pct) / 100));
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
  percentError?: string;
  presets?: Array<{
    id: string;
    label: string;
    type: DiscountType;
    value: number;
  }>;
  selectedPresetId?: string;
  onPresetSelect?: (id: string) => void;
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
  percentError,
  presets = [],
  selectedPresetId = '',
  onPresetSelect,
}: DiscountControlProps) {
  const percentInputId = useId();
  const calculatedDiscount = calculateDiscount(
    discountType,
    fixedDiscount,
    percentInput,
    subtotal,
  );

  const handlePercentChange = (val: string) => {
    const sanitized = val.replace(/[^0-9.]/g, '');
    onPercentInputChange(sanitized);
  };

  return (
    <div className="discountBlock">
      {presets.length > 0 && (
        <div
          className="namedDiscountPresets"
          role="group"
          aria-label="Preset diskon"
        >
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={selectedPresetId === preset.id}
              disabled={disabled}
              onClick={() => onPresetSelect?.(preset.id)}
            >
              <strong>{preset.label}</strong>
              <small>
                {preset.type === 'percent'
                  ? `${preset.value}%`
                  : rupiah(preset.value)}
              </small>
            </button>
          ))}
        </div>
      )}
      <div className="discountHeader">
        <span className="discountLabel">Diskon</span>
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
            Fix (Rp)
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
                ({percentInput}% dari Subtotal {rupiah(subtotal)})
              </small>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
