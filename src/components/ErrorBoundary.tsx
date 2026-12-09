import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    return {
      hasError: true,
      message: raw,
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyText =
        'Ocurrió un error al sincronizar con la base de datos. Verificá tu conexión o permisos de sesión.';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyText =
          'Se alcanzó el límite diario gratuito de lecturas o escrituras en Firestore. Se restablecerá mañana.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText =
          'No tenés permisos suficientes para esta operación en la base de datos. Iniciá sesión nuevamente con tu cuenta de Google verificada.';
      }

      return (
        <div className="min-h-screen bg-[#040a14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#091526] border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-950/70 border border-rose-500/50 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  Error de sincronización
                </h2>
                <p className="text-xs text-slate-400">
                  Base de datos ServiTec
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{friendlyText}</p>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.reload();
                }}
                className="h-9 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Recargar aplicación
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
