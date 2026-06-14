import React from 'react';
import { ConversionStatus } from '../hooks/useConversion';

interface ConversionStatusProps {
  status: ConversionStatus;
  progress: string;
  error: string | null;
  canRetry?: boolean;
  onRetry?: () => void;
}

const ConversionStatusComponent: React.FC<ConversionStatusProps> = ({
  status,
  progress,
  error,
  canRetry = false,
  onRetry,
}) => {
  if (status === 'idle') {
    return null;
  }

  if (status === 'converting') {
    return (
      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          <div className="flex-1">
            <p className="text-xs font-medium text-blue-800">Converting...</p>
            <p className="text-xs text-blue-600 mt-0.5">{progress}</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center">
          <svg
            className="h-4 w-4 text-green-600 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div className="flex-1">
            <p className="text-xs font-medium text-green-800">Success!</p>
            <p className="text-xs text-green-600 mt-0.5">{progress}</p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-start">
          <svg
            className="h-4 w-4 text-red-600 mt-0.5 mr-2 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div className="flex-1">
            <p className="text-xs font-medium text-red-800">Conversion Failed</p>
            <p className="text-xs text-red-600 mt-0.5 break-words">{error}</p>
            {canRetry && onRetry && (
              <button
                onClick={onRetry}
                className="mt-2 text-xs px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default ConversionStatusComponent;
