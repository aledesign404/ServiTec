import React, { useMemo, useState } from 'react';
import {
  FilePlus,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ClientRecord,
  DocType,
  ServiceOrder,
  WorkshopSettings,
} from '../types/workshop';
import { formatCurrency, formatDateDisplay, getTodayISO } from '../utils/format';

interface ClientsViewProps {
  clients: ClientRecord[];
  orders: ServiceOrder[];
  settings: WorkshopSettings;
  onSaveClient: (client: ClientRecord) => void;
  onDeleteClient: (id: string) => void;
  onNewOrderForClient: (client: ClientRecord) => void;
  onOpenOrder: (order: ServiceOrder) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  orders,
  settings,
  onSaveClient,
  onDeleteClient,
  onNewOrderForClient,
  onOpenOrder,
}) => {
  const [query, setQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    clients[0]?.id || null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRecord | null>(null);

  // Modal form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState<DocType>('DNI');
  const [docNumber, setDocNumber] = useState('');
  const [addressOrEmail, setAddressOrEmail] = useState('');
  const [notes, setNotes] = useState('');

  const sym = settings.currencySymbol || '$';

  const openModal = (client?: ClientRecord) => {
    if (client) {
      setEditing(client);
      setName(client.name);
      setPhone(client.phone);
      setDocType(client.docType);
      setDocNumber(client.docNumber);
      setAddressOrEmail(client.addressOrEmail);
      setNotes(client.notes);
    } else {
      setEditing(null);
      setName('');
      setPhone('');
      setDocType('DNI');
      setDocNumber('');
      setAddressOrEmail('');
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const saved: ClientRecord = {
      id: editing?.id || `cli-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      docType,
      docNumber: docNumber.trim(),
      addressOrEmail: addressOrEmail.trim(),
      notes: notes.trim(),
      createdAt: editing?.createdAt || getTodayISO(),
    };
    onSaveClient(saved);
    setSelectedClientId(saved.id);
    setModalOpen(false);
  };

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.docNumber.toLowerCase().includes(q) ||
        c.addressOrEmail.toLowerCase().includes(q)
      );
    });
  }, [clients, query]);

  const selectedClient =
    clients.find((c) => c.id === selectedClientId) || filteredClients[0] || null;

  const clientOrders = useMemo(() => {
    if (!selectedClient) return [];
    const targetName = selectedClient.name.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (selectedClient.docNumber && o.docNumber === selectedClient.docNumber) ||
        (targetName !== '' && o.clientName.trim().toLowerCase() === targetName)
    );
  }, [orders, selectedClient]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-sky-400">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
              CARTERA DE CLIENTES
            </h1>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nuevo cliente
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 items-start">
        {/* Left: Client List */}
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-[#1a3150]">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar cliente por nombre, DNI, teléfono o correo..."
                className="w-full h-9 pl-9 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          {filteredClients.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No hay clientes registrados que coincidan con la búsqueda.
            </div>
          ) : (
            <div className="divide-y divide-[#132640]">
              {filteredClients.map((client) => {
                const targetName = client.name.trim().toLowerCase();
                const count = orders.filter(
                  (o) =>
                    (client.docNumber && o.docNumber === client.docNumber) ||
                    (targetName !== '' && o.clientName.trim().toLowerCase() === targetName)
                ).length;
                const active = selectedClient?.id === client.id;
                return (
                  <div
                    key={client.id}
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setConfirmDeleteId(null);
                    }}
                    className={`px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      active ? 'bg-[#0e223d]' : 'hover:bg-[#0c1c32]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {client.name}
                        </span>
                        <span className="text-[11px] font-mono-nums text-sky-400">
                          · {count} {count === 1 ? 'orden' : 'órdenes'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 font-mono-nums mt-0.5 truncate">
                        {client.docType}: {client.docNumber || '—'} · {client.phone || 'Sin tel.'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNewOrderForClient(client);
                        }}
                        title="Crear nueva orden para este cliente"
                        className="h-7 px-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FilePlus className="w-3 h-3" />
                        Orden
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal(client);
                        }}
                        className="h-7 px-2.5 rounded bg-[#102642] hover:bg-[#193961] text-slate-200 text-[11px] font-semibold cursor-pointer"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Client Profile & History */}
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-4">
          {!selectedClient ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Seleccioná un cliente para ver su historial técnico.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[#1a3150] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-[#102744] border border-[#224775] flex items-center justify-center text-sky-400">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {selectedClient.name}
                    </h3>
                    <p className="text-xs font-mono-nums text-slate-400">
                      {selectedClient.docType} {selectedClient.docNumber || '—'}
                    </p>
                  </div>
                </div>
                {confirmDeleteId === selectedClient.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteClient(selectedClient.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded bg-[#0e2038] text-slate-300 text-[11px] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Eliminar cliente"
                    onClick={() => setConfirmDeleteId(selectedClient.id)}
                    className="p-1.5 rounded hover:bg-rose-900/50 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono-nums">{selectedClient.phone || 'Sin teléfono'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedClient.addressOrEmail || 'Sin domicilio / correo'}</span>
                </div>
                {selectedClient.notes && (
                  <p className="text-[11px] text-slate-400 bg-[#060f1d] border border-[#162b47] rounded p-2 mt-2">
                    {selectedClient.notes}
                  </p>
                )}
              </div>

              <div className="border-t border-[#1a3150] pt-3 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Historial de Órdenes ({clientOrders.length})
                </div>
                {clientOrders.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin órdenes registradas.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {clientOrders.map((ord) => (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => onOpenOrder(ord)}
                        className="w-full text-left p-2.5 rounded-lg bg-[#060f1d] border border-[#182e4c] hover:border-sky-500/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-nums font-bold text-sky-400">
                            Orden #{ord.orderNumber}
                          </span>
                          <span className="font-mono-nums text-slate-400">
                            {formatDateDisplay(ord.entryDate || ord.date)}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-white mt-0.5">
                          {ord.equipmentType} {[ord.brand, ord.model].filter(Boolean).join(' ')}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                          <span>{ord.status}</span>
                          <span className="font-mono-nums text-amber-300 font-semibold">
                            {formatCurrency(ord.totalService, sym)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Client Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1a3150] pb-2.5">
              <h3 className="text-sm font-bold text-white">
                {editing ? 'Editar cliente' : 'Nuevo cliente'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Nombre completo *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tipo Doc.</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocType)}
                  className="w-full h-9 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white"
                >
                  <option value="DNI">DNI</option>
                  <option value="CUIT">CUIT</option>
                  <option value="Pasaporte">Pasaporte</option>
                  <option value="CI">CI</option>
                  <option value="RUT">RUT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Número</label>
                <input
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Teléfono / WhatsApp</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Dirección / Correo</label>
              <input
                value={addressOrEmail}
                onChange={(e) => setAddressOrEmail(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Notas</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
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
                Guardar cliente
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
