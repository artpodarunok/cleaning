import React, { Component, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `${parsed.operationType?.toUpperCase() || 'DATA'} error: ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E6F3E3] text-[#0B1E1B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-3xl p-8 shadow-sm border border-[#003A26]/10">
            <div className="w-11 h-11 rounded-xl bg-[#003A26] text-[#B5F534] flex items-center justify-center mb-5">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-display font-semibold mb-2">Something interrupted rendering</h1>
            <p className="text-sm text-[#0B1E1B]/75 mb-6 leading-relaxed break-words">
              {this.state.message || 'An unexpected interface error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-[#003A26] text-white px-5 py-3 rounded-xl text-sm font-medium hover:bg-[#004c32] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
