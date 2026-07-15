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
    console.error("Admin ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-1">
          <div className="max-w-xs w-full text-center bg-white p-2 rounded-xl shadow-sm border border-gray-100">
            <div className="mx-auto h-10 w-10 flex items-center justify-center rounded-full bg-red-50">
              <svg className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="mt-1 text-[10px] font-bold text-gray-900">Dashboard Error</h2>
            <p className="text-[8px] text-gray-500">The admin dashboard encountered an error.</p>
            <div className="mt-2 flex justify-center gap-1">
              <button
                onClick={() => window.location.reload()}
                className="px-2 py-0.5 text-[7px] font-medium text-white bg-slate-900 rounded hover:bg-slate-800 transition"
              >
                Reload
              </button>
              <Link
                href="/dashboard"
                className="px-2 py-0.5 text-[7px] font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition"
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