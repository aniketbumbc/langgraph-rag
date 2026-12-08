import { splitText } from './chunkDocs.js';

// ---------- Section-level chunking ----------
// Idea: find the headings, keep each section together as one chunk,
// and only split a section when it is bigger than maxChunkSize.
// Every chunk starts with its section title, so even the 3rd part of a long
// section still matches questions about that section.
//
// Steps:
// 1. join all pages into one text (sections may cross page breaks)
// 2. find heading lines
// 3. cut the text into sections at each heading
// 4. merge very small sections into the one before
// 5. split big sections with splitText(), add the title to every chunk
//
// Input: cleaned pages from cleanPages() -> [{ pageNumber, text }]
// Output: [{ pageNumber, endPageNumber, section, text }] -> works with addMetadata()
//         (addMetadata only keeps `section` if you add it there)

// Spaced capitals used as labels in PDFs, e.g. "S T E P 1", "P R AC T I C E"
const SPACED_LABEL = /^(?:[A-Z0-9]{1,2} ){2,}[A-Z0-9]{1,2}$/;

// Default heading rules (PDF text has no font sizes, so we guess from the line):
// - markdown headings: "# Title"
// - "Chapter 3 ...", "Section 2 ...", "Part 1 ...", "Step 4 ..."
// - numbered headings: "01 Rate limiting", "2.3 Caching"
// - spaced labels: "S T E P 1"
const defaultIsHeading = (line) => {
  if (line.length > 100) return false;
  if (/^#{1,6}\s+\S/.test(line)) return true;
  if (/^(chapter|section|part|step)\s+\d+\b/i.test(line)) return true;
  if (/^(\d{2}|\d+(\.\d+)+)\s+[A-Z][^.!?]*$/.test(line)) return true;
  if (SPACED_LABEL.test(line)) return true;
  return false;
};

// "S T E P 1" -> "STEP 1" (best effort: drop single spaces between capitals)
const cleanTitle = (line) =>
  SPACED_LABEL.test(line)
    ? line.replace(/ (?=[A-Z])/g, '').replace(/([A-Z])(\d)/g, '$1 $2')
    : line.replace(/^#{1,6}\s+/, '');

export const sectionChunkDocument = (
  pages,
  {
    maxChunkSize = 2000, // split sections bigger than this
    overlap = 200, // overlap when a section is split
    minSectionSize = 200, // smaller sections are merged into the one before
    isHeading = defaultIsHeading, // pass your own rule for other documents
  } = {},
) => {
  // Step 1: one text + where each page starts
  let fullText = '';
  const pageStarts = [];
  for (const page of pages) {
    pageStarts.push({ pageNumber: page.pageNumber, start: fullText.length });
    fullText += page.text + '\n\n';
  }
  const pageAt = (pos) => pageStarts.findLast((p) => p.start <= pos).pageNumber;

  // Step 2: find headings -> [{ title, start }]
  const headings = [];
  const lines = [...fullText.matchAll(/[^\n]+/g)].map((m) => ({
    text: m[0].trim(),
    start: m.index,
  }));

  // page footers like "12 AI System Design · Codebasics" repeat with only the
  // number changing -> count lines with digits removed and skip repeated ones
  const pattern = (text) => text.replace(/\d+/g, '#');
  const repeats = new Map();
  for (const line of lines) {
    repeats.set(pattern(line.text), (repeats.get(pattern(line.text)) || 0) + 1);
  }

  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].text || !isHeading(lines[i].text)) continue;
    // footer/header (spaced labels like "S T E P 1/2/3" are real headings)
    if (!SPACED_LABEL.test(lines[i].text) && repeats.get(pattern(lines[i].text)) >= 3) continue;

    let title = cleanTitle(lines[i].text);
    // a spaced label ("S T E P 1") is usually followed by the real title line
    const next = lines[i + 1];
    if (SPACED_LABEL.test(lines[i].text) && next && next.text.length <= 100) {
      title += ' · ' + next.text;
    }
    headings.push({ title, start: lines[i].start });
  }

  // Step 3: cut into sections (text before the first heading has no title)
  const sections = [];
  const firstStart = headings.length ? headings[0].start : fullText.length;
  if (fullText.slice(0, firstStart).trim()) {
    sections.push({ title: null, start: 0, end: firstStart });
  }
  headings.forEach((h, i) => {
    const end = i + 1 < headings.length ? headings[i + 1].start : fullText.length;
    sections.push({ title: h.title, start: h.start, end });
  });

  // Step 4: merge tiny sections (e.g. a heading with one line) into the one before
  const merged = [];
  for (const section of sections) {
    const size = fullText.slice(section.start, section.end).trim().length;
    const prev = merged[merged.length - 1];
    if (prev && size < minSectionSize) {
      prev.end = section.end;
    } else {
      merged.push({ ...section });
    }
  }

  // Step 5: one chunk per section, or several if the section is too big
  const chunks = [];
  for (const section of merged) {
    const body = fullText.slice(section.start, section.end);
    if (!body.trim()) continue;

    // leave room for the title we add in front
    const prefix = section.title ? `Section: ${section.title}\n\n` : '';
    const size = Math.max(maxChunkSize - prefix.length, overlap + 1);
    const parts = body.trim().length <= size ? [body.trim()] : splitText(body, { chunkSize: size, overlap });

    let searchFrom = 0;
    for (const part of parts) {
      const found = body.indexOf(part, searchFrom);
      const local = found === -1 ? searchFrom : found;
      searchFrom = local + 1;
      const start = section.start + local;

      chunks.push({
        pageNumber: pageAt(start),
        endPageNumber: pageAt(start + part.length - 1),
        section: section.title,
        text: prefix + part,
      });
    }
  }

  return chunks;
};
