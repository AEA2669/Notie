# Rich Text Notepad

A free, open-source rich-text notepad that runs in the browser. It is for anyone who wants a private place to write: students, writers, office workers, and everyday notes.

No account, no server, no ads, and no tracking. Notes stay on the device.

![Desktop dark theme](docs/screenshots/desktop-dark.png)

![Desktop light theme](docs/screenshots/desktop-light.png)

![Phone layout](docs/screenshots/mobile.png)

## Features

- Rich text, headings, lists, checklists, links, images, quotes, and code
- Tables you can paste from a spreadsheet or a web page, then edit
- Folders, tags, pins, and search
- Sidebar or tabs, lined or plain paper, an optional margin line, and layouts for desktop, tablet, and phone
- System, light, and dark themes, accent colors, and a default font and size
- Autosave, trash, version history, and ZIP backup and restore
- Export to HTML, PDF, Word, Markdown, and plain text

## Use it

Open `index.html` directly in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

A first visit creates a short welcome note. You can edit it or delete it.

## GitHub Pages

This repository is a static site. It does not need a build step.

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Set the source to the branch that contains `index.html`, and set the folder to `/ (root)`.
4. Save. GitHub publishes the site at `https://<user>.github.io/<repository>/`.

The app uses relative paths, so it works from that repository subpath. `.nojekyll` is included so GitHub Pages serves the files as they are.

To update the site, push again. Existing notes stay in each visitor's browser; publishing a new version does not upload anyone's notes.

## Privacy

Notes, folders, tags, and settings are stored in `localStorage`. Images and version history are stored in IndexedDB. Nothing is synced automatically. Use **Settings → Export backup** to move notes to another browser or device. Clearing browser data deletes the notes in that browser.

## Customization

Open **Settings** to choose:

- Theme: System, Light, or Dark. New visitors start with System.
- Accent color
- Default font and editor font size
- Lined or plain writing background
- Margin line on lined paper, shown to the left of the writing
- Sidebar or tabs

## Shortcuts

| Shortcut | Action |
|---|---|
| Ctrl/Cmd+N | New note |
| Ctrl/Cmd+S | Save now |
| Ctrl/Cmd+K | Search notes |
| Ctrl/Cmd+F | Find in note |
| Ctrl/Cmd+H | Replace |
| Ctrl/Cmd+B / I / U | Bold, italic, underline |
| Ctrl/Cmd+Shift+7 / 8 / 9 | Numbered list, bullets, checklist |
| Ctrl/Cmd+\ | Toggle sidebar |
| Ctrl/Cmd+Shift+E | Export |
| Ctrl/Cmd+Alt+T | Insert table |
| Ctrl/Cmd+Shift+V | Paste as plain text |

## Backup format

A backup ZIP contains `manifest.json`, `notes.json`, `trash.json`, `folders.json`, `tags.json`, `settings.json`, `versions.json`, and an `images/` folder.

## License

Rich Text Notepad is released under the [MIT License](LICENSE).

Bundled libraries and their licenses are listed in [THIRD_PARTY.md](THIRD_PARTY.md). License texts are in `assets/vendor/LICENSES/`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
