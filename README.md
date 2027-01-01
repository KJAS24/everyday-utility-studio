# Everyday Utility Studio

India-first, privacy-first browser utility platform. Initial product area: Photo & Application Document Studio.

## Architecture
- Static website; no application backend, database, account system or file-upload endpoint.
- Image files are selected and processed locally in the user's browser using Canvas and Blob APIs.
- No third-party processing API, external fonts or analytics.
- Static hosting can be used for public access; selected files are not sent to the host.

## Initial scope
Photo resizing and compression, signature preparation, application-specific presets and PDF tools. Application specifications will be sourced from official instructions and shown with verification dates.

## Local development
Open `index.html` in a modern browser, or run `python3 -m http.server 4173` and visit http://localhost:4173.

## Document preparation disclaimer
The application guide and preparation tools are informational. They do not certify compliance or guarantee acceptance. Requirements may vary by authority, country, examination, visa category and notice date. The site is independent and is not affiliated with or endorsed by any government department, examination authority, embassy or immigration agency. Users must verify current official instructions before submission.

## Privacy
No selected files or document contents are uploaded or retained by this application. PDF-Lib and PDF.js are loaded as static libraries from jsDelivr; the browser requests the libraries, but PDF files and images remain on-device. Avoid adding analytics or error-reporting integrations that could capture file contents or metadata.

## Browser safety limits
- Photo input: maximum 25 MB and 40 megapixels after browser decode.
- Photo output: maximum 20 megapixels.
- Imported signature image: maximum 10 MB and 20 megapixels after browser decode.
- These limits reduce the risk of excessive browser memory use; device capabilities still vary.

## India application guide
The guide includes source-linked India profiles, US/UK/Canada guidance, Schengen and Netherlands guidance, selected ASEAN eVisa profiles (Singapore, Malaysia, Thailand, Vietnam and Myanmar), and an Australia visa authenticity warning. Regional requirements are not assumed to be uniform. Profiles are tied to their specific authority/examination and notice year. Requirements are informational; applicants must confirm the latest notice and portal instructions before submission.

## PDF Studio
- Merge PDFs, reorder the input files, extract page ranges, rotate all pages, convert JPG/PNG/WebP images into PDFs, and re-save PDFs locally.
- Optional raster compression renders each page to JPEG at a selected resolution and quality. It requires explicit acknowledgement because text search, selectable text, vectors, links, forms, bookmarks and accessibility information may be lost. The UI reports actual before/after size and does not download an output that is not smaller.
- Per-file input limit: 25 MB; combined multi-file limit: 60 MB; maximum 300 pages per PDF/output; each decoded image is limited to 40 megapixels, and image-to-PDF enforces a 60-megapixel combined decoded-image budget.
- Password-protected and damaged PDFs may not open. Re-saving with pdf-lib is best-effort structural rewriting, not image recompression; the UI reports actual output size and does not promise a reduction.
- PDF-Lib 1.17.1 and PDF.js 3.11.174 are loaded from jsDelivr; documents are processed in-browser and are not sent to the CDN or hosting service.

## Release status
Photo resizing/compression, signature preparation and PDF Studio operations are covered by automated desktop and mobile-emulation tests. The application guide is informational and source-linked; automatic application preset validation is not provided. Australia visa evidence photographs are explicitly flagged as unaltered; users are directed not to edit them with this tool. The photo tool accepts user-defined dimensions in pixels, millimetres or inches, converting physical dimensions using a selected PPI value. This is a pixel conversion, not a guarantee of print quality or application acceptance. Mobile emulation is not a substitute for physical-device testing.


## Creator Studio (foundation)
- Added a separate Creator Studio workspace linked from the homepage.
- Design Studio provides editable social canvas formats (square, portrait, landscape, LinkedIn and A4), layout starters, text and colour controls, live preview and PNG export.
- Canvas layers support direct move/resize, duplication, ordering, alignment, undo/redo, text font/size/colour controls and image contain/cover/stretch, brightness, contrast, saturation, rotation and horizontal flip.
- Add-text and save-project flows use in-app dialogs rather than browser prompt pop-ups.
- Images are downscaled to a maximum 2,400-pixel edge and converted to WebP where supported before being attached to a project. Browser storage quotas still vary by device; save failures are reported and users should export PNGs/backups.
- Content Studio creates structured briefs for social posts, carousels, short videos, blogs and promotional emails. Briefs can be moved into an editable writing desk with word/character counts, clipboard copy and plain-text export; it is a writing scaffold, not an AI generation service.
- A branded carousel builder creates up to 10 square slides, stores them locally and exports each slide as an individual PNG.
- A lightweight content planner stores planned dates, channels and statuses locally in the browser.
- Video Studio supports local video preview, in/out trimming, aspect-ratio selection and browser MediaRecorder WebM export where supported.
- Audio & Podcast Studio supports local audio decoding, waveform preview, trim points, fade-in/fade-out and WAV export.
- Media files are processed locally. Browser codec support, memory limits and export duration vary; the video editor is a lightweight clip tool, not a full multitrack nonlinear editor.
- Brand Kit stores reusable brand details and colours locally in the browser.
- Project Library stores up to 50 named design projects locally and supports JSON backup and restore (25 MB import safety limit). Backups include saved designs, brand kit, content planner and carousel slides.
- No design files or project data are uploaded. Browser storage is device/browser-specific and is not cloud backup or cross-device sync.
- Video editing, audio production, AI generation and social publishing are not part of this editor-polish release; they require separate design and performance validation.


