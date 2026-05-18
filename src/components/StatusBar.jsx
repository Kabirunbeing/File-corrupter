import { useAppContext } from '../hooks/useAppContext';
import { mutationMap } from '../controllers/mutationRunner';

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
    <div className="w-full border-b border-slate-200 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/70 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-6 py-2 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 tabular-nums">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-900 font-semibold">Binary Mutation Lab</span>
          <span className="text-slate-300">•</span>
          <span><span className="text-slate-900 font-medium">{files.length}</span> targets</span>
          <span className="text-slate-300">•</span>
          <span><span className="text-slate-900 font-medium">{outputFiles.length}</span> outputs</span>
          <span className="text-slate-300">•</span>
          <span><span className="text-slate-900 font-medium">{Object.keys(mutationMap).length}</span> mutations</span>
          <span className="text-slate-300">•</span>
          <span>scope <span className="text-slate-900 font-medium">{runScope}</span></span>
          <span className="text-slate-300">•</span>
          <span>worker <span className="text-slate-900 font-medium">{useWorker ? 'on' : 'off'}</span></span>
          {isProcessing ? (
            <>
              <span className="text-slate-300">•</span>
              <span className="animate-pulse">running <span className="text-slate-900 font-medium">{progress}%</span></span>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {isProcessing && (
            <button
              type="button"
              onClick={requestCancel}
              disabled={cancelRequested}
              className="rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 px-3 py-1 disabled:opacity-40 transition-colors"
            >
              {cancelRequested ? 'Canceling…' : 'Cancel'}
            </button>
          )}

          <button
            type="button"
            onClick={clearState}
            disabled={isProcessing}
            className="rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-1 disabled:opacity-40 transition-colors"
          >
            Clear
          </button>

          <span className="hidden sm:inline text-slate-400 pl-2">Built by Kabeer</span>
        </div>
      </div>
    </div>
  );
}
