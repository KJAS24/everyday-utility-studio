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
No files are uploaded or retained by this application. Avoid adding analytics or error-reporting integrations that could capture file contents or metadata.

## Browser safety limits
- Photo input: maximum 25 MB and 40 megapixels after browser decode.
- Photo output: maximum 20 megapixels.
- Imported signature image: maximum 10 MB and 20 megapixels after browser decode.
- These limits reduce the risk of excessive browser memory use; device capabilities still vary.

## India application guide
The guide includes source-linked India profiles, US/UK/Canada guidance, Schengen and Netherlands guidance, selected ASEAN eVisa profiles (Singapore, Malaysia, Thailand, Vietnam and Myanmar), and an Australia visa authenticity warning. Regional requirements are not assumed to be uniform. Profiles are tied to their specific authority/examination and notice year. Requirements are informational; applicants must confirm the latest notice and portal instructions before submission.

## Release status
Photo resizing/compression and signature preparation are covered by automated desktop and mobile-emulation tests. The application guide is informational and source-linked; automatic preset application/validation and PDF tools are not yet implemented. Australia visa evidence photographs are explicitly flagged as unaltered; users are directed not to edit them with this tool. The photo tool accepts user-defined dimensions in pixels, millimetres or inches, converting physical dimensions using a selected PPI value. This is a pixel conversion, not a guarantee of print quality or application acceptance. Mobile emulation is not a substitute for physical-device testing.
