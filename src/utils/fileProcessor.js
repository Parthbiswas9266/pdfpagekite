import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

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
      { id: 'pdf', label: 'PDF Document', ext: 'pdf', desc: 'Embed image onto a compact JPEG-backed PDF sheet' },
      { id: 'webp', label: 'WEBP Image', ext: 'webp', desc: 'Modern lightweight web raster format' },
      { id: 'jpg', label: 'JPEG Image', ext: 'jpg', desc: 'Universal compressed photographic format' },
      { id: 'png', label: 'PNG Image', ext: 'png', desc: 'Lossless raster graphic with transparency' },
    ],
    pdf: [
      { id: 'jpg', label: 'JPEG Images', ext: 'jpg', desc: 'Render PDF pages as compact JPGs (.zip if multi-page)' },
      { id: 'png', label: 'PNG Images', ext: 'png', desc: 'Render PDF pages as crisp PNGs (.zip if multi-page)' },
      { id: 'pdf-optimized', label: 'Clean PDF', ext: 'pdf', desc: 'Re-serialized PDF without incremental bloat' },
      { id: 'txt', label: 'Plain Text', ext: 'txt', desc: 'Extract readable text across all PDF pages' },
      { id: 'json', label: 'JSON Metadata', ext: 'json', desc: 'Page count, dimensions & extracted text' },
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

  page.drawText(title.slice(0, 72), {
    x: margin,
    y,
    size: 14,
    font: boldFont,
    color: rgb(0.17, 0.19, 0.26),
  });
  y -= 26;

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

// Helper: Convert Image -> PDF (compact JPEG stream) / PNG / JPG / WEBP
async function convertImageFormat(file, targetExt, quality = 0.82) {
  const img = await loadImageFromFile(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (targetExt === 'jpg' || targetExt === 'jpeg' || targetExt === 'pdf') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  if (targetExt === 'pdf') {
    // Embed as compressed JPEG instead of lossless PNG so file size stays compact
    const jpgBlob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
    const jpgBytes = await jpgBlob.arrayBuffer();
    const pdfDoc = await PDFDocument.create();
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const page = pdfDoc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: embedded.width,
      height: embedded.height,
    });
    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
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

// Helper: Render PDF pages to PNG or JPG at balanced 1.35x scale so files stay compact
async function convertPdfToImages(file, targetExt, quality = 0.82) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const baseName = getBaseName(file.name);
  const mime = targetExt === 'jpg' ? 'image/jpeg' : 'image/png';
  const renderScale = targetExt === 'png' ? 1.25 : 1.4;

  const renderedPages = [];
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
    renderedPages.push({
      name: `${baseName}-page-${String(pageNum).padStart(2, '0')}.${targetExt}`,
      blob,
    });
  }

  if (renderedPages.length === 1) {
    return {
      blob: renderedPages[0].blob,
      outputName: `${baseName}.${targetExt}`,
    };
  }

  const zip = new JSZip();
  renderedPages.forEach((p) => zip.file(p.name, p.blob));
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return {
    blob: zipBlob,
    outputName: `${baseName}-${targetExt}-pages.zip`,
  };
}

