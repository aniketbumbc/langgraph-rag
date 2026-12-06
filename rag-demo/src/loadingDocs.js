import { readFile } from 'node:fs/promises';

const filePath = './docs/AI_System_Design_Guide_Codebasics.pdf';

export const loadDocument = async () => {
  try {
    const fileData = await readFile(filePath);
    console.log('File loaded successfully:', fileData);
    return fileData;
  } catch (error) {
    console.error('Error loading file:', error);
  }
};
