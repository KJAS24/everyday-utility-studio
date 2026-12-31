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

## Privacy
No files are uploaded or retained by this application. Avoid adding analytics or error-reporting integrations that could capture file contents or metadata.

## Release status
Prototype foundation. Browser compatibility, large-file behaviour, exact file-size targeting and mobile testing are still release gates.
