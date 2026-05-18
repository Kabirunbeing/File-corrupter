import { useEffect, useRef } from 'react';

const createJobId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
};

export const useMutationWorker = () => {
  const workerRef = useRef(null);

  const ensureWorker = () => {
    if (workerRef.current) return workerRef.current;
    workerRef.current = new Worker(new URL('../workers/mutationWorker.js', import.meta.url), { type: 'module' });
    return workerRef.current;
  };

  const terminate = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  };

  useEffect(() => terminate, []);

  const run = ({
    buffer,
    mutationTypes,
    intensity,
    pipelineOptions,
    onLog,
    onProgress,
  }) => {
    const worker = ensureWorker();
    const jobId = createJobId();

    return new Promise((resolve, reject) => {
      const onMessage = (e) => {
        const msg = e.data;
        if (!msg || msg.jobId !== jobId) return;

        if (msg.kind === 'log') {
          onLog?.(msg.level, msg.message);
          return;
        }

        if (msg.kind === 'progress') {
          onProgress?.(msg.pct);
          return;
        }

        if (msg.kind === 'done') {
          cleanup();
          resolve(new Uint8Array(msg.buffer));
          return;
        }

        if (msg.kind === 'error') {
          cleanup();
          reject(new Error(msg.message));
        }
      };

      const onError = (err) => {
        cleanup();
        reject(err);
      };

      const cleanup = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);

      // Important: never transfer the original uploaded buffer. Always pass a clone.
      const transferable = buffer;
      worker.postMessage(
        {
          kind: 'run',
          jobId,
          buffer: transferable,
          mutationTypes,
          intensity,
          pipelineOptions,
        },
        [transferable],
      );
    });
  };

  const cancel = () => {
    try {
      workerRef.current?.postMessage({ kind: 'cancel' });
    } finally {
      // Hard-cancel by terminating (ensures we don't keep a stuck worker)
      terminate();
    }
  };

  return { run, cancel, terminate };
};
