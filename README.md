# Avezom QR — Free Online QR Code Generator

**Live Demo:** [https://akashkchoudhury-cmd.github.io/qr.avezom.com/](https://akashkchoudhury-cmd.github.io/qr.avezom.com/) · **Production Domain:** `https://qr.avezom.com` · **License:** [MIT](LICENSE)

Production-ready, responsive, privacy-first static QR Code Generator built for **Avezom QR** (part of [Avezom](https://avezom.com)).

All QR code generation happens **locally in the user's browser** using a locally bundled open-source JavaScript library (`qrcode-generator` v1.4.4, MIT License). No backend, database, user accounts, cookies, analytics, `localStorage`, external font CDNs, or third-party QR APIs are used.

---

## Implemented Features

- **10 Working QR Code Types** with dedicated fields, validation, escaping, and helpful notes:
  1. **Website URL** (`http`/`https` validation + automatic `https://` prefixing when omitted)
  2. **Plain Text** (live character + UTF-8 byte counter, clear button, capacity error handling)
  3. **Wi-Fi** (`WPA/WPA2/WPA3`, `WEP`, `Open`, hidden network option, show/hide password toggle, ZXing special-character escaping)
  4. **Contact / vCard 3.0** (RFC 2426 escaping, smart identity + contact validation)
  5. **Email** (`mailto:` with validated email and encoded subject/body)
  6. **Phone** (`tel:` with international format support)
  7. **SMS** (`sms:` with encoded optional message)
  8. **WhatsApp** (`https://wa.me/` click-to-chat with automatic formatting character stripping and encoded message)
  9. **Location** (`geo:` URI with strict latitude `-90..90` and longitude `-180..180` validation, never requests device location)
  10. **Calendar Event** (iCalendar `VCALENDAR`/`VEVENT` payload with start/end validation)
- **Customization Studio**:
  - Foreground & background color pickers with synced hex inputs
  - Curated high-contrast preset swatches (with non-color selection checkmark)
  - Optional transparent background mode (alpha PNG & SVG export + checkerboard preview)
  - Live WCAG contrast ratio indicator + warnings for low contrast and inverted light-on-dark colors
  - PNG download sizes: `256`, `512`, `1024`, and `2048 px`
  - Error correction levels: `L` (7%), `M` (15%), `Q` (25%), `H` (30%)
  - Quiet-zone margin slider (`2`–`8` modules, default `4`, with warning below `4`)
  - One-click **Reset to Defaults**
- **Live Preview & Export**:
  - Pixel-aligned crisp Canvas rendering at the exact requested download size
  - **Download PNG** (`avezom-qr-<type>.png`)
  - **Download SVG** (`avezom-qr-<type>.svg`, compact merged vector `<path>`)
  - **Copy Image** and **Share** buttons shown automatically only when supported by the browser over HTTPS
  - Collapsible encoded content inspector (Wi-Fi passwords masked by default for shoulder-surfing privacy)
  - **Reset & Clear Data** wipes all in-memory inputs, encoded preview, and canvas pixels immediately
- **Responsive Design, Accessibility & SEO**:
  - Sticky header with smooth scrolling and accessible mobile hamburger menu
  - Semantic HTML, skip link, keyboard-navigable QR type tabs (arrow keys, Home/End), visible focus rings, ARIA labels/live regions, and `prefers-reduced-motion` support
  - Unique metadata, canonical URLs, Open Graph/Twitter cards, `WebApplication` + `FAQPage` JSON-LD structured data, `robots.txt`, `sitemap.xml`, and SVG/PNG favicons
  - Complete working `privacy.html`, `terms.html`, and `contact.html` pages

---

## Project File Structure

```text
/
├── index.html                        # Main homepage & QR generator studio
├── privacy.html                      # Accurate client-side privacy policy
├── terms.html                        # Terms of use & trademark notice
├── contact.html                      # Contact page (no fabricated details)
├── robots.txt                        # Crawler instructions & sitemap link
├── sitemap.xml                       # XML sitemap for all 4 pages
├── README.md                         # Setup, deployment, security & QA docs
├── css/
│   └── style.css                     # Design system & responsive styles
├── js/
│   ├── qr-types.js                   # Type definitions, escaping & validation
│   ├── qr-generator.js               # Matrix engine, Canvas PNG & SVG renderer
│   └── app.js                        # Safe DOM UI controller
├── vendor/
│   ├── qrcode.js                     # qrcode-generator v1.4.4 (MIT)
│   ├── qrcode_UTF8.js                # UTF-8 encoder plugin (MIT)
│   └── qrcode-generator.LICENSE      # MIT license text
└── assets/
    ├── favicon/
    │   ├── favicon.svg
    │   ├── favicon-32x32.png
    │   └── apple-touch-icon.png
    ├── icons/
    │   └── avezom-qr-logo.svg
    └── images/
        ├── hero-qr-3d.jpg            # Decorative 3D hero illustration
        └── og-image.png              # Social sharing preview (1200×630)
```

---

## Local Setup

No build step or package manager is required. Serve the project directory with any static HTTP server:

```bash
# Option 1: Python 3
python3 -m http.server 8080

# Option 2: Node.js (if installed)
npx serve .
```

Then open `http://localhost:8080` in your browser.

---

## Deployment

### Static Hosting (Netlify, Cloudflare Pages, GitHub Pages, S3, etc.)
Upload the contents of the repository root directly to your static host's publish directory. No build command or environment variables are needed.

### Nginx Configuration (with Recommended CSP & Security Headers)

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name qr.avezom.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name qr.avezom.com;

    root /var/www/qr.avezom.com;
    index index.html;

    # TLS certificates (example using Let's Encrypt)
    ssl_certificate     /etc/letsencrypt/live/qr.avezom.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/qr.avezom.com/privkey.pem;

    # Compression
    gzip on;
    gzip_types text/plain text/css application/javascript image/svg+xml application/xml;

    # Recommended Security Headers & Strict Content Security Policy
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none';" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), camera=(), microphone=(), payment=()" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Cache static assets aggressively
    location ~* \.(css|js|svg|png|jpg|jpeg|webp|ico)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ =404;
    }

    # Prevent access to hidden files
    location ~ /\. {
        deny all;
    }
}
```

> **Note on CSP**: `connect-src 'none'` enforces at the browser level that no JavaScript on the site can ever send form data over the network. `style-src 'unsafe-inline'` is included solely for minor inline spacing attributes; if you move all inline styles into `css/style.css`, you can tighten `style-src` to `'self'`. Note that `<script type="application/ld+json">` structured data is data, not executable script, so it works cleanly with `script-src 'self'`.

### Apache (`.htaccess`) Example

```apache
<IfModule mod_headers.c>
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none';"
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "DENY"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "geolocation=(), camera=(), microphone=(), payment=()"
</IfModule>
```

---

## Updating Branding & Contact Details

1. **Contact Page (`contact.html`)**: No fake email, phone, or street address is included. Open `contact.html` and locate the `SITE OWNER CONFIGURATION PLACEHOLDER` HTML comment to insert your verified public contact email, support page, or business address, and update the adjacent info banner accordingly.
2. **Colors & Typography (`css/style.css`)**: Brand variables are centralized inside `:root` (`--purple-700: #6D28D9`, `--yellow-400: #FFD43B`, `--white: #FFFFFF`).
3. **Domain & Canonical URLs**: If deploying to a different domain, search and replace `https://qr.avezom.com` across `index.html`, `privacy.html`, `terms.html`, `contact.html`, `robots.txt`, and `sitemap.xml`.
4. **Logo & Favicon**: Replace `assets/icons/avezom-qr-logo.svg`, `assets/favicon/favicon.svg`, `assets/favicon/favicon-32x32.png`, and `assets/favicon/apple-touch-icon.png`.
5. **Social Preview Image**: Replace `assets/images/og-image.png` (recommended `1200×630`).

---

## Dependencies & License

| Dependency | Version | License | Source | Purpose |
|---|---|---|---|---|
| `qrcode-generator` (`vendor/qrcode.js`, `vendor/qrcode_UTF8.js`) | `1.4.4` | MIT License | Kazuhiko Arase (`kazuhikoarase/qrcode-generator`) | Local QR matrix generation & UTF-8 encoding |

The full MIT license text is bundled in `vendor/qrcode-generator.LICENSE`.  
“QR Code” is a registered trademark of **DENSO WAVE INCORPORATED**.

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request or issue.

This project is open-source under the [MIT License](LICENSE).

---

## Verification & Testing Summary

### Automated Tests Performed (Headless Google Chrome + `jsQR` 1.4.0 decoder)

- **58 / 58 automated assertions passed** (0 failed):
  - **All 10 QR types round-trip encoded & decoded** with `jsQR` to exact byte-for-byte payload match: Website URL (full & auto-`https://`), Plain Text (including UTF-8 accents, Devanagari, and emoji), Wi-Fi (`WPA` with `\`, `;`, `,`, `"`, `:` escaped + hidden network; `nopass` open network), vCard 3.0 (special chars & multiline address), Email (`mailto:`), Phone (`tel:`), SMS (`sms:`), WhatsApp (`https://wa.me/` formatting stripped), Location (`geo:`), and Calendar Event (`VCALENDAR`/`VEVENT`).
  - **Wi-Fi password masking** verified in `displayPayload` (real password encoded in matrix only).
  - **19 invalid input cases** properly rejected (empty inputs, `javascript:` / `data:` URL schemes, spaces in URLs, invalid domains, incomplete vCards, invalid emails/phones/WhatsApp numbers, out-of-range coordinates, calendar end time before/equal to start time).
  - **Capacity limit checks** verified at ECC `H` (overflow caught at 1,274 bytes, succeeds at 1,000 bytes) and ECC `L` (overflow caught at 2,954 bytes).
  - **Exact PNG output dimensions & decoding** verified at `256 × 256`, `512 × 512`, `1024 × 1024`, and `2048 × 2048 px` (including custom `#4C1D95` foreground).
  - **Transparent PNG alpha** verified (quiet-zone corner pixel alpha `0` in transparent mode, `255` in opaque mode).
  - **SVG output validation** via `DOMParser` (valid XML; background `<rect>` present when opaque, omitted when transparent).
  - **WCAG contrast checker** verified (`21:1` for black/white, low-contrast flag for `#999999`/`#FFFFFF`, inverted flag for white/indigo).
- **Responsive Layout & E2E Checks** (same-origin iframes in headless Chrome):
  - Zero horizontal overflow (`scrollWidth === innerWidth`) verified at `320 px`, `375 px`, `768 px`, `1024 px`, and `1440 px`.
  - `[hidden]` attribute handling verified across placeholder, canvas wrapper, and metadata badges.
  - End-to-end live DOM check confirmed generating a URL QR code enables PNG/SVG downloads, XSS test payload (`<img src=x onerror=...>`) rendered safely as text with zero execution, and **Reset & Clear Data** clears inputs and preview state.
- **Asset & Privacy Audit**:
  - All 4 HTML pages, `robots.txt`, and `sitemap.xml` returned HTTP `200`.
  - Zero missing local asset references and zero external `<script>`, `<img>`, or stylesheet references.
- **Visual Inspection**:
  - Screenshots reviewed for desktop (`1440 px`), tablet (`768 px`), mobile (`375 px`), live generated QR state, lower showcase/features/how-it-works sections, and `og-image.png`.

### Limitations & Recommended Manual Checks

- **Physical device scanning**: Automated decoding via `jsQR` was performed, but physical scanning with real iOS Camera, Android Camera, and third-party scanner apps was **not** performed in this environment. Test printed/displayed codes across multiple real devices before mass printing—especially Wi-Fi, vCard, and Calendar Event codes whose prompts differ by OS.
- **Clipboard Copy & Web Share API**: These depend on HTTPS (`window.isSecureContext`) and browser support; verify on deployed mobile/desktop browsers. The buttons are hidden automatically in unsupported contexts.
- **Interactive screen reader & manual keyboard audit**: Semantic HTML, ARIA attributes, skip links, focus rings, and arrow-key tab navigation are implemented, but full testing with VoiceOver/NVDA/JAWS was not performed.
