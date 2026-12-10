import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare state: ErrorBoundaryState;
  declare props: Readonly<ErrorBoundaryProps>;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AM Manager ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const errMessage = this.state.error?.message || 'Error sin descripción';
      const errStackLines = (this.state.error?.stack || '')
        .split('\n')
        .slice(0, 6)
        .join('\n');

      return (
        <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 text-center space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <h1 className="text-[17px] font-semibold text-slate-900">Se produjo un error inesperado</h1>
            <p className="text-[12.5px] text-slate-600 leading-relaxed">
              La vista encontró un problema temporal. Tus datos guardados en la nube están seguros. Puedes reintentar o recargar la aplicación.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-9 px-4 rounded-md bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Recargar aplicación
              </button>
            </div>
            {this.state.error && (
              <details className="text-left pt-3 border-t border-slate-100">
                <summary className="text-[11px] font-medium text-slate-400 hover:text-slate-600 cursor-pointer select-none text-center">
                  Ver detalle técnico del error
                </summary>
                <pre className="mt-2 p-2.5 rounded-md bg-slate-50 border border-slate-200 font-mono text-[10.5px] text-slate-600 overflow-x-auto whitespace-pre-wrap break-words">
                  {errMessage}
                  {errStackLines ? `\n${errStackLines}` : ''}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
