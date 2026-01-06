import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import type { ParsedReport, ParsedSection } from '../types';

/**
 * Extracts text from an XLSX file, sheet by sheet.
 * @param file The XLSX file.
 * @returns A promise that resolves with the content formatted as markdown.
 */
async function parseXlsx(file: File): Promise<ParsedSection[]> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data);
  const sections: ParsedSection[] = [];
  workbook.SheetNames.forEach(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    const items = jsonData
      .map((row: any[]) => row.filter(cell => cell !== null && cell !== undefined).join(' | ').trim())
      .filter(Boolean);

    sections.push({
      title: `Sheet: ${sheetName}`,
      items,
    });
  });
  return sections;
}

/**
 * Extracts text from a PPTX file, slide by slide, including slide titles.
 * @param file The PPTX file.
 * @returns A promise that resolves with the content formatted as markdown.
 */
async function parsePptx(file: File): Promise<ParsedSection[]> {
    const zip = await JSZip.loadAsync(file);
    
    const slideFiles = Object.keys(zip.files).filter(name => name.startsWith('ppt/slides/slide') && name.endsWith('.xml'));

    slideFiles.sort((a, b) => {
        const numA = parseInt(a.match(/(\d+)\.xml$/)![1], 10);
        const numB = parseInt(b.match(/(\d+)\.xml$/)![1], 10);
        return numA - numB;
    });

    const sections: ParsedSection[] = [];
    for (const [index, slideFile] of slideFiles.entries()) {
        const slideContent = await zip.file(slideFile)!.async('string');
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(slideContent, 'application/xml');
        
        let title = '';
        const titleShapes = Array.from(xmlDoc.getElementsByTagName('p:ph')).filter(
            ph => ph.getAttribute('type') === 'title' || ph.getAttribute('type') === 'ctrTitle'
        );

        if (titleShapes.length > 0) {
            const titleShape = titleShapes[0].closest('p\\:sp, sp');
            if (titleShape) {
                const textNodes = titleShape.getElementsByTagName('a:t');
                const titleParts = [];
                for (let i = 0; i < textNodes.length; i++) {
                    const textContent = textNodes[i].textContent;
                    if(textContent) titleParts.push(textContent.trim());
                }
                title = titleParts.join(' ');
            }
        }
        
        const allTextNodes = xmlDoc.getElementsByTagName('a:t');
        const slideItems: string[] = [];
        for (let i = 0; i < allTextNodes.length; i++) {
            const text = allTextNodes[i].textContent;
            if (text && text.trim() !== '' && text.trim() !== title) { // Avoid duplicating title text
                slideItems.push(text.trim());
            }
        }
        sections.push({
          title: title ? `Slide ${index + 1}: ${title}` : `Slide ${index + 1}`,
          items: slideItems,
        });
    }

    return sections;
}

/**
 * Extracts text from a DOCX file, paragraph by paragraph.
 * @param file The DOCX file.
 * @returns A promise that resolves with the parsed sections.
 */
async function parseDocx(file: File): Promise<ParsedSection[]> {
  const zip = await JSZip.loadAsync(file);
  const documentXml = await zip.file('word/document.xml')?.async('string');
  if (!documentXml) {
    return [{ title: 'Document', items: [] }];
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(documentXml, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const items: string[] = [];

  paragraphs.forEach((paragraph) => {
    const textNodes = Array.from(paragraph.getElementsByTagName('w:t'));
    const paragraphText = textNodes.map(node => node.textContent?.trim() || '').join(' ').trim();
    if (paragraphText) {
      items.push(paragraphText);
    }
  });

  return [{ title: 'Document', items }];
}

/**
 * Parses the content of a supported file (XLSX, PPTX, or DOCX).
 * @param file The file to parse.
 * @returns A promise that resolves with the text content of the file.
 * @throws An error if the file type is not supported.
 */
export async function parseFile(file: File): Promise<ParsedReport> {
  const fileName = file.name.toLowerCase();
  if (fileName.endsWith('.xlsx')) {
    return {
      sections: await parseXlsx(file),
      language: 'English',
    };
  }
  if (fileName.endsWith('.pptx')) {
    return {
      sections: await parsePptx(file),
      language: 'English',
    };
  }
  if (fileName.endsWith('.docx')) {
    return {
      sections: await parseDocx(file),
      language: 'English',
    };
  }
  throw new Error('Unsupported file type. Please upload a .pptx, .xlsx, or .docx file.');
}
