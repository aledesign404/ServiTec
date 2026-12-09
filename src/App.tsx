import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { AccountingView } from './components/AccountingView';
import { ClientsView } from './components/ClientsView';
import { OrderForm } from './components/OrderForm';
import { PosView } from './components/PosView';
import { PrintDocumentModal } from './components/PrintModals';
import { SavedOrdersView } from './components/SavedOrdersView';
import { SettingsView } from './components/SettingsView';
import { WorkshopBrandLogo } from './components/WorkshopIcons';
import {
  DEFAULT_ACCOUNTING,
  DEFAULT_BRANDS_BY_TYPE,
  DEFAULT_CLIENTS,
  DEFAULT_EQUIPMENT_TYPES,
  DEFAULT_MODELS_BY_BRAND,
  DEFAULT_ORDERS,
  DEFAULT_POS_PRODUCTS,
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
} from './data/seedData';
import {
  AccountingEntry,
  ActiveTab,
  ClientRecord,
  EquipmentTypeItem,
  OrderStatus,
  PosProduct,
  PosSale,
  PrintModalMode,
  QuickTemplate,
  ServiceOrder,
  WorkshopSettings,
} from './types/workshop';
import { getFutureISO, getTodayISO } from './utils/format';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage';

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

function createBlankOrder(nextNumber: number): ServiceOrder {
  const today = getTodayISO();
  return {
    id: makeId('ord'),
    orderNumber: nextNumber,
    date: today,
    clientName: '',
    phone: '',
    docType: 'DNI',
    docNumber: '',
    addressOrEmail: '',
    status: 'Recibido',
    paymentMethod: 'Efectivo',
    equipmentType: 'Celular',
    brand: '',
    model: '',
    imeiOrSerial: '',
    accessories: 'Sin accesorios',
    physicalCondition: '',
    observations: '',
    reportedFault: '',
    repairWork: '',
    photos: [],
    entryDate: today,
    deliveryDate: getFutureISO(2),
    budget: 0,
    paidDeposit: 0,
    surchargePercent: 0,
    surchargeAmount: 0,
    totalService: 0,
    balanceDue: 0,
    lockMode: 'pattern',
    patternSequence: [],
    lockText: '',
    createdAt: today,
    updatedAt: today,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('nueva-orden');
  const [mobilePreview, setMobilePreview] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Persisted states
  const [orders, setOrders] = useState<ServiceOrder[]>(() =>
    loadFromStorage(STORAGE_KEYS.ORDERS, DEFAULT_ORDERS)
  );
  const [clients, setClients] = useState<ClientRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.CLIENTS, DEFAULT_CLIENTS)
  );
  const [templates, setTemplates] = useState<QuickTemplate[]>(() =>
    loadFromStorage(STORAGE_KEYS.TEMPLATES, DEFAULT_TEMPLATES)
  );
  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentTypeItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.EQUIPMENT_TYPES, DEFAULT_EQUIPMENT_TYPES)
  );
  const [brandsByType, setBrandsByType] = useState<Record<string, string[]>>(() =>
    loadFromStorage(STORAGE_KEYS.BRANDS_BY_TYPE, DEFAULT_BRANDS_BY_TYPE)
  );
  const [modelsByBrand, setModelsByBrand] = useState<Record<string, string[]>>(() =>
    loadFromStorage(STORAGE_KEYS.MODELS_BY_BRAND, DEFAULT_MODELS_BY_BRAND)
  );
  const [accounting, setAccounting] = useState<AccountingEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.ACCOUNTING, DEFAULT_ACCOUNTING)
  );
  const [posProducts, setPosProducts] = useState<PosProduct[]>(() =>
    loadFromStorage(STORAGE_KEYS.POS_PRODUCTS, DEFAULT_POS_PRODUCTS)
  );
  const [posSales, setPosSales] = useState<PosSale[]>(() =>
    loadFromStorage(STORAGE_KEYS.POS_SALES, [])
  );
  const [settings, setSettings] = useState<WorkshopSettings>(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const next = { ...loaded };
    if (next.address === 'Av. San Martín 1420, Local 3') {
      next.address = DEFAULT_SETTINGS.address;
    }
    if (next.phone === '+54 9 11 4582-9031') {
      next.phone = DEFAULT_SETTINGS.phone;
    }
    if (
      next.ticketFooter ===
        'Garantía válida por 90 días presentando este comprobante. No cubre golpes ni humedad.' ||
      next.ticketFooter ===
        'Garantía por 60 días, presentando este comprobante. No cubre golpes ni humedad.' ||
      next.ticketFooter ===
        'Garantía valida por 60 días, presentando este comprobante. No cubre golpes ni humedad.'
    ) {
      next.ticketFooter = DEFAULT_SETTINGS.ticketFooter;
    }
    if (next.warrantyDays === 90 || next.warrantyDays === 60) {
      next.warrantyDays = DEFAULT_SETTINGS.warrantyDays;
    }
    return next;
  });

  // Active draft order in editor
  const [draftOrder, setDraftOrder] = useState<ServiceOrder>(() => {
    const stored = loadFromStorage<ServiceOrder[]>(STORAGE_KEYS.ORDERS, DEFAULT_ORDERS);
    const maxNum = stored.reduce((max, o) => Math.max(max, o.orderNumber), 0);
    return createBlankOrder(maxNum + 1);
  });

  // Print modal state
  const [printState, setPrintState] = useState<{
    mode: PrintModalMode;
    order: ServiceOrder | null;
  }>({ mode: null, order: null });

  // Sync to localStorage
  useEffect(() => saveToStorage(STORAGE_KEYS.ORDERS, orders), [orders]);
  useEffect(() => saveToStorage(STORAGE_KEYS.CLIENTS, clients), [clients]);
  useEffect(() => saveToStorage(STORAGE_KEYS.TEMPLATES, templates), [templates]);
  useEffect(
    () => saveToStorage(STORAGE_KEYS.EQUIPMENT_TYPES, equipmentTypes),
    [equipmentTypes]
  );
  useEffect(
    () => saveToStorage(STORAGE_KEYS.BRANDS_BY_TYPE, brandsByType),
    [brandsByType]
  );
  useEffect(
    () => saveToStorage(STORAGE_KEYS.MODELS_BY_BRAND, modelsByBrand),
    [modelsByBrand]
  );
  useEffect(() => saveToStorage(STORAGE_KEYS.ACCOUNTING, accounting), [accounting]);
  useEffect(() => saveToStorage(STORAGE_KEYS.POS_PRODUCTS, posProducts), [posProducts]);
  useEffect(() => saveToStorage(STORAGE_KEYS.POS_SALES, posSales), [posSales]);
  useEffect(() => saveToStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  const isEditingExisting = orders.some((o) => o.id === draftOrder.id);

  const handleNewOrder = () => {
    const maxNum = orders.reduce((max, o) => Math.max(max, o.orderNumber), 0);
    setDraftOrder(createBlankOrder(maxNum + 1));
    setActiveTab('nueva-orden');
    showToast(`Lista nueva orden #${maxNum + 1}`);
  };

  const handleSaveOrder = (orderToSave: ServiceOrder) => {
    const now = getTodayISO();
    const existing = orders.find((o) => o.id === orderToSave.id);
    const finalized: ServiceOrder = {
      ...orderToSave,
      updatedAt: now,
    };

    if (existing) {
      setOrders((prev) => prev.map((o) => (o.id === finalized.id ? finalized : o)));
      const deltaPaid = finalized.paidDeposit - existing.paidDeposit;
      if (deltaPaid > 0) {
        setAccounting((prev) => [
          ...prev,
          {
            id: makeId('acc'),
            date: now,
            type: 'ingreso',
            category: 'Orden de Servicio',
            description: `Cobro adicional Orden #${finalized.orderNumber} — ${
              finalized.clientName || 'Cliente'
            }`,
            paymentMethod: finalized.paymentMethod,
            amount: deltaPaid,
            relatedOrderNumber: finalized.orderNumber,
          },
        ]);
      }
      showToast(`Orden #${finalized.orderNumber} actualizada`);
    } else {
      setOrders((prev) => [...prev, finalized]);
      if (finalized.paidDeposit > 0) {
        setAccounting((prev) => [
          ...prev,
          {
            id: makeId('acc'),
            date: now,
            type: 'ingreso',
            category: 'Orden de Servicio',
            description: `Seña / Cobro Orden #${finalized.orderNumber} — ${
              finalized.clientName || 'Cliente'
            }`,
            paymentMethod: finalized.paymentMethod,
            amount: finalized.paidDeposit,
            relatedOrderNumber: finalized.orderNumber,
          },
        ]);
      }
      showToast(`Orden #${finalized.orderNumber} guardada correctamente`);
    }

    // Auto-register client if named and not yet saved
    const cleanClientName = finalized.clientName.trim();
    const cleanDocNumber = finalized.docNumber.trim();
    if (cleanClientName) {
      const existsClient = clients.some(
        (c) =>
          (cleanDocNumber !== '' && c.docNumber.trim() === cleanDocNumber) ||
          c.name.trim().toLowerCase() === cleanClientName.toLowerCase()
      );
      if (!existsClient) {
        setClients((prev) => [
          ...prev,
          {
            id: makeId('cli'),
            name: cleanClientName,
            phone: finalized.phone.trim(),
            docType: finalized.docType,
            docNumber: cleanDocNumber,
            addressOrEmail: finalized.addressOrEmail.trim(),
            notes: '',
            createdAt: now,
          },
        ]);
      }
    }

    setDraftOrder(finalized);
  };

  const handleLoadOrderIntoEditor = (order: ServiceOrder) => {
    setDraftOrder(order);
    setActiveTab('nueva-orden');
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: getTodayISO() } : o
      )
    );
    if (draftOrder.id === orderId) {
      setDraftOrder((prev) => ({ ...prev, status }));
    }
    showToast(`Estado actualizado a "${status}"`);
  };

  const handleDeleteOrder = (orderId: string) => {
    const remaining = orders.filter((o) => o.id !== orderId);
    setOrders(remaining);
    if (draftOrder.id === orderId) {
      const maxNum = remaining.reduce((max, o) => Math.max(max, o.orderNumber), 0);
      setDraftOrder(createBlankOrder(maxNum + 1));
    }
    showToast('Orden eliminada');
  };

  const handleSaveTemplate = (tpl: QuickTemplate) => {
    setTemplates((prev) => {
      const exists = prev.some((t) => t.id === tpl.id);
      if (exists) return prev.map((t) => (t.id === tpl.id ? tpl : t));
      return [...prev, tpl];
    });
    showToast('Plantilla técnica guardada');
  };

  const handleDeleteTemplate = (id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    showToast('Plantilla eliminada');
  };

  const handleAddBrand = (eqType: string, brand: string) => {
    setBrandsByType((prev) => {
      const curr = prev[eqType] || [];
      if (curr.includes(brand)) return prev;
      return { ...prev, [eqType]: [...curr, brand] };
    });
  };

  const handleAddModel = (brand: string, model: string) => {
    setModelsByBrand((prev) => {
      const curr = prev[brand] || [];
      if (curr.includes(model)) return prev;
      return { ...prev, [brand]: [...curr, model] };
    });
  };

  const handleSaveClient = (client: ClientRecord) => {
    setClients((prev) => {
      const exists = prev.some((c) => c.id === client.id);
      if (exists) return prev.map((c) => (c.id === client.id ? client : c));
      return [...prev, client];
    });
    showToast(`Cliente "${client.name}" guardado`);
  };

  const handleDeleteClient = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    showToast('Cliente eliminado');
  };

  const handleNewOrderForClient = (client: ClientRecord) => {
    const maxNum = orders.reduce((max, o) => Math.max(max, o.orderNumber), 0);
    const fresh = createBlankOrder(maxNum + 1);
    setDraftOrder({
      ...fresh,
      clientName: client.name,
      phone: client.phone,
      docType: client.docType,
      docNumber: client.docNumber,
      addressOrEmail: client.addressOrEmail,
    });
    setActiveTab('nueva-orden');
  };

  const handleCompletePosSale = (sale: PosSale) => {
    setPosSales((prev) => [...prev, sale]);
    // Deduct stock
    setPosProducts((prev) =>
      prev.map((prod) => {
        const soldItem = sale.items.find((i) => i.productId === prod.id);
        if (!soldItem) return prod;
        return { ...prod, stock: Math.max(0, prod.stock - soldItem.quantity) };
      })
    );
    // Log to accounting
    setAccounting((prev) => [
      ...prev,
      {
        id: makeId('acc-pos'),
        date: sale.date,
        type: 'ingreso',
        category: 'Punto de Venta',
        description: `Ticket POS #${sale.ticketNumber} (${sale.items.length} ítems) — ${sale.clientName}`,
        paymentMethod: sale.paymentMethod,
        amount: sale.total,
      },
    ]);
    showToast(`Venta POS #${sale.ticketNumber} registrada en caja`);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      orders,
      clients,
      templates,
      equipmentTypes,
      brandsByType,
      modelsByBrand,
      accounting,
      posProducts,
      posSales,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `respaldo-taller-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad descargada');
  };

  const handleImportBackup = (jsonContent: string) => {
    try {
      const parsed: unknown = JSON.parse(jsonContent);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        showToast('Archivo JSON inválido');
        return;
      }
      const data = parsed as Record<string, unknown>;
      if (Array.isArray(data.orders)) {
        setOrders(data.orders as ServiceOrder[]);
        const maxNum = (data.orders as ServiceOrder[]).reduce(
          (max, o) => Math.max(max, Number(o.orderNumber) || 0),
          0
        );
        setDraftOrder(createBlankOrder(maxNum + 1));
      }
      if (Array.isArray(data.clients)) setClients(data.clients as ClientRecord[]);
      if (Array.isArray(data.templates)) setTemplates(data.templates as QuickTemplate[]);
      if (Array.isArray(data.equipmentTypes)) {
        setEquipmentTypes(data.equipmentTypes as EquipmentTypeItem[]);
      }
      if (data.brandsByType && typeof data.brandsByType === 'object' && !Array.isArray(data.brandsByType)) {
        setBrandsByType(data.brandsByType as Record<string, string[]>);
      }
      if (data.modelsByBrand && typeof data.modelsByBrand === 'object' && !Array.isArray(data.modelsByBrand)) {
        setModelsByBrand(data.modelsByBrand as Record<string, string[]>);
      }
      if (Array.isArray(data.accounting)) setAccounting(data.accounting as AccountingEntry[]);
      if (Array.isArray(data.posProducts)) setPosProducts(data.posProducts as PosProduct[]);
      if (Array.isArray(data.posSales)) setPosSales(data.posSales as PosSale[]);
      if (data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)) {
        setSettings(data.settings as WorkshopSettings);
      }
      showToast('Datos restaurados correctamente');
    } catch {
      showToast('Archivo JSON inválido');
    }
  };

  const handleResetDemoData = () => {
    setOrders(DEFAULT_ORDERS);
    setClients(DEFAULT_CLIENTS);
    setTemplates(DEFAULT_TEMPLATES);
    setEquipmentTypes(DEFAULT_EQUIPMENT_TYPES);
    setBrandsByType(DEFAULT_BRANDS_BY_TYPE);
    setModelsByBrand(DEFAULT_MODELS_BY_BRAND);
    setAccounting(DEFAULT_ACCOUNTING);
    setPosProducts(DEFAULT_POS_PRODUCTS);
    setPosSales([]);
    setSettings(DEFAULT_SETTINGS);
    const maxNum = DEFAULT_ORDERS.reduce((max, o) => Math.max(max, o.orderNumber), 0);
    setDraftOrder(createBlankOrder(maxNum + 1));
    showToast('Datos de demostración restablecidos');
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'nueva-orden', label: 'Nueva orden' },
    { id: 'ordenes-guardadas', label: 'Órdenes guardadas' },
    { id: 'clientes', label: 'Clientes' },
    { id: 'contabilidad', label: 'Contabilidad' },
    { id: 'punto-venta', label: 'Punto de venta' },
    { id: 'configuracion', label: 'Configuración' },
  ];

  return (
    <div className="min-h-screen bg-[#040a14] text-slate-100 flex flex-col">
      {/* Top Right Utility Strip (Móvil toggle + ? Help) */}
      <div className="no-print max-w-[1440px] w-full mx-auto px-3 sm:px-5 pt-2 flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setMobilePreview((v) => !v)}
          className={`h-7 px-2.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
            mobilePreview
              ? 'bg-sky-600 text-white border-sky-400'
              : 'bg-[#102642] text-slate-200 border-[#24446b] hover:border-sky-400'
          }`}
        >
          {mobilePreview ? (
            <>
              <Monitor className="w-3.5 h-3.5" />
              Vista completa
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5" />
              Móvil
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          title="Ayuda rápida"
          className="h-7 w-7 rounded bg-[#102642] hover:bg-[#193861] border border-[#24446b] text-slate-200 inline-flex items-center justify-center text-xs font-bold cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Application Frame */}
      <div
        className={`no-print mx-auto w-full px-3 sm:px-5 py-2 transition-all ${
          mobilePreview ? 'max-w-[460px]' : 'max-w-[1440px]'
        }`}
      >
        <div className="bg-[#212121] border border-[#193150] rounded-2xl p-3 sm:p-4 shadow-2xl space-y-3.5">
          {/* Top Navigation Header */}
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-1">
            <div className="flex items-center shrink-0 w-fit">
              <WorkshopBrandLogo
                name={settings.workshopName}
                subtitle={settings.workshopSubtitle}
                customLogoUrl={settings.customLogoUrl}
              />
            </div>

            <nav className="flex flex-wrap items-center gap-2">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                const isConfig = item.id === 'configuracion';

                let btnClass =
                  'bg-[#0f233e] hover:bg-[#173359] text-slate-200 border-[#1f3d63]';
                if (isActive && item.id === 'nueva-orden') {
                  btnClass =
                    'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-500 shadow-sm';
                } else if (isActive && !isConfig) {
                  btnClass =
                    'bg-sky-600 hover:bg-sky-500 text-white border-sky-400 shadow-sm';
                } else if (isConfig) {
                  btnClass = isActive
                    ? 'bg-amber-100 text-amber-950 border-amber-400 ring-2 ring-amber-400/50'
                    : 'bg-[#fdf2e3] hover:bg-[#fce7cd] text-[#7c2d12] border-[#f0d3ae]';
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`h-9 px-3.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${btnClass}`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'ordenes-guardadas' && (
                      <span className="text-[10px] font-mono-nums opacity-80">
                        ({orders.length})
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </header>

          {/* Active Workspace Content */}
          <main>
            {activeTab === 'nueva-orden' && (
              <OrderForm
                order={draftOrder}
                onChangeOrder={setDraftOrder}
                onSaveOrder={handleSaveOrder}
                onNewOrder={handleNewOrder}
                onOpenPrintModal={(mode) =>
                  setPrintState({ mode, order: draftOrder })
                }
                clients={clients}
                templates={templates}
                onSaveTemplate={handleSaveTemplate}
                onDeleteTemplate={handleDeleteTemplate}
                equipmentTypes={equipmentTypes}
                onUpdateEquipmentTypes={setEquipmentTypes}
                brandsByType={brandsByType}
                onAddBrand={handleAddBrand}
                modelsByBrand={modelsByBrand}
                onAddModel={handleAddModel}
                settings={settings}
                isEditingExisting={isEditingExisting}
              />
            )}

            {activeTab === 'ordenes-guardadas' && (
              <SavedOrdersView
                orders={orders}
                settings={settings}
                onLoadOrder={handleLoadOrderIntoEditor}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onDeleteOrder={handleDeleteOrder}
                onOpenPrintModal={(order, mode) => setPrintState({ mode, order })}
                onCreateNewOrder={handleNewOrder}
              />
            )}

            {activeTab === 'clientes' && (
              <ClientsView
                clients={clients}
                orders={orders}
                settings={settings}
                onSaveClient={handleSaveClient}
                onDeleteClient={handleDeleteClient}
                onNewOrderForClient={handleNewOrderForClient}
                onOpenOrder={handleLoadOrderIntoEditor}
              />
            )}

            {activeTab === 'contabilidad' && (
              <AccountingView
                entries={accounting}
                orders={orders}
                settings={settings}
                onAddEntry={(entry) => {
                  setAccounting((prev) => [...prev, entry]);
                  showToast('Movimiento registrado en contabilidad');
                }}
                onDeleteEntry={(id) => {
                  setAccounting((prev) => prev.filter((e) => e.id !== id));
                  showToast('Movimiento eliminado');
                }}
              />
            )}

            {activeTab === 'punto-venta' && (
              <PosView
                products={posProducts}
                sales={posSales}
                settings={settings}
                onAddProduct={(prod) => {
                  setPosProducts((prev) => [...prev, prod]);
                  showToast(`Producto "${prod.name}" agregado`);
                }}
                onCompleteSale={handleCompletePosSale}
              />
            )}

            {activeTab === 'configuracion' && (
              <SettingsView
                settings={settings}
                onSaveSettings={(updated) => {
                  setSettings(updated);
                  showToast('Configuración del taller guardada');
                }}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onResetDemoData={handleResetDemoData}
              />
            )}
          </main>
        </div>
      </div>

      {/* Print / Ticket / Label / WhatsApp Modal */}
      {printState.mode && printState.order && (
        <PrintDocumentModal
          mode={printState.mode}
          order={printState.order}
          settings={settings}
          onClose={() => setPrintState({ mode: null, order: null })}
        />
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1a3150] pb-2.5">
              <h3 className="text-sm font-bold text-white">
                Guía rápida del Sistema de Taller
              </h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">Servicio Rápido:</strong> Elegí una plantilla
                técnica y tocá <em>Aplicar</em> para completar falla, trabajo y presupuesto al instante.
              </li>
              <li>
                <strong className="text-white">Patrón / PIN:</strong> Arrastrá sobre la grilla
                de 9 puntos o usá el teclado numérico para registrar el desbloqueo del equipo.
              </li>
              <li>
                <strong className="text-white">Impresión y WhatsApp:</strong> Generá
                comprobantes A4, tickets térmicos 80mm y 48x80mm, etiquetas adhesivas 40x30mm o enviá el resumen por WhatsApp.
              </li>
              <li>
                <strong className="text-white">Sincronización automática:</strong> Al guardar una
                orden se registra el cliente y la seña/cobro impacta en Contabilidad.
              </li>
            </ul>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 rounded text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-[#0b1e36] border border-emerald-500/60 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
