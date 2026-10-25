'use client';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import styles from './pin-login.module.css';

export function PinPad({
  onComplete,
  disabled = false,
  label = 'PIN 6 digit',
  resetKey = 0,
}: {
  onComplete: (pin: string) => void;
  disabled?: boolean;
  label?: string;
  resetKey?: number;
}) {
  return (
    <PinEntry
      key={resetKey}
      onComplete={onComplete}
      disabled={disabled}
      label={label}
    />
  );
}
function PinEntry({
  onComplete,
  disabled,
  label,
}: {
  onComplete: (pin: string) => void;
  disabled: boolean;
  label: string;
}) {
  const [digits, setDigits] = useState('');
  const value = useRef('');
  const pressTimers = useRef<
    Map<HTMLButtonElement, ReturnType<typeof setTimeout>>
  >(new Map());
  useEffect(() => {
    const timers = pressTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);
  function triggerPressFeedback(button: HTMLButtonElement) {
    if (disabled) return;
    const prev = pressTimers.current.get(button);
    if (prev) clearTimeout(prev);
    button.dataset.pressed = 'true';
    const timer = setTimeout(() => {
      delete button.dataset.pressed;
      pressTimers.current.delete(button);
    }, 150);
    pressTimers.current.set(button, timer);
  }
  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    triggerPressFeedback(event.currentTarget);
  }
  function enter(key: string) {
    if (disabled || value.current.length === 6) return;
    value.current =
      key === 'clear'
        ? ''
        : key === 'delete'
          ? value.current.slice(0, -1)
          : `${value.current}${key}`.slice(0, 6);
    setDigits(value.current);
    if (value.current.length === 6) onComplete(value.current);
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      enter(event.key);
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      enter('delete');
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      enter('clear');
    }
  }
  return (
    <div
      className={styles.pinEntry}
      onKeyDown={keyboard}
      role="group"
      aria-label={label}
      aria-busy={disabled}
    >
      <div
        className={styles.digits}
        aria-label={`${digits.length} dari 6 angka terisi`}
        role="status"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <span
            key={index}
            className={index < digits.length ? styles.filled : ''}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className={styles.keypad} onTouchStart={() => {}}>
        {[
          '1',
          '2',
          '3',
          '4',
          '5',
          '6',
          '7',
          '8',
          '9',
          'clear',
          '0',
          'delete',
        ].map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onPointerDown={handlePointerDown}
            onClick={() => enter(key)}
            aria-label={
              key === 'clear'
                ? 'Hapus semua angka'
                : key === 'delete'
                  ? 'Hapus angka terakhir'
                  : key
            }
            className={
              key === 'clear' || key === 'delete' ? styles.utility : ''
            }
          >
            {key === 'clear' ? (
              'Hapus'
            ) : key === 'delete' ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 5-7 7 7 7h12V5H9Zm3 4 6 6m0-6-6 6" />
              </svg>
            ) : (
              key
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
