# Contributing

Thanks for helping with Rich Text Notepad. This project is free and open source, and it is meant for anyone who wants a private notebook in the browser.

## Ways to help

- Report a bug with the browser, the steps to reproduce it, and what you expected.
- Suggest a small improvement that keeps the app simple and offline.
- Fix a bug or improve the documentation.
- Check that a change still works when `index.html` is opened directly and when the app is served from a folder.

## Before you change code

1. Keep the app a static site. Do not add a build step, a server requirement, accounts, ads, analytics, or tracking.
2. Keep the layout as `index.html`, `css/`, `js/`, and `assets/`.
3. Use relative paths so the app works from a file and from a GitHub Pages repository subpath.
4. Preserve existing notes and settings. New settings need defaults, and older saved settings must still load.
5. Keep bundled libraries free and open source, and keep their license texts in `assets/vendor/LICENSES/`.

## Local check

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then confirm that you can create a note, paste a table, switch themes, and export a backup.

## Pull requests

Describe what changed and how you checked it. Keep the change focused. By contributing, you agree that your contribution is licensed under the MIT License.
