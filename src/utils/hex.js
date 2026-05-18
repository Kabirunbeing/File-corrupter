// utils/hex.js

export const bytesToHex = (bytes) => {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
    if (i !== bytes.length - 1) out += ' ';
  }
  return out;
};

export const hexPreview = (uint8, count = 64) => {
  const len = uint8.length;
  const head = uint8.slice(0, Math.min(count, len));
  const tail = uint8.slice(Math.max(0, len - count));
  return {
    head: bytesToHex(head),
    tail: bytesToHex(tail),
    length: len,
  };
};
