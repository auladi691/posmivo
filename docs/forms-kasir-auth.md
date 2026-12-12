# Kasir and auth form inventory

| Screen | Fields and migration decision |
| --- | --- |
| Kasir, Detail pesanan | Customer name and whole-order note use `FormField` and `TextInput`. Both remain controlled by the cart draft, optional, length-limited and disabled for pending orders. |
| Kasir, search and order options | Keep catalog search input for its focus ref, Escape and clear behavior. Keep named native option checkboxes for `FormData` submission. Mobile search retains its sheet. |
| Shift open, cash movement, close | Keep `CurrencyField` for IDR formatting and numeric payloads. Direction, reason and closing note use existing `Field`. No change to permission checks or close-shift reconciliation. |
| Checkout and split bill | Mixed-tender toggle uses canonical `Checkbox`. Keep native required merchant-confirmation checkbox: shared checkbox does not forward `required`. Keep existing split, reference and amount fields, payment calculations and receipt actions. |
| Orders | Order type retains `SelectControl`. Rejection and correction reasons retain shared `Field` and existing validation. |
| Login, initial setup, registration and recovery | Keep shared `Field`, `PasswordField`, organization selector and terminal `PinPad`. Registration dialog remains mounted until session refresh succeeds. No new credential persistence. |
| Shared `Form` in `page.tsx` | Submit failures now remain inline as an alert. Existing in-flight guard and saved/refresh-only retry path remain: a failed refresh does not repeat the mutation. |

## Checks

Focused suites: `pin-login`, `payment-form`, `shift-control`, `orders-workspace`, `order-type-picker`. Registration regression checks entered phone remains visible while session refresh is pending and dialog closes after success. Browser, device and theme checks belong to dedicated QA; no physical payment, printer or shift action performed here.
