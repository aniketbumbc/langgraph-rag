import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFParse } from 'pdf-parse';

const filePath = path.join(import.meta.dirname, 'docs', 'AI_System_Design_Guide_Codebasics.pdf');

export const loadDocument = async () => {
  try {
    const fileData = await readFile(filePath);
    const parser = new PDFParse({ data: fileData });
    const result = await parser.getText();
    await parser.destroy();
    console.log(`Loaded ${result.total} pages. Preview:\n`, result.text.slice(0, 500));
    return {
      source: path.basename(filePath),
      text: result.text,
      pages: result.pages,
      totalPages: result.total,
    };
  } catch (error) {
    console.error('Error loading file:', error);
  }
};
