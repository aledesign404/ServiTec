import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  Download,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccountingEntry,
  PaymentMethod,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import { formatCurrency, formatDateDisplay, getTodayISO } from '../utils/format';

interface AccountingViewProps {
  entries: AccountingEntry[];
  orders: ServiceOrder[];
  settings: WorkshopSettings;
  onAddEntry: (entry: AccountingEntry) => void;
  onDeleteEntry: (id: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Transferencia',
  'Tarjeta Débito',
  'Tarjeta Crédito',
  'Mercado Pago',
  'Cuenta Corriente',
];

export const AccountingView: React.FC<AccountingViewProps> = ({
  entries,
  orders,
  settings,
  onAddEntry,
  onDeleteEntry,
}) => {
  const [typeFilter, setTypeFilter] = useState<'todos' | 'ingreso' | 'egreso'>('todos');
  const [modalOpen, setModalOpen] = useState(false);

  const [entryType, setEntryType] = useState<'ingreso' | 'egreso'>('egreso');
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('Repuestos');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [amount, setAmount] = useState('');

  const sym = settings.currencySymbol || '$';

  const summary = useMemo(() => {
    const totalIncome = entries
      .filter((e) => e.type === 'ingreso')
      .reduce((acc, e) => acc + e.amount, 0);
    const totalExpense = entries
      .filter((e) => e.type === 'egreso')
      .reduce((acc, e) => acc + e.amount, 0);
    const netBalance = totalIncome - totalExpense;
    const pendingToCollect = orders.reduce((acc, o) => acc + (o.balanceDue || 0), 0);

    const byPayment: Record<string, number> = {};
    entries
      .filter((e) => e.type === 'ingreso')
      .forEach((e) => {
        byPayment[e.paymentMethod] = (byPayment[e.paymentMethod] || 0) + e.amount;
      });

    return { totalIncome, totalExpense, netBalance, pendingToCollect, byPayment };
  }, [entries, orders]);

  const filteredEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((e) => (typeFilter === 'todos' ? true : e.type === typeFilter));
  }, [entries, typeFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(0, Number(amount) || 0);
    if (!description.trim() || numeric <= 0) return;

    onAddEntry({
      id: `acc-${Date.now()}`,
      date,
      type: entryType,
      category: category.trim() || 'General',
      description: description.trim(),
      paymentMethod,
      amount: numeric,
    });
    setDescription('');
    setAmount('');
    setModalOpen(false);
  };

  const handleExportCSV = () => {
    const csvCell = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const header = ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Medio de Pago', 'Monto'];
    const rows = filteredEntries.map((e) => [
      csvCell(e.date),
      csvCell(e.type.toUpperCase()),
      csvCell(e.category),
      csvCell(e.description),
      csvCell(e.paymentMethod),
      String(e.type === 'egreso' ? -e.amount : e.amount),
    ]);
    const csv = '\uFEFF' + [header.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contabilidad-taller-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-sky-400">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
              CONTABILIDAD Y CAJA DEL TALLER
            </h1>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="h-8 px-3 rounded bg-[#0e2038] hover:bg-[#163052] border border-[#24446b] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Registrar movimiento
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Ingresos Registrados
          </div>
          <div className="text-xl font-bold font-mono-nums text-emerald-400 mt-1">
            {formatCurrency(summary.totalIncome, sym)}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Egresos / Repuestos
          </div>
          <div className="text-xl font-bold font-mono-nums text-rose-400 mt-1">
            {formatCurrency(summary.totalExpense, sym)}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Balance Neto Caja
          </div>
          <div
            className={`text-xl font-bold font-mono-nums mt-1 ${
              summary.netBalance >= 0 ? 'text-sky-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(summary.netBalance, sym)}
          </div>
        </div>
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Saldos por Cobrar
          </div>
          <div className="text-xl font-bold font-mono-nums text-amber-400 mt-1">
            {formatCurrency(summary.pendingToCollect, sym)}
          </div>
        </div>
      </div>

      {/* Breakdown by Payment Method + Movements Table */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4 items-start">
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-[#1a3150] flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Libro Diario de Movimientos
            </span>
            <div className="flex items-center gap-1.5">
              {(['todos', 'ingreso', 'egreso'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                    typeFilter === t
                      ? 'bg-sky-600 text-white'
                      : 'bg-[#060f1d] text-slate-300 border border-[#1d3554]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#06101e] border-b border-[#1a3150] text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3.5">Fecha</th>
                  <th className="py-2.5 px-3">Tipo</th>
                  <th className="py-2.5 px-3">Categoría</th>
                  <th className="py-2.5 px-3">Descripción</th>
                  <th className="py-2.5 px-3">Pago</th>
                  <th className="py-2.5 px-3 text-right">Monto</th>
                  <th className="py-2.5 px-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132640]">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-400">
                      No hay movimientos registrados para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#0d1f37]">
                      <td className="py-2.5 px-3.5 font-mono-nums text-slate-300 whitespace-nowrap">
                        {formatDateDisplay(entry.date)}
                      </td>
                      <td className="py-2.5 px-3">
                        {entry.type === 'ingreso' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <ArrowUpCircle className="w-3.5 h-3.5" />
                            Ingreso
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                            <ArrowDownCircle className="w-3.5 h-3.5" />
                            Egreso
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{entry.category}</td>
                      <td className="py-2.5 px-3 text-white">{entry.description}</td>
                      <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                        {entry.paymentMethod}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-nums font-bold whitespace-nowrap ${
                          entry.type === 'ingreso' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {entry.type === 'egreso' ? '-' : '+'}
                        {formatCurrency(entry.amount, sym)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          className="p-1 rounded hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Payment Method Breakdown */}
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Ingresos por Medio de Pago
          </h3>
          <div className="space-y-2.5">
            {Object.entries(summary.byPayment).length === 0 ? (
              <p className="text-xs text-slate-500">Sin ingresos registrados.</p>
            ) : (
              Object.entries(summary.byPayment).map(([method, total]) => {
                const pct =
                  summary.totalIncome > 0
                    ? Math.round((total / summary.totalIncome) * 100)
                    : 0;
                return (
                  <div key={method} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">{method}</span>
                      <span className="font-mono-nums font-bold text-emerald-400">
                        {formatCurrency(total, sym)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#060f1d] overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Add Accounting Movement Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1a3150] pb-2.5">
              <h3 className="text-sm font-bold text-white">Registrar movimiento de caja</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEntryType('ingreso')}
                className={`py-2 rounded text-xs font-semibold cursor-pointer ${
                  entryType === 'ingreso'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#060f1d] text-slate-300 border border-[#1d3554]'
                }`}
              >
                Ingreso (+)
              </button>
              <button
                type="button"
                onClick={() => setEntryType('egreso')}
                className={`py-2 rounded text-xs font-semibold cursor-pointer ${
                  entryType === 'egreso'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#060f1d] text-slate-300 border border-[#1d3554]'
                }`}
              >
                Egreso / Gasto (-)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Fecha</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Categoría</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ej: Repuestos, Alquiler"
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Descripción *</label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalle del ingreso o gasto..."
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Forma de pago</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Monto *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                Guardar movimiento
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
