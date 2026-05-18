import { AppProvider } from './store/AppContext';
import FileUpload from './components/FileUpload';
import MutationControls from './components/MutationControls';
import LogViewer from './components/LogViewer';
import OutputList from './components/OutputList';
import TargetList from './components/TargetList';
import StatusBar from './components/StatusBar';
import HexInspector from './components/HexInspector';
import { useCallback } from 'react';

function App() {
  const scrollToId = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <AppProvider>
      <div className="min-h-screen bg-white text-slate-900 flex flex-col">
        <StatusBar />

        <header className="bg-white">
          <div className="max-w-6xl mx-auto px-6 pt-10 pb-8 text-center">
            <div className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <p className="text-xs tracking-[0.35em] text-slate-500 uppercase">Binary Mutation Lab</p>
              <h1 className="mt-4 text-4xl md:text-6xl font-semibold tracking-tight text-slate-900">
                Mutate files without a backend.
              </h1>
              <p className="mt-4 text-slate-600 text-sm md:text-base max-w-2xl mx-auto">
                Upload local files, run an ordered mutation pipeline, inspect bytes, and download every output — entirely in the browser.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToId('upload')}
                  className="rounded-xl bg-slate-900 text-white hover:bg-slate-800 px-5 py-3 text-sm font-medium transition-colors"
                >
                  Upload targets
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('controls')}
                  className="rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 px-5 py-3 text-sm font-medium transition-colors"
                >
                  Configure pipeline
                </button>
                <button
                  type="button"
                  onClick={() => scrollToId('terminal')}
                  className="rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 px-5 py-3 text-sm font-medium transition-colors"
                >
                  Open terminal
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
                <span className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50">Seedable</span>
                <span className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50">Worker mode</span>
                <span className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50">ZIP outputs</span>
                <span className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50">No server</span>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 px-6 pb-10 flex-grow">
          <div className="md:col-span-7 flex flex-col gap-6">
            <section id="upload" className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <FileUpload />
            </section>

            <section className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <TargetList />
            </section>

            <section className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <OutputList />
            </section>
          </div>

          <div className="md:col-span-5 flex flex-col gap-6">
            <section id="controls" className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <MutationControls />
            </section>

            <section className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <HexInspector />
            </section>

            <section id="terminal" className="motion-reduce:animate-none motion-safe:animate-[fadeInUp_650ms_ease-out_both]">
              <LogViewer />
            </section>
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-6 text-xs text-slate-500 flex items-center justify-between">
            <span>Built by Kabeer</span>
            <span className="hidden sm:inline">All processing happens locally in your browser.</span>
          </div>
        </footer>
      </div>
    </AppProvider>
  );
}

export default App;
