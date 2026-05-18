import { useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
};

export default function TargetList() {
  const { files, activeFileId, setActiveFileId, removeFile, isProcessing } = useAppContext();

  const activeIndex = useMemo(() => files.findIndex((f) => f.id === activeFileId), [files, activeFileId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm">
      <div className="flex items-center justify-between pb-2 mb-3">
        <h2 className="text-slate-900 font-semibold text-sm">Targets</h2>
        <span className="text-xs text-slate-500">{files.length}</span>
      </div>

      {files.length === 0 ? (
        <div className="text-slate-500 text-sm">No targets loaded.</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {files.map((f, idx) => {
            const isActive = f.id === activeFileId;
            return (
              <li
                key={f.id}
                className={`border rounded-lg px-3 py-2 text-sm cursor-pointer select-none transition-colors ${
                  isActive ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
                onClick={() => setActiveFileId(f.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-slate-900 font-medium">{f.name}</div>
                    <div className="text-slate-500 mt-0.5 truncate text-xs">
                      #{idx} {isActive ? `(active ${activeIndex})` : ''} · {formatBytes(f.size)} · {f.type || 'unknown'}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(f.id);
                    }}
                    className="border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 px-2 py-1 text-xs rounded-md disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
