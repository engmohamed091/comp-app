import React, { useState, useCallback } from 'react';
import FileUpload from './FileUpload';
import ResultsDisplay from './ResultsDisplay';
import { compareReports } from '../services/geminiService';
import { parseFile } from '../services/fileParser';
import type { ComparisonResult } from '../types';
import { CompareIcon, ErrorIcon, LoaderIcon, InfoIcon } from './icons';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

/**
 * Calculates the SHA-256 hash of a file.
 * @param file The file to hash.
 * @returns A promise that resolves with the hex string of the hash.
 */
async function calculateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

interface ProgressBarProps {
  percentage: number;
  message: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ percentage, message }) => {
  return (
    <div className="w-full max-w-lg mx-auto my-4 animate-fade-in">
      <div className="flex justify-between mb-1">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{message}</span>
        <span className="text-sm font-medium text-indigo-700 dark:text-indigo-400">{Math.round(percentage)}%</span>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700 overflow-hidden">
        <div 
          className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500 ease-out" 
          style={{ width: `${percentage}%` }}
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          role="progressbar"
        ></div>
      </div>
    </div>
  );
};


const ComparisonSection: React.FC = () => {
  const [file1, setFile1] = useState<File | null>(null);
  const [file2, setFile2] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [sortedFiles, setSortedFiles] = useState<{ old: File, new: File } | null>(null);
  const [progress, setProgress] = useState<{ percentage: number; message: string } | null>(null);

  const getExtension = (file: File) => file.name.split('.').pop()?.toLowerCase() ?? '';
  const supportedExtensions = ['pptx', 'xlsx', 'docx'];

  const handleCompare = useCallback(async () => {
    if (!file1 || !file2) {
      setError('Please upload both files to compare.');
      return;
    }
    const extension1 = getExtension(file1);
    const extension2 = getExtension(file2);

    if (!supportedExtensions.includes(extension1) || !supportedExtensions.includes(extension2)) {
      setError('Please upload a .pptx, .xlsx, or .docx file.');
      return;
    }

    if (extension1 !== extension2) {
      setError('Please ensure both files are of the same type (.pptx, .xlsx, or .docx).');
      return;
    }

    setLoading(true);
    setError(null);
    setInfo(null);
    setResult(null);
    setSortedFiles(null);
    setProgress({ percentage: 0, message: 'Starting analysis...' });

    try {
      // Automatically determine old and new versions based on last modified date
      const [oldFile, newFile] = file1.lastModified > file2.lastModified ? [file2, file1] : [file1, file2];
      setSortedFiles({ old: oldFile, new: newFile });

      setProgress({ percentage: 10, message: 'Step 1/4: Hashing files...' });
      const [hash1, hash2] = await Promise.all([
        calculateFileHash(oldFile),
        calculateFileHash(newFile),
      ]);

      if (hash1 === hash2) {
        setInfo("The two files are identical. No analysis is needed.");
        setLoading(false);
        setProgress(null);
        return;
      }
      
      setProgress({ percentage: 25, message: 'Step 2/4: Parsing report contents...' });
      const [content1, content2] = await Promise.all([
        parseFile(oldFile),
        parseFile(newFile),
      ]);
      
      setProgress({ percentage: 50, message: 'Step 3/4: Analyzing differences locally...' });

      const comparisonResult = await compareReports(content1, content2, oldFile.name, newFile.name);
      
      setProgress({ percentage: 95, message: 'Step 4/4: Finalizing report...' });
      setResult(comparisonResult);
      
      await new Promise(resolve => setTimeout(resolve, 500));
      setProgress({ percentage: 100, message: 'Analysis complete!' });

      await new Promise(resolve => setTimeout(resolve, 1000));
      setLoading(false);
      setProgress(null);

    } catch (err: any) {
      console.error(err);
      const errorMessage = err.message.includes('Unsupported file type') 
            ? err.message 
            : 'An error occurred during comparison. Please check your file content and try again.';
      setError(errorMessage);
      setLoading(false);
      setProgress(null);
    }
  }, [file1, file2]);

  const handleDownload = () => {
    if (!result || !sortedFiles) return;

    const { old: oldFile, new: newFile } = sortedFiles;
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const isArabic = result.summary.language.toLowerCase() === 'arabic';

    // IMPORTANT: For Arabic text to render correctly, a font supporting Arabic glyphs must be embedded.
    // Since we cannot add font files in this environment, Arabic text might not display correctly.
    // If a font like 'Amiri' was available, you would add it and set it like this:
    // doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
    // doc.setFont('Amiri');

    const addPageNumbers = () => {
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: 'center' }
        );
      }
    };

    // --- Page 1: Title and Summary ---
    doc.setFontSize(18);
    doc.text("AI Report Comparison Analysis", 14, 22);
    doc.setFontSize(11);
    doc.text(`Old Version: ${oldFile.name}`, 14, 32);
    doc.text(`New Version: ${newFile.name}`, 14, 38);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 44);

    doc.setFontSize(14);
    doc.text("Summary", 14, 56);
    (doc as any).autoTable({
      startY: 60,
      head: [['Metric', 'Value']],
      body: [
        ['Change Percentage', `${result.summary.changePercentage.toFixed(2)}%`],
        ['Sections Added', result.summary.addedCount.toString()],
        ['Sections Removed', result.summary.removedCount.toString()],
        ['Sections Modified', result.summary.modifiedCount.toString()],
      ],
      theme: 'striped',
      headStyles: { fillColor: '#334155' },
    });

    // --- Dashboard Checklist ---
    if (result.dashboardChecklist && result.dashboardChecklist.length > 0) {
      doc.addPage();
      doc.setFontSize(18);
      doc.text("Dashboard Checklist", 14, 22);
      (doc as any).autoTable({
        startY: 30,
        head: [['Item', 'Status', 'Details']],
        body: result.dashboardChecklist.map(item => [item.item, item.status, item.details]),
        theme: 'grid',
        styles: { halign: isArabic ? 'right' : 'left', cellPadding: 2, overflow: 'linebreak', fontSize: 9 },
        headStyles: { fillColor: '#334155', fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 50 },
          1: { cellWidth: 25 },
          2: { cellWidth: 'auto' },
        },
      });
    }

    // --- Detailed Comparison ---
    if (result.details && result.details.length > 0) {
      doc.addPage();
      doc.setFontSize(18);
      doc.text("Detailed Comparison", 14, 22);
      (doc as any).autoTable({
        startY: 30,
        head: [['Section', 'Change Type', 'Old Content', 'New Content']],
        body: result.details.map(d => [d.section, d.changeType, d.oldContent.join('\n'), d.newContent.join('\n')]),
        theme: 'grid',
        styles: { halign: isArabic ? 'right' : 'left', cellPadding: 2, overflow: 'linebreak', fontSize: 8 },
        headStyles: { fillColor: '#334155', fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 40 },
          1: { cellWidth: 25 },
          2: { cellWidth: 'auto' },
          3: { cellWidth: 'auto' },
        },
        alternateRowStyles: { fillColor: '#f1f5f9' },
      });
    }
    
    // --- Recommendations ---
    if (result.recommendations && result.recommendations.length > 0) {
        doc.addPage();
        doc.setFontSize(18);
        doc.text("Recommendations", 14, 22);
        (doc as any).autoTable({
            startY: 30,
            head: [['Section', 'Direct Recommendation', 'Neutral Observation']],
            body: result.recommendations.map(r => [r.section, r.direct, r.neutral]),
            theme: 'grid',
            styles: { halign: isArabic ? 'right' : 'left', cellPadding: 2, overflow: 'linebreak', fontSize: 9 },
            headStyles: { fillColor: '#334155', fontStyle: 'bold' },
            columnStyles: {
                0: { cellWidth: 40 },
                1: { cellWidth: 'auto' },
                2: { cellWidth: 'auto' },
            },
        });
    }
    
    addPageNumbers();

    doc.save(`Comparison_Report_${oldFile.name}_vs_${newFile.name}.pdf`);
  };

  const canCompare = file1 && file2 && !loading;

  return (
    <div className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl shadow-lg w-full max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <FileUpload file={file1} setFile={setFile1} label="Report 1" />
        <FileUpload file={file2} setFile={setFile2} label="Report 2" />
      </div>

      <div className="text-center text-xs text-slate-500 mb-4 -mt-2">
          Note: The app will automatically detect the old and new versions based on the file's last modified date.
      </div>


      <div className="flex justify-center mb-6">
        <button
          onClick={handleCompare}
          disabled={!canCompare}
          className="flex items-center justify-center gap-2 px-8 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          {loading ? (
            <>
              <LoaderIcon className="animate-spin h-5 w-5" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <CompareIcon className="h-5 w-5" />
              <span>Compare Reports</span>
            </>
          )}
        </button>
      </div>
      
      {loading && progress && (
        <ProgressBar percentage={progress.percentage} message={progress.message} />
      )}

      {info && (
        <div className="bg-sky-100 border-l-4 border-sky-500 text-sky-700 p-4 rounded-md flex items-center gap-3">
          <InfoIcon className="h-6 w-6" />
          <p className="font-medium">{info}</p>
        </div>
      )}

      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md flex items-center gap-3">
          <ErrorIcon className="h-6 w-6" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      {result && <ResultsDisplay result={result} onDownload={handleDownload} />}
    </div>
  );
};

export default ComparisonSection;
