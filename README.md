# Md Nazmul Islam - Portfolio

Plain HTML, CSS and JavaScript with a small built-in WebGL engine. No Node.js, no npm, no install.

## Run
Double-click `index.html` (Chrome, Edge or Firefox).
Optional: run `python -m http.server` in this folder and open http://localhost:8000

## Edit
- LinkedIn and GitHub links: `SOCIALS` at the top of `main.js` (a link left empty is hidden everywhere).
- Project text and links: top of `main.js` (`PROJECTS`; add a URL in `link` to show a "View project" button).
- Tech spheres: `TECH` list in `main.js`.
- Character colours (skin, hair, shirt): `character.js`, the `M = { ... }` material list.
- Page text: `index.html`.

## Deploy
Drag this folder onto vercel.com/new. No build settings are needed.

## Security
- The project is 7 plain text files: `.html`, `.css`, `.js`, `.json`, `.md`. No executables, no installers, no binaries, no `node_modules`.
- It makes no network requests. Fonts are system fonts, there is no analytics and no external script.
- A Content-Security-Policy (in `index.html` and `vercel.json`) blocks any outside connection, inline scripts and plugins.
- `SHA256SUMS.txt` lists a hash for each file so you can verify nothing changed after download:
  `sha256sum -c SHA256SUMS.txt` (Mac/Linux) or `Get-FileHash <file>` (Windows PowerShell).
- If your browser or antivirus warns about the .zip, that is a generic warning for downloaded archives that contain scripts. You can read every file in a text editor.


## v6 notes
- New: Lumi project card (placeholder text; edit `PROJECTS` in main.js with the real description, tools and link).
- Responsive layouts for phone, tablet (portrait/landscape), laptop, desktop and large screens.
- Word-by-word heading reveals, scramble kickers, rotating hero role, second marquee row.
- Additive light glows in the 3D room, glossy 3D torus knot in Contact, tap/click impulse on tech spheres.
- Links live in `SOCIALS` at the top of main.js (GitHub ronynazmul, LinkedIn).
- Verify downloads with `sha256sum -c SHA256SUMS.txt`.
