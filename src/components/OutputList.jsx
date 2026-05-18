import { useAppContext } from '../hooks/useAppContext';
import { downloadBlob } from '../utils/fileHelpers';
import JSZip from 'jszip';

export default function OutputList() {
  const { outputFiles } = useAppContext();

  if (outputFiles.length === 0) return null;

  const downloadAllZip = async () => {
    const zip = new JSZip();
    for (const f of outputFiles) {
      zip.file(f.name, f.blob);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `binary-mutation-lab_outputs_${Date.now()}.zip`);
  };

  return (
    <div className="bg-white p-4 border border-slate-200 rounded-xl transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="text-slate-900 font-semibold text-sm">Outputs</h2>
          <p className="text-slate-500 text-xs mt-0.5">Mutated files ready to download</p>
        </div>
        <button
          type="button"
          onClick={downloadAllZip}
          className="rounded-lg bg-slate-900 text-white hover:bg-slate-800 px-3 py-2 text-sm"
        >
          Download all (.zip)
        </button>
      </div>

      <ul className="flex flex-col gap-2">
        {outputFiles.map((file, i) => (
          <li key={i} className="flex flex-row justify-between items-center px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors transition-transform duration-200 ease-out hover:-translate-y-0.5">
            <div className="flex flex-col overflow-hidden min-w-0">
              <span className="text-slate-900 font-medium truncate">{file.name}</span>
              <span className="text-xs text-slate-500">{(file.size / 1024).toFixed(2)} KB</span>
            </div>
            <button 
              onClick={() => downloadBlob(file.blob, file.name)}
              className="rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-1.5 text-sm"
            >
              Download
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}