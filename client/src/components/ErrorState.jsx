import React from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';

const ErrorState = ({ message, onRetry }) => {
  return (
    <div className="text-center py-16 px-6 bg-white rounded border border-slate-200 max-w-md mx-auto my-8 animate-fade-in">
      <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
        <AlertCircle size={32} />
      </div>
      <h3 className="text-xl font-bold text-slate-800 mb-2">Something went wrong</h3>
      <p className="text-slate-500 text-sm mb-8 leading-relaxed">
        {message || "We couldn't load the information right now. This might be a temporary connection issue."}
      </p>
      {onRetry && (
        <button 
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded transition-colors text-sm"
        >
          <RefreshCcw size={16} /> Try again
        </button>
      )}
    </div>
  );
};

export default ErrorState;
