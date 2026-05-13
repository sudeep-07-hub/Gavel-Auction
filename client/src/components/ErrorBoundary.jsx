import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-auction-bg flex flex-col items-center justify-center px-4">
          <div className="max-w-md w-full text-center space-y-8">
            {/* Gold accent line */}
            <div className="w-16 h-0.5 bg-auction-gold mx-auto"></div>

            <h1 className="text-4xl font-cormorant text-auction-text tracking-wider leading-tight">
              SOMETHING<br />WENT WRONG
            </h1>

            <p className="text-[13px] font-mono text-auction-muted leading-relaxed max-w-xs mx-auto">
              {this.state.error?.message || 'An unexpected error occurred. Please reload the page to continue.'}
            </p>

            <div className="pt-4">
              <button
                onClick={() => window.location.reload()}
                className="btn-ghost"
              >
                Reload Page
              </button>
            </div>

            {/* Gold accent line */}
            <div className="w-16 h-0.5 bg-auction-gold/30 mx-auto"></div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
