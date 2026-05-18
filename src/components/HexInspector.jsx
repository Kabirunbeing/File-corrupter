import { useMemo } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { hexPreview } from '../utils/hex';

export default function HexInspector() {
  const { files, activeFileId, outputFiles } = useAppContext();

  const active = useMemo(() => files.find((f) => f.id === activeFileId) || null, [files, activeFileId]);

  const latestOutput = useMemo(() => {
    if (!active) return null;
    const matches = outputFiles.filter((o) => o.sourceFileId === active.id);
    return matches.length ? matches[matches.length - 1] : null;
  }, [outputFiles, active]);

  const originalPreview = useMemo(() => {
    if (!active?.buffer) return null;
    return hexPreview(new Uint8Array(active.buffer));
  }, [active]);

  const mutatedPreview = latestOutput?.preview || null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm">
      <div className="flex items-center justify-between pb-2 mb-3">
        <h2 className="text-slate-900 font-semibold text-sm">Hex inspector</h2>
        <span className="text-xs text-slate-500 truncate max-w-[50%]">{active ? active.name : 'No active target'}</span>
      </div>

      {!active ? (
        <div className="text-slate-500 text-sm">Select a target to preview bytes.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs text-slate-600 mb-2">Original head / tail ({originalPreview?.length} bytes)</div>
            <pre className="text-[11px] leading-4 bg-slate-950 text-slate-100 rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-words font-mono">{originalPreview?.head}</pre>
            <div className="text-xs text-slate-400 my-2">…</div>
            <pre className="text-[11px] leading-4 bg-slate-950 text-slate-100 rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-words font-mono">{originalPreview?.tail}</pre>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs text-slate-600 mb-2">Latest mutated head / tail {mutatedPreview ? `(${mutatedPreview.length} bytes)` : '(none)'}</div>
            {mutatedPreview ? (
              <>
                <pre className="text-[11px] leading-4 bg-slate-950 text-slate-100 rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-words font-mono">{mutatedPreview.head}</pre>
                <div className="text-xs text-slate-400 my-2">…</div>
                <pre className="text-[11px] leading-4 bg-slate-950 text-slate-100 rounded-md p-3 overflow-x-auto whitespace-pre-wrap break-words font-mono">{mutatedPreview.tail}</pre>
              </>
            ) : (
              <div className="text-slate-500 text-sm">Run a sequence to generate a mutated preview.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
