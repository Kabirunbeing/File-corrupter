import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { runMutationPipeline, mutationMap } from '../controllers/mutationRunner';
import { useMutationWorker } from '../hooks/useMutationWorker';
import { bufferToBlob, downloadBlob, formatNewFilename } from '../utils/fileHelpers';
import { hexPreview } from '../utils/hex';

export default function MutationControls() {
  const { 
    files, 
    activeFileId,
    selectedMutations, setSelectedMutations,
    intensity, setIntensity, 
    iterations, setIterations,
    seedEnabled, setSeedEnabled,
    seed, setSeed,
    useWorker, setUseWorker,
    runScope, setRunScope,
    mutationOptions, setMutationOptions,
    isProcessing, setIsProcessing, 
    addLog, addOutputFile, progress, setProgress,
    cancelRequested, resetCancel
  } = useAppContext();

  const { run: runInWorker, cancel: cancelWorker } = useMutationWorker();

  const configFileRef = useRef(null);

  const [seqNo] = useState(() => Math.floor(Math.random() * 99999));
  const cancelRef = useRef(cancelRequested);

  useEffect(() => {
    cancelRef.current = cancelRequested;
    if (cancelRequested && useWorker) cancelWorker();
  }, [cancelRequested, useWorker, cancelWorker]);

  const mutationKeys = useMemo(() => Object.keys(mutationMap), []);

  const presets = useMemo(() => {
    return [
      {
        id: 'gentle_fuzz',
        name: 'Gentle fuzz',
        description: 'Small random noise with minimal structure damage.',
        config: {
          selectedMutations: ['randomByte', 'byteSwap'],
          intensity: 12,
          iterations: 1,
          mutationOptions: {
            headerBytes: 256,
            footerBytesMax: 512,
            insertionChunkBytesMax: 256,
            insertionChunkCountMax: 5,
            removalMaxPercent: 10,
          },
        },
      },
      {
        id: 'header_smash',
        name: 'Header smash',
        description: 'Aggressive header corruption (good for format breakage).',
        config: {
          selectedMutations: ['headerCorruption', 'randomByte', 'byteSwap'],
          intensity: 55,
          iterations: 1,
          mutationOptions: {
            headerBytes: 2048,
            footerBytesMax: 512,
            insertionChunkBytesMax: 512,
            insertionChunkCountMax: 8,
            removalMaxPercent: 15,
          },
        },
      },
      {
        id: 'chunk_chaos',
        name: 'Chunk chaos',
        description: 'Insertion/removal heavy mutations for wild output.',
        config: {
          selectedMutations: ['chunkInsertion', 'chunkRemoval', 'byteSwap', 'randomByte'],
          intensity: 65,
          iterations: 2,
          mutationOptions: {
            headerBytes: 256,
            footerBytesMax: 1024,
            insertionChunkBytesMax: 2048,
            insertionChunkCountMax: 15,
            removalMaxPercent: 35,
          },
        },
      },
      {
        id: 'metadata_haze',
        name: 'Metadata haze',
        description: 'Targets early and late regions + metadata-like noise.',
        config: {
          selectedMutations: ['metadataNoise', 'footerTruncation', 'randomByte'],
          intensity: 35,
          iterations: 1,
          mutationOptions: {
            headerBytes: 1024,
            footerBytesMax: 4096,
            insertionChunkBytesMax: 512,
            insertionChunkCountMax: 6,
            removalMaxPercent: 20,
          },
        },
      },
    ];
  }, []);

  const [presetId, setPresetId] = useState('');

  const applyPreset = (id) => {
    const preset = presets.find((p) => p.id === id);
    if (!preset) return;

    const nextMutations = (preset.config.selectedMutations || []).filter((k) => mutationMap[k]);
    setSelectedMutations(nextMutations);
    setIntensity(Number(preset.config.intensity ?? 25));
    setIterations(Number(preset.config.iterations ?? 1));
    if (preset.config.mutationOptions) {
      setMutationOptions((prev) => ({ ...prev, ...preset.config.mutationOptions }));
    }
    addLog('INFO', `Preset applied: ${preset.name}`);
  };

  const toggleMutation = (key) => {
    setSelectedMutations((prev) => {
      if (prev.includes(key)) return prev.filter((x) => x !== key);
      return [...prev, key];
    });
  };

  const moveMutation = (key, dir) => {
    setSelectedMutations((prev) => {
      const idx = prev.indexOf(key);
      if (idx === -1) return prev;
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[nextIdx];
      copy[nextIdx] = tmp;
      return copy;
    });
  };

  const handleMutation = async () => {
    if (files.length === 0) {
      addLog('WARN', 'ERR: NO TARGET FILES ACQUIRED.');
      return;
    }
    if (!selectedMutations || selectedMutations.length === 0) {
      addLog('WARN', 'ERR: NO MUTATION STEPS SELECTED.');
      return;
    }

    resetCancel();
    setIsProcessing(true);
    setProgress(0);

    const seedValue = seedEnabled ? seed : undefined;
    addLog('INFO', `INITIALIZING SEQUENCE #${seqNo} | steps=${selectedMutations.length} | iter=${iterations} | seed=${seedValue ?? 'random'} | worker=${useWorker ? 'ON' : 'OFF'}`);

    const targets = runScope === 'active'
      ? files.filter((f) => f.id === activeFileId)
      : files;

    if (runScope === 'active' && targets.length === 0) {
      addLog('WARN', 'ERR: ACTIVE TARGET NOT SET. SELECT A FILE IN [ TARGETS ].');
      setIsProcessing(false);
      return;
    }

    const totalTargets = targets.length;

    for (let fileIndex = 0; fileIndex < targets.length; fileIndex++) {
      const fileObj = targets[fileIndex];
      addLog('INFO', `> TARGET LOCKED: ${fileObj.name}`);

      const mapProgress = (pct) => {
        const overall = Math.round(((fileIndex + pct / 100) / totalTargets) * 100);
        setProgress(overall);
      };

      try {
        let mutated;
        if (useWorker) {
          const transferable = fileObj.buffer.slice(0);
          mutated = await runInWorker({
            buffer: transferable,
            mutationTypes: selectedMutations,
            intensity,
            pipelineOptions: {
              seed: seedValue ? `${seedValue}:${fileObj.id}` : undefined,
              iterations,
              mutationOptions,
            },
            onLog: addLog,
            onProgress: mapProgress,
          });
        } else {
          mutated = await runMutationPipeline(
            fileObj.buffer,
            selectedMutations,
            intensity,
            addLog,
            {
              seed: seedValue ? `${seedValue}:${fileObj.id}` : undefined,
              iterations,
              mutationOptions,
              onProgress: mapProgress,
              shouldCancel: () => cancelRef.current,
            },
          );
        }

        const blob = bufferToBlob(mutated, fileObj.type);
        const newName = formatNewFilename(fileObj.name);

        addOutputFile({
          name: newName,
          blob,
          size: mutated.length,
          sourceFileId: fileObj.id,
          sourceName: fileObj.name,
          createdAt: new Date().toISOString(),
          preview: hexPreview(mutated),
          recipe: {
            mutations: selectedMutations,
            intensity,
            iterations,
            seed: seedValue ?? null,
            worker: useWorker,
            mutationOptions,
          },
        });

        addLog('SUCCESS', `> DATA COMPROMISED: ${fileObj.name}`);
      } catch (e) {
        addLog('ERROR', `> TARGET FAILED: ${fileObj.name} :: ${e?.message ?? String(e)}`);
      }

      if (cancelRef.current) {
        addLog('WARN', 'SEQUENCE ABORTED BY OPERATOR.');
        break;
      }
    }

    setProgress(100);
    setTimeout(() => {
      setIsProcessing(false);
      setProgress(0);
      addLog('SUCCESS', 'SEQUENCE TERMINATED. AWAITING NEW DIRECTIVE.');
    }, 350);
  };

  const downloadSessionReport = () => {
    const report = {
      app: 'Binary Mutation Lab',
      createdAt: new Date().toISOString(),
      config: {
        runScope,
        useWorker,
        selectedMutations,
        intensity,
        iterations,
        seedEnabled,
        seed: seedEnabled ? seed : null,
        mutationOptions,
      },
      files: files.map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.type })),
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `binary-mutation-lab_report_${Date.now()}.json`);
  };

  const exportConfig = () => {
    const config = {
      app: 'Binary Mutation Lab',
      exportedAt: new Date().toISOString(),
      config: {
        runScope,
        useWorker,
        selectedMutations,
        intensity,
        iterations,
        seedEnabled,
        seed: seedEnabled ? seed : null,
        mutationOptions,
      },
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `binary-mutation-lab_config_${Date.now()}.json`);
  };

  const importConfigFromFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const cfg = parsed?.config;
      if (!cfg || typeof cfg !== 'object') throw new Error('Invalid config: missing config object');

      if (cfg.runScope === 'all' || cfg.runScope === 'active') setRunScope(cfg.runScope);
      if (typeof cfg.useWorker === 'boolean') setUseWorker(cfg.useWorker);
      if (Array.isArray(cfg.selectedMutations)) {
        setSelectedMutations(cfg.selectedMutations.filter((k) => mutationMap[k]));
      }
      if (Number.isFinite(cfg.intensity)) setIntensity(Number(cfg.intensity));
      if (Number.isFinite(cfg.iterations)) setIterations(Number(cfg.iterations));
      if (typeof cfg.seedEnabled === 'boolean') setSeedEnabled(cfg.seedEnabled);
      if (typeof cfg.seed === 'string') setSeed(cfg.seed);
      if (cfg.seed === null) setSeed('');

      if (cfg.mutationOptions && typeof cfg.mutationOptions === 'object') {
        setMutationOptions((prev) => ({ ...prev, ...cfg.mutationOptions }));
      }

      addLog('SUCCESS', 'Config imported.');
    } catch (e) {
      addLog('ERROR', `Config import failed: ${e?.message ?? String(e)}`);
    } finally {
      if (configFileRef.current) configFileRef.current.value = '';
    }
  };

  return (
    <div className="bg-white p-5 border border-slate-200 rounded-xl flex flex-col gap-5 relative transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm">
      <div className="absolute top-0 right-0 p-3 text-slate-400 text-xs select-none pointer-events-none">
        Seq #{seqNo}
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-900">Mutation settings</h2>
        <p className="text-xs text-slate-500 mt-1">Build a pipeline, run it on all files or just the active one.</p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-slate-600 font-medium">Preset</label>
        <div className="flex items-center gap-2">
          <select
            className="flex-1 bg-white border border-slate-200 text-slate-900 rounded-lg p-2 outline-none focus:border-slate-400 text-sm"
            value={presetId}
            onChange={(e) => {
              const id = e.target.value;
              setPresetId(id);
              if (id) applyPreset(id);
            }}
            disabled={isProcessing}
          >
            <option value="">Choose a preset…</option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={isProcessing || !presetId}
            onClick={() => applyPreset(presetId)}
            className="rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-2 text-sm disabled:opacity-40"
          >
            Apply
          </button>
        </div>
        {presetId ? (
          <div className="text-xs text-slate-500">
            {presets.find((p) => p.id === presetId)?.description}
          </div>
        ) : null}
      </div>
      
      <div className="flex flex-col gap-2">
        <label className="text-xs text-slate-600 font-medium">Target scope</label>
        <select
          className="bg-white border border-slate-200 text-slate-900 rounded-lg p-2 outline-none focus:border-slate-400 text-sm"
          value={runScope}
          onChange={(e) => setRunScope(e.target.value)}
          disabled={isProcessing}
        >
          <option value="all">All loaded targets</option>
          <option value="active">Active target only</option>
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-slate-600 font-medium">Pipeline (ordered)</label>
        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          {mutationKeys.map((key) => {
            const idx = selectedMutations.indexOf(key);
            const enabled = idx !== -1;
            return (
              <div key={key} className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-100 last:border-b-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs text-slate-400 w-8">{enabled ? String(idx + 1).padStart(2, '0') : '—'}</span>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => toggleMutation(key)}
                    disabled={isProcessing}
                    className="accent-slate-900"
                  />
                  <span className={`truncate text-sm ${enabled ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>{key}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!enabled || isProcessing || idx === 0}
                    onClick={() => moveMutation(key, -1)}
                    className="rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 px-2 py-1 text-xs disabled:opacity-30"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    disabled={!enabled || isProcessing || idx === selectedMutations.length - 1}
                    onClick={() => moveMutation(key, 1)}
                    className="rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 px-2 py-1 text-xs disabled:opacity-30"
                  >
                    ▼
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-slate-600 font-medium flex justify-between">
          <span>Intensity</span>
          <span className="text-slate-900">{intensity}%</span>
        </label>
        <input 
          type="range" 
          min="1" 
          max="100" 
          value={intensity}
          onChange={(e) => setIntensity(Number(e.target.value))}
          disabled={isProcessing}
          className="accent-slate-900 w-full h-1 bg-slate-200 appearance-none rounded-full outline-none"
        />
        <div className="w-full flex justify-between text-xs text-slate-500">
          <span>Subtle</span>
          <span>Destructive</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label className="text-xs text-slate-600 font-medium">Iterations</label>
          <input
            type="number"
            min={1}
            max={25}
            value={iterations}
            onChange={(e) => setIterations(Number(e.target.value))}
            disabled={isProcessing}
            className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs text-slate-600 font-medium">Execution</label>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setUseWorker((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-sm transition-colors ${useWorker ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
          >
            {useWorker ? 'Web worker: on' : 'Web worker: off'}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs text-slate-600 font-medium">Deterministic seed</label>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={seedEnabled}
            onChange={(e) => setSeedEnabled(e.target.checked)}
            disabled={isProcessing}
            className="accent-slate-900"
          />
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            disabled={!seedEnabled || isProcessing}
            placeholder="lab-seed"
            className="flex-1 bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400 disabled:opacity-40"
          />
        </div>
      </div>

      <div className="border border-slate-200 bg-slate-50 rounded-xl p-4">
        <div className="text-xs text-slate-700 font-semibold mb-3">Advanced knobs</div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-600">Header bytes</label>
            <input
              type="number"
              min={0}
              max={8192}
              value={mutationOptions.headerBytes}
              onChange={(e) => setMutationOptions((p) => ({ ...p, headerBytes: Number(e.target.value) }))}
              disabled={isProcessing}
              className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-600">Footer max bytes</label>
            <input
              type="number"
              min={0}
              max={16384}
              value={mutationOptions.footerBytesMax}
              onChange={(e) => setMutationOptions((p) => ({ ...p, footerBytesMax: Number(e.target.value) }))}
              disabled={isProcessing}
              className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-600">Insert chunk max bytes</label>
            <input
              type="number"
              min={1}
              max={65536}
              value={mutationOptions.insertionChunkBytesMax}
              onChange={(e) => setMutationOptions((p) => ({ ...p, insertionChunkBytesMax: Number(e.target.value) }))}
              disabled={isProcessing}
              className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-600">Insert chunk count max</label>
            <input
              type="number"
              min={1}
              max={100}
              value={mutationOptions.insertionChunkCountMax}
              onChange={(e) => setMutationOptions((p) => ({ ...p, insertionChunkCountMax: Number(e.target.value) }))}
              disabled={isProcessing}
              className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
            />
          </div>

          <div className="flex flex-col gap-2 col-span-2">
            <label className="text-xs text-slate-600">Removal cap percent</label>
            <input
              type="number"
              min={0}
              max={95}
              value={mutationOptions.removalMaxPercent}
              onChange={(e) => setMutationOptions((p) => ({ ...p, removalMaxPercent: Number(e.target.value) }))}
              disabled={isProcessing}
              className="bg-white border border-slate-200 text-slate-900 p-2 text-sm rounded-lg outline-none focus:border-slate-400"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 relative">
        <button 
          onClick={handleMutation}
          disabled={isProcessing || files.length === 0 || selectedMutations.length === 0}
          className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-semibold py-3 transition-colors"
        >
          <span className="relative z-10">{isProcessing ? 'Running…' : 'Run mutation pipeline'}</span>
        </button>
        {isProcessing && (
          <div className="absolute bottom-0 left-0 h-1 bg-slate-300 transition-all duration-100" style={{ width: `${progress}%` }}></div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={downloadSessionReport}
          disabled={isProcessing}
          className="rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-2 text-sm disabled:opacity-40"
        >
          Download report
        </button>
        <button
          type="button"
          onClick={exportConfig}
          disabled={isProcessing}
          className="rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-2 text-sm disabled:opacity-40"
        >
          Export config
        </button>
        <button
          type="button"
          onClick={() => configFileRef.current?.click()}
          disabled={isProcessing}
          className="rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 px-3 py-2 text-sm disabled:opacity-40"
        >
          Import config
        </button>
        <input
          ref={configFileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => importConfigFromFile(e.target.files?.[0] || null)}
        />
      </div>
    </div>
  );
}
