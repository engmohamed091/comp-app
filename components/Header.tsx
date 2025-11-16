
import React from 'react';
import { AnalysisIcon } from './icons';

const Header: React.FC = () => {
  return (
    <header className="bg-white dark:bg-slate-800 shadow-md">
      <div className="container mx-auto px-4 py-6 flex items-center gap-4">
        <AnalysisIcon className="h-10 w-10 text-indigo-500" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            AI Report Comparator
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare two reports to detect differences and generate actionable recommendations instantly.
          </p>
        </div>
      </div>
    </header>
  );
};

export default Header;
