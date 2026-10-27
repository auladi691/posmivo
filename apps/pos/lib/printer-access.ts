type CurrentUser = {
  user?: {
    role?: unknown;
    permissions?: unknown;
  };
} | null;

/** Printer hardware settings are restricted to outlet supervisors. */
export function canManagePrinterSettings(me: CurrentUser) {
  const role = String(me?.user?.role ?? '');
  const permissions = Array.isArray(me?.user?.permissions)
    ? me.user.permissions
    : [];
  return (
    (role === 'owner' || role === 'manager') &&
    permissions.includes('settings.manage')
  );
}
