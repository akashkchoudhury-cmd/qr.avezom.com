/* ==========================================================================
   Avezom QR — Local QR Matrix Engine, Canvas PNG & Vector SVG Renderer
   Uses locally bundled qrcode-generator (MIT, Kazuhiko Arase).
   Zero network requests. Zero external APIs.
   Supports optimal mode detection (Numeric / Alphanumeric / Byte),
   auto-ECC fallback, and multi-part splitting for content larger than
   a single ISO/IEC 18004 Version 40 QR code.
   ========================================================================== */

(function (global) {
  'use strict';

  // ISO/IEC 18004 maximum capacities for QR Version 40 by encoding mode & ECC
  var MAX_CAPACITY_BY_MODE = {
    Numeric: { L: 7089, M: 5596, Q: 3993, H: 3057 },
    Alphanumeric: { L: 4296, M: 3391, Q: 2420, H: 1852 },
    Byte: { L: 2953, M: 2331, Q: 1663, H: 1273 }
  };

  // Backwards-compatible alias for Byte-mode limits
  var MAX_BYTES_BY_ECC = MAX_CAPACITY_BY_MODE.Byte;

  var ECC_ORDER = ['H', 'Q', 'M', 'L'];
  var MAX_SPLIT_PARTS = 50; // Safety ceiling to keep browser responsive

  /**
   * Ensure UTF-8 encoding is active on the bundled qrcode library.
   */
  function ensureUtf8Mode() {
    if (
      typeof global.qrcode === 'function' &&
      global.qrcode.stringToBytesFuncs &&
      typeof global.qrcode.stringToBytesFuncs['UTF-8'] === 'function'
    ) {
      global.qrcode.stringToBytes = global.qrcode.stringToBytesFuncs['UTF-8'];
    }
  }

  /**
   * Detect the highest-capacity ISO/IEC 18004 encoding mode for the text.
   */
  function detectOptimalMode(text) {
    if (/^[0-9]+$/.test(text)) return 'Numeric';
    if (/^[0-9A-Z $%*+\-./:]+$/.test(text)) return 'Alphanumeric';
    return 'Byte';
  }

  function getContentLengthForMode(text, mode) {
    if (mode === 'Byte') {
      return global.AvezomQRTypes
        ? global.AvezomQRTypes.utf8ByteLength(text)
        : text.length;
    }
    return text.length;
  }

  function getMaxCapacity(mode, eccLevel) {
    var m = MAX_CAPACITY_BY_MODE[mode] ? mode : 'Byte';
    var e = MAX_CAPACITY_BY_MODE[m][eccLevel] ? eccLevel : 'M';
    return MAX_CAPACITY_BY_MODE[m][e];
  }

  /**
   * Generate a single QR matrix strictly at the requested ECC level.
   * Uses the optimal mode (Numeric / Alphanumeric / Byte) automatically.
   */
  function createQrMatrix(text, eccLevel) {
    if (typeof global.qrcode !== 'function') {
      return {
        ok: false,
        error: 'The local QR code library failed to load. Please refresh the page.'
      };
    }

    var ecc = MAX_BYTES_BY_ECC[eccLevel] ? eccLevel : 'M';
    ensureUtf8Mode();

    var mode = detectOptimalMode(text);
    var unitLabel = mode === 'Byte' ? 'bytes' : 'characters';
    var byteLength = getContentLengthForMode(text, 'Byte');
    var modeLength = getContentLengthForMode(text, mode);
    var maxForMode = getMaxCapacity(mode, ecc);

    if (modeLength > maxForMode) {
      var hint = ecc !== 'L'
        ? ' Try lowering the error correction level to L (up to ' +
          getMaxCapacity(mode, 'L').toLocaleString() + ' ' + unitLabel + ') or shortening your content.'
        : ' Standard QR codes cannot exceed ' + maxForMode.toLocaleString() + ' ' + unitLabel + ' in a single code.';
      return {
        ok: false,
        overflow: true,
        mode: mode,
        ecc: ecc,
        byteLength: byteLength,
        modeLength: modeLength,
        maxBytes: maxForMode,
        error: 'Content is too long for a single QR code at error correction level ' + ecc +
          ' (' + modeLength.toLocaleString() + ' ' + unitLabel + ' entered; maximum is ' +
          maxForMode.toLocaleString() + ' ' + unitLabel + ').' + hint
      };
    }

    try {
      var qr = global.qrcode(0, ecc);
      qr.addData(text, mode);
      qr.make();

      var moduleCount = qr.getModuleCount();
      var version = Math.round((moduleCount - 17) / 4);

      return {
        ok: true,
        qr: qr,
        moduleCount: moduleCount,
        version: version,
        ecc: ecc,
        mode: mode,
        byteLength: byteLength
      };
    } catch (err) {
      // Fallback safely to Byte mode only if non-Byte failed unexpectedly
      return {
        ok: false,
        overflow: true,
        mode: mode,
        ecc: ecc,
        byteLength: byteLength,
        modeLength: modeLength,
        maxBytes: maxForMode,
        error: 'Could not fit this content into a single QR code at level ' + ecc + '.'
      };
    }
  }

  /**
   * Attempt preferred ECC first; if content overflows, automatically fall back
   * to lower ECC levels down to L so single QR codes maximize standard capacity.
   */
  function createQrMatrixAutoEcc(text, preferredEcc) {
    var pref = MAX_BYTES_BY_ECC[preferredEcc] ? preferredEcc : 'M';
    var first = createQrMatrix(text, pref);
    if (first.ok) {
      first.eccLowered = false;
      first.requestedEcc = pref;
      return first;
    }

    var startIdx = ECC_ORDER.indexOf(pref);
    for (var i = startIdx + 1; i < ECC_ORDER.length; i++) {
      var candidateEcc = ECC_ORDER[i];
      var attempt = createQrMatrix(text, candidateEcc);
      if (attempt.ok) {
        attempt.eccLowered = true;
        attempt.requestedEcc = pref;
        return attempt;
      }
    }

    return first;
  }

  /**
   * Split arbitrarily long text into numbered, standard scannable QR codes
   * while respecting UTF-8 code-point boundaries (never breaks emojis or
   * multi-byte scripts). Each chunk fits comfortably within QR Version 40
   * at ECC L for reliable scanning.
   */
  function splitIntoQrChunks(text, targetBytesPerPart) {
    ensureUtf8Mode();
    // Reserve ~20 bytes for header "[99/99]\n" and use comfortable scan density
    var budget = Math.max(400, Math.min(2400, Number(targetBytesPerPart) || 1950));
    var codePoints = Array.from(String(text || ''));
    var byteLenFn = function (s) {
      return global.AvezomQRTypes ? global.AvezomQRTypes.utf8ByteLength(s) : s.length;
    };

    var rawChunks = [];
    var current = '';
    var currentBytes = 0;

    for (var i = 0; i < codePoints.length; i++) {
      var ch = codePoints[i];
      var chBytes = byteLenFn(ch);

      if (current && currentBytes + chBytes > budget) {
        // Prefer breaking at a newline or space when close to the budget
        rawChunks.push(current);
        current = ch;
        currentBytes = chBytes;
        if (rawChunks.length > MAX_SPLIT_PARTS) {
          return {
            ok: false,
            error: 'Content is extremely large (exceeds ' + MAX_SPLIT_PARTS +
              ' QR code parts). Please shorten your content or host it as a webpage/file and encode its link.'
          };
        }
      } else {
        current += ch;
        currentBytes += chBytes;
      }
    }
    if (current) rawChunks.push(current);

    if (rawChunks.length > MAX_SPLIT_PARTS) {
      return {
        ok: false,
        error: 'Content requires more than ' + MAX_SPLIT_PARTS +
          ' QR code parts. Please shorten it or share a link instead.'
      };
    }

    var total = rawChunks.length;
    var parts = [];
    for (var p = 0; p < total; p++) {
      var prefix = '[' + (p + 1) + '/' + total + ']\n';
      var payload = prefix + rawChunks[p];
      var qrRes = createQrMatrix(payload, 'L');
      if (!qrRes.ok) {
        // Rare safety fallback: retry with smaller chunk budget
        if (budget > 900) {
          return splitIntoQrChunks(text, Math.floor(budget * 0.72));
        }
        return {
          ok: false,
          error: 'Could not encode part ' + (p + 1) + ' into a standard QR code.'
        };
      }
      parts.push({
        index: p,
        total: total,
        label: 'Part ' + (p + 1) + ' of ' + total,
        payload: payload,
        displayPayload: payload,
        qr: qrRes.qr,
        version: qrRes.version,
        ecc: qrRes.ecc,
        mode: qrRes.mode,
        byteLength: qrRes.byteLength
      });
    }

    return {
      ok: true,
      parts: parts,
      totalParts: total,
      totalBytes: byteLenFn(text)
    };
  }

  /**
   * Parse #RGB or #RRGGBB hex into [r, g, b] (0-255).
   */
  function hexToRgb(hex) {
    var clean = String(hex || '').trim().replace(/^#/, '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function channelLuminance(c) {
    var s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function relativeLuminance(rgb) {
    return 0.2126 * channelLuminance(rgb[0]) +
           0.7152 * channelLuminance(rgb[1]) +
           0.0722 * channelLuminance(rgb[2]);
  }

  /**
   * Calculate WCAG contrast ratio and detect inverted light-on-dark QR schemes.
   */
  function getContrastInfo(fgHex, bgHex) {
    var fgRgb = hexToRgb(fgHex) || [0, 0, 0];
    var bgRgb = hexToRgb(bgHex) || [255, 255, 255];

    var fgLum = relativeLuminance(fgRgb);
    var bgLum = relativeLuminance(bgRgb);
    var lighter = Math.max(fgLum, bgLum);
    var darker = Math.min(fgLum, bgLum);
    var ratio = (lighter + 0.05) / (darker + 0.05);

    return {
      ratio: Math.round(ratio * 100) / 100,
      isLowContrast: ratio < 4.5,
      isVeryLowContrast: ratio < 3,
      isInverted: fgLum > bgLum,
      fgLuminance: fgLum,
      bgLuminance: bgLum
    };
  }

  /**
   * Normalize color input to safe #RRGGBB string.
   */
  function safeHex(hex, fallback) {
    var rgb = hexToRgb(hex);
    if (!rgb) return fallback;
    var toHex = function (n) { return ('0' + n.toString(16)).slice(-2); };
    return ('#' + toHex(rgb[0]) + toHex(rgb[1]) + toHex(rgb[2])).toUpperCase();
  }

  /**
   * Render a crisp pixel-aligned QR code onto a Canvas element at the exact
   * requested pixel dimensions (256, 512, 1024, or 2048 px).
   */
  function renderToCanvas(canvas, qr, options) {
    var size = Number(options.size) || 512;
    var margin = Math.max(2, Math.min(10, Number(options.margin) || 4));
    var fgColor = safeHex(options.fgColor, '#000000');
    var bgColor = safeHex(options.bgColor, '#FFFFFF');
    var transparent = Boolean(options.transparent);

    var moduleCount = qr.getModuleCount();
    var totalModules = moduleCount + margin * 2;

    canvas.width = size;
    canvas.height = size;

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    if (transparent) {
      ctx.clearRect(0, 0, size, size);
    } else {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, size, size);
    }

    var cellSize = Math.floor(size / totalModules);
    if (cellSize < 1) cellSize = 1;

    var qrPixelSize = moduleCount * cellSize;
    var offset = Math.floor((size - qrPixelSize) / 2);

    ctx.fillStyle = fgColor;

    for (var r = 0; r < moduleCount; r++) {
      var runStart = -1;
      for (var c = 0; c <= moduleCount; c++) {
        var dark = c < moduleCount && qr.isDark(r, c);
        if (dark && runStart === -1) {
          runStart = c;
        } else if (!dark && runStart !== -1) {
          var x = offset + runStart * cellSize;
          var y = offset + r * cellSize;
          ctx.fillRect(x, y, (c - runStart) * cellSize, cellSize);
          runStart = -1;
        }
      }
    }
  }

  /**
   * Generate a compact, crisp vector SVG string with merged horizontal paths.
   */
  function renderToSvg(qr, options) {
    var size = Number(options.size) || 512;
    var margin = Math.max(2, Math.min(10, Number(options.margin) || 4));
    var fgColor = safeHex(options.fgColor, '#000000');
    var bgColor = safeHex(options.bgColor, '#FFFFFF');
    var transparent = Boolean(options.transparent);

    var moduleCount = qr.getModuleCount();
    var viewSize = moduleCount + margin * 2;
    var paths = [];

    for (var r = 0; r < moduleCount; r++) {
      var runStart = -1;
      for (var c = 0; c <= moduleCount; c++) {
        var dark = c < moduleCount && qr.isDark(r, c);
        if (dark && runStart === -1) {
          runStart = c;
        } else if (!dark && runStart !== -1) {
          var len = c - runStart;
          paths.push('M' + (runStart + margin) + ' ' + (r + margin) + 'h' + len + 'v1h-' + len + 'z');
          runStart = -1;
        }
      }
    }

    var bgRect = transparent
      ? ''
      : '  <rect width="' + viewSize + '" height="' + viewSize + '" fill="' + bgColor + '"/>\n';

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + viewSize + ' ' + viewSize + '" shape-rendering="crispEdges" role="img" aria-label="Generated QR Code">',
      bgRect + '  <path d="' + paths.join('') + '" fill="' + fgColor + '"/>',
      '</svg>'
    ].join('\n');
  }

  /**
   * Export canvas to a PNG Blob (supports older browsers via fallback).
   */
  function canvasToPngBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('PNG export failed.'));
        }, 'image/png');
        return;
      }
      try {
        var dataUrl = canvas.toDataURL('image/png');
        var parts = dataUrl.split(',');
        var binary = atob(parts[1]);
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch (e) {
        reject(e);
      }
    });
  }

  global.AvezomQREngine = {
    MAX_BYTES_BY_ECC: MAX_BYTES_BY_ECC,
    MAX_CAPACITY_BY_MODE: MAX_CAPACITY_BY_MODE,
    MAX_SPLIT_PARTS: MAX_SPLIT_PARTS,
    detectOptimalMode: detectOptimalMode,
    getMaxCapacity: getMaxCapacity,
    createQrMatrix: createQrMatrix,
    createQrMatrixAutoEcc: createQrMatrixAutoEcc,
    splitIntoQrChunks: splitIntoQrChunks,
    getContrastInfo: getContrastInfo,
    renderToCanvas: renderToCanvas,
    renderToSvg: renderToSvg,
    canvasToPngBlob: canvasToPngBlob,
    safeHex: safeHex
  };
})(window);
