import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const variantStyles = {
  success: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800',
  error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
  warning: 'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800',
  info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
};

const variantIcons = {
  success: <CheckCircle className="h-5 w-5 text-green-500 dark:text-green-400" />,
  error: <XCircle className="h-5 w-5 text-red-500 dark:text-red-400" />,
  warning: <AlertCircle className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />,
  info: <Info className="h-5 w-5 text-blue-500 dark:text-blue-400" />,
};

const InlineAlert = ({ type = 'info', message, onClose, className, autoClose }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    setIsVisible(true);
    if (autoClose && autoClose > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, autoClose);
      return () => clearTimeout(timer);
    }
  }, [message, type, autoClose, onClose]);

  if (!message || !isVisible) return null;

  return (
    <div
      className={cn(
        'relative flex items-start gap-3 rounded-md border p-4 shadow-sm mb-4 transition-all duration-300',
        variantStyles[type] || variantStyles.info,
        className
      )}
      role="alert"
    >
      <div className="flex-shrink-0 mt-0.5">{variantIcons[type] || variantIcons.info}</div>
      <div className="flex-1 text-sm font-medium leading-relaxed">{message}</div>
      {onClose && (
        <button
          type="button"
          onClick={() => {
            setIsVisible(false);
            onClose();
          }}
          className="ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 opacity-70 hover:opacity-100 focus:ring-2 focus:outline-none focus:ring-offset-2 transition-opacity"
          aria-label="Close"
        >
          <span className="sr-only">Dismiss</span>
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export default InlineAlert;
