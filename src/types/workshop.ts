export type ActiveTab =
  | 'nueva-orden'
  | 'ordenes-guardadas'
  | 'clientes'
  | 'contabilidad'
  | 'punto-venta'
  | 'configuracion';

export type OrderStatus =
  | 'Recibido'
  | 'En reparación'
  | 'Esperando repuesto'
  | 'Listo para retirar'
  | 'Entregado'
  | 'Sin reparación';

export type PaymentMethod =
  | 'Efectivo'
  | 'Transferencia'
  | 'Tarjeta Débito'
  | 'Tarjeta Crédito'
  | 'Mercado Pago'
  | 'Cuenta Corriente';

export type DocType = 'DNI' | 'CUIT' | 'Pasaporte' | 'CI' | 'RUT';

export type EquipmentCategoryId = string;

export interface EquipmentTypeItem {
  id: string;
  label: string;
  icon: 'smartphone' | 'printer' | 'monitor' | 'gamepad' | 'tv' | 'laptop' | 'tablet' | 'watch' | 'cpu';
  visible: boolean;
}

export interface ServiceOrder {
  id: string;
  orderNumber: number;
  date: string; // YYYY-MM-DD
  clientName: string;
  phone: string;
  docType: DocType;
  docNumber: string;
  addressOrEmail: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  equipmentType: string;
  brand: string;
  model: string;
  imeiOrSerial: string;
  accessories: string;
  physicalCondition: string;
  observations: string;
  reportedFault: string;
  repairWork: string;
  photos: string[]; // base64 or data URLs
  entryDate: string; // YYYY-MM-DD
  deliveryDate: string; // YYYY-MM-DD or ''
  budget: number;
  paidDeposit: number;
  surchargePercent: number;
  surchargeAmount: number;
  totalService: number;
  balanceDue: number;
  lockMode: 'pattern' | 'pin';
  patternSequence: number[]; // e.g. [1,2,3,4,5,6,7,8]
  lockText: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  phone: string;
  docType: DocType;
  docNumber: string;
  addressOrEmail: string;
  notes: string;
  createdAt: string;
}

export interface QuickTemplate {
  id: string;
  name: string;
  equipmentType: string;
  reportedFault: string;
  repairWork: string;
  estimatedPrice: number;
}

export interface AccountingEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'ingreso' | 'egreso';
  category: string;
  description: string;
  paymentMethod: PaymentMethod;
  amount: number;
  relatedOrderNumber?: number;
}

export interface PosProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
}

export interface PosCartItem {
  product: PosProduct;
  quantity: number;
}

export interface PosSale {
  id: string;
  ticketNumber: number;
  date: string;
  items: { productId: string; name: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  discountPercent: number;
  total: number;
  paymentMethod: PaymentMethod;
  clientName: string;
}

export interface WorkshopSettings {
  workshopName: string;
  workshopSubtitle: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  currencySymbol: string;
  warrantyDays: number;
  ticketFooter: string;
  defaultCardSurcharge: number;
  customLogoUrl: string;
}

export type PrintModalMode = 'pdf' | 'ticket80' | 'ticket48x80' | 'label40x30' | 'whatsapp' | null;