export async function convertFile(file, targetFormat, options = {}) {
  const category = detectFileCategory(file);
  const baseName = getBaseName(file.name);
  const targetExt = targetFormat.ext;
  const outputName = `${baseName}.${targetExt}`;

  // 1. IMAGE CONVERSIONS (PNG/JPG/WEBP -> PDF or other image formats)
  if (category === 'image') {
    const blob = await convertImageFormat(file, targetExt, options.quality ?? 0.82);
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

  // 4. PDF CONVERSIONS (PDF -> JPG, PNG, Clean PDF, TXT, JSON)
  if (category === 'pdf') {
    if (targetExt === 'png' || targetExt === 'jpg') {
      return await convertPdfToImages(file, targetExt, options.quality ?? 0.82);
    }

    const arrayBuffer = await file.arrayBuffer();
    if (targetFormat.id === 'pdf-optimized') {
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const cleanBytes = await pdfDoc.save({ useObjectStreams: true });
      return { blob: new Blob([cleanBytes], { type: 'application/pdf' }), outputName };
    }

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pagesData = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(' ');
      pagesData.push({ page: i, text: pageText });
    }

    if (targetExt === 'json') {
      return {
        blob: new Blob(
          [JSON.stringify({ fileName: file.name, pageCount: pdf.numPages, pages: pagesData }, null, 2)],
          { type: 'application/json' }
        ),
        outputName,
      };
    }

    const fullText = pagesData.map((p) => `--- Page ${p.page} ---\n${p.text}`).join('\n\n');
    return { blob: new Blob([fullText], { type: 'text/plain;charset=utf-8' }), outputName };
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

  // 1. IMAGE COMPRESSION: Aggressive dimension + quality scaling
  if (category === 'image') {
    const img = await loadImageFromFile(file);
    // At 10% compression -> scale ~0.92, quality ~0.85
    // At 90% compression -> scale ~0.28, quality ~0.16
    const scaleFactor = Math.max(0.26, 1 - ratio * 0.72);
    const quality = Math.max(0.15, 0.92 - ratio * 0.78);

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scaleFactor));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scaleFactor));

    const ctx = canvas.getContext('2d');
    // Convert heavy PNGs to JPEG when compression >= 25% so real byte reduction occurs
    const outputExt = ext === 'png' && compressionPercent >= 25 ? 'jpg' : ext || 'jpg';
    if (outputExt === 'jpg' || outputExt === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const mime =
      outputExt === 'webp'
        ? 'image/webp'
        : outputExt === 'png'
          ? 'image/png'
          : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));

    // Guarantee output is never larger than original
    if (blob && blob.size < file.size) {
      return {
        blob,
        outputName: `${baseName}-compressed.${outputExt}`,
      };
    }
    const fallbackBuffer = await file.arrayBuffer();
    return {
      blob: new Blob([fallbackBuffer], { type: file.type }),
      outputName: `${baseName}-compressed.${ext || 'jpg'}`,
    };
  }

  // 2. PDF COMPRESSION: Re-sample pages via pdfjs-dist + rebuild compact JPEG-backed PDF
  if (category === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();

    // First try lossless structural optimization
    const srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
    srcDoc.setTitle('');
    srcDoc.setAuthor('');
    srcDoc.setSubject('');
    srcDoc.setKeywords([]);
    srcDoc.setProducer('PDFPageKite');
    srcDoc.setCreator('');
    const structuralBytes = await srcDoc.save({ useObjectStreams: true });

    // If user only requested light compression (<= 20%) and structural save already achieved it
    if (
      compressionPercent <= 20 &&
      structuralBytes.byteLength <= file.size * (1 - ratio * 0.75)
    ) {
      return {
        blob: new Blob([structuralBytes], { type: 'application/pdf' }),
        outputName: `${baseName}-compressed.pdf`,
      };
    }

    // Re-sample PDF pages at DPI & JPEG quality calibrated to compressionPercent
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const rebuiltPdf = await PDFDocument.create();

    // Scale from 1.45x (at 10%) down to 0.65x (at 90%); JPEG quality from 0.82 down to 0.22
    const renderScale = Math.max(0.62, 1.5 - ratio * 0.88);
    const jpegQuality = Math.max(0.2, 0.86 - ratio * 0.68);

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const origViewport = page.getViewport({ scale: 1.0 });
      const renderViewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

      const jpgBlob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', jpegQuality)
      );
      const jpgBytes = await jpgBlob.arrayBuffer();
      const embeddedJpg = await rebuiltPdf.embedJpg(jpgBytes);

      // Preserve original physical page dimensions (in PDF points)
      const newPage = rebuiltPdf.addPage([origViewport.width, origViewport.height]);
      newPage.drawImage(embeddedJpg, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height,
      });
    }

    const rebuiltBytes = await rebuiltPdf.save({ useObjectStreams: true });

    // Pick whichever version produced the smallest file
    const bestBytes =
      rebuiltBytes.byteLength < structuralBytes.byteLength
        ? rebuiltBytes
        : structuralBytes;
    const finalBytes =
      bestBytes.byteLength < file.size ? bestBytes : new Uint8Array(arrayBuffer);

    return {
      blob: new Blob([finalBytes], { type: 'application/pdf' }),
      outputName: `${baseName}-compressed.pdf`,
    };
  }

  // 3. TEXT / JSON / CSV COMPRESSION
  if (category === 'text' || ext === 'csv') {
    const text = await file.text();
    let compacted = text;
    if (ext === 'json') {
      try {
        compacted = JSON.stringify(JSON.parse(text));
      } catch {
        compacted = text.replace(/\s+/g, ' ').trim();
      }
    } else if (compressionPercent >= 45) {
      compacted = text.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
    } else {
      compacted = text.replace(/[ \t]+$/gm, '');
    }
    return {
      blob: new Blob([compacted], { type: file.type || 'text/plain;charset=utf-8' }),
      outputName: `${baseName}-compressed.${ext || 'txt'}`,
    };
  }

  // 4. GENERIC BINARY FALLBACK: Deflate ZIP if raw binary doesn't shrink
  const buffer = await file.arrayBuffer();
  const zip = new JSZip();
  zip.file(file.name, buffer);
  const zippedBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: Math.min(9, Math.max(1, Math.round(ratio * 9))) },
  });

  if (zippedBlob.size < file.size) {
    return {
      blob: zippedBlob,
      outputName: `${baseName}-compressed.zip`,
    };
  }

  return {
    blob: new Blob([buffer], { type: file.type || 'application/octet-stream' }),
    outputName: `${baseName}-compressed.${ext || 'bin'}`,
  };
}