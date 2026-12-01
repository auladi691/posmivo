export type Locale = 'id' | 'en';

export type IntlLocale = 'id-ID' | 'en-US';

export interface I18nDictionary {
  common: {
    save: string;
    cancel: string;
    close: string;
    delete: string;
    confirm: string;
    retry: string;
    clearSearch: string;
    searchPlaceholder: string;
    actions: string;
    loading: string;
    noData: string;
    requiredField: string;
    all: string;
    today: string;
    back: string;
    next: string;
    previous: string;
  };
  theme: {
    label: string;
    system: string;
    light: string;
    dark: string;
  };
  locale: {
    label: string;
    id: string;
    en: string;
  };
  nav: {
    dashboard: string;
    cashier: string;
    orders: string;
    menu: string;
    products: string;
    categories: string;
    inventory: string;
    digitalStock: string;
    shift: string;
    customers: string;
    employees: string;
    reports: string;
    settings: string;
    more: string;
    openMenu: string;
  };
  status: {
    online: string;
    offline: string;
    offlineHint: string;
    active: string;
    inactive: string;
    pending: string;
    paid: string;
    failed: string;
    lowStock: string;
    completed: string;
  };
  feedback: {
    toastRegionLabel: string;
    dismissToast: string;
    emptyTitle: string;
    emptyDescription: string;
    errorTitle: string;
    errorDescription: string;
  };
  table: {
    scrollRegionLabel: string;
    itemCount: {
      one: string;
      other: string;
    };
  };
  shell: {
    groupMain: string;
    groupOps: string;
    groupReportsTeam: string;
    groupSystem: string;
    activeOutlet: string;
    signOut: string;
    collapseSidebar: string;
    expandSidebar: string;
    openAllMenu: string;
    allMenus: string;
    allNavMenus: string;
    closeMenu: string;
    switchOutlet: string;
    appearanceTheme: string;
    heroShiftActiveLabel: string;
    heroShiftActiveLabelOne: string;
    heroLowStockLabelOne: string;
    heroShiftIdle: string;
    heroShiftActiveBody: string;
    heroLowStockLabel: string;
    heroLowStockBody: string;
    navDashboard: string;
    navCashier: string;
    navWaiterOrder: string;
    navOrders: string;
    navShifts: string;
    navCatalog: string;
    navInventory: string;
    navReports: string;
    navTeam: string;
    navSettings: string;
    navAudit: string;
    navMore: string;
    compactDashboard: string;
    compactCashier: string;
    compactOrders: string;
    compactWaiter: string;
    compactShifts: string;
    compactCatalog: string;
    compactInventory: string;
    compactReports: string;
    compactTeam: string;
    compactSettings: string;
    compactAudit: string;
    settingsThemeTitle: string;
    settingsThemeHint: string;
    settingsLocaleTitle: string;
    settingsLocaleHint: string;
    settingsTabletNavigation: string;
    settingsTabletNavigationHint: string;
    tabletNavigationBottom: string;
    tabletNavigationSide: string;
  };
}
