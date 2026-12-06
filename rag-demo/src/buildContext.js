export const buildContext = (chunks) => {
  return chunks.map(
    (chunk) =>
      'Source: ' +
      chunk.payload.source +
      '\n\n' +
      'Context: ' +
      chunk.payload.text +
      '\n\n' +
      'PageNumber: ' +
      chunk.payload.pageNumber +
      '\n\n',
  );
};
