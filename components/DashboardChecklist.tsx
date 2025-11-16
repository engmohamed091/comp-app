import React from 'react';
import type { DashboardChecklistItem } from '../types';
import { CheckCircleIcon, PencilIcon, QuestionMarkCircleIcon } from './icons';

interface DashboardChecklistProps {
  items: DashboardChecklistItem[];
}

const getStatusIcon = (status: DashboardChecklistItem['status']) => {
  switch (status) {
    case 'Changed':
      return <PencilIcon className="h-6 w-6 text-yellow-500 flex-shrink-0" />;
    case 'Unchanged':
      return <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0" />;
    case 'Not Found':
    default:
      return <QuestionMarkCircleIcon className="h-6 w-6 text-slate-400 flex-shrink-0" />;
  }
};

const DashboardChecklist: React.FC<DashboardChecklistProps> = ({ items }) => {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-4 p-2 rounded-md transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/50">
          {getStatusIcon(item.status)}
          <div className="flex-grow">
            <p className="font-semibold text-slate-700 dark:text-slate-200">{item.item}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{item.details}</p>
          </div>
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
              item.status === 'Changed' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300' :
              item.status === 'Unchanged' ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300' :
              'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
          }`}>
            {item.status}
          </span>
        </div>
      ))}
    </div>
  );
};

export default DashboardChecklist;
