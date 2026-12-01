import React from 'react';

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

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Terjadi gangguan saat memuat data. Silakan muat ulang halaman.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error?.includes('Quota exceeded')) {
          friendly =
            'Kuota harian database tercapai. Kuota akan otomatis pulih besok.';
        } else if (parsed?.error) {
          friendly = `Akses data ditolak atau bermasalah: ${parsed.error}`;
        }
      } catch {
        if (this.state.message) {
          friendly = this.state.message;
        }
      }

      return (
        <div className="min-h-screen bg-[#F9FAFB] dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Kendala Koneksi Data
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1D4ED8] text-white text-sm font-medium rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
