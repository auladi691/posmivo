'use client';
import {
  Bike,
  ClipboardList,
  Package,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { orderTypeLabels } from '@pos/contracts';
import { translateKey, useOptionalI18n } from '@/lib/design-system/i18n';
import { SelectControl } from './select-control';
import styles from './order-type-picker.module.css';

function OrderTypeIcon({ type }: { type: string }) {
  const props = { size: 16, strokeWidth: 1.75, 'aria-hidden': true as const };
  if (type === 'dine_in') return <UtensilsCrossed {...props} />;
  if (type === 'takeaway') return <ShoppingBag {...props} />;
  if (type === 'gofood') return <Bike {...props} />;
  if (type === 'grabfood') return <Truck {...props} />;
  if (type === '') return <ClipboardList {...props} />;
  return <Package {...props} />;
}
export function OrderTypePicker({
  value,
  onChange,
  disabled,
  allowDelivery = true,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  allowDelivery?: boolean;
}) {
  const locale = useOptionalI18n()?.locale ?? 'id';
  return (
    <div className={styles.root}>
      <SelectControl
        value={value}
        disabled={disabled}
        aria-label={translateKey(locale, 'ordering.type')}
        onChange={(event) => onChange(event.target.value)}
        renderChoice={(type, label) => (
          <span className={styles.choice}>
            <OrderTypeIcon type={type} />
            <span>{label}</span>
          </span>
        )}
      >
        <option value="" disabled>
          {translateKey(locale, 'ordering.selectType')}
        </option>
        {Object.entries(orderTypeLabels)
          .filter(
            ([type]) => allowDelivery || !['gofood', 'grabfood'].includes(type),
          )
          .map(([type, label]) => (
            <option key={type} value={type}>
              {type === 'takeaway' ? translateKey(locale, 'ordering.takeAway') : type === 'dine_in' ? translateKey(locale, 'ordering.dineIn') : label}
            </option>
          ))}
      </SelectControl>
    </div>
  );
}
