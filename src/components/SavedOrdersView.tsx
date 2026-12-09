import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Edit3,
  MessageCircle,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import {
  OrderStatus,
  PrintModalMode,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import { formatCurrency, formatDateDisplay } from '../utils/format';

interface SavedOrdersViewProps {
  orders: ServiceOrder[];
  settings: WorkshopSettings;
  onLoadOrder: (order: ServiceOrder) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onOpenPrintModal: (order: ServiceOrder, mode: PrintModalMode) => void;
  onCreateNewOrder: () => void;
}

const ALL_STATUSES: ('Todos' | OrderStatus)[] = [
  'Todos',
  'Recibido',
  'En reparación',
  'Esperando repuesto',
  'Listo para retirar',
  'Entregado',
  'Sin reparación',
];

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Recibido':
      return 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50';
    case 'En reparación':
      return 'bg-sky-950/70 text-sky-300 border-sky-600/50';
    case 'Esperando repuesto':
      return 'bg-amber-950/70 text-amber-300 border-amber-600/50';
    case 'Listo para retirar':
      return 'bg-teal-950/70 text-teal-300 border-teal-600/50';
    case 'Entregado':
      return 'bg-orange-950/70 text-orange-300 border-orange-600/50';
    case 'Sin reparación':
      return 'bg-rose-950/70 text-rose-300 border-rose-600/50';
  }
}

export const SavedOrdersView: React.FC<SavedOrdersViewProps> = ({
  orders,
  settings,
  onLoadOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onOpenPrintModal,
  onCreateNewOrder,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | OrderStatus>('Todos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sym = settings.currencySymbol || '$';

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.orderNumber - a.orderNumber)
      .filter((ord) => {
        if (statusFilter !== 'Todos' && ord.status !== statusFilter) return false;
        if (!q) return true;
        return (
          String(ord.orderNumber).includes(q) ||
          ord.clientName.toLowerCase().includes(q) ||
          ord.phone.toLowerCase().includes(q) ||
          ord.docNumber.toLowerCase().includes(q) ||
          ord.brand.toLowerCase().includes(q) ||
          ord.model.toLowerCase().includes(q) ||
          ord.imeiOrSerial.toLowerCase().includes(q) ||
          ord.reportedFault.toLowerCase().includes(q)
        );
      });
  }, [orders, query, statusFilter]);

  const metrics = useMemo(() => {
    const total = orders.length;
    const active = orders.filter(
      (o) => o.status !== 'Entregado' && o.status !== 'Sin reparación'
    ).length;
    const pendingBalance = orders.reduce((acc, o) => acc + (o.balanceDue || 0), 0);
    const totalBilled = orders.reduce((acc, o) => acc + (o.totalService || 0), 0);
    return { total, active, pendingBalance, totalBilled };
  }, [orders]);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-sky-400">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
              ÓRDENES GUARDADAS
            </h1>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        <button
          type="button"
          onClick={onCreateNewOrder}
          className="h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Nueva orden
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Órdenes
          </div>
          <div className="text-xl font-bold font-mono-nums text-white mt-1">
            {metrics.total}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            En Taller / Activas
          </div>
          <div className="text-xl font-bold font-mono-nums text-sky-400 mt-1">
            {metrics.active}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Facturación Total
          </div>
          <div className="text-xl font-bold font-mono-nums text-amber-400 mt-1">
            {formatCurrency(metrics.totalBilled, sym)}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Saldo Pendiente
          </div>
          <div className="text-xl font-bold font-mono-nums text-emerald-400 mt-1">
            {formatCurrency(metrics.pendingBalance, sym)}
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por N° de orden, cliente, DNI, IMEI, marca o modelo..."
            className="w-full h-9 pl-9 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-sky-600 text-white'
                  : 'bg-[#060f1d] text-slate-300 border border-[#1d3554] hover:border-sky-500/50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-[#091526] border border-[#1a3150] rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-200">
              No se encontraron órdenes con esos criterios
            </p>
            <p className="text-xs text-slate-400">
              Probá limpiando los filtros o creá una nueva orden de servicio.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#06101e] border-b border-[#1a3150] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3.5">Orden</th>
                  <th className="py-3 px-3">Ingreso</th>
                  <th className="py-3 px-3">Cliente</th>
                  <th className="py-3 px-3">Equipo / Modelo</th>
                  <th className="py-3 px-3">Falla declarada</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3 text-right">Saldo</th>
                  <th className="py-3 px-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132640]">
                {filteredOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    className="hover:bg-[#0d1f37] transition-colors"
                  >
                    <td className="py-2.5 px-3.5 font-mono-nums font-bold text-sky-400">
                      #{ord.orderNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono-nums text-slate-300 whitespace-nowrap">
                      {formatDateDisplay(ord.entryDate || ord.date)}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-white">
                        {ord.clientName || 'Sin nombre'}
                      </div>
                      <div className="text-[11px] font-mono-nums text-slate-400">
                        {ord.phone || ord.docNumber || '—'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-100">
                        {ord.equipmentType} · {[ord.brand, ord.model].filter(Boolean).join(' ')}
                      </div>
                      {ord.imeiOrSerial && (
                        <div className="text-[11px] font-mono-nums text-slate-400">
                          S/N: {ord.imeiOrSerial}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 max-w-[220px]">
                      <div className="truncate text-slate-300" title={ord.reportedFault}>
                        {ord.reportedFault || '—'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)
                        }
                        className={`h-7 px-2 rounded border text-[11px] font-semibold cursor-pointer focus:outline-none ${statusStyle(
                          ord.status
                        )}`}
                      >
                        {ALL_STATUSES.filter((s) => s !== 'Todos').map((st) => (
                          <option
                            key={st}
                            value={st}
                            className="bg-[#091526] text-white"
                          >
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-nums font-semibold text-amber-300 whitespace-nowrap">
                      {formatCurrency(ord.totalService, sym)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-emerald-400 whitespace-nowrap">
                      {formatCurrency(ord.balanceDue, sym)}
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Abrir en editor"
                          onClick={() => onLoadOrder(ord)}
                          className="p-1.5 rounded bg-[#102642] hover:bg-sky-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Ticket 80mm"
                          onClick={() => onOpenPrintModal(ord, 'ticket80')}
                          className="p-1.5 rounded bg-[#102642] hover:bg-blue-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Ticket 48x80mm"
                          onClick={() => onOpenPrintModal(ord, 'ticket48x80')}
                          className="p-1.5 rounded bg-[#102642] hover:bg-indigo-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Imprimir PDF"
                          onClick={() => onOpenPrintModal(ord, 'pdf')}
                          className="p-1.5 rounded bg-[#102642] hover:bg-blue-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="WhatsApp"
                          onClick={() => onOpenPrintModal(ord, 'whatsapp')}
                          className="p-1.5 rounded bg-[#102642] hover:bg-emerald-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === ord.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteOrder(ord.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Eliminar orden"
                            onClick={() => setConfirmDeleteId(ord.id)}
                            className="p-1.5 rounded bg-[#102642] hover:bg-rose-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
