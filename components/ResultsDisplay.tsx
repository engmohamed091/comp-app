import React, { useState } from 'react';
import type { ComparisonResult, ComparisonChange } from '../types';
import DashboardChecklist from './DashboardChecklist';
import { DownloadIcon, ChevronDownIcon, HashIcon, CheckCircleIcon, XCircleIcon, PencilIcon, LightBulbIcon } from './icons';

interface ResultsDisplayProps {
  result: ComparisonResult;
  onDownload: () => void;
}

const getChangeColorClasses = (changeType: ComparisonChange['changeType']) => {
  switch (changeType) {
    case 'Added':
      return 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300';
    case 'Removed':
      return 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300';
    case 'Modified':
      return 'bg-yellow-100 dark:bg-yellow-800/50 text-yellow-800 dark:text-yellow-300';
    case 'Unchanged':
    default:
      return 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400';
  }
};

const getChangeIcon = (changeType: ComparisonChange['changeType']) => {
  switch (changeType) {
    case 'Added':
      return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
    case 'Removed':
      return <XCircleIcon className="h-5 w-5 text-red-500" />;
    case 'Modified':
      return <PencilIcon className="h-5 w-5 text-yellow-500" />;
    case 'Unchanged':
    default:
      return <HashIcon className="h-5 w-5 text-slate-500" />;
  }
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result, onDownload }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'recommendations'>('details');
  const isArabic = result.summary.language.toLowerCase() === 'arabic';

  return (
    <div className="mt-8 animate-fade-in" style={{ direction: isArabic ? 'rtl' : 'ltr' }}>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
          {isArabic ? 'نتائج المقارنة' : 'Comparison Results'}
        </h2>
        <button
          onClick={onDownload}
          className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-sm hover:bg-slate-700 transition-colors"
        >
          <DownloadIcon className="h-5 w-5" />
          <span>{isArabic ? 'تحميل التقرير (PDF)' : 'Download Report (PDF)'}</span>
        </button>
      </div>
      
      {/* Summary Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 text-center">
        <div className="p-4 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
          <p className="text-sm text-indigo-800 dark:text-indigo-300">{isArabic ? 'نسبة التغيير' : 'Change %'}</p>
          <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{result.summary.changePercentage.toFixed(1)}%</p>
        </div>
        <div className="p-4 bg-green-100 dark:bg-green-900/50 rounded-lg">
          <p className="text-sm text-green-800 dark:text-green-300">{isArabic ? 'أقسام مضافة' : 'Added'}</p>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">{result.summary.addedCount}</p>
        </div>
        <div className="p-4 bg-red-100 dark:bg-red-900/50 rounded-lg">
          <p className="text-sm text-red-800 dark:text-red-300">{isArabic ? 'أقسام محذوفة' : 'Removed'}</p>
          <p className="text-3xl font-bold text-red-600 dark:text-red-400">{result.summary.removedCount}</p>
        </div>
        <div className="p-4 bg-yellow-100 dark:bg-yellow-800/50 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-300">{isArabic ? 'أقسام معدلة' : 'Modified'}</p>
          <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">{result.summary.modifiedCount}</p>
        </div>
      </div>

      {/* Dashboard Checklist for PPTX */}
      {result.dashboardChecklist && result.dashboardChecklist.length > 0 && (
          <details className="bg-slate-50 dark:bg-slate-900/50 rounded-lg overflow-hidden mb-8" open>
            <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 list-none">
                <span className="font-semibold text-lg text-slate-800 dark:text-slate-100">
                    {isArabic ? 'ملخص لوحة المعلومات' : 'Dashboard Checklist'}
                </span>
              <ChevronDownIcon className="h-5 w-5 transform transition-transform" />
            </summary>
            <div className="border-t border-slate-200 dark:border-slate-700 p-4">
              <DashboardChecklist items={result.dashboardChecklist} />
            </div>
          </details>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <nav className="-mb-px flex space-x-4" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('details')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'details' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'}`}
          >
            {isArabic ? 'التفاصيل' : 'Detailed Differences'}
          </button>
          <button
            onClick={() => setActiveTab('recommendations')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'recommendations' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200'}`}
          >
            {isArabic ? 'التوصيات' : 'Recommendations (Unchanged Items)'}
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="py-6">
        {activeTab === 'details' && (() => {
          const changedItems = result.details.filter(
            (d) => d.changeType !== 'Unchanged'
          );
          const unchangedItems = result.details.filter(
            (d) => d.changeType === 'Unchanged'
          );

          const renderDetailItem = (change: ComparisonChange, defaultOpen: boolean) => (
            <details className="bg-slate-50 dark:bg-slate-900/50 rounded-lg overflow-hidden" open={defaultOpen}>
              <summary className={`flex items-center justify-between p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 ${getChangeColorClasses(change.changeType)}`}>
                <div className="flex items-center gap-3">
                  {getChangeIcon(change.changeType)}
                  <span className="font-semibold">{change.section}</span>
                  <span className="text-xs font-mono px-2 py-1 rounded-full">{change.changeType}</span>
                </div>
                <ChevronDownIcon className="h-5 w-5 transform transition-transform" />
              </summary>
              <div className="border-t border-slate-200 dark:border-slate-700 p-4">
                  <table className="w-full text-sm table-fixed border-collapse">
                      <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-700">
                              <th className="w-1/2 p-2 text-left font-semibold text-slate-600 dark:text-slate-300">{isArabic ? 'المحتوى القديم' : 'Old Content'}</th>
                              <th className="w-1/2 p-2 text-left font-semibold text-slate-600 dark:text-slate-300">{isArabic ? 'المحتوى الجديد' : 'New Content'}</th>
                          </tr>
                      </thead>
                      <tbody>
                          {(() => {
                              if (change.oldContent.length === 0 && change.newContent.length === 0) {
                                  return (
                                      <tr>
                                          <td colSpan={2} className="p-2 text-slate-500 dark:text-slate-400 italic text-center">No content details available.</td>
                                      </tr>
                                  );
                              }
                              const maxRows = Math.max(change.oldContent.length, change.newContent.length);
                              return Array.from({ length: maxRows }).map((_, i) => (
                                  <tr key={i} className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
                                      <td className="p-2 align-top bg-red-50 dark:bg-red-900/20 text-slate-700 dark:text-slate-300 break-words">
                                          {change.oldContent[i] || ''}
                                      </td>
                                      <td className="p-2 align-top bg-green-50 dark:bg-green-900/20 text-slate-700 dark:text-slate-300 break-words">
                                          {change.newContent[i] || ''}
                                      </td>
                                  </tr>
                              ));
                          })()}
                      </tbody>
                  </table>
              </div>
            </details>
          );

          return (
            <div className="space-y-6">
              {/* Changed Items Panel */}
              {changedItems.length > 0 && (
                <details className="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden" open>
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 list-none border-b border-slate-200 dark:border-slate-700">
                    <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100">
                      {isArabic ? `العناصر المتغيرة (${changedItems.length})` : `Changed Items (${changedItems.length})`}
                    </h3>
                    <ChevronDownIcon className="h-5 w-5 transform transition-transform text-slate-500" />
                  </summary>
                  <div className="p-4 space-y-4">
                    {changedItems.map((change, index) => (
                      <React.Fragment key={index}>
                        {renderDetailItem(change, true)}
                      </React.Fragment>
                    ))}
                  </div>
                </details>
              )}

              {/* Unchanged Items Panel */}
              {unchangedItems.length > 0 && (
                <details className="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden">
                  <summary className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 list-none border-b border-slate-200 dark:border-slate-700">
                    <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100">
                      {isArabic ? `العناصر التي لم تتغير (${unchangedItems.length})` : `Unchanged Items (${unchangedItems.length})`}
                    </h3>
                    <ChevronDownIcon className="h-5 w-5 transform transition-transform text-slate-500" />
                  </summary>
                  <div className="p-4 space-y-4">
                    {unchangedItems.map((change, index) => (
                      <React.Fragment key={index}>
                        {renderDetailItem(change, false)}
                      </React.Fragment>
                    ))}
                  </div>
                </details>
              )}

              {changedItems.length === 0 && unchangedItems.length === 0 && (
                <p className="text-center text-slate-500 dark:text-slate-400 italic">No detailed differences were found.</p>
              )}
            </div>
          );
        })()}

        {activeTab === 'recommendations' && (
           <div className="space-y-4">
            {result.recommendations.length === 0 && (
              <p className="text-center text-slate-500 dark:text-slate-400 italic">
                {isArabic ? 'لا توجد توصيات للعناصر غير المتغيرة.' : 'No recommendations for unchanged items were generated.'}
              </p>
            )}
            {result.recommendations.map((rec, index) => (
              <div key={index} className="p-5 bg-slate-50 dark:bg-slate-900/50 rounded-lg">
                <h3 className="font-bold text-lg mb-3 text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <LightBulbIcon className="h-6 w-6 text-indigo-500" />
                    {isArabic ? `توصيات للقسم: ${rec.section}` : `Recommendations for: ${rec.section}`}
                </h3>
                <div className="space-y-3">
                    <div>
                        <h4 className="font-semibold text-slate-600 dark:text-slate-300">{isArabic ? 'توصية مباشرة' : 'Direct Action'}</h4>
                        <p className="text-sm text-slate-700 dark:text-slate-300 border-l-4 border-indigo-400 pl-3 mt-1">{rec.direct}</p>
                    </div>
                    <div>
                        <h4 className="font-semibold text-slate-600 dark:text-slate-300">{isArabic ? 'ملاحظة محايدة' : 'Neutral Observation'}</h4>
                        <p className="text-sm text-slate-700 dark:text-slate-300 border-l-4 border-slate-400 pl-3 mt-1">{rec.neutral}</p>
                    </div>
                </div>
              </div>
            ))}
           </div>
        )}
      </div>
    </div>
  );
};

export default ResultsDisplay;
