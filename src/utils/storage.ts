export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

export const STORAGE_KEYS = {
  ORDERS: 'tallerpro_orders_v1',
  CLIENTS: 'tallerpro_clients_v1',
  TEMPLATES: 'tallerpro_templates_v1',
  EQUIPMENT_TYPES: 'tallerpro_equipment_types_v1',
  BRANDS_BY_TYPE: 'tallerpro_brands_v1',
  MODELS_BY_BRAND: 'tallerpro_models_v1',
  ACCOUNTING: 'tallerpro_accounting_v1',
  POS_PRODUCTS: 'tallerpro_pos_products_v1',
  POS_SALES: 'tallerpro_pos_sales_v1',
  SETTINGS: 'tallerpro_settings_v1',
};
