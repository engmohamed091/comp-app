import * as XLSX from 'xlsx';
import JSZip from 'jszip';

/**
 * Extracts text from an XLSX file, sheet by sheet.
 * @param file The XLSX file.
 * @returns A promise that resolves with the content formatted as markdown.
 */
async function parseXlsx(file: File): Promise<string> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data);
  let content = '';
  workbook.SheetNames.forEach(sheetName => {
    content += `## Sheet: ${sheetName}\n\n`;
    const worksheet = workbook.Sheets[sheetName];
    const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    jsonData.forEach((row: any[]) => {
      content += row.filter(cell => cell !== null && cell !== undefined).join(' | ') + '\n';
    });
    content += '\n';
  });
  return content;
}

/**
 * Extracts text from a PPTX file, slide by slide, including slide titles.
 * @param file The PPTX file.
 * @returns A promise that resolves with the content formatted as markdown.
 */
async function parsePptx(file: File): Promise<string> {
    const zip = await JSZip.loadAsync(file);
    
    const slideFiles = Object.keys(zip.files).filter(name => name.startsWith('ppt/slides/slide') && name.endsWith('.xml'));

    slideFiles.sort((a, b) => {
        const numA = parseInt(a.match(/(\d+)\.xml$/)![1], 10);
        const numB = parseInt(b.match(/(\d+)\.xml$/)![1], 10);
        return numA - numB;
    });

    let content = '';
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
        
        const slideHeader = title ? `## Slide ${index + 1}: ${title}` : `## Slide ${index + 1}`;
        content += `${slideHeader}\n\n`;

        const allTextNodes = xmlDoc.getElementsByTagName('a:t');
        let slideText = '';
        for (let i = 0; i < allTextNodes.length; i++) {
            const text = allTextNodes[i].textContent;
            if (text && text.trim() !== '' && text.trim() !== title) { // Avoid duplicating title text
                slideText += `- ${text.trim()}\n`;
            }
        }
        content += slideText ? slideText + '\n' : 'No text content found on this slide.\n\n';
    }

    return content;
}


/**
 * Parses the content of a supported file (XLSX or PPTX).
 * @param file The file to parse.
 * @returns A promise that resolves with the text content of the file.
 * @throws An error if the file type is not supported.
 */
export async function parseFile(file: File): Promise<string> {
  const fileName = file.name.toLowerCase();
  if (fileName.endsWith('.xlsx')) {
    return parseXlsx(file);
  }
  if (fileName.endsWith('.pptx')) {
    return parsePptx(file);
  }
  throw new Error('Unsupported file type. Please upload a .pptx or .xlsx file.');
}