import { createHash } from 'node:crypto';

// ---------- Step 2: clean the text ----------

// Matches bare page numbers like "3", "Page 3", "3 of 20", "3 / 20"
const PAGE_NUMBER = /^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i;

// Split into lines, collapse spaces/tabs, trim each line
const toLines = (text) =>
  text.split('\n').map((line) => line.replace(/[\t ]+/g, ' ').trim());

// Lines that appear on at least half the pages are headers/footers
const findRepeatedLines = (pages) => {
  const counts = new Map();
  for (const page of pages) {
    const uniqueLines = new Set(toLines(page.text).filter(Boolean));
    for (const line of uniqueLines) {
      counts.set(line, (counts.get(line) || 0) + 1);
    }
  }
  const minPages = Math.max(2, Math.ceil(pages.length / 2));
  return new Set(
    [...counts].filter(([, count]) => count >= minPages).map(([line]) => line)
  );
};

const cleanPageText = (text, repeatedLines) => {
  const lines = toLines(text)
    .filter((line) => !repeatedLines.has(line)) // drop headers/footers
    .filter((line) => !PAGE_NUMBER.test(line)); // drop page numbers

  return lines
    .join('\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '') // invisible chars
    .replace(/(\w)-\n(\w)/g, '$1$2') // re-join "hyphen-\nated" words
    .replace(/\n{3,}/g, '\n\n') // max one blank line
    .trim();
};

// Input: pages from loadDocument() -> [{ num, text }]
// Output: [{ pageNumber, text }] with empty pages removed
export const cleanPages = (pages) => {
  const repeatedLines = findRepeatedLines(pages);
  return pages
    .map((page) => ({
      pageNumber: page.num,
      text: cleanPageText(page.text, repeatedLines),
    }))
    .filter((page) => page.text.length > 0);
};

// ---------- Step 3: split into chunks (recursive) ----------

// Try the biggest break first: paragraph -> line -> sentence -> word -> character
const SEPARATORS = ['\n\n', '\n', '. ', ' ', ''];

// Break text into pieces that each fit in chunkSize
const splitIntoPieces = (text, chunkSize, separators = SEPARATORS) => {
  if (text.length <= chunkSize) return [text];

  const [separator, ...smallerSeparators] = separators;

  // Last resort: hard cut every chunkSize characters
  if (separator === '') {
    const pieces = [];
    for (let i = 0; i < text.length; i += chunkSize) {
      pieces.push(text.slice(i, i + chunkSize));
    }
    return pieces;
  }

  if (!text.includes(separator)) {
    return splitIntoPieces(text, chunkSize, smallerSeparators);
  }

  const parts = text.split(separator);
  return parts.flatMap((part, i) => {
    const piece = i < parts.length - 1 ? part + separator : part; // keep the separator
    return splitIntoPieces(piece, chunkSize, smallerSeparators);
  });
};

// Glue small pieces back together into chunks of up to chunkSize,
// repeating the last ~overlap characters at the start of the next chunk
const mergePieces = (pieces, chunkSize, overlap) => {
  const chunks = [];
  let current = [];
  let length = 0;

  for (const piece of pieces) {
    if (length + piece.length > chunkSize && current.length > 0) {
      chunks.push(current.join('').trim());
      // drop pieces from the front until only the overlap is left
      while (length > overlap || (length > 0 && length + piece.length > chunkSize)) {
        length -= current.shift().length;
      }
    }
    current.push(piece);
    length += piece.length;
  }
  if (current.length > 0) chunks.push(current.join('').trim());

  return chunks.filter(Boolean);
};

export const splitText = (text, { chunkSize = 800, overlap = 150 } = {}) => {
  if (overlap >= chunkSize) throw new Error('overlap must be smaller than chunkSize');
  return mergePieces(splitIntoPieces(text, chunkSize), chunkSize, overlap);
};

// Input: cleaned pages from cleanPages() -> [{ pageNumber, text }]
// Output: [{ pageNumber, text }], one entry per chunk
export const chunkPages = (pages, options) =>
  pages.flatMap((page) =>
    splitText(page.text, options).map((text) => ({ pageNumber: page.pageNumber, text }))
  );

// Join all pages into one text, split it, then find which page each chunk starts on
// (so a list that crosses a page break stays in one chunk)
export const chunkDocument = (pages, options) => {
  let fullText = '';
  const pageStarts = []; // [{ pageNumber, start }]

  for (const page of pages) {
    pageStarts.push({ pageNumber: page.pageNumber, start: fullText.length });
    fullText += page.text + '\n\n';
  }

  // page that contains a given character position
  const pageAt = (pos) => pageStarts.findLast((p) => p.start <= pos).pageNumber;

  // Cut into small pieces (<= overlap) first, then merge up to chunkSize,
  // so chunks can grow across page/paragraph breaks and overlap really works
  const { chunkSize = 2000, overlap = 300 } = options ?? {};
  if (overlap >= chunkSize) throw new Error('overlap must be smaller than chunkSize');
  const pieces = splitIntoPieces(fullText, overlap);
  const texts = mergePieces(pieces, chunkSize, overlap).filter(Boolean);

  let searchFrom = 0;
  return texts.map((text) => {
    const found = fullText.indexOf(text, searchFrom);
    const start = found === -1 ? searchFrom : found;
    searchFrom = start + 1; // chunks overlap, so move just past this start
    return {
      pageNumber: pageAt(start),
      endPageNumber: pageAt(start + text.length - 1),
      text,
    };
  });
};

// ---------- Step 4: add id + metadata ----------

// Same input -> same UUID, so re-indexing overwrites instead of duplicating
const makeId = (source, chunkIndex) => {
  const hex = createHash('sha256').update(`${source}#${chunkIndex}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
};

// Input: chunks from chunkPages() -> [{ pageNumber, text }]
// Output: [{ id, text, metadata: { source, pageNumber, chunkIndex, totalChunks, charCount } }]
export const addMetadata = (chunks, source) =>
  chunks.map((chunk, chunkIndex) => ({
    id: makeId(source, chunkIndex),
    text: chunk.text,
    metadata: {
      source,
      pageNumber: chunk.pageNumber,
      endPageNumber: chunk.endPageNumber ?? chunk.pageNumber,
      chunkIndex,
      totalChunks: chunks.length,
      charCount: chunk.text.length,
    },
  }));
