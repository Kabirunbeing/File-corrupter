import { useRef, useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';

export default function FileUpload() {
  const { addFile, addLog } = useAppContext();
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const createId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
  };

  const handleFiles = async (newFiles) => {
    for (const file of newFiles) {
      if (file) {
        addLog('INFO', `ANALYZING FILE: ${file.name}...`);
        const reader = new FileReader();
        reader.onload = (e) => {
          const buffer = e.target.result;
          const id = createId();
          addFile({
            id,
            name: file.name,
            size: file.size,
            type: file.type,
            buffer: buffer // ArrayBuffer
          });
        };
        reader.onerror = () => {
          addLog('ERROR', `CHECKSUM FAILED FOR ${file.name}`);
        };
        reader.readAsArrayBuffer(file);
      }
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  return (
    <div 
      className={`rounded-xl border border-dashed p-10 flex flex-col items-center justify-center text-center cursor-pointer bg-white
        transition-colors transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0
        ${isDragOver ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'}`}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => fileInputRef.current?.click()}
    >
      <div className="w-12 h-12 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700 mb-4">
        <span className="text-xl">↑</span>
      </div>
      <p className="text-slate-900 font-medium text-sm md:text-base pointer-events-none">
        Drag & drop files here
      </p>
      <p className="text-slate-500 mt-1 text-xs pointer-events-none">
        or click to browse
      </p>
      <input 
        type="file" 
        multiple 
        className="hidden" 
        ref={fileInputRef}
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
