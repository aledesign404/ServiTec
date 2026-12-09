import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  RotateCcw,
  Save,
  Settings,
  Upload,
} from 'lucide-react';
import { WorkshopSettings } from '../types/workshop';

interface SettingsViewProps {
  settings: WorkshopSettings;
  onSaveSettings: (updated: WorkshopSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonContent: string) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onExportBackup,
  onImportBackup,
  onResetDemoData,
}) => {
  const [form, setForm] = useState<WorkshopSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, customLogoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-amber-400">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
              CONFIGURACIÓN DEL TALLER
            </h1>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        {savedNotice && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <Check className="w-4 h-4" />
            Configuración guardada
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start"
      >
        {/* Left: Workshop Details */}
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-[#1a3150] pb-2">
            Identidad y Datos Comerciales (aparecen en PDF y Tickets)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Nombre del Taller *
              </label>
              <input
                required
                value={form.workshopName}
                onChange={(e) => setForm({ ...form, workshopName: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Subtítulo / Rubro</label>
              <input
                value={form.workshopSubtitle}
                onChange={(e) =>
                  setForm({ ...form, workshopSubtitle: e.target.value })
                }
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Dirección</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Teléfono / WhatsApp
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Correo electrónico</label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                CUIT / Identificación Fiscal
              </label>
              <input
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Símbolo moneda</label>
              <input
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Días de garantía</label>
              <input
                type="number"
                min={0}
                value={form.warrantyDays}
                onChange={(e) =>
                  setForm({ ...form, warrantyDays: Number(e.target.value) || 0 })
                }
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Recargo Tarjeta Crédito (%)
              </label>
              <input
                type="number"
                min={0}
                value={form.defaultCardSurcharge}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultCardSurcharge: Number(e.target.value) || 0,
                  })
                }
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm font-mono-nums text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">
              Condiciones y pie de comprobantes / tickets
            </label>
            <textarea
              rows={3}
              value={form.ticketFooter}
              onChange={(e) => setForm({ ...form, ticketFooter: e.target.value })}
              className="w-full p-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Guardar configuración
            </button>
          </div>
        </div>

        {/* Right: Logo & Data Backup */}
        <div className="space-y-4">
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Logo del Taller
            </h3>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoFile}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="h-8 px-3 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Subir logo
              </button>
              {form.customLogoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, customLogoUrl: '' })}
                  className="h-8 px-3 rounded bg-[#0e2038] text-rose-300 border border-[#1d3554] text-xs font-semibold cursor-pointer"
                >
                  Usar predeterminado
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Se muestra en la esquina superior izquierda del sistema y en los PDF.
            </p>
          </div>

          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Respaldo y Restauración (JSON)
            </h3>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="h-9 px-3 rounded bg-[#0e2038] hover:bg-[#163052] border border-[#24446b] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                Descargar copia de seguridad
              </button>

              <input
                ref={backupInputRef}
                type="file"
                accept="application/json"
                onChange={handleBackupFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="h-9 px-3 rounded bg-[#0e2038] hover:bg-[#163052] border border-[#24446b] text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                Restaurar desde archivo JSON
              </button>

              {confirmReset ? (
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                    }}
                    className="flex-1 h-8 rounded bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirmar reinicio
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-8 px-3 rounded bg-[#0e2038] text-slate-300 text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="h-9 px-3 rounded bg-rose-950/50 hover:bg-rose-900/70 border border-rose-700/50 text-rose-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer mt-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restablecer datos de demostración
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
