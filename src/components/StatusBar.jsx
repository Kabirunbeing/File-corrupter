import { useAppContext } from '../hooks/useAppContext';

export default function StatusBar() {
  const {
    files,
    outputFiles,
    isProcessing,
    progress,
    runScope,
    useWorker,
    cancelRequested,
    requestCancel,
    clearState,
  } = useAppContext();

  return (
    <div className="w-full max-w-6xl mx-auto px-6 pt-4">
      <div className="border border-slate-200 bg-white rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="text-slate-900 font-semibold">Status</span>
          <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Scope: {runScope}</span>
          <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Worker: {useWorker ? 'on' : 'off'}</span>
          <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Files: {files.length}</span>
          <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Outputs: {outputFiles.length}</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-slate-500">
            {isProcessing ? (
              <span className="animate-pulse">Running… {progress}%</span>
            ) : (
              <span>Ready</span>
            )}
          </div>

          {isProcessing && (
            <button
              type="button"
              onClick={requestCancel}
              disabled={cancelRequested}
              className="rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 px-3 py-1 disabled:opacity-40"
            >
              {cancelRequested ? 'Canceling…' : 'Cancel'}
            </button>
          )}

          <button
            type="button"
            onClick={clearState}
            disabled={isProcessing}
            className="rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-1 disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
