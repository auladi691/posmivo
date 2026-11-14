'use client';
import { ChevronDown } from 'lucide-react';
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import styles from './select-control.module.css';

type Choice = { value: string; label: ReactNode; disabled: boolean };
function choices(nodes: ReactNode, disabled = false): Choice[] {
  return Children.toArray(nodes).flatMap((node): Choice[] => {
    if (
      !isValidElement<{
        value?: string | number;
        children?: ReactNode;
        disabled?: boolean;
      }>(node)
    )
      return [];
    if (node.type === 'option')
      return [
        {
          value: String(node.props.value ?? node.props.children ?? ''),
          label: node.props.children,
          disabled: disabled || !!node.props.disabled,
        },
      ];
    if (node.type === Fragment || node.type === 'optgroup')
      return choices(node.props.children, disabled || !!node.props.disabled);
    return [];
  });
}

/** Keeps native form values/validation; the visible picker stays in the page's coordinate space. */
export function SelectControl({
  children,
  className = '',
  onChange,
  value,
  defaultValue,
  renderChoice,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  renderChoice?: (value: string, label: ReactNode) => ReactNode;
}) {
  const generated = useId();
  const id = props.id ?? generated;
  const options = choices(children);
  const initial = String(defaultValue ?? options[0]?.value ?? '');
  const [local, setLocal] = useState(initial);
  const selected =
    value === undefined
      ? options.some((option) => option.value === local)
        ? local
        : initial
      : String(value);
  const [open, setOpen] = useState(false);
  const [isSheet, setIsSheet] = useState(false);
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>({
    left: 0,
    top: 0,
    width: 200,
    maxHeight: 280,
  });
  const close = (focus = false) => {
    panel.current?.hidePopover?.();
    setOpen(false);
    if (focus) trigger.current?.focus();
  };
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const box = trigger.current?.getBoundingClientRect();
      if (!box) return;
      const height = window.visualViewport?.height ?? innerHeight;
      const width = window.visualViewport?.width ?? innerWidth;
      if (width < 768) {
        setIsSheet(true);
        setPosition({});
        return;
      }
      setIsSheet(false);
      if (box.bottom < 0 || box.top > height) {
        close();
        return;
      }
      const menuWidth = Math.min(Math.max(box.width, 200), width - 16);
      const below = height - box.bottom - 14;
      const above = box.top - 14;
      const upward =
        below < Math.min(240, options.length * 44 + 12) && above > below;
      const maxHeight = Math.min(320, Math.max(88, upward ? above : below));
      setPosition({
        left: Math.max(8, Math.min(box.left, width - menuWidth - 8)),
        top: upward ? undefined : box.bottom + 6,
        bottom: upward ? height - box.top + 6 : undefined,
        width: menuWidth,
        maxHeight,
      });
    };
    place();
    panel.current?.showPopover?.();
    const outside = (event: PointerEvent) => {
      if (
        !trigger.current?.contains(event.target as Node) &&
        !panel.current?.contains(event.target as Node)
      )
        close();
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      window.visualViewport?.removeEventListener('resize', place);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, options.length]);
  useEffect(() => {
    const form = native.current?.form;
    const reset = () =>
      queueMicrotask(() => {
        if (value === undefined) setLocal(initial);
        if (native.current) native.current.value = String(value ?? initial);
      });
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [initial, value]);
  useEffect(() => {
    if (props.disabled) close();
  }, [props.disabled]);
  function focusOption(direction: number, edge?: 'first' | 'last') {
    const buttons = [
      ...(panel.current?.querySelectorAll<HTMLButtonElement>(
        'button[role="option"]:not(:disabled)',
      ) ?? []),
    ];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      edge === 'first'
        ? 0
        : edge === 'last'
          ? buttons.length - 1
          : (index + direction + buttons.length) % buttons.length;
    buttons[next]?.focus();
    buttons[next]?.scrollIntoView({ block: 'nearest' });
  }
  return (
    <span className={styles.root}>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby']}
        aria-describedby={props['aria-describedby']}
        aria-invalid={props['aria-invalid']}
        aria-required={props.required}
        disabled={props.disabled}
        title={props.title}
        style={props.style}
        className={`${styles.trigger} ${className}`}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close(true);
            return;
          }
          if (open && event.key === 'Tab') {
            close();
            return;
          }
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() =>
              focusOption(
                event.key === 'ArrowUp' ? -1 : 1,
                event.key === 'End' ? 'last' : 'first',
              ),
            );
          }
        }}
      >
        <span>
          {renderChoice
            ? renderChoice(
                selected,
                options.find((option) => option.value === selected)?.label ??
                  options[0]?.label,
              )
            : (options.find((option) => option.value === selected)?.label ??
              options[0]?.label)}
        </span>
        <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <select
        {...props}
        id={`${id}-native`}
        ref={native}
        value={selected}
        tabIndex={-1}
        aria-hidden="true"
        className={styles.native}
        onInvalid={(event) => {
          event.preventDefault();
          trigger.current?.focus();
        }}
        onChange={(event) => {
          setLocal(event.target.value);
          onChange?.(event);
        }}
      >
        {children}
      </select>
      {open && (
        <div
          ref={panel}
          id={`${id}-list`}
          role="listbox"
          aria-label={props['aria-label'] ?? 'Pilihan'}
          popover="manual"
          className={`${styles.options}${isSheet ? ` ${styles.sheet}` : ''}`}
          style={position}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close(true);
            } else if (
              ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
            ) {
              event.preventDefault();
              focusOption(
                event.key === 'ArrowUp' ? -1 : 1,
                event.key === 'Home'
                  ? 'first'
                  : event.key === 'End'
                    ? 'last'
                    : undefined,
              );
            } else if (event.key === 'Tab') close();
          }}
        >
          {isSheet && (
            <div className={styles.sheetHeader}>
              <span className={styles.sheetHandle} aria-hidden="true" />
              <div className={styles.sheetHeadRow}>
                <strong className={styles.sheetTitle}>
                  {props['aria-label'] ?? 'Pilih opsi'}
                </strong>
                <button
                  type="button"
                  tabIndex={-1}
                  className={styles.sheetClose}
                  onClick={() => close(true)}
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
          {options.map((option, index) => (
            <button
              type="button"
              role="option"
              aria-selected={option.value === selected}
              disabled={option.disabled}
              key={`${option.value}-${index}`}
              onClick={() => {
                const select = native.current;
                if (select) {
                  select.value = option.value;
                  select.dispatchEvent(new Event('input', { bubbles: true }));
                  select.dispatchEvent(new Event('change', { bubbles: true }));
                }
                close(true);
              }}
            >
              <span>
                {renderChoice
                  ? renderChoice(option.value, option.label)
                  : option.label}
              </span>
              {option.value === selected && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
