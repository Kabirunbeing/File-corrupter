import { AppProvider } from './store/AppContext';
import FileUpload from './components/FileUpload';
import MutationControls from './components/MutationControls';
import LogViewer from './components/LogViewer';
import OutputList from './components/OutputList';
import TargetList from './components/TargetList';
import StatusBar from './components/StatusBar';
import HexInspector from './components/HexInspector';

function App() {
  return (
    <AppProvider>
      <div className="min-h-screen bg-white text-slate-900 flex flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-5 flex items-start justify-between gap-6">
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-semibold tracking-tight truncate">Binary Mutation Lab</h1>
              <p className="text-slate-600 text-sm mt-1">
                Browser-only file mutation playground. Upload, mutate, download — no server.
              </p>
            </div>
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
              <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Local</span>
              <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Deterministic seed</span>
              <span className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50">Worker mode</span>
            </div>
          </div>
        </header>

        <StatusBar />

        <main className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 px-6 py-6 flex-grow">
          <div className="md:col-span-7 flex flex-col gap-6">
            <FileUpload />
            <TargetList />
            <OutputList />
          </div>

          <div className="md:col-span-5 flex flex-col gap-6">
            <MutationControls />
            <HexInspector />
            <LogViewer />
          </div>
        </main>
      </div>
    </AppProvider>
  );
}

export default App;
