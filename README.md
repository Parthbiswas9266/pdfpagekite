# PDFPageKite

**Privacy-first, browser-local document conversion and compression workbench.**  
*Zero server storage — Your data remains Yours.*

**Live App:** [https://parthbiswas9266.github.io/pdfpagekite/](https://parthbiswas9266.github.io/pdfpagekite/)

---

## Why PDFPageKite?

Most online document converters upload your private PDFs, spreadsheets, and images to remote servers. **PDFPageKite** executes 100% of file parsing, offscreen canvas rasterization, format transcoding, and compression directly inside your browser's memory—zero backend, zero file uploads, and explicit RAM cleanup (`Wipe RAM`).

---

## Key Capabilities

* **Smart Multi-Format Conversion (`Convert Format`):**
  * **PDF ↔ Images:** Render PDF pages into crisp `JPG` or `PNG` files (download all pages separately or bundled in a `.zip` archive), or pack images into compact JPEG-backed PDF sheets.
  * **Office & Structured Data:** Convert `.docx` (`Mammoth.js`) and `.xlsx` / `.csv` (`SheetJS`) into `PDF`, `HTML`, `JSON`, `CSV`, `Markdown`, or `Plain Text`.
* **Continuous `10%–90%` Compression (`Compress File`):**
  * Real-time byte reduction slider paired with a mechanical hydraulic press animation.
  * Combines structural PDF object-stream optimization (`pdf-lib`) with calibrated page re-sampling (`pdfjs-dist`) and adaptive image downscaling.
* **Modular Design System:**
  * Built on centralized CSS custom properties (`src/styles/theme.css`) and an ambient daytime sky `<canvas>` (`KiteSkyCanvas`) that responds dynamically during file compression.

---

## Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, CSS Custom Properties |
| **PDF Engine** | `pdf-lib` (assembly & stream optimization) + `pdfjs-dist` (offscreen rasterization & text extraction) |
| **Office & Data** | `xlsx` (SheetJS), `mammoth` (`.docx` parser), `jszip` |
| **CI/CD & Hosting** | GitHub Actions → GitHub Pages static deployment |

---

## Run Locally

```bash
git clone [https://github.com/Parthbiswas9266/pdfpagekite.git](https://github.com/Parthbiswas9266/pdfpagekite.git)
cd pdfpagekite
npm install
npm run dev
