import React from 'react';
import Link from 'next/link';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-2">
          <div className="bg-white rounded-xl shadow-lg p-4 text-center max-w-xs w-full">
            <div className="mx-auto w-12 h-12 flex items-center justify-center rounded-full bg-red-100 mb-2">
              <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-gray-900">Oops!</h2>
            <p className="text-xs text-gray-600 mt-0.5">Something went wrong.</p>
            <div className="flex justify-center gap-1.5 mt-3">
              <button
                onClick={() => window.location.reload()}
                className="px-3 py-1 text-[10px] font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Reload
              </button>
              <Link
                href="/"
                className="px-3 py-1 text-[10px] font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Home
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;