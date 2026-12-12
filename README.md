# PDFPageKite - Internal Engineering Reference (`v1.0.0`)

**Private Staging Repository (`pdf-paperkite-dev`)**  
*Zero server storage - Your data remains Yours.*

---

## 1. Project Overview & Architecture Philosophy

**PDFPageKite** is a desktop-first, browser-local document conversion and compression workbench. Every file operation—parsing, offscreen rasterization, format transcoding, compression, and packaging—executes strictly inside the user's browser RAM via Web APIs and client-side JavaScript libraries.

* **Zero Backend / Zero Upload:** No files, metadata, or telemetry leave the device.
* **Explicit RAM Cleanup:** All generated `Blob` object URLs (`URL.createObjectURL`) are tracked and revoked via the **Wipe RAM** control, file reset, or component unmount.
* **Frameless Daytime Sky UI:** The workbench sits inside an elevated frosted studio window surrounded on all four sides by an HTML5 `<canvas>` daytime sky with ~66 patang-style festival kites and an interactive **Sky Wind** control (`Calm` / `Breezy` / `Still`).

> **Repository Strategy:**  
> This private repository (`pdf-paperkite-dev`) is the active staging and iteration workspace. Once verified, clean production builds and curated source files will be promoted to a separate public-facing repository for live hosting.

---

## 2. Tech Stack & Core Libraries (`v1.0.0`)

| Layer | Technology | Version / Package | Role in PDFPageKite |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React | `react`, `react-dom` | Component-driven UI state, keyboard shortcuts (`Ctrl+O`, `Esc`), and mode switching |
| **Build Tool** | Vite | `vite`, `@vitejs/plugin-react` | Instant local dev server (`HMR`), static asset bundling (`?url` worker imports), and `dist/` output |
| **Design Tokens** | CSS Custom Properties | `src/styles/theme.css` | Centralized `:root` variables for colors, typography, radii, shadows, and tactile hover transitions |
| **Typography** | Google Fonts | `Bricolage Grotesque`, `Work Sans`, `JetBrains Mono` | Display headings, UI body copy, and tabular-numeral byte counters |
| **Icons** | Lucide React | `lucide-react` | Minimal studio UI iconography |
| **Sky Animation** | HTML5 `<canvas>` API | `src/components/KiteSkyCanvas.jsx` | Multi-layer daytime sky gradient, drifting clouds, ~66 kites with bamboo cross-spars, and compression updraft physics |
| **PDF Assembly** | `pdf-lib` | `pdf-lib` | Creating PDFs from text/images, embedding JPEG streams (`embedJpg`), and object-stream optimization |
| **PDF Rasterizer** | Mozilla PDF.js | `pdfjs-dist` | Offscreen `<canvas>` page rendering (`PDF → PNG/JPG`), PDF compression page re-sampling, and text extraction |
| **Spreadsheets** | SheetJS | `xlsx` | Reading/writing `.xlsx`, `.csv`, `.json`, `.html`, and `.pdf` tabular exports |
| **Word Docs** | Mammoth.js | `mammoth` | Extracting semantic HTML and raw text from `.docx` files |
| **Archiving** | JSZip | `jszip` | Optional `.zip` bundling for multi-page PDF image exports alongside separate file downloads |

---

## 3. Repository Structure

All UI components are strictly housed inside `src/components/` to keep the root `src/` directory clean:

```text
pdfpagekite/
├── public/
│   └── favicon.svg                 # Aperture Split Kite brand mark
├── src/
│   ├── components/
│   │   ├── BrandLogo.jsx           # Aperture Split Kite SVG + PDFPageKite wordmark
│   │   ├── CompressPanel.jsx       # Continuous 10%–90% slider + hydraulic press animation + Wipe RAM
│   │   ├── ConvertPanel.jsx        # Smart format matrix + separate/ZIP multi-page downloads + Wipe RAM
│   │   ├── Dropzone.jsx            # Drag-and-drop & file picker trigger
│   │   └── KiteSkyCanvas.jsx       # Full-viewport sky + ~66 festival kites + Sky Wind controller
│   ├── styles/
│   │   └── theme.css               # Single source of truth for palette, fonts, and hover micro-interactions
│   ├── utils/
│   │   └── fileProcessor.js        # Client-side format conversion & compression engine
│   ├── App.jsx                     # Framed studio window, dual-mode toggle, keyboard shortcuts & footer
│   └── main.jsx                    # React root mount + theme.css import
├── index.html                      # Google Fonts links & browser tab title ("PDFPageKite")
├── package.json
└── README.md
