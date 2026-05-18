import { 
  randomByteMutation, 
  byteSwap, 
  chunkInsertion, 
  chunkRemoval, 
  headerCorruption, 
  footerTruncation, 
  metadataNoiseInjection, 
  mixedMutation 
} from '../mutations/methods.js';

import { createRng } from '../utils/rng.js';

export const mutationMap = {
  randomByte: randomByteMutation,
  byteSwap: byteSwap,
  chunkInsertion: chunkInsertion,
  chunkRemoval: chunkRemoval,
  headerCorruption: headerCorruption,
  footerTruncation: footerTruncation,
  metadataNoise: metadataNoiseInjection,
  mixed: mixedMutation,
};

export const runMutationPipeline = async (
  fileBuffer,
  mutationTypes,
  intensity,
  logCallback,
  pipelineOptions = {},
) => {
  const log = typeof logCallback === 'function' ? logCallback : () => {};
  const {
    seed,
    iterations = 1,
    mutationOptions = {},
    onProgress,
    shouldCancel,
  } = pipelineOptions ?? {};

  const iterCount = Math.max(1, Math.floor(iterations));
  const rng = seed === undefined || seed === null || seed === '' ? Math.random : createRng(seed);

  log('INFO', `Starting mutation pipeline | intensity=${intensity}% | iterations=${iterCount} | seed=${seed ?? 'random'}`);

  // Safety: never touch the original uploaded buffer; always operate on a clone.
  let currentBuffer = new Uint8Array(fileBuffer).slice();

  if (!mutationTypes || mutationTypes.length === 0) {
    log('WARN', 'No mutation types selected, returning original clone.');
    return currentBuffer;
  }

  const totalSteps = iterCount * mutationTypes.length;
  let completed = 0;

  const reportProgress = (pct) => {
    if (typeof onProgress === 'function') onProgress(pct);
  };

  for (let iter = 1; iter <= iterCount; iter++) {
    for (const type of mutationTypes) {
      if (typeof shouldCancel === 'function' && shouldCancel()) {
        log('WARN', 'Cancellation requested. Stopping pipeline.');
        return currentBuffer;
      }

      const mutator = mutationMap[type];
      if (!mutator) {
        log('WARN', `Mutation type ${type} not found!`);
        completed += 1;
        reportProgress(Math.round((completed / totalSteps) * 100));
        continue;
      }

      log('INFO', `Applying ${type} [iter ${iter}/${iterCount}]...`);
      try {
        currentBuffer = mutator(currentBuffer, intensity, rng, mutationOptions);
        log('SUCCESS', `${type} applied.`);
      } catch (e) {
        log('ERROR', `Failed while applying ${type}: ${e?.message ?? String(e)}`);
      }

      completed += 1;
      reportProgress(Math.round((completed / totalSteps) * 100));
    }
  }

  log('SUCCESS', 'Mutation pipeline completed.');
  return currentBuffer;
};
