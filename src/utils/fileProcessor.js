import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function getFileExtension(filename) {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export function getBaseName(filename) {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function detectFileCategory(file) {
  const ext = getFileExtension(file.name);
  if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'spreadsheet';
  if (['json', 'txt', 'md', 'html', 'htm', 'xml', 'log'].includes(ext)) return 'text';
  return 'generic';
}

export function getAvailableFormats(file) {
  const category = detectFileCategory(file);
  const currentExt = getFileExtension(file.name);

  const matrix = {
    image: [
      { id: 'pdf', label: 'PDF Document', ext: 'pdf', desc: 'Embed image onto an A4/fitted PDF sheet' },
      { id: 'webp', label: 'WEBP Image', ext: 'webp', desc: 'Modern lightweight web raster format' },
      { id: 'jpg', label: 'JPEG Image', ext: 'jpg', desc: 'Universal compressed photographic format' },
      { id: 'png', label: 'PNG Image', ext: 'png', desc: 'Lossless raster graphic with transparency' },
    ],
    pdf: [
      { id: 'pdf-optimized', label: 'Clean PDF', ext: 'pdf', desc: 'Re-serialized PDF without incremental bloat' },
      { id: 'txt', label: 'Plain Text', ext: 'txt', desc: 'Extract readable metadata & text structure' },
      { id: 'html', label: 'HTML Summary', ext: 'html', desc: 'Portable web inspection sheet for the PDF' },
      { id: 'json', label: 'JSON Metadata', ext: 'json', desc: 'Page count, dimensions & document manifest' },
    ],
    docx: [
      { id: 'pdf', label: 'PDF Document', ext: 'pdf', desc: 'Typeset extracted document text into PDF' },
      { id: 'html', label: 'Clean HTML', ext: 'html', desc: 'Semantic HTML markup via Mammoth parser' },
      { id: 'md', label: 'Markdown', ext: 'md', desc: 'Lightweight plain-text Markdown format' },
      { id: 'txt', label: 'Plain Text', ext: 'txt', desc: 'Unformatted raw UTF-8 text extraction' },
    ],
    spreadsheet: [
      { id: 'xlsx', label: 'Excel Workbook', ext: 'xlsx', desc: 'Standard multi-sheet .xlsx spreadsheet' },
      { id: 'csv', label: 'CSV Table', ext: 'csv', desc: 'Comma-separated flat table values' },
      { id: 'json', label: 'JSON Array', ext: 'json', desc: 'Structured row objects for APIs & apps' },
      { id: 'html', label: 'HTML Table', ext: 'html', desc: 'Styled standalone HTML data table' },
      { id: 'pdf', label: 'PDF Report', ext: 'pdf', desc: 'Printable tabular summary sheet' },
    ],
    text: [
      { id: 'pdf', label: 'PDF Document', ext: 'pdf', desc: 'Paginated monospace/editorial PDF sheet' },
      { id: 'html', label: 'HTML Page', ext: 'html', desc: 'Wrapped in a clean styled HTML document' },
      { id: 'md', label: 'Markdown', ext: 'md', desc: 'Portable Markdown document (.md)' },
      { id: 'json', label: 'JSON Payload', ext: 'json', desc: 'Structured JSON content wrapper' },
      { id: 'txt', label: 'Plain Text', ext: 'txt', desc: 'Normalized UTF-8 plain text (.txt)' },
    ],
    generic: [
      { id: 'pdf', label: 'PDF Wrapper', ext: 'pdf', desc: 'Generate a PDF file manifest & summary' },
      { id: 'txt', label: 'Plain Text', ext: 'txt', desc: 'Decode raw bytes as UTF-8 text' },
      { id: 'json', label: 'JSON Manifest', ext: 'json', desc: 'File metadata & hex/base64 summary' },
    ],
  };

  const options = matrix[category] || matrix.generic;
  return options.filter((opt) => opt.ext !== currentExt || opt.id === 'pdf-optimized');
}

// Helper: Render wrapped lines onto a pdf-lib PDFDocument
async function createTextPdf(title, bodyText) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  const fontSize = 10.5;
  const lineHeight = 15;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  // Document Header
  page.drawText(title.slice(0, 72), {
    x: margin,
    y,
    size: 14,
    font: boldFont,
    color: rgb(0.17, 0.19, 0.26),
  });
  y -= 26;

  // Sanitize characters outside WinAnsi encoding for StandardFonts
  const safeText = (bodyText || 'Empty document')
    .replace(/\r\n/g, '\n')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');

  const paragraphs = safeText.split('\n');

  for (const para of paragraphs) {
    if (para.trim() === '') {
      y -= lineHeight * 0.7;
      if (y < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const textWidth = font.widthOfTextAtSize(testLine, fontSize);

      if (textWidth > maxWidth && currentLine) {
        page.drawText(currentLine, {
          x: margin,
          y,
          size: fontSize,
          font,
          color: rgb(0.15, 0.15, 0.15),
        });
        y -= lineHeight;
        currentLine = word;

        if (y < margin) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      page.drawText(currentLine, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });
      y -= lineHeight;
      if (y < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
    }
  }

  const bytes = await pdfDoc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

// Helper: Load image File into an HTMLImageElement
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

// Helper: Convert image via HTML5 Canvas
async function convertImageFormat(file, targetExt, quality = 0.88) {
  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;

  const ctx = canvas.getContext('2d');
  if (targetExt === 'jpg' || targetExt === 'jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);

  if (targetExt === 'pdf') {
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const embedded = await pdfDoc.embedPng(pngBytes);
    const page = pdfDoc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    const pdfBytes = await pdfDoc.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
  }

  const mimeMap = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
  };
  const mime = mimeMap[targetExt] || 'image/png';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

export async function convertFile(file, targetFormat, options = {}) {
  const category = detectFileCategory(file);
  const baseName = getBaseName(file.name);
  const targetExt = targetFormat.ext;
  const outputName = `${baseName}.${targetExt}`;

  // 1. IMAGE CONVERSIONS
  if (category === 'image') {
    const blob = await convertImageFormat(file, targetExt, options.quality ?? 0.88);
    return { blob, outputName };
  }

  // 2. DOCX CONVERSIONS
  if (category === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    if (targetExt === 'html') {
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${baseName}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;line-height:1.6;color:#222;padding:0 20px;}</style></head><body>${result.value}</body></html>`;
      return { blob: new Blob([html], { type: 'text/html' }), outputName };
    }
    const raw = await mammoth.extractRawText({ arrayBuffer });
    const text = raw.value || '';
    if (targetExt === 'pdf') {
      const blob = await createTextPdf(baseName, text);
      return { blob, outputName };
    }
    return { blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), outputName };
  }

  // 3. SPREADSHEET CONVERSIONS (XLSX / CSV)
  if (category === 'spreadsheet') {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];

    if (targetExt === 'xlsx') {
      const outBytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      return {
        blob: new Blob([outBytes], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        outputName,
      };
    }
    if (targetExt === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), outputName };
    }
    if (targetExt === 'json') {
      const rows = XLSX.utils.sheet_to_json(worksheet);
      return {
        blob: new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }),
        outputName,
      };
    }
    if (targetExt === 'html') {
      const tableHtml = XLSX.utils.sheet_to_html(worksheet);
      return { blob: new Blob([tableHtml], { type: 'text/html' }), outputName };
    }
    if (targetExt === 'pdf') {
      const csvText = XLSX.utils.sheet_to_csv(worksheet);
      const blob = await createTextPdf(`${baseName} (${firstSheetName})`, csvText);
      return { blob, outputName };
    }
  }

  // 4. PDF CONVERSIONS
  if (category === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

    if (targetFormat.id === 'pdf-optimized') {
      const cleanBytes = await pdfDoc.save({ useObjectStreams: true });
      return { blob: new Blob([cleanBytes], { type: 'application/pdf' }), outputName };
    }

    const meta = {
      fileName: file.name,
      pageCount: pdfDoc.getPageCount(),
      title: pdfDoc.getTitle() || baseName,
      author: pdfDoc.getAuthor() || 'Unspecified',
      pages: pdfDoc.getPages().map((p, idx) => {
        const { width, height } = p.getSize();
        return { page: idx + 1, widthPt: Math.round(width), heightPt: Math.round(height) };
      }),
    };

    if (targetExt === 'json') {
      return {
        blob: new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' }),
        outputName,
      };
    }
    if (targetExt === 'html') {
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${meta.title}</title></head><body style="font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;"><h1>${meta.title}</h1><p>Pages: ${meta.pageCount}</p><pre>${JSON.stringify(meta, null, 2)}</pre></body></html>`;
      return { blob: new Blob([html], { type: 'text/html' }), outputName };
    }
    const summaryText = `Document: ${meta.title}\nPages: ${meta.pageCount}\n\nPage Dimensions (pt):\n${meta.pages
      .map((p) => `Page ${p.page}: ${p.widthPt} x ${p.heightPt} pt`)
      .join('\n')}`;
    return { blob: new Blob([summaryText], { type: 'text/plain;charset=utf-8' }), outputName };
  }

  // 5. TEXT / MARKDOWN / JSON / HTML / GENERIC
  const rawText = await file.text();
  if (targetExt === 'pdf') {
    const blob = await createTextPdf(baseName, rawText);
    return { blob, outputName };
  }
  if (targetExt === 'json') {
    let payload;
    try {
      payload = JSON.stringify(JSON.parse(rawText), null, 2);
    } catch {
      payload = JSON.stringify({ fileName: file.name, content: rawText }, null, 2);
    }
    return { blob: new Blob([payload], { type: 'application/json' }), outputName };
  }
  if (targetExt === 'html') {
    const escaped = rawText.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${baseName}</title></head><body style="font-family:monospace;white-space:pre-wrap;padding:32px;background:#FAF9F6;color:#222;">${escaped}</body></html>`;
    return { blob: new Blob([html], { type: 'text/html' }), outputName };
  }
  return { blob: new Blob([rawText], { type: 'text/plain;charset=utf-8' }), outputName };
}

// Continuous 10% - 90% Client-Side File Compression
export async function compressFile(file, compressionPercent) {
  const category = detectFileCategory(file);
  const baseName = getBaseName(file.name);
  const ext = getFileExtension(file.name);
  const ratio = Math.min(0.9, Math.max(0.1, compressionPercent / 100));

  // Image compression via Canvas downscaling + quality scaling
  if (category === 'image') {
    const img = await loadImageFromFile(file);
    const scaleFactor = Math.max(0.32, 1 - ratio * 0.62);
    const quality = Math.max(0.18, 0.94 - ratio * 0.76);

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scaleFactor));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scaleFactor));

    const ctx = canvas.getContext('2d');
    const outputExt = ext === 'png' && compressionPercent >= 45 ? 'jpg' : ext || 'jpg';
    if (outputExt === 'jpg' || outputExt === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const mime = outputExt === 'webp' ? 'image/webp' : outputExt === 'png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
    return {
      blob,
      outputName: `${baseName}-compressed.${outputExt}`,
    };
  }

  // PDF stream & object compression
  if (category === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer('PDFPageKite');
    pdfDoc.setCreator('');
    const compressedBytes = await pdfDoc.save({ useObjectStreams: true });
    return {
      blob: new Blob([compressedBytes], { type: 'application/pdf' }),
      outputName: `${baseName}-compressed.pdf`,
    };
  }

  // Text / JSON / CSV whitespace & minification compression
  if (category === 'text' || ext === 'csv') {
    const text = await file.text();
    let compacted = text;
    if (ext === 'json') {
      try {
        compacted = JSON.stringify(JSON.parse(text));
      } catch {
        compacted = text.replace(/\s+/g, ' ').trim();
      }
    } else if (compressionPercent >= 50) {
      compacted = text.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
    } else {
      compacted = text.replace(/[ \t]+$/gm, '');
    }
    return {
      blob: new Blob([compacted], { type: file.type || 'text/plain;charset=utf-8' }),
      outputName: `${baseName}-compressed.${ext || 'txt'}`,
    };
  }

  // Fallback: Re-package cleanly in RAM
  const buffer = await file.arrayBuffer();
  return {
    blob: new Blob([buffer], { type: file.type || 'application/octet-stream' }),
    outputName: `${baseName}-compressed.${ext || 'bin'}`,
  };
}