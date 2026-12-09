import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  AccountingEntry,
  ClientRecord,
  DocType,
  EquipmentTypeItem,
  OrderStatus,
  PaymentMethod,
  PosProduct,
  PosSale,
  QuickTemplate,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import { getTodayISO } from './format';
import { handleFirestoreError, OperationType } from './firestoreErrors';

// Limits mirrored verbatim from firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  CLIENT_NAME_MAX: 140,
  PHONE_MAX: 40,
  DOC_NUMBER_MAX: 40,
  ADDRESS_EMAIL_MAX: 180,
  EQUIPMENT_TYPE_MAX: 60,
  BRAND_MAX: 80,
  MODEL_MAX: 100,
  IMEI_MAX: 80,
  ACCESSORIES_MAX: 200,
  PHYSICAL_MAX: 500,
  OBSERVATIONS_MAX: 600,
  FAULT_MAX: 500,
  REPAIR_MAX: 600,
  LOCK_TEXT_MAX: 60,
  PHOTOS_MAX_COUNT: 5,
  PHOTO_MAX_BYTES: 250000,
  PATTERN_MAX_COUNT: 9,
  NOTES_MAX: 500,
  TEMPLATE_NAME_MAX: 140,
  CATEGORY_MAX: 80,
  DESCRIPTION_MAX: 300,
  SKU_MAX: 40,
  PRODUCT_CATEGORY_MAX: 60,
  SALE_ITEMS_MAX: 40,
  WORKSHOP_NAME_MAX: 120,
  WORKSHOP_SUBTITLE_MAX: 120,
  WORKSHOP_ADDRESS_MAX: 200,
  WORKSHOP_EMAIL_MAX: 140,
  TAX_ID_MAX: 60,
  CURRENCY_MAX: 8,
  TICKET_FOOTER_MAX: 500,
  LOGO_MAX_BYTES: 350000,
  EQUIPMENT_TYPES_MAX: 40,
} as const;

