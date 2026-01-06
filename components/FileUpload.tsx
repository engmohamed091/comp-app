
import React, { useCallback, useState } from 'react';
import { UploadIcon, FileIcon, XIcon } from './icons';

interface FileUploadProps {
  file: File | null;
  setFile: (file: File | null) => void;
  label: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ file, setFile, label }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };
  
  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  }, [setFile]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);
  
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const clearFile = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setFile(null);
  }

  const acceptedTypes = ".pptx,.xlsx,.docx,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
        {label}
      </label>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative flex justify-center items-center w-full h-48 px-4 transition bg-white dark:bg-slate-700 border-2 border-dashed rounded-md appearance-none cursor-pointer hover:border-indigo-400 focus:outline-none ${isDragging ? 'border-indigo-500' : 'border-slate-300 dark:border-slate-600'}`}
      >
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleFileChange}
          accept={acceptedTypes}
        />
        {file ? (
          <div className="text-center">
            <FileIcon className="mx-auto h-12 w-12 text-slate-500 dark:text-slate-400" />
            <p className="mt-2 font-medium text-slate-700 dark:text-slate-300">{file.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{(file.size / 1024).toFixed(2)} KB</p>
            <button 
                onClick={clearFile} 
                className="absolute top-2 right-2 p-1 bg-slate-200 dark:bg-slate-600 rounded-full hover:bg-red-200 dark:hover:bg-red-500 transition-colors"
                aria-label="Remove file"
            >
                <XIcon className="h-4 w-4 text-slate-600 dark:text-slate-200" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-2 text-center">
            <UploadIcon className="h-12 w-12 text-slate-400" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">PPTX, XLSX, or DOCX</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;
