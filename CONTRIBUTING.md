# Contributing to Avezom QR

Thank you for considering a contribution to **Avezom QR**! All contributions—bug fixes, accessibility improvements, translations, documentation updates, and feature ideas—are welcome.

## Project Principles

Before submitting changes, please keep these core guarantees intact:

1. **100% client-side privacy:** Never send user-entered QR content to a server, external API, `localStorage`, cookies, or analytics.
2. **Zero external runtime dependencies:** Bundle any required libraries locally inside `vendor/` with their license text.
3. **Safe DOM handling:** Treat all user input as untrusted. Use `textContent` and safe DOM APIs instead of `innerHTML`.
4. **Honest QR standards:** Do not fabricate scanability guarantees or bypass ISO/IEC 18004 capacity limits.
5. **Accessibility & responsiveness:** Preserve semantic HTML, keyboard navigation, visible focus states, contrast warnings, and zero horizontal overflow across mobile and desktop viewports.

## Local Development Setup

No build step or package manager is required:

```bash
git clone https://github.com/akashkchoudhury-cmd/qr.avezom.com.git
cd qr.avezom.com
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser.

## Submitting a Pull Request

1. Fork this repository and create a branch from `main` (e.g., `fix/wifi-escaping` or `feat/vcalendar-timezone`).
2. Make focused, clean changes.
3. Test your changes across desktop and mobile screen widths (`320 px` to `1440 px`), check the browser console for errors, and scan generated QR codes on real devices when possible.
4. Open a pull request describing what you changed and how you tested it.

## Reporting Bugs or Suggesting Features

Open an issue on [GitHub Issues](https://github.com/akashkchoudhury-cmd/qr.avezom.com/issues) with clear reproduction steps, browser/device details, or your proposed enhancement.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