## Creator Studio — multi-platform format adapter
- Adapt the current design artboard into Instagram square and portrait, Story/Reel, LinkedIn, YouTube thumbnail and Pinterest formats.
- Choose between fitting the complete artwork (with a selected background) or filling the target frame with a centred crop.
- Export multiple selected platform-ready PNGs in one action; the original artboard is not modified.
- All adaptation and export happens in the browser. This is a visual format adaptation tool, not a guarantee that every platform's live specifications or safe zones remain unchanged.


## Creator Studio — non-AI photo touch-ups
- Image-layer filter presets: original, black and white, sepia, vintage, soft fade, cool tone and dramatic.
- Manual warmth, colour tint, soft blur and vignette controls alongside brightness, contrast and saturation.
- One-click local auto-enhance baseline, reset adjustments, 90-degree rotation buttons, free rotation and horizontal/vertical flips.
- Crop ratios for square, portrait, Story, landscape and 3:2 photo layouts, with horizontal and vertical crop positioning.
- Image adjustments are stored with the project layer and exported through the normal PNG workflow. Processing remains local; no AI or cloud service is used.


## Creator Studio — frames, watermarks and stickers
- Image layers support adjustable frame colour and width, rounded corners, and configurable drop shadows (softness, horizontal/vertical offset and opacity).
- Add editable text watermarks with a subtle default opacity, or add editable emoji/symbol stickers. Both are normal canvas layers and can be moved, resized, recoloured, duplicated, ordered, saved and exported.
- These are local graphic treatments; watermarking does not provide tamper-proof ownership or copyright protection.


## Creator Studio — typography tools
- Text layers support multiline content, editable copy after creation, left/centre/right alignment, adjustable line spacing, opacity and outline styling.
- Additional font families include monospace and cursive fallbacks; available typefaces depend on the device/browser.
- Typography remains editable as a canvas layer and is saved with the local project. Text layout uses browser fonts, not embedded/licensed font files.


## Creator Studio — image export formats
- Design Studio, the platform adapter, collage maker and carousel slides share PNG, JPEG and WebP export choices.
- PNG is lossless; JPEG and WebP use the adjustable quality slider. The browser-reported output MIME type determines the downloaded extension, with a PNG fallback if a requested encoder is unavailable.
- JPEG is opaque; WebP can preserve transparency where the exported canvas contains it. Quality and encoding support vary by browser.


## Creator Studio — graphic shape library
- Add rectangles, rounded rectangles, circles, triangles, diamonds, stars, lines, arrows and speech bubbles as independent editable layers.
- Shape layers can be selected, moved, resized, recoloured, duplicated, reordered, saved and exported with the design.
- Shapes are drawn locally with Canvas; no external icon or stock-asset dependency is required.


## Creator Studio — manual background removal
- Image layers include a local colour-key tool with a user-selected target colour, tolerance and edge softness. It processes pixels in the browser and preserves alpha in a compact WebP image layer where the browser supports it, with browser-encoded fallback.
- The original optimized image is retained in the local project so the effect can be reset. The colour-key result is saved with the project and included in JSON backups.
- This is not AI segmentation: it works best on plain, evenly coloured backgrounds and may remove similar colours from the subject or leave complex edges. It does not promise clean hair/fur extraction.


## Creator Studio — photo retouch tools
- Add non-AI pixelation and sharpening operations to selected image layers. Pixelation uses a user-adjustable block size; sharpening uses a user-adjustable unsharp-mask strength.
- Both operations run locally in the browser, preserve transparency and update the editable image layer. The original image remains available through Restore original image.
- Processing is bounded to 9 megapixels and an 8 MB encoded output to protect browser memory and local project storage.
