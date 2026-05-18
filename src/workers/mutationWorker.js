import { runMutationPipeline } from '../controllers/mutationRunner.js';

let cancelled = false;

self.onmessage = async (e) => {
  const msg = e.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.kind === 'cancel') {
    cancelled = true;
    return;
  }

  if (msg.kind !== 'run') return;

  const { jobId, buffer, mutationTypes, intensity, pipelineOptions } = msg;
  cancelled = false;

  try {
    const result = await runMutationPipeline(
      buffer,
      mutationTypes,
      intensity,
      (level, message) => {
        self.postMessage({ kind: 'log', jobId, level, message });
      },
      {
        ...(pipelineOptions || {}),
        onProgress: (pct) => self.postMessage({ kind: 'progress', jobId, pct }),
        shouldCancel: () => cancelled,
      },
    );

    const outBuffer = result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength);
    self.postMessage({ kind: 'done', jobId, buffer: outBuffer }, [outBuffer]);
  } catch (err) {
    self.postMessage({ kind: 'error', jobId, message: err?.message ?? String(err) });
  }
};
