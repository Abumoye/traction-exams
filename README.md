# Traction exam portal (exams.tolnigeria.com)

Static website for the Professional HR Certification (Level 1) examination.
It talks to a Google Apps Script web app (the exam script) which holds the questions,
the answer key, the Google Sheet and the certificate register.

- No questions or answers are stored in this repository. Never add them.
- Settings (web app address, resit fee, LinkedIn company page ID) are in `js/config.js`.
- `CNAME` makes GitHub Pages serve the site at exams.tolnigeria.com.
- `js/qrcode.js` is the MIT-licensed "qrcode-generator" library by Kazuhiko Arase.
