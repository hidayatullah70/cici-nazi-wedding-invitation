import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala saat memuat undangan.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center p-6 font-studio">
          <div className="max-w-md w-full bg-[#FAF3E8] border border-[#D9C3B0] rounded-2xl p-6 text-center">
            <h1 className="font-doodle text-2xl text-[#9B1C1C] mb-2">
              Maaf, terjadi kendala
            </h1>
            <p className="text-sm text-[#6E4742] mb-5 leading-relaxed">
              Undangan sedang mengalami gangguan sementara. Silakan muat ulang halaman
              untuk mencoba kembali.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[#8B1A1A] text-white text-sm font-medium hover:bg-[#6D1414] transition-colors"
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
