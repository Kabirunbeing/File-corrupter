import { useRef, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { downloadBlob } from '../utils/fileHelpers';

export default function LogViewer() {
  const { logs, isProcessing, progress } = useAppContext();
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getColor = (level) => {
    switch(level) {
      case 'INFO': return 'text-slate-200';
      case 'SUCCESS': return 'text-emerald-300 font-semibold';
      case 'WARN': return 'text-amber-300';
      case 'ERROR': return 'text-rose-300 font-semibold';
      default: return 'text-slate-300';
    }
  };

  const formatLogsText = () => {
    return logs
      .map((l) => {
        const ts = new Date(l.timestamp).toISOString();
        return `[${ts}] ${l.level}: ${l.message}`;
      })
      .join('\n');
  };

  const copyLogs = async () => {
    const text = formatLogsText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const downloadLogs = () => {
    const blob = new Blob([formatLogsText()], { type: 'text/plain' });
    downloadBlob(blob, `binary-mutation-lab_logs_${Date.now()}.txt`);
  };

  return (
    <div className="bg-slate-950 text-slate-100 p-4 rounded-xl border border-slate-800 h-80 overflow-y-auto font-mono text-xs flex flex-col gap-1 relative">
      <div className="text-slate-400 mb-2 border-b border-slate-800 pb-2 flex items-center justify-between gap-3">
        <span className="tracking-wide">Terminal</span>
        <div className="flex items-center gap-2">
          {isProcessing && <span className="text-slate-300 animate-pulse">Processing… {progress}%</span>}
          <button
            type="button"
            onClick={copyLogs}
            className="rounded-md border border-slate-800 bg-slate-950 text-slate-200 hover:bg-slate-900 px-2 py-1"
            title="Copy logs"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={downloadLogs}
            className="rounded-md border border-slate-800 bg-slate-950 text-slate-200 hover:bg-slate-900 px-2 py-1"
            title="Download logs"
          >
            Download
          </button>
        </div>
      </div>
      
      {logs.map((log, i) => (
        <div key={i} className={`${getColor(log.level)}`}>
          <span className="opacity-50">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
          <span className="ml-2">{log.message}</span>
        </div>
      ))}

      <div className="text-slate-400 mt-3">
        bml@local:~$ <span className="blink">█</span>
      </div>
      <div ref={logEndRef} />
    </div>
  );
}
