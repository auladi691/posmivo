'use client';
import { orderTypeLabels } from '@pos/contracts';
import { SelectControl } from './select-control';
import styles from './order-type-picker.module.css';

const icons: Record<string, string> = {
  '': 'M4 5h16v14H4zM8 9h8M8 13h5',
  dine_in: 'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 3-3 6-3 9h4M18 3v18',
  takeaway: 'M5 7h14l1 14H4L5 7Zm3 0V5a4 4 0 0 1 8 0v2M9 11a3 3 0 0 0 6 0',
  gofood: 'M3 14h18M5 14a7 7 0 0 1 14 0M12 7V5M10 5h4M3 18h18',
  grabfood:
    'M3 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 17h6l3-9h3l2 9M12 17l-2-6H5M13 5h3l2 3',
};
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
  return (
    <div className={styles.root}>
      <SelectControl
        value={value}
        disabled={disabled}
        aria-label="Jenis pesanan"
        onChange={(event) => onChange(event.target.value)}
        renderChoice={(type, label) => (
          <span className={styles.choice}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icons[type] ?? icons['']} />
            </svg>
            <span>{label}</span>
          </span>
        )}
      >
        <option value="" disabled>
          Pilih jenis pesanan
        </option>
        {Object.entries(orderTypeLabels)
          .filter(
            ([type]) => allowDelivery || !['gofood', 'grabfood'].includes(type),
          )
          .map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
      </SelectControl>
    </div>
  );
}
