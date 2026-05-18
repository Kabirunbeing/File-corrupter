// mutations/methods.js

// Safety contract: each mutation
// - accepts a Uint8Array
// - returns a NEW Uint8Array
// - never mutates the input

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const toIntensity = (intensity) => clamp(Number.isFinite(intensity) ? intensity : 50, 0, 100);

const defaultOptions = {
  headerBytes: 256,
  footerBytesMax: 512,
  insertionChunkBytesMax: 512,
  insertionChunkCountMax: 10,
  removalMaxPercent: 25,
};

const fillRandom = (arr, rng) => {
  for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(rng() * 256);
};

export const randomByteMutation = (input, intensity, rng = Math.random) => {
  const pct = toIntensity(intensity) / 100;
  const out = input.slice();
  const count = Math.floor(out.length * pct);
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * out.length);
    out[idx] = Math.floor(rng() * 256);
  }
  return out;
};

export const byteSwap = (input, intensity, rng = Math.random) => {
  const pct = toIntensity(intensity) / 100;
  const out = input.slice();
  const swaps = Math.floor((out.length / 2) * pct);
  for (let i = 0; i < swaps; i++) {
    const a = Math.floor(rng() * out.length);
    const b = Math.floor(rng() * out.length);
    const tmp = out[a];
    out[a] = out[b];
    out[b] = tmp;
  }
  return out;
};

export const chunkInsertion = (input, intensity, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity) / 100;
  const opts = { ...defaultOptions, ...options };

  const outLen = input.length;
  if (outLen === 0) return input.slice();

  const chunkCount = clamp(Math.ceil(opts.insertionChunkCountMax * pct), 1, opts.insertionChunkCountMax);
  const chunks = [];
  let newLen = input.length;

  for (let i = 0; i < chunkCount; i++) {
    const chunkSize = clamp(Math.floor(rng() * opts.insertionChunkBytesMax), 1, opts.insertionChunkBytesMax);
    const data = new Uint8Array(chunkSize);
    fillRandom(data, rng);
    const index = Math.floor(rng() * (input.length + 1));
    chunks.push({ index, data });
    newLen += chunkSize;
  }

  chunks.sort((a, b) => a.index - b.index);

  const result = new Uint8Array(newLen);
  let oldIdx = 0;
  let newIdx = 0;

  for (const chunk of chunks) {
    const copyEnd = clamp(chunk.index, 0, input.length);
    if (copyEnd > oldIdx) {
      const slice = input.slice(oldIdx, copyEnd);
      result.set(slice, newIdx);
      newIdx += slice.length;
      oldIdx = copyEnd;
    }

    result.set(chunk.data, newIdx);
    newIdx += chunk.data.length;
  }

  if (oldIdx < input.length) {
    const tail = input.slice(oldIdx);
    result.set(tail, newIdx);
  }

  return result;
};

export const chunkRemoval = (input, intensity, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity) / 100;
  const opts = { ...defaultOptions, ...options };
  if (input.length <= 1) return input.slice();

  const maxRemovePct = clamp(opts.removalMaxPercent / 100, 0, 0.95);
  const removePct = Math.min(pct, maxRemovePct);
  const removeLen = Math.floor(input.length * removePct);
  if (removeLen <= 0) return input.slice();
  if (removeLen >= input.length) return input.slice(0, 1);

  const startMax = input.length - removeLen;
  const start = Math.floor(rng() * startMax);
  const result = new Uint8Array(input.length - removeLen);
  result.set(input.slice(0, start), 0);
  result.set(input.slice(start + removeLen), start);
  return result;
};

export const headerCorruption = (input, intensity = 100, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity) / 100;
  const opts = { ...defaultOptions, ...options };
  const out = input.slice();
  const headerBytes = clamp(opts.headerBytes, 0, out.length);
  if (headerBytes === 0) return out;

  const corruptCount = clamp(Math.floor(headerBytes * pct), 1, headerBytes);
  for (let i = 0; i < corruptCount; i++) {
    const idx = Math.floor(rng() * headerBytes);
    out[idx] = Math.floor(rng() * 256);
  }
  return out;
};

export const footerTruncation = (input, intensity = 50, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity) / 100;
  const opts = { ...defaultOptions, ...options };
  if (input.length <= 1) return input.slice();

  const dynamic = Math.floor(input.length * 0.12 * pct);
  const jitter = Math.floor(rng() * Math.max(1, Math.floor(dynamic * 0.35)));
  const truncateLen = clamp(dynamic + jitter, 1, Math.min(opts.footerBytesMax, input.length - 1));
  return input.slice(0, input.length - truncateLen);
};

export const metadataNoiseInjection = (input, intensity, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity) / 100;
  const opts = { ...defaultOptions, ...options };
  const out = input.slice();
  if (out.length === 0) return out;

  const headerBytes = clamp(opts.headerBytes, 0, out.length);
  const footerReserve = clamp(opts.footerBytesMax, 0, out.length);
  const start = headerBytes;
  const end = Math.max(start, out.length - footerReserve);
  const regionLen = Math.max(0, end - start);
  if (regionLen === 0) return out;

  const noiseCount = Math.floor(out.length * 0.02 * pct);
  for (let i = 0; i < noiseCount; i++) {
    const idx = start + Math.floor(rng() * regionLen);
    out[idx] = Math.floor(rng() * 256);
  }
  return out;
};

export const mixedMutation = (input, intensity, rng = Math.random, options = {}) => {
  const pct = toIntensity(intensity);
  let out = randomByteMutation(input, pct, rng);
  out = byteSwap(out, pct, rng);
  if (rng() > 0.5) out = headerCorruption(out, pct, rng, options);
  if (rng() > 0.6) out = metadataNoiseInjection(out, pct, rng, options);
  return out;
};