export function sanitizeDocId(rawId: string, prefix = 'doc'): string {
  const cleaned = (rawId || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, FIELD_LIMITS.ID_MAX);
  if (cleaned && FIELD_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}

function clampStr(value: unknown, max: number): string {
  return String(value ?? '').slice(0, max);
}

function clampNum(value: unknown, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function normalizeDateIso(val: unknown): string {
  const str = String(val ?? '').slice(0, 10);
  if (FIELD_LIMITS.DATE_PATTERN.test(str)) return str;
  return getTodayISO();
}

function normalizeOptionalDateIso(val: unknown): string {
  const str = String(val ?? '').slice(0, 10);
  if (str === '' || FIELD_LIMITS.DATE_PATTERN.test(str)) return str;
  return '';
}

const VALID_DOC_TYPES: DocType[] = ['DNI', 'CUIT', 'Pasaporte', 'CI', 'RUT'];
const VALID_STATUSES: OrderStatus[] = [
  'Recibido',
  'En reparación',
  'Esperando repuesto',
  'Listo para retirar',
  'Entregado',
  'Sin reparación',
];
const VALID_PAYMENTS: PaymentMethod[] = [
  'Efectivo',
  'Transferencia',
  'Tarjeta Débito',
  'Tarjeta Crédito',
  'Mercado Pago',
  'Cuenta Corriente',
];

export function sanitizeSettings(settings: WorkshopSettings): WorkshopSettings {
  return {
    workshopName: clampStr(settings.workshopName || 'ServiTec', FIELD_LIMITS.WORKSHOP_NAME_MAX) || 'ServiTec',
    workshopSubtitle: clampStr(settings.workshopSubtitle, FIELD_LIMITS.WORKSHOP_SUBTITLE_MAX),
    address: clampStr(settings.address, FIELD_LIMITS.WORKSHOP_ADDRESS_MAX),
    phone: clampStr(settings.phone, FIELD_LIMITS.PHONE_MAX),
    email: clampStr(settings.email, FIELD_LIMITS.WORKSHOP_EMAIL_MAX),
    taxId: clampStr(settings.taxId, FIELD_LIMITS.TAX_ID_MAX),
    currencySymbol: clampStr(settings.currencySymbol || '$', FIELD_LIMITS.CURRENCY_MAX) || '$',
    warrantyDays: clampNum(settings.warrantyDays, 0, 3650),
    ticketFooter: clampStr(settings.ticketFooter, FIELD_LIMITS.TICKET_FOOTER_MAX),
    defaultCardSurcharge: clampNum(settings.defaultCardSurcharge, 0, 200),
    customLogoUrl:
      typeof settings.customLogoUrl === 'string' &&
      settings.customLogoUrl.length <= FIELD_LIMITS.LOGO_MAX_BYTES
        ? settings.customLogoUrl
        : '',
  };
}

function sanitizeOrderFields(uid: string, order: ServiceOrder) {
  const safeId = sanitizeDocId(order.id, 'ord');
  const safeDocType = VALID_DOC_TYPES.includes(order.docType) ? order.docType : 'DNI';
  const safeStatus = VALID_STATUSES.includes(order.status) ? order.status : 'Recibido';
  const safePayment = VALID_PAYMENTS.includes(order.paymentMethod)
    ? order.paymentMethod
    : 'Efectivo';

  const safePhotos = Array.isArray(order.photos)
    ? order.photos
        .filter((p) => typeof p === 'string' && p.length <= FIELD_LIMITS.PHOTO_MAX_BYTES)
        .slice(0, FIELD_LIMITS.PHOTOS_MAX_COUNT)
    : [];

  const safePattern = Array.isArray(order.patternSequence)
    ? order.patternSequence
        .filter((n) => typeof n === 'number' && Number.isFinite(n))
        .slice(0, FIELD_LIMITS.PATTERN_MAX_COUNT)
    : [];

  return {
    id: safeId,
    ownerId: uid,
    orderNumber: clampNum(order.orderNumber, 1, 99999999),
    date: normalizeDateIso(order.date),
    clientName: clampStr(order.clientName, FIELD_LIMITS.CLIENT_NAME_MAX),
    phone: clampStr(order.phone, FIELD_LIMITS.PHONE_MAX),
    docType: safeDocType,
    docNumber: clampStr(order.docNumber, FIELD_LIMITS.DOC_NUMBER_MAX),
    addressOrEmail: clampStr(order.addressOrEmail, FIELD_LIMITS.ADDRESS_EMAIL_MAX),
    status: safeStatus,
    paymentMethod: safePayment,
    equipmentType:
      clampStr(order.equipmentType || 'Celular', FIELD_LIMITS.EQUIPMENT_TYPE_MAX) || 'Celular',
    brand: clampStr(order.brand, FIELD_LIMITS.BRAND_MAX),
    model: clampStr(order.model, FIELD_LIMITS.MODEL_MAX),
    imeiOrSerial: clampStr(order.imeiOrSerial, FIELD_LIMITS.IMEI_MAX),
    accessories: clampStr(order.accessories, FIELD_LIMITS.ACCESSORIES_MAX),
    physicalCondition: clampStr(order.physicalCondition, FIELD_LIMITS.PHYSICAL_MAX),
    observations: clampStr(order.observations, FIELD_LIMITS.OBSERVATIONS_MAX),
    reportedFault: clampStr(order.reportedFault, FIELD_LIMITS.FAULT_MAX),
    repairWork: clampStr(order.repairWork, FIELD_LIMITS.REPAIR_MAX),
    photos: safePhotos,
    entryDate: normalizeOptionalDateIso(order.entryDate),
    deliveryDate: normalizeOptionalDateIso(order.deliveryDate),
    budget: clampNum(order.budget, 0, 100000000),
    paidDeposit: clampNum(order.paidDeposit, 0, 100000000),
    surchargePercent: clampNum(order.surchargePercent, 0, 200),
    surchargeAmount: clampNum(order.surchargeAmount, 0, 100000000),
    totalService: clampNum(order.totalService, 0, 200000000),
    balanceDue: clampNum(order.balanceDue, 0, 200000000),
    lockMode: order.lockMode === 'pin' ? ('pin' as const) : ('pattern' as const),
    patternSequence: safePattern,
    lockText: clampStr(order.lockText, FIELD_LIMITS.LOCK_TEXT_MAX),
    createdAt: clampStr(order.createdAt || getTodayISO(), 40),
    updatedAt: clampStr(order.updatedAt || getTodayISO(), 40),
  };
}

function sanitizeClientFields(uid: string, client: ClientRecord) {
  const safeId = sanitizeDocId(client.id, 'cli');
  const safeDocType = VALID_DOC_TYPES.includes(client.docType) ? client.docType : 'DNI';
  return {
    id: safeId,
    ownerId: uid,
    name: clampStr(client.name || 'Cliente', FIELD_LIMITS.CLIENT_NAME_MAX) || 'Cliente',
    phone: clampStr(client.phone, FIELD_LIMITS.PHONE_MAX),
    docType: safeDocType,
    docNumber: clampStr(client.docNumber, FIELD_LIMITS.DOC_NUMBER_MAX),
    addressOrEmail: clampStr(client.addressOrEmail, FIELD_LIMITS.ADDRESS_EMAIL_MAX),
    notes: clampStr(client.notes, FIELD_LIMITS.NOTES_MAX),
    createdAt: clampStr(client.createdAt || getTodayISO(), 40),
  };
}

function sanitizeTemplateFields(uid: string, tpl: QuickTemplate) {
  const safeId = sanitizeDocId(tpl.id, 'tpl');
  return {
    id: safeId,
    ownerId: uid,
    name: clampStr(tpl.name || 'Plantilla', FIELD_LIMITS.TEMPLATE_NAME_MAX) || 'Plantilla',
    equipmentType:
      clampStr(tpl.equipmentType || 'Celular', FIELD_LIMITS.EQUIPMENT_TYPE_MAX) || 'Celular',
    reportedFault: clampStr(tpl.reportedFault, FIELD_LIMITS.FAULT_MAX),
    repairWork: clampStr(tpl.repairWork, FIELD_LIMITS.REPAIR_MAX),
    estimatedPrice: clampNum(tpl.estimatedPrice, 0, 100000000),
  };
}

function sanitizeAccountingFields(uid: string, entry: AccountingEntry) {
  const safeId = sanitizeDocId(entry.id, 'acc');
  const safePayment = VALID_PAYMENTS.includes(entry.paymentMethod)
    ? entry.paymentMethod
    : 'Efectivo';
  const base = {
    id: safeId,
    ownerId: uid,
    date: normalizeDateIso(entry.date),
    type: entry.type === 'egreso' ? ('egreso' as const) : ('ingreso' as const),
    category: clampStr(entry.category || 'General', FIELD_LIMITS.CATEGORY_MAX) || 'General',
    description: clampStr(entry.description, FIELD_LIMITS.DESCRIPTION_MAX),
    paymentMethod: safePayment,
    amount: clampNum(entry.amount, 0, 200000000),
  };
  if (typeof entry.relatedOrderNumber === 'number' && entry.relatedOrderNumber >= 1) {
    return { ...base, relatedOrderNumber: Math.floor(entry.relatedOrderNumber) };
  }
  return base;
}

function sanitizeProductFields(uid: string, prod: PosProduct) {
  const safeId = sanitizeDocId(prod.id, 'prod');
  return {
    id: safeId,
    ownerId: uid,
    sku: clampStr(prod.sku || safeId.toUpperCase(), FIELD_LIMITS.SKU_MAX) || 'SKU',
    name: clampStr(prod.name || 'Producto', FIELD_LIMITS.TEMPLATE_NAME_MAX) || 'Producto',
    category: clampStr(prod.category, FIELD_LIMITS.PRODUCT_CATEGORY_MAX),
    price: clampNum(prod.price, 0, 100000000),
    cost: clampNum(prod.cost, 0, 100000000),
    stock: clampNum(prod.stock, 0, 1000000),
  };
}

function sanitizeSaleFields(uid: string, sale: PosSale) {
  const safeId = sanitizeDocId(sale.id, 'sale');
  const safePayment = VALID_PAYMENTS.includes(sale.paymentMethod)
    ? sale.paymentMethod
    : 'Efectivo';
  const safeItems = (sale.items || []).slice(0, FIELD_LIMITS.SALE_ITEMS_MAX).map((item) => ({
    productId: sanitizeDocId(item.productId, 'prod'),
    name: clampStr(item.name, FIELD_LIMITS.TEMPLATE_NAME_MAX),
    quantity: clampNum(item.quantity, 1, 10000),
    unitPrice: clampNum(item.unitPrice, 0, 100000000),
  }));
  return {
    id: safeId,
    ownerId: uid,
    ticketNumber: clampNum(sale.ticketNumber, 1, 99999999),
    date: normalizeDateIso(sale.date),
    items: safeItems,
    subtotal: clampNum(sale.subtotal, 0, 200000000),
    discountPercent: clampNum(sale.discountPercent, 0, 100),
    total: clampNum(sale.total, 0, 200000000),
    paymentMethod: safePayment,
    clientName: clampStr(sale.clientName || 'Consumidor Final', FIELD_LIMITS.CLIENT_NAME_MAX),
  };
}

export interface WorkshopBootstrapData {
  settings: WorkshopSettings;
  equipmentTypes: EquipmentTypeItem[];
  brandsByType: Record<string, string[]>;
  modelsByBrand: Record<string, string[]>;
  orders: ServiceOrder[];
  clients: ClientRecord[];
  templates: QuickTemplate[];
  accounting: AccountingEntry[];
  posProducts: PosProduct[];
  posSales: PosSale[];
}

export async function bootstrapWorkshopIfNeeded(
  uid: string,
  initial: WorkshopBootstrapData
): Promise<boolean> {
  const workshopPath = `workshops/${uid}`;
  const workshopRef = doc(db, 'workshops', uid);

  let snap;
  try {
    snap = await getDoc(workshopRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, workshopPath);
  }

  if (snap.exists()) {
    return false;
  }

  // Step 1: Create parent workshop document first so Master Gate exists for subcollections
  try {
    await setDoc(workshopRef, {
      ownerId: uid,
      settings: sanitizeSettings(initial.settings),
      equipmentTypes: (initial.equipmentTypes || []).slice(0, FIELD_LIMITS.EQUIPMENT_TYPES_MAX),
      brandsByType: initial.brandsByType || {},
      modelsByBrand: initial.modelsByBrand || {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, workshopPath);
  }

  // Step 2: Seed all collections in batch
  const batch = writeBatch(db);
  for (const order of initial.orders) {
    const clean = sanitizeOrderFields(uid, order);
    batch.set(doc(db, 'workshops', uid, 'orders', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }
  for (const client of initial.clients) {
    const clean = sanitizeClientFields(uid, client);
    batch.set(doc(db, 'workshops', uid, 'clients', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }
  for (const tpl of initial.templates) {
    const clean = sanitizeTemplateFields(uid, tpl);
    batch.set(doc(db, 'workshops', uid, 'templates', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }
  for (const acc of initial.accounting) {
    const clean = sanitizeAccountingFields(uid, acc);
    batch.set(doc(db, 'workshops', uid, 'accounting', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }
  for (const prod of initial.posProducts) {
    const clean = sanitizeProductFields(uid, prod);
    batch.set(doc(db, 'workshops', uid, 'posProducts', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }
  for (const sale of initial.posSales) {
    if (!sale.items || sale.items.length === 0) continue;
    const clean = sanitizeSaleFields(uid, sale);
    batch.set(doc(db, 'workshops', uid, 'posSales', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, workshopPath);
  }

  return true;
}

export interface WorkshopSnapshotCallbacks {
  onProfile: (profile: {
    settings?: WorkshopSettings;
    equipmentTypes?: EquipmentTypeItem[];
    brandsByType?: Record<string, string[]>;
    modelsByBrand?: Record<string, string[]>;
  }) => void;
  onOrders: (orders: ServiceOrder[]) => void;
  onClients: (clients: ClientRecord[]) => void;
  onTemplates: (templates: QuickTemplate[]) => void;
  onAccounting: (entries: AccountingEntry[]) => void;
  onPosProducts: (products: PosProduct[]) => void;
  onPosSales: (sales: PosSale[]) => void;
}

export function subscribeToWorkshop(
  uid: string,
  callbacks: WorkshopSnapshotCallbacks
): () => void {
  const unsubscribers: Unsubscribe[] = [];

  const workshopPath = `workshops/${uid}`;
  unsubscribers.push(
    onSnapshot(
      doc(db, 'workshops', uid),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        callbacks.onProfile({
          settings: data.settings as WorkshopSettings | undefined,
          equipmentTypes: data.equipmentTypes as EquipmentTypeItem[] | undefined,
          brandsByType: data.brandsByType as Record<string, string[]> | undefined,
          modelsByBrand: data.modelsByBrand as Record<string, string[]> | undefined,
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, workshopPath)
    )
  );

  const subQuery = (colName: string) =>
    query(collection(db, 'workshops', uid, colName), where('ownerId', '==', uid));

  const ordersPath = `workshops/${uid}/orders`;
  unsubscribers.push(
    onSnapshot(
      subQuery('orders'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ServiceOrder);
        list.sort((a, b) => a.orderNumber - b.orderNumber);
        callbacks.onOrders(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, ordersPath)
    )
  );

  const clientsPath = `workshops/${uid}/clients`;
  unsubscribers.push(
    onSnapshot(
      subQuery('clients'),
      (snap) => {
        callbacks.onClients(snap.docs.map((d) => d.data() as ClientRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, clientsPath)
    )
  );

  const templatesPath = `workshops/${uid}/templates`;
  unsubscribers.push(
    onSnapshot(
      subQuery('templates'),
      (snap) => {
        callbacks.onTemplates(snap.docs.map((d) => d.data() as QuickTemplate));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, templatesPath)
    )
  );

  const accountingPath = `workshops/${uid}/accounting`;
  unsubscribers.push(
    onSnapshot(
      subQuery('accounting'),
      (snap) => {
        callbacks.onAccounting(snap.docs.map((d) => d.data() as AccountingEntry));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, accountingPath)
    )
  );

  const productsPath = `workshops/${uid}/posProducts`;
  unsubscribers.push(
    onSnapshot(
      subQuery('posProducts'),
      (snap) => {
        callbacks.onPosProducts(snap.docs.map((d) => d.data() as PosProduct));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, productsPath)
    )
  );

  const salesPath = `workshops/${uid}/posSales`;
  unsubscribers.push(
    onSnapshot(
      subQuery('posSales'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PosSale);
        list.sort((a, b) => a.ticketNumber - b.ticketNumber);
        callbacks.onPosSales(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, salesPath)
    )
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

// =========================================================================
// Mutations
// =========================================================================

export async function saveOrderToDb(
  uid: string,
  order: ServiceOrder,
  isExisting: boolean
): Promise<void> {
  const clean = sanitizeOrderFields(uid, order);
  const path = `workshops/${uid}/orders/${clean.id}`;
  const ref = doc(db, 'workshops', uid, 'orders', clean.id);

  try {
    if (isExisting) {
      const { id: _id, ownerId: _ownerId, createdAt: _createdAt, ...editable } = clean;
      await updateDoc(ref, {
        ...editable,
        serverUpdatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function updateOrderStatusInDb(
  uid: string,
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const safeId = sanitizeDocId(orderId, 'ord');
  const path = `workshops/${uid}/orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'workshops', uid, 'orders', safeId), {
      status,
      updatedAt: getTodayISO(),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderFromDb(uid: string, orderId: string): Promise<void> {
  const safeId = sanitizeDocId(orderId, 'ord');
  const path = `workshops/${uid}/orders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workshops', uid, 'orders', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveClientToDb(
  uid: string,
  client: ClientRecord,
  isExisting: boolean
): Promise<void> {
  const clean = sanitizeClientFields(uid, client);
  const path = `workshops/${uid}/clients/${clean.id}`;
  const ref = doc(db, 'workshops', uid, 'clients', clean.id);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        name: clean.name,
        phone: clean.phone,
        docType: clean.docType,
        docNumber: clean.docNumber,
        addressOrEmail: clean.addressOrEmail,
        notes: clean.notes,
        serverUpdatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteClientFromDb(uid: string, clientId: string): Promise<void> {
  const safeId = sanitizeDocId(clientId, 'cli');
  const path = `workshops/${uid}/clients/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workshops', uid, 'clients', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTemplateToDb(
  uid: string,
  tpl: QuickTemplate,
  isExisting: boolean
): Promise<void> {
  const clean = sanitizeTemplateFields(uid, tpl);
  const path = `workshops/${uid}/templates/${clean.id}`;
  const ref = doc(db, 'workshops', uid, 'templates', clean.id);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        name: clean.name,
        equipmentType: clean.equipmentType,
        reportedFault: clean.reportedFault,
        repairWork: clean.repairWork,
        estimatedPrice: clean.estimatedPrice,
        serverUpdatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteTemplateFromDb(uid: string, templateId: string): Promise<void> {
  const safeId = sanitizeDocId(templateId, 'tpl');
  const path = `workshops/${uid}/templates/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workshops', uid, 'templates', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAccountingEntryInDb(
  uid: string,
  entry: AccountingEntry
): Promise<void> {
  const clean = sanitizeAccountingFields(uid, entry);
  const path = `workshops/${uid}/accounting/${clean.id}`;
  try {
    await setDoc(doc(db, 'workshops', uid, 'accounting', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAccountingEntryFromDb(
  uid: string,
  entryId: string
): Promise<void> {
  const safeId = sanitizeDocId(entryId, 'acc');
  const path = `workshops/${uid}/accounting/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workshops', uid, 'accounting', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPosProductInDb(
  uid: string,
  product: PosProduct
): Promise<void> {
  const clean = sanitizeProductFields(uid, product);
  const path = `workshops/${uid}/posProducts/${clean.id}`;
  try {
    await setDoc(doc(db, 'workshops', uid, 'posProducts', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePosProductStockInDb(
  uid: string,
  productId: string,
  stock: number
): Promise<void> {
  const safeId = sanitizeDocId(productId, 'prod');
  const path = `workshops/${uid}/posProducts/${safeId}`;
  try {
    await updateDoc(doc(db, 'workshops', uid, 'posProducts', safeId), {
      stock: clampNum(stock, 0, 1000000),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPosSaleInDb(uid: string, sale: PosSale): Promise<void> {
  if (!sale.items || sale.items.length === 0) return;
  const clean = sanitizeSaleFields(uid, sale);
  const path = `workshops/${uid}/posSales/${clean.id}`;
  try {
    await setDoc(doc(db, 'workshops', uid, 'posSales', clean.id), {
      ...clean,
      serverCreatedAt: serverTimestamp(),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveSettingsToDb(
  uid: string,
  settings: WorkshopSettings
): Promise<void> {
  const path = `workshops/${uid}`;
  try {
    await updateDoc(doc(db, 'workshops', uid), {
      settings: sanitizeSettings(settings),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCatalogToDb(
  uid: string,
  equipmentTypes: EquipmentTypeItem[],
  brandsByType: Record<string, string[]>,
  modelsByBrand: Record<string, string[]>
): Promise<void> {
  const path = `workshops/${uid}`;
  try {
    await updateDoc(doc(db, 'workshops', uid), {
      equipmentTypes: equipmentTypes.slice(0, FIELD_LIMITS.EQUIPMENT_TYPES_MAX),
      brandsByType,
      modelsByBrand,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function overwriteWorkshopInDb(
  uid: string,
  data: WorkshopBootstrapData
): Promise<void> {
  const path = `workshops/${uid}`;
  try {
    await updateDoc(doc(db, 'workshops', uid), {
      settings: sanitizeSettings(data.settings),
      equipmentTypes: (data.equipmentTypes || []).slice(0, FIELD_LIMITS.EQUIPMENT_TYPES_MAX),
      brandsByType: data.brandsByType || {},
      modelsByBrand: data.modelsByBrand || {},
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    for (const order of data.orders) {
      const clean = sanitizeOrderFields(uid, order);
      batch.set(doc(db, 'workshops', uid, 'orders', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    for (const client of data.clients) {
      const clean = sanitizeClientFields(uid, client);
      batch.set(doc(db, 'workshops', uid, 'clients', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    for (const tpl of data.templates) {
      const clean = sanitizeTemplateFields(uid, tpl);
      batch.set(doc(db, 'workshops', uid, 'templates', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    for (const acc of data.accounting) {
      const clean = sanitizeAccountingFields(uid, acc);
      batch.set(doc(db, 'workshops', uid, 'accounting', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    for (const prod of data.posProducts) {
      const clean = sanitizeProductFields(uid, prod);
      batch.set(doc(db, 'workshops', uid, 'posProducts', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    for (const sale of data.posSales) {
      if (!sale.items || sale.items.length === 0) continue;
      const clean = sanitizeSaleFields(uid, sale);
      batch.set(doc(db, 'workshops', uid, 'posSales', clean.id), {
        ...clean,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
