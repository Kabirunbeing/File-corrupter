import { useState, useCallback } from 'react';
import { AppContext } from './context';

export const AppProvider = ({ children }) => {
  const [files, setFiles] = useState([]); 
  const [activeFileId, setActiveFileId] = useState(null);
  const [selectedMutations, setSelectedMutations] = useState(['randomByte']);
  const [intensity, setIntensity] = useState(50);
  const [iterations, setIterations] = useState(1);
  const [seedEnabled, setSeedEnabled] = useState(false);
  const [seed, setSeed] = useState('lab-seed');
  const [useWorker, setUseWorker] = useState(false);
  const [runScope, setRunScope] = useState('all'); // 'all' | 'active'
  const [mutationOptions, setMutationOptions] = useState({
    headerBytes: 256,
    footerBytesMax: 512,
    insertionChunkBytesMax: 512,
    insertionChunkCountMax: 10,
    removalMaxPercent: 25,
  });
  const [logs, setLogs] = useState([{ level: 'INFO', message: 'SYSTEM INITIALIZED. WAITING FOR DATA INPUT...', timestamp: new Date().toISOString() }]);
  const [outputFiles, setOutputFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cancelRequested, setCancelRequested] = useState(false);

  const addLog = useCallback((level, message) => {
    setLogs((prev) => [...prev, { level, message, timestamp: new Date().toISOString() }]);
  }, []);

  const addFile = (fileObj) => {
    setFiles((prev) => {
      const next = [...prev, fileObj];
      return next;
    });
    if (!activeFileId) setActiveFileId(fileObj.id);
    addLog('INFO', `FILE ACQUIRED: ${fileObj.name} [${fileObj.size} BYTES]`);
  };

  const removeFile = (id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setOutputFiles((prev) => prev.filter((o) => o.sourceFileId !== id));
    if (activeFileId === id) {
      setActiveFileId((prevActive) => {
        if (prevActive !== id) return prevActive;
        return null;
      });
    }
    addLog('WARN', `FILE REMOVED: ${id}`);
  };

  const addOutputFile = (outputObj) => {
    setOutputFiles((prev) => [...prev, outputObj]);
  };

  const clearState = () => {
    setFiles([]);
    setOutputFiles([]);
    setLogs([{ level: 'INFO', message: 'MEMORY PURGED.', timestamp: new Date().toISOString() }]);
    setProgress(0);
    setCancelRequested(false);
    setActiveFileId(null);
  };

  const requestCancel = () => {
    setCancelRequested(true);
    addLog('WARN', 'CANCEL SIGNAL SENT.');
  };

  const resetCancel = () => setCancelRequested(false);

  return (
    <AppContext.Provider value={{
      files, addFile, removeFile,
      activeFileId, setActiveFileId,
      selectedMutations, setSelectedMutations,
      intensity, setIntensity,
      iterations, setIterations,
      seedEnabled, setSeedEnabled,
      seed, setSeed,
      useWorker, setUseWorker,
      runScope, setRunScope,
      mutationOptions, setMutationOptions,
      logs, addLog,
      outputFiles, addOutputFile,
      isProcessing, setIsProcessing,
      progress, setProgress,
      cancelRequested, requestCancel, resetCancel,
      clearState
    }}>
      {children}
    </AppContext.Provider>
  );
};
