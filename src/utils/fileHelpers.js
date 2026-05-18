// fileHelpers.js

export const bufferToBlob = (buffer, type) => {
  return new Blob([buffer], { type });
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const formatNewFilename = (originalName) => {
  const lastDot = originalName.lastIndexOf('.');
  if (lastDot === -1) return `${originalName}_mutated`;
  return `${originalName.substring(0, lastDot)}_mutated${originalName.substring(lastDot)}`;
};
