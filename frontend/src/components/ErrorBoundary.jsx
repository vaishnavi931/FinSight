import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-col items-center justify-center h-screen bg-white">
          <div className="card p-8 flex-col items-center gap-4 text-center">
            <div style={{ color: 'var(--color-critical)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            </div>
            <h2 className="section-title">Unable to display document analysis.</h2>
            <p className="text-secondary mb-4">An unexpected error occurred in the application.</p>
            <p className="text-xs text-secondary bg-gray-100 p-2 rounded w-full overflow-auto text-left" style={{ backgroundColor: 'var(--color-bg)' }}>
              {this.state.error && this.state.error.toString()}
            </p>
            <button className="btn btn-primary mt-2" onClick={() => window.history.back()}>
              Go Back
            </button>
          </div>
        </div>
      );
    }
    return this.props.children; 
  }
}

export default ErrorBoundary;
