import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Tag,
  X,
} from 'lucide-react';
import {
  EquipmentTypeItem,
  PrintModalMode,
  QuickTemplate,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import {
  buildWhatsAppMessage,
  formatCurrency,
  formatDateDisplay,
  sanitizePhoneForWhatsApp,
} from '../utils/format';

interface PrintModalProps {
  mode: PrintModalMode;
  order: ServiceOrder;
  settings: WorkshopSettings;
  onClose: () => void;
}

export const PrintDocumentModal: React.FC<PrintModalProps> = ({
  mode,
  order,
  settings,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [waText, setWaText] = useState(() => buildWhatsAppMessage(order, settings));

  useEffect(() => {
    setWaText(buildWhatsAppMessage(order, settings));
    setCopied(false);
  }, [order, settings, mode]);

  if (!mode) return null;

  const sym = settings.currencySymbol || '$';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const cleanPhone = sanitizePhoneForWhatsApp(order.phone || '');
  const encodedWa = encodeURIComponent(waText);
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedWa}`
    : `https://wa.me/?text=${encodedWa}`;

  return (
    <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="print-modal-card bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Modal Top Bar (no-print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-[#1a3150] bg-[#081322]">
          <div className="flex items-center gap-2.5">
            {mode === 'pdf' && <Printer className="w-4 h-4 text-sky-400" />}
            {mode === 'ticket80' && <QrCode className="w-4 h-4 text-sky-400" />}
            {mode === 'ticket48x80' && <Receipt className="w-4 h-4 text-indigo-400" />}
            {mode === 'label40x30' && <Tag className="w-4 h-4 text-teal-400" />}
            {mode === 'whatsapp' && <MessageCircle className="w-4 h-4 text-emerald-400" />}
            <h3 className="text-sm font-bold text-slate-100">
              {mode === 'pdf' && `Comprobante Orden de Servicio #${order.orderNumber}`}
              {mode === 'ticket80' && `Ticket Térmico 80mm — Orden #${order.orderNumber}`}
              {mode === 'ticket48x80' && `Ticket Térmico 48mm × 80mm — Orden #${order.orderNumber}`}
              {mode === 'label40x30' && `Etiqueta Adhesiva 40x30mm — Orden #${order.orderNumber}`}
              {mode === 'whatsapp' && `Enviar Orden #${order.orderNumber} por WhatsApp`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="print-modal-body p-5 max-h-[78vh] overflow-y-auto bg-[#07111e]">
          {mode === 'pdf' && (
            <div className="print-only-area bg-white text-slate-900 rounded-lg p-7 max-w-2xl mx-auto shadow-md border border-slate-200 text-xs">
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                    {settings.workshopName}
                  </h2>
                  <p className="text-slate-600 font-medium">{settings.workshopSubtitle}</p>
                  <p className="text-slate-500 mt-1">
                    {settings.address} · Tel: {settings.phone}
                  </p>
                  <p className="text-slate-500">
                    {settings.email} · {settings.taxId}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Orden de Servicio
                  </div>
                  <div className="text-2xl font-extrabold font-mono-nums text-slate-900">
                    N° {String(order.orderNumber).padStart(5, '0')}
                  </div>
                  <div className="text-slate-600 mt-1 font-mono-nums">
                    Fecha: {formatDateDisplay(order.entryDate || order.date)}
                  </div>
                  <div className="mt-1 inline-block px-2 py-0.5 border border-slate-300 rounded font-semibold">
                    Estado: {order.status}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="border border-slate-200 rounded p-3">
                  <div className="font-bold text-slate-700 uppercase text-[10px] mb-1.5">
                    Datos del Cliente
                  </div>
                  <p>
                    <span className="font-semibold">Nombre:</span>{' '}
                    {order.clientName || 'Consumidor Final'}
                  </p>
                  <p>
                    <span className="font-semibold">{order.docType}:</span>{' '}
                    {order.docNumber || '—'}
                  </p>
                  <p>
                    <span className="font-semibold">Teléfono:</span> {order.phone || '—'}
                  </p>
                  <p>
                    <span className="font-semibold">Domicilio / Email:</span>{' '}
                    {order.addressOrEmail || '—'}
                  </p>
                </div>

                <div className="border border-slate-200 rounded p-3">
                  <div className="font-bold text-slate-700 uppercase text-[10px] mb-1.5">
                    Datos del Equipo
                  </div>
                  <p>
                    <span className="font-semibold">Tipo:</span> {order.equipmentType}
                  </p>
                  <p>
                    <span className="font-semibold">Marca / Modelo:</span>{' '}
                    {[order.brand, order.model].filter(Boolean).join(' ') || '—'}
                  </p>
                  <p className="font-mono-nums">
                    <span className="font-semibold">IMEI / Serie:</span>{' '}
                    {order.imeiOrSerial || '—'}
                  </p>
                  <p>
                    <span className="font-semibold">Accesorios:</span>{' '}
                    {order.accessories || 'Sin accesorios'}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded p-3 mb-4 space-y-2">
                <div>
                  <span className="font-bold text-slate-700">Estado físico al recibir: </span>
                  <span>{order.physicalCondition || 'Sin observaciones'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Falla declarada: </span>
                  <span>{order.reportedFault || '—'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Reparación / Trabajo técnico: </span>
                  <span>{order.repairWork || 'A diagnosticar'}</span>
                </div>
                {order.observations && (
                  <div>
                    <span className="font-bold text-slate-700">Observaciones: </span>
                    <span>{order.observations}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 border border-slate-300 bg-slate-50 rounded p-3 mb-4 font-mono-nums">
                <div>
                  <div className="text-[10px] text-slate-500">Presupuesto</div>
                  <div className="font-bold text-sm">{formatCurrency(order.budget, sym)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">
                    Recargo ({order.surchargePercent}%)
                  </div>
                  <div className="font-bold text-sm">
                    {formatCurrency(order.surchargeAmount, sym)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Cobrado / Seña</div>
                  <div className="font-bold text-sm">{formatCurrency(order.paidDeposit, sym)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Saldo a Cobrar</div>
                  <div className="font-extrabold text-base text-slate-900">
                    {formatCurrency(order.balanceDue, sym)}
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 leading-relaxed mb-8">
                {settings.ticketFooter}
              </p>

              <div className="grid grid-cols-2 gap-12 pt-4">
                <div className="border-t border-slate-400 pt-1 text-center text-[10px] text-slate-600">
                  Firma del Técnico / Taller
                </div>
                <div className="border-t border-slate-400 pt-1 text-center text-[10px] text-slate-600">
                  Firma y Aclaración del Cliente
                </div>
              </div>
            </div>
          )}

          {mode === 'ticket80' && (
            <div className="print-only-area bg-white text-slate-950 w-[302px] mx-auto p-4 rounded shadow font-mono text-[11px] leading-snug border border-slate-300">
              <div className="text-center border-b border-dashed border-slate-400 pb-2.5 mb-2.5">
                <div className="text-base font-extrabold">{settings.workshopName}</div>
                <div className="text-[10px]">{settings.workshopSubtitle}</div>
                <div className="text-[10px]">{settings.address}</div>
                <div className="text-[10px]">Tel: {settings.phone}</div>
              </div>

              <div className="border-b border-dashed border-slate-400 pb-2 mb-2">
                <div className="flex justify-between font-bold text-xs">
                  <span>ORDEN DE SERVICIO</span>
                  <span>#{order.orderNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ingreso:</span>
                  <span>{formatDateDisplay(order.entryDate || order.date)}</span>
                </div>
                {order.deliveryDate && (
                  <div className="flex justify-between">
                    <span>Entrega est.:</span>
                    <span>{formatDateDisplay(order.deliveryDate)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estado:</span>
                  <span className="font-bold">{order.status}</span>
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 pb-2 mb-2 space-y-0.5">
                <div>
                  <strong>Cliente:</strong> {order.clientName || 'Consumidor Final'}
                </div>
                {order.phone && (
                  <div>
                    <strong>Tel:</strong> {order.phone}
                  </div>
                )}
                <div>
                  <strong>Equipo:</strong> {order.equipmentType}{' '}
                  {[order.brand, order.model].filter(Boolean).join(' ')}
                </div>
                {order.imeiOrSerial && (
                  <div>
                    <strong>S/N:</strong> {order.imeiOrSerial}
                  </div>
                )}
                <div>
                  <strong>Falla:</strong> {order.reportedFault || '—'}
                </div>
                <div>
                  <strong>Trabajo:</strong> {order.repairWork || 'A presupuestar'}
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 pb-2 mb-2 space-y-0.5">
                <div className="flex justify-between">
                  <span>Total servicio:</span>
                  <span>{formatCurrency(order.totalService, sym)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cobrado / Seña:</span>
                  <span>{formatCurrency(order.paidDeposit, sym)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-xs pt-1">
                  <span>SALDO A COBRAR:</span>
                  <span>{formatCurrency(order.balanceDue, sym)}</span>
                </div>
                <div className="text-[10px] text-slate-600">
                  Forma de pago: {order.paymentMethod}
                </div>
              </div>

              <div className="text-center text-[9px] text-slate-700 pt-1">
                <p>{settings.ticketFooter}</p>
                <p className="mt-2 font-bold">*** GRACIAS POR SU CONFIANZA ***</p>
              </div>
            </div>
          )}

          {mode === 'ticket48x80' && (
            <div className="print-only-area bg-white text-slate-950 w-[48mm] h-[80mm] box-border overflow-hidden mx-auto p-[2mm] rounded shadow font-mono text-[7.5px] leading-[1.18] border border-slate-300 flex flex-col justify-between">
              <div>
                <div className="text-center border-b border-dashed border-slate-400 pb-1 mb-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-tight truncate">
                    {settings.workshopName}
                  </div>
                  <div className="text-[6.8px] text-slate-700 truncate">
                    Tel: {settings.phone}
                  </div>
                </div>

                <div className="border-b border-dashed border-slate-400 pb-1 mb-1">
                  <div className="flex justify-between items-center font-extrabold text-[8.5px]">
                    <span>ORDEN #{order.orderNumber}</span>
                    <span className="text-[7px] font-bold truncate max-w-[22mm]">{order.status}</span>
                  </div>
                  <div className="flex justify-between text-[7px]">
                    <span>Ing: {formatDateDisplay(order.entryDate || order.date)}</span>
                    {order.deliveryDate && (
                      <span>Ent: {formatDateDisplay(order.deliveryDate)}</span>
                    )}
                  </div>
                </div>

                <div className="border-b border-dashed border-slate-400 pb-1 mb-1 space-y-0.5">
                  <div className="truncate">
                    <strong>Cli:</strong> {order.clientName || 'Consumidor Final'}
                  </div>
                  {order.phone && (
                    <div className="truncate">
                      <strong>Tel:</strong> {order.phone}
                    </div>
                  )}
                  <div className="truncate">
                    <strong>Eq:</strong> {order.equipmentType}{' '}
                    {[order.brand, order.model].filter(Boolean).join(' ')}
                  </div>
                  {order.imeiOrSerial && (
                    <div className="truncate">
                      <strong>S/N:</strong> {order.imeiOrSerial}
                    </div>
                  )}
                  <div className="line-clamp-2">
                    <strong>Falla:</strong> {order.reportedFault || '—'}
                  </div>
                  {order.repairWork && (
                    <div className="line-clamp-2">
                      <strong>Trab:</strong> {order.repairWork}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="border-b border-dashed border-slate-400 pb-1 mb-1 space-y-0.5">
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <span>{formatCurrency(order.totalService, sym)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Seña:</span>
                    <span>{formatCurrency(order.paidDeposit, sym)}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-[8.5px] pt-0.5">
                    <span>SALDO:</span>
                    <span>{formatCurrency(order.balanceDue, sym)}</span>
                  </div>
                  <div className="text-[6.8px] text-slate-600 truncate">
                    Pago: {order.paymentMethod}
                  </div>
                </div>

                <div className="text-center text-[6.5px] leading-[1.15] text-slate-700">
                  <p className="line-clamp-2">{settings.ticketFooter}</p>
                </div>
              </div>
            </div>
          )}

          {mode === 'label40x30' && (
            <div className="print-only-area bg-white text-slate-950 w-[240px] h-[180px] mx-auto p-3 rounded border-2 border-slate-900 font-mono flex flex-col justify-between shadow">
              <div className="flex items-center justify-between border-b border-slate-900 pb-1">
                <span className="text-sm font-extrabold">ORDEN #{order.orderNumber}</span>
                <span className="text-[10px] font-bold">
                  {formatDateDisplay(order.entryDate || order.date)}
                </span>
              </div>
              <div className="text-[11px] leading-tight space-y-0.5 my-1">
                <div className="font-bold truncate">
                  {order.clientName || 'Sin nombre'}
                </div>
                <div className="truncate text-[10px]">{order.phone || 'Sin teléfono'}</div>
                <div className="font-semibold truncate">
                  {order.equipmentType} · {[order.brand, order.model].filter(Boolean).join(' ')}
                </div>
                <div className="truncate text-[10px]">
                  Clave: <strong>{order.lockText || 'Sin clave'}</strong>
                </div>
                <div className="truncate text-[10px]">
                  Falla: {order.reportedFault || '—'}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-900 pt-1 text-[10px] font-bold">
                <span>{settings.workshopName}</span>
                <span>Saldo: {formatCurrency(order.balanceDue, sym)}</span>
              </div>
            </div>
          )}

          {mode === 'whatsapp' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  Destinatario:{' '}
                  <strong className="text-white">
                    {order.clientName || 'Cliente'} ({order.phone || 'Sin número'})
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setWaText(buildWhatsAppMessage(order, settings))}
                  className="text-sky-400 hover:text-sky-300 underline cursor-pointer"
                >
                  Restablecer texto
                </button>
              </div>
              <textarea
                rows={12}
                value={waText}
                onChange={(e) => setWaText(e.target.value)}
                className="w-full rounded-lg bg-[#050d18] border border-[#1d3554] p-3 text-sm text-slate-100 font-mono focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Footer Actions (no-print) */}
        <div className="no-print flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#1a3150] bg-[#081322]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-[#0e2038] hover:bg-[#163052] border border-[#1d3554] cursor-pointer"
          >
            Cerrar
          </button>

          {mode === 'whatsapp' ? (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-100 bg-[#122b49] hover:bg-[#193a61] border border-[#244875] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado' : 'Copiar mensaje'}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir WhatsApp
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir ahora
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* Quick Template Modal */
export const QuickTemplateModal: React.FC<{
  initial?: QuickTemplate | null;
  equipmentTypes: EquipmentTypeItem[];
  onSave: (tpl: QuickTemplate) => void;
  onClose: () => void;
}> = ({ initial, equipmentTypes, onSave, onClose }) => {
  const [name, setName] = useState(initial?.name || '');
  const [equipmentType, setEquipmentType] = useState(
    initial?.equipmentType || equipmentTypes[0]?.id || 'Celular'
  );
  const [reportedFault, setReportedFault] = useState(initial?.reportedFault || '');
  const [repairWork, setRepairWork] = useState(initial?.repairWork || '');
  const [estimatedPrice, setEstimatedPrice] = useState(
    String(initial?.estimatedPrice ?? 0)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initial?.id || `tpl-${Date.now()}`,
      name: name.trim(),
      equipmentType,
      reportedFault: reportedFault.trim(),
      repairWork: repairWork.trim(),
      estimatedPrice: Math.max(0, Number(estimatedPrice) || 0),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-3.5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1a3150] pb-3">
          <h3 className="text-sm font-bold text-white">
            {initial ? 'Editar plantilla técnica' : 'Nueva plantilla de servicio rápido'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">Nombre de la plantilla *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Cambio de módulo Samsung A54"
            className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Tipo de equipo</label>
            <select
              value={equipmentType}
              onChange={(e) => setEquipmentType(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
            >
              {equipmentTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Presupuesto base ($)</label>
            <input
              type="number"
              min={0}
              value={estimatedPrice}
              onChange={(e) => setEstimatedPrice(e.target.value)}
              className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">Falla declarada habitual</label>
          <input
            value={reportedFault}
            onChange={(e) => setReportedFault(e.target.value)}
            placeholder="Ej: Pantalla rota / sin imagen"
            className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">Reparación / Trabajo técnico</label>
          <textarea
            rows={2}
            value={repairWork}
            onChange={(e) => setRepairWork(e.target.value)}
            placeholder="Ej: Cambio de módulo completo y sellado"
            className="w-full p-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
          >
            Guardar plantilla
          </button>
        </div>
      </form>
    </div>
  );
};

/* Organize Equipment Types Modal */
export const OrganizeEquipmentModal: React.FC<{
  equipmentTypes: EquipmentTypeItem[];
  onSave: (items: EquipmentTypeItem[]) => void;
  onClose: () => void;
}> = ({ equipmentTypes, onSave, onClose }) => {
  const [items, setItems] = useState<EquipmentTypeItem[]>(equipmentTypes);
  const [newLabel, setNewLabel] = useState('');
  const [newIcon, setNewIcon] = useState<EquipmentTypeItem['icon']>('cpu');

  const toggleVisible = (id: string) => {
    setItems((prev) => {
      const visibleCount = prev.filter((it) => it.visible).length;
      return prev.map((it) => {
        if (it.id !== id) return it;
        if (it.visible && visibleCount <= 1) return it;
        return { ...it, visible: !it.visible };
      });
    });
  };

  const handleAdd = () => {
    const clean = newLabel.trim();
    if (!clean) return;
    const existing = items.find(
      (i) => i.label.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      setItems((prev) =>
        prev.map((it) => (it.id === existing.id ? { ...it, visible: true } : it))
      );
      setNewLabel('');
      return;
    }
    setItems((prev) => [
      ...prev,
      { id: clean, label: clean, icon: newIcon, visible: true },
    ]);
    setNewLabel('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1a3150] pb-3">
          <h3 className="text-sm font-bold text-white">Organizar tipos de equipo</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {items.map((item) => (
            <label
              key={item.id}
              className="flex items-center justify-between px-3 py-2 rounded bg-[#071222] border border-[#172b47] cursor-pointer hover:border-sky-500/40"
            >
              <span className="text-sm text-slate-200">{item.label}</span>
              <input
                type="checkbox"
                checked={item.visible}
                onChange={() => toggleVisible(item.id)}
                className="w-4 h-4 accent-sky-500"
              />
            </label>
          ))}
        </div>

        <div className="border-t border-[#1a3150] pt-3 space-y-2">
          <div className="text-xs font-semibold text-slate-300">Agregar nuevo tipo</div>
          <div className="flex gap-2">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Ej: Parlante, Drone..."
              className="flex-1 h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
            />
            <select
              value={newIcon}
              onChange={(e) => setNewIcon(e.target.value as EquipmentTypeItem['icon'])}
              className="h-9 px-2 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
            >
              <option value="cpu">Genérico</option>
              <option value="laptop">Notebook</option>
              <option value="tablet">Tablet</option>
              <option value="watch">Reloj</option>
              <option value="smartphone">Celular</option>
              <option value="tv">TV</option>
            </select>
            <button
              type="button"
              onClick={handleAdd}
              className="px-3 h-9 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Sumar
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSave(items)}
            className="px-4 py-2 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
          >
            Aplicar cambios
          </button>
        </div>
      </div>
    </div>
  );
};
