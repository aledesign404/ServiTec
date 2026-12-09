import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Barcode,
  Calendar,
  Camera,
  CheckCircle2,
  Circle,
  CreditCard,
  FileText,
  FolderOpen,
  Hammer,
  Info,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  User,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { DEFAULT_ACCESSORIES_OPTIONS } from '../data/seedData';
import {
  ClientRecord,
  DocType,
  EquipmentTypeItem,
  OrderStatus,
  PaymentMethod,
  PrintModalMode,
  QuickTemplate,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import { calculateOrderFinancials, formatCurrency } from '../utils/format';
import { PatternLock } from './PatternLock';
import {
  OrganizeEquipmentModal,
  QuickTemplateModal,
} from './PrintModals';
import { EquipmentIcon } from './WorkshopIcons';

interface OrderFormProps {
  order: ServiceOrder;
  onChangeOrder: (updated: ServiceOrder) => void;
  onSaveOrder: (orderToSave: ServiceOrder) => void;
  onNewOrder: () => void;
  onOpenPrintModal: (mode: PrintModalMode) => void;
  clients: ClientRecord[];
  templates: QuickTemplate[];
  onSaveTemplate: (tpl: QuickTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  equipmentTypes: EquipmentTypeItem[];
  onUpdateEquipmentTypes: (items: EquipmentTypeItem[]) => void;
  brandsByType: Record<string, string[]>;
  onAddBrand: (equipmentType: string, brand: string) => void;
  modelsByBrand: Record<string, string[]>;
  onAddModel: (brand: string, model: string) => void;
  settings: WorkshopSettings;
  isEditingExisting: boolean;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Recibido',
  'En reparación',
  'Esperando repuesto',
  'Listo para retirar',
  'Entregado',
  'Sin reparación',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Transferencia',
  'Tarjeta Débito',
  'Tarjeta Crédito',
  'Mercado Pago',
  'Cuenta Corriente',
];

const DOC_TYPES: DocType[] = ['DNI', 'CUIT', 'Pasaporte', 'CI', 'RUT'];

const STATUS_STAGE_META: {
  status: OrderStatus;
  desc: string;
  badgeClass: string;
  dotClass: string;
  activeBorder: string;
}[] = [
  {
    status: 'Recibido',
    desc: 'Equipo recibido en mostrador',
    badgeClass: 'bg-emerald-600 text-white',
    dotClass: 'bg-emerald-400',
    activeBorder: 'border-emerald-500/80 bg-emerald-950/25',
  },
  {
    status: 'En reparación',
    desc: 'En proceso de reparación',
    badgeClass: 'bg-sky-600 text-white',
    dotClass: 'bg-sky-400',
    activeBorder: 'border-sky-500/80 bg-sky-950/25',
  },
  {
    status: 'Entregado',
    desc: 'Equipo entregado al cliente',
    badgeClass: 'bg-amber-600 text-white',
    dotClass: 'bg-amber-400',
    activeBorder: 'border-amber-500/80 bg-amber-950/25',
  },
];

function getStatusColor(status: OrderStatus): string {
  switch (status) {
    case 'Recibido':
      return 'bg-emerald-500';
    case 'En reparación':
      return 'bg-sky-500';
    case 'Esperando repuesto':
      return 'bg-amber-400';
    case 'Listo para retirar':
      return 'bg-teal-400';
    case 'Entregado':
      return 'bg-orange-500';
    case 'Sin reparación':
      return 'bg-rose-500';
  }
}

export const OrderForm: React.FC<OrderFormProps> = ({
  order,
  onChangeOrder,
  onSaveOrder,
  onNewOrder,
  onOpenPrintModal,
  clients,
  templates,
  onSaveTemplate,
  onDeleteTemplate,
  equipmentTypes,
  onUpdateEquipmentTypes,
  brandsByType,
  onAddBrand,
  modelsByBrand,
  onAddModel,
  settings,
  isEditingExisting,
}) => {
  const [equipmentSearch, setEquipmentSearch] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const [templateModal, setTemplateModal] = useState<{
    open: boolean;
    editing: QuickTemplate | null;
  }>({ open: false, editing: null });
  const [organizeOpen, setOrganizeOpen] = useState(false);
  const [inlineAddPrompt, setInlineAddPrompt] = useState<{
    type: 'brand' | 'model' | null;
    value: string;
  }>({ type: null, value: '' });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sym = settings.currencySymbol || '$';

  const visibleEquipments = useMemo(() => {
    const q = equipmentSearch.trim().toLowerCase();
    return equipmentTypes.filter((eq) => {
      if (q) return eq.label.toLowerCase().includes(q);
      return eq.visible;
    });
  }, [equipmentTypes, equipmentSearch]);

  const availableBrands = useMemo(() => {
    const list = brandsByType[order.equipmentType] || [];
    if (order.brand && !list.includes(order.brand)) {
      return [order.brand, ...list];
    }
    return list;
  }, [brandsByType, order.equipmentType, order.brand]);

  const availableModels = useMemo(() => {
    const list = modelsByBrand[order.brand] || [];
    if (order.model && !list.includes(order.model)) {
      return [order.model, ...list];
    }
    return list;
  }, [modelsByBrand, order.brand, order.model]);

  const matchingClients = useMemo(() => {
    const q = order.clientName.trim().toLowerCase();
    if (!q) return clients.slice(0, 5);
    return clients
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.docNumber.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [clients, order.clientName]);

  const updateField = <K extends keyof ServiceOrder>(
    field: K,
    value: ServiceOrder[K]
  ) => {
    onChangeOrder({ ...order, [field]: value });
  };

  const handleFinancialChange = (
    patch: Partial<
      Pick<
        ServiceOrder,
        'budget' | 'paidDeposit' | 'surchargePercent' | 'surchargeAmount'
      >
    >,
    useManualSurcharge = false
  ) => {
    if (
      patch.paidDeposit !== undefined &&
      patch.budget === undefined &&
      patch.surchargePercent === undefined &&
      patch.surchargeAmount === undefined
    ) {
      const nextPaid = Math.max(0, Number(patch.paidDeposit) || 0);
      onChangeOrder({
        ...order,
        paidDeposit: nextPaid,
        balanceDue: Math.max(0, (Number(order.totalService) || 0) - nextPaid),
      });
      return;
    }

    const nextBudget = patch.budget ?? order.budget;
    const nextPaid = patch.paidDeposit ?? order.paidDeposit;
    const nextPct = Math.min(
      200,
      Math.max(0, patch.surchargePercent ?? order.surchargePercent)
    );

    const calc = calculateOrderFinancials(
      nextBudget,
      nextPaid,
      nextPct,
      useManualSurcharge ? patch.surchargeAmount : undefined
    );

    onChangeOrder({
      ...order,
      budget: nextBudget,
      paidDeposit: nextPaid,
      surchargePercent: useManualSurcharge ? 0 : nextPct,
      surchargeAmount: calc.surchargeAmount,
      totalService: calc.totalService,
      balanceDue: calc.balanceDue,
    });
  };

  const handleSelectClient = (client: ClientRecord) => {
    onChangeOrder({
      ...order,
      clientName: client.name,
      phone: client.phone,
      docType: client.docType,
      docNumber: client.docNumber,
      addressOrEmail: client.addressOrEmail,
    });
    setShowClientSuggestions(false);
  };

  const handleApplyTemplate = () => {
    const tpl = templates.find((t) => t.id === selectedTemplateId);
    if (!tpl) return;
    const calc = calculateOrderFinancials(
      tpl.estimatedPrice,
      order.paidDeposit,
      order.surchargePercent
    );
    onChangeOrder({
      ...order,
      equipmentType: tpl.equipmentType || order.equipmentType,
      reportedFault: tpl.reportedFault || order.reportedFault,
      repairWork: tpl.repairWork || order.repairWork,
      budget: tpl.estimatedPrice,
      surchargeAmount: calc.surchargeAmount,
      totalService: calc.totalService,
      balanceDue: calc.balanceDue,
    });
  };

  const readAndCompressPhoto = (file: File): Promise<string | null> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          resolve(null);
          return;
        }
        const rawUrl = reader.result;
        const img = new Image();
        img.onerror = () => resolve(rawUrl);
        img.onload = () => {
          const maxDim = 1024;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const loaded = await Promise.all(Array.from(files).map(readAndCompressPhoto));
    const validPhotos = loaded.filter((src): src is string => Boolean(src));
    if (validPhotos.length > 0) {
      onChangeOrder({
        ...order,
        photos: [...(order.photos || []), ...validPhotos],
      });
    }
    e.target.value = '';
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    const shouldSuggestSurcharge =
      method === 'Tarjeta Crédito' && order.surchargePercent === 0
        ? settings.defaultCardSurcharge
        : order.surchargePercent;

    const calc = calculateOrderFinancials(
      order.budget,
      order.paidDeposit,
      shouldSuggestSurcharge
    );
    onChangeOrder({
      ...order,
      paymentMethod: method,
      surchargePercent: shouldSuggestSurcharge,
      surchargeAmount: calc.surchargeAmount,
      totalService: calc.totalService,
      balanceDue: calc.balanceDue,
    });
  };

  return (
    <div className="space-y-3.5">
      {/* Sub-Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-sky-400">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
                ORDEN DE SERVICIO
              </h1>
              {isEditingExisting && (
                <span className="text-[11px] font-medium text-sky-400">
                  · Editando #{order.orderNumber}
                </span>
              )}
            </div>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNewOrder}
            className="h-8 px-3 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva
          </button>
          <button
            type="button"
            onClick={() => onSaveOrder(order)}
            className="h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            Guardar
          </button>
          <button
            type="button"
            onClick={() => onOpenPrintModal('pdf')}
            className="h-8 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir PDF
          </button>
          <button
            type="button"
            onClick={() => onOpenPrintModal('ticket80')}
            className="h-8 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            Ticket 80mm
          </button>
          <button
            type="button"
            onClick={() => onOpenPrintModal('ticket48x80')}
            className="h-8 px-3 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            Ticket 48x80
          </button>
          <button
            type="button"
            onClick={() => onOpenPrintModal('label40x30')}
            className="h-8 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5" />
            Etiqueta 40x30
          </button>
          <button
            type="button"
            onClick={() => onOpenPrintModal('whatsapp')}
            className="h-8 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp PDF
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-3.5 items-start">
        {/* LEFT MAIN PANEL */}
        <div className="space-y-3.5">
          {/* Card 1: Order, Client, Status & Equipment */}
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3.5">
            {/* Row 1: ORDEN, FECHA, CLIENTE, TELÉFONO, DNI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              {/* ORDEN */}
              <div className="lg:col-span-2">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>ORDEN</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                  <span title="Número correlativo de la orden de servicio">
                    <Info className="w-3 h-3 text-slate-500" />
                  </span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={order.orderNumber}
                  onChange={(e) =>
                    updateField('orderNumber', Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-bold font-mono-nums text-white"
                />
              </div>

              {/* FECHA */}
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  FECHA
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={order.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className="w-full h-9 pl-8 pr-2 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white"
                  />
                </div>
              </div>

              {/* CLIENTE (with autocomplete) */}
              <div className="lg:col-span-3 relative">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  CLIENTE
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={order.clientName}
                    onFocus={() => setShowClientSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowClientSuggestions(false), 160)}
                    onChange={(e) => {
                      updateField('clientName', e.target.value);
                      setShowClientSuggestions(true);
                    }}
                    placeholder="Nombre y apellido..."
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                {showClientSuggestions && matchingClients.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1 bg-[#0b1b30] border border-[#24446b] rounded-lg shadow-xl overflow-hidden">
                    <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 bg-[#071324] border-b border-[#19304f]">
                      Clientes guardados
                    </div>
                    {matchingClients.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onMouseDown={() => handleSelectClient(c)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#132b4a] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="font-medium text-white truncate">{c.name}</span>
                        <span className="text-slate-400 font-mono-nums shrink-0">
                          {c.docNumber || c.phone}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* TELÉFONO / WHATSAPP */}
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  TELÉFONO / WHATSAPP
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={order.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+54 9 11..."
                    className="w-full h-9 pl-8 pr-2.5 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {/* DNI + Document number */}
              <div className="lg:col-span-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <select
                    value={order.docType}
                    onChange={(e) => updateField('docType', e.target.value as DocType)}
                    className="h-5 px-1.5 rounded bg-[#060f1d] border border-[#1d3554] text-[11px] font-semibold text-slate-200 focus:outline-none"
                  >
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    DOCUMENTO
                  </span>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={order.docNumber}
                    onChange={(e) => updateField('docNumber', e.target.value)}
                    placeholder="Número de d..."
                    className="w-full h-9 pl-3 pr-7 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white placeholder:text-slate-500"
                  />
                  {order.docNumber && (
                    <button
                      type="button"
                      onClick={() => updateField('docNumber', '')}
                      className="absolute right-2 text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2: DIRECCIÓN / CORREO, ESTADO, FORMA DE PAGO */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>DIRECCIÓN / CORREO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={order.addressOrEmail}
                    onChange={(e) => updateField('addressOrEmail', e.target.value)}
                    placeholder="Domicilio o correo electrónico..."
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>ESTADO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative flex items-center">
                  <span
                    className={`w-2.5 h-2.5 rounded-sm absolute left-3 pointer-events-none ${getStatusColor(
                      order.status
                    )}`}
                  />
                  <select
                    value={order.status}
                    onChange={(e) => updateField('status', e.target.value as OrderStatus)}
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-semibold text-white cursor-pointer"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>FORMA DE PAGO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative flex items-center">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                  <select
                    value={order.paymentMethod}
                    onChange={(e) =>
                      handlePaymentMethodChange(e.target.value as PaymentMethod)
                    }
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-semibold text-white cursor-pointer"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 3: TIPO DE EQUIPO + MARCA/MODELO/IMEI/ACCESORIOS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
              {/* Left: TIPO DE EQUIPO */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
                    TIPO DE EQUIPO
                  </span>
                  <div className="relative flex-1 min-w-[120px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={equipmentSearch}
                      onChange={(e) => setEquipmentSearch(e.target.value)}
                      placeholder="Buscar equipo..."
                      className="w-full h-8 pl-8 pr-2.5 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrganizeOpen(true)}
                    className="h-8 px-3 rounded bg-[#0e2038] hover:bg-[#163052] border border-[#24446b] text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Organizar
                  </button>
                </div>

                {/* Equipment Icon Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {visibleEquipments.map((eq) => {
                    const active = order.equipmentType === eq.id;
                    return (
                      <button
                        key={eq.id}
                        type="button"
                        onClick={() => updateField('equipmentType', eq.id)}
                        className={`relative flex flex-col items-center justify-center py-2.5 px-1.5 rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0c2645] border-sky-400 text-white shadow-[0_0_0_1px_rgba(56,189,248,0.35)]'
                            : 'bg-[#071222] border-[#19304f] text-slate-300 hover:border-sky-500/50 hover:text-white'
                        }`}
                      >
                        {active && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 absolute top-1.5 right-1.5" />
                        )}
                        <EquipmentIcon icon={eq.icon} className="w-7 h-7 mb-1.5" />
                        <span className="text-[11px] font-medium truncate max-w-full">
                          {eq.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: MARCA, MODELO, IMEI / SERIE, ACCESORIOS */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
                {/* MARCA */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      MARCA
                    </span>
                    <button
                      type="button"
                      onClick={() => setInlineAddPrompt({ type: 'brand', value: '' })}
                      className="px-2 py-0.5 rounded bg-[#0d2744] hover:bg-[#153a63] border border-sky-500/40 text-[11px] font-semibold text-sky-300 cursor-pointer whitespace-nowrap"
                    >
                      + Marca
                    </button>
                  </div>
                  <input
                    list="brands-datalist"
                    value={order.brand}
                    onChange={(e) => updateField('brand', e.target.value)}
                    placeholder="Elegir o escribir marca..."
                    className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                  <datalist id="brands-datalist">
                    {availableBrands.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>

                {/* MODELO */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      MODELO
                    </span>
                    <button
                      type="button"
                      onClick={() => setInlineAddPrompt({ type: 'model', value: '' })}
                      className="px-2 py-0.5 rounded bg-[#0d2744] hover:bg-[#153a63] border border-sky-500/40 text-[11px] font-semibold text-sky-300 cursor-pointer whitespace-nowrap"
                    >
                      + Modelos
                    </button>
                  </div>
                  <input
                    list="models-datalist"
                    value={order.model}
                    onChange={(e) => updateField('model', e.target.value)}
                    placeholder="Elegir o escribir modelo exacto..."
                    className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                  <datalist id="models-datalist">
                    {availableModels.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>

                {/* IMEI / SERIE */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    IMEI / SERIE
                  </label>
                  <div className="relative">
                    <Barcode className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={order.imeiOrSerial}
                      onChange={(e) => updateField('imeiOrSerial', e.target.value)}
                      placeholder="N° de IMEI o Serie..."
                      className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                {/* ACCESORIOS */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    ACCESORIOS
                  </label>
                  <div className="relative flex items-center">
                    <input
                      list="accessories-datalist"
                      value={order.accessories}
                      onChange={(e) => updateField('accessories', e.target.value)}
                      placeholder="Sin accesorios"
                      className="w-full h-9 pl-3 pr-7 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                    />
                    <datalist id="accessories-datalist">
                      {DEFAULT_ACCESSORIES_OPTIONS.map((acc) => (
                        <option key={acc} value={acc} />
                      ))}
                    </datalist>
                    {order.accessories && order.accessories !== 'Sin accesorios' && (
                      <button
                        type="button"
                        onClick={() => updateField('accessories', 'Sin accesorios')}
                        className="absolute right-2 text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Technical Inspection & Repair Details */}
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* ESTADO FÍSICO AL RECIBIR */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    <span>ESTADO FÍSICO AL RECIBIR</span>
                    <Pencil className="w-3 h-3 text-slate-400" />
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      title="Adjuntar foto del equipo"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1 rounded hover:bg-[#142947] text-slate-300 hover:text-sky-400 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Cargar desde carpeta"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1 rounded hover:bg-[#142947] text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={order.physicalCondition}
                  onChange={(e) => updateField('physicalCondition', e.target.value)}
                  placeholder="Rayones, golpes, módulo roto, tornillos faltantes..."
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                />
              </div>

              {/* OBSERVACIONES / SEÑAS */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>OBSERVACIONES / SEÑAS</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <input
                  type="text"
                  value={order.observations}
                  onChange={(e) => updateField('observations', e.target.value)}
                  placeholder="Notas internas o aclaraciones del cliente..."
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Uploaded device condition photos preview */}
            {order.photos && order.photos.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {order.photos.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#25456d] group"
                  >
                    <img
                      src={src}
                      alt={`Equipo foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'photos',
                          order.photos.filter((_, i) => i !== idx)
                        )
                      }
                      className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/75 text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* FALLA DECLARADA */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>FALLA DECLARADA</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={order.reportedFault}
                    onChange={(e) => updateField('reportedFault', e.target.value)}
                    placeholder="Motivo de ingreso reportado por el cliente..."
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {/* REPARACIÓN / TRABAJO */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>REPARACIÓN / TRABAJO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative">
                  <Hammer className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={order.repairWork}
                    onChange={(e) => updateField('repairWork', e.target.value)}
                    placeholder="Diagnóstico y tarea técnica realizada..."
                    className="w-full h-9 pl-8 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: COBROS Y RESUMEN FINANCIERO */}
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-sky-400" />
                <h2 className="text-xs font-bold tracking-wider uppercase text-slate-100">
                  COBROS Y RESUMEN FINANCIERO
                </h2>
              </div>
              {order.balanceDue > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialChange({ paidDeposit: order.totalService })
                  }
                  className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  Marcar 100% cobrado
                </button>
              )}
            </div>

            {/* Financial Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  FECHA ENTRADA
                </label>
                <input
                  type="date"
                  value={order.entryDate}
                  onChange={(e) => updateField('entryDate', e.target.value)}
                  className="w-full h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  FECHA ENTREGA
                </label>
                <div className="relative flex items-center">
                  <input
                    type="date"
                    value={order.deliveryDate}
                    onChange={(e) => updateField('deliveryDate', e.target.value)}
                    className="w-full h-9 px-2.5 pr-7 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs font-mono-nums text-white"
                  />
                  {order.deliveryDate && (
                    <button
                      type="button"
                      onClick={() => updateField('deliveryDate', '')}
                      className="absolute right-2 text-sky-400 hover:text-sky-300 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>PRESUPUESTO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-mono-nums text-slate-400">
                    {sym}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={order.budget || ''}
                    placeholder="0"
                    onChange={(e) =>
                      handleFinancialChange({ budget: Number(e.target.value) || 0 })
                    }
                    className="w-full h-9 pl-7 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-semibold font-mono-nums text-white"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>COBRADO / SEÑA</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-mono-nums text-slate-400">
                    {sym}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={order.paidDeposit || ''}
                    placeholder="0"
                    onChange={(e) =>
                      handleFinancialChange({
                        paidDeposit: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full h-9 pl-7 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-semibold font-mono-nums text-white"
                  />
                </div>
              </div>
            </div>

            {/* Financial Row 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  RECARGO %
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-mono-nums text-slate-400">
                    %
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={order.surchargePercent}
                    onChange={(e) =>
                      handleFinancialChange({
                        surchargePercent: Math.min(
                          200,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="w-full h-10 pl-7 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-bold font-mono-nums text-white"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  <span>RECARGO</span>
                  <Pencil className="w-3 h-3 text-slate-400" />
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs font-mono-nums text-slate-400">
                    {sym}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={order.surchargeAmount}
                    onChange={(e) =>
                      handleFinancialChange(
                        { surchargeAmount: Number(e.target.value) || 0 },
                        true
                      )
                    }
                    className="w-full h-10 pl-7 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-bold font-mono-nums text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  TOTAL DEL SERVICIO
                </label>
                <div className="h-10 px-3 rounded bg-[#060f1d] border border-[#1d3554] flex items-center text-base font-extrabold font-mono-nums text-amber-400">
                  {formatCurrency(order.totalService, sym)}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  SALDO A COBRAR
                </label>
                <div className="h-10 px-3 rounded bg-emerald-950/60 border border-emerald-600/60 flex items-center text-lg font-extrabold font-mono-nums text-emerald-400">
                  {formatCurrency(order.balanceDue, sym)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR PANEL */}
        <div className="space-y-3.5">
          {/* Card 1: SERVICIO RÁPIDO */}
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-100 whitespace-nowrap">
                  SERVICIO RÁPIDO
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Crear plantilla rápida"
                  onClick={() => setTemplateModal({ open: true, editing: null })}
                  className="h-7 px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  +
                </button>
                <button
                  type="button"
                  disabled={!selectedTemplateId}
                  onClick={() => {
                    const tpl = templates.find((t) => t.id === selectedTemplateId);
                    if (tpl) setTemplateModal({ open: true, editing: tpl });
                  }}
                  className="h-7 px-2.5 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  disabled={!selectedTemplateId}
                  onClick={() => {
                    if (selectedTemplateId) {
                      onDeleteTemplate(selectedTemplateId);
                      setSelectedTemplateId('');
                    }
                  }}
                  className="h-7 px-2.5 rounded bg-rose-900/80 hover:bg-rose-700 disabled:opacity-45 text-rose-100 text-xs font-semibold cursor-pointer"
                >
                  Borrar
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="flex-1 min-w-0 h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
              >
                <option value="">Seleccione una plantilla de reparación...</option>
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({formatCurrency(tpl.estimatedPrice, sym)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedTemplateId}
                onClick={handleApplyTemplate}
                className="h-9 px-3.5 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Aplicar
              </button>
            </div>

            <p className="text-[11px] text-slate-400 leading-snug">
              Elegí una plantilla técnica y tocá Aplicar para completar la orden.
            </p>
          </div>

          {/* Card 2: ESTADO DE LA ORDEN */}
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-100">
                  ESTADO DE LA ORDEN
                </span>
              </div>
              <span
                title="Sincronizado con el selector Estado"
                className="text-slate-400"
              >
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="space-y-2">
              {STATUS_STAGE_META.map((stage) => {
                const isSelected = order.status === stage.status;
                return (
                  <button
                    key={stage.status}
                    type="button"
                    onClick={() => updateField('status', stage.status)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? stage.activeBorder
                        : 'bg-[#060f1d] border-[#182e4c] hover:border-[#294c7a]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${stage.dotClass}`}
                      />
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold whitespace-nowrap shrink-0 ${stage.badgeClass}`}
                      >
                        {stage.status}
                      </span>
                      <span className="text-[11px] text-slate-300 truncate">
                        {stage.desc}
                      </span>
                    </div>
                    {isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                );
              })}

              {!STATUS_STAGE_META.some((s) => s.status === order.status) && (
                <div className="px-3 py-1.5 rounded bg-sky-950/40 border border-sky-500/40 text-xs text-sky-200 flex items-center justify-between">
                  <span>Estado actual: <strong>{order.status}</strong></span>
                  <Wrench className="w-3.5 h-3.5 text-sky-400" />
                </div>
              )}
            </div>
          </div>

          {/* Card 3: PATRÓN / PIN */}
          <PatternLock
            mode={order.lockMode}
            patternSequence={order.patternSequence}
            lockText={order.lockText}
            onChangeMode={(mode) => updateField('lockMode', mode)}
            onChangePattern={(seq, formatted, switchToPatternMode) =>
              onChangeOrder({
                ...order,
                lockMode: switchToPatternMode ? 'pattern' : order.lockMode,
                patternSequence: seq,
                lockText: formatted,
              })
            }
            onChangeLockText={(text) => updateField('lockText', text)}
          />
        </div>
      </div>

      {/* Inline Add Brand / Model Modal */}
      {inlineAddPrompt.type && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = inlineAddPrompt.value.trim();
              if (!val) return;
              if (inlineAddPrompt.type === 'brand') {
                onAddBrand(order.equipmentType, val);
                updateField('brand', val);
              } else {
                const targetBrand = order.brand.trim() || 'Genérico';
                onAddModel(targetBrand, val);
                onChangeOrder({
                  ...order,
                  brand: targetBrand,
                  model: val,
                });
              }
              setInlineAddPrompt({ type: null, value: '' });
            }}
            className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-sm w-full p-5 space-y-3 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-white">
              {inlineAddPrompt.type === 'brand'
                ? `Agregar marca para ${order.equipmentType}`
                : `Agregar modelo para ${order.brand || 'equipo'}`}
            </h3>
            <input
              autoFocus
              value={inlineAddPrompt.value}
              onChange={(e) =>
                setInlineAddPrompt({ ...inlineAddPrompt, value: e.target.value })
              }
              placeholder={
                inlineAddPrompt.type === 'brand'
                  ? 'Ej: Google Pixel, Oppo...'
                  : 'Ej: Galaxy S24 FE...'
              }
              className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInlineAddPrompt({ type: null, value: '' })}
                className="px-3.5 py-1.5 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
              >
                Agregar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Template Modal */}
      {templateModal.open && (
        <QuickTemplateModal
          initial={templateModal.editing}
          equipmentTypes={equipmentTypes}
          onSave={(tpl) => {
            onSaveTemplate(tpl);
            setSelectedTemplateId(tpl.id);
            setTemplateModal({ open: false, editing: null });
          }}
          onClose={() => setTemplateModal({ open: false, editing: null })}
        />
      )}

      {/* Organize Equipment Modal */}
      {organizeOpen && (
        <OrganizeEquipmentModal
          equipmentTypes={equipmentTypes}
          onSave={(items) => {
            onUpdateEquipmentTypes(items);
            setOrganizeOpen(false);
          }}
          onClose={() => setOrganizeOpen(false)}
        />
      )}
    </div>
  );
};
