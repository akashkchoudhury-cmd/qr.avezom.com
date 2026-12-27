/* ==========================================================================
   Avezom QR — Application UI Controller
   100% client-side. No localStorage, no cookies, no analytics, no network calls.
   Uses safe DOM APIs only (never injects user content as HTML).
   ========================================================================== */

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * Static trusted SVG path definitions (stroke-based, 24x24 viewBox).
   */
  var ICON_PATHS = {
    globe: [
      { tag: 'circle', cx: '12', cy: '12', r: '9' },
      { tag: 'path', d: 'M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' }
    ],
    text: [
      { tag: 'path', d: 'M4 6h16M4 11h16M4 16h10' }
    ],
    wifi: [
      { tag: 'path', d: 'M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01' }
    ],
    vcard: [
      { tag: 'rect', x: '3', y: '5', width: '18', height: '14', rx: '2.5' },
      { tag: 'circle', cx: '9', cy: '11', r: '2.2' },
      { tag: 'path', d: 'M6 16.2c.7-1.7 1.9-2.4 3-2.4s2.3.7 3 2.4M14.5 10h3.5M14.5 13.5h3.5' }
    ],
    email: [
      { tag: 'rect', x: '3', y: '5', width: '18', height: '14', rx: '2.5' },
      { tag: 'path', d: 'm3.5 7 8.5 6 8.5-6' }
    ],
    phone: [
      { tag: 'path', d: 'M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.09 5.18 2 2 0 0 1 5.07 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.63 2.63a2 2 0 0 1-.45 2.11L9 10.71a16 16 0 0 0 4.29 4.29l1.25-1.25a2 2 0 0 1 2.11-.45c.85.3 1.73.51 2.63.63A2 2 0 0 1 22 16.92z' }
    ],
    sms: [
      { tag: 'path', d: 'M21 12a8 8 0 0 1-8 8H7l-4 3v-7a8 8 0 1 1 18-4z' },
      { tag: 'path', d: 'M8 11h8M8 14.5h5' }
    ],
    whatsapp: [
      { tag: 'path', d: 'M20.5 11.7a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.4-4.8A8.5 8.5 0 1 1 20.5 11.7z' },
      { tag: 'path', d: 'M9.2 8.7c.2-.4.5-.4.8-.4h.6c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c.4.8 1.2 1.6 2 2l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.6c0 .3 0 .6-.4.8-.5.3-1.4.6-2.5.2-1.4-.5-3-1.9-3.9-3.4-.7-1.1-.8-2.2-.4-2.8z' }
    ],
    location: [
      { tag: 'path', d: 'M20 10c0 5.4-8 11.8-8 11.8S4 15.4 4 10a8 8 0 1 1 16 0z' },
      { tag: 'circle', cx: '12', cy: '10', r: '3' }
    ],
    calendar: [
      { tag: 'rect', x: '3', y: '5', width: '18', height: '16', rx: '2.5' },
      { tag: 'path', d: 'M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01' }
    ],
    info: [
      { tag: 'circle', cx: '12', cy: '12', r: '9' },
      { tag: 'path', d: 'M12 16v-4M12 8h.01' }
    ],
    alert: [
      { tag: 'path', d: 'M10.3 3.9 2.4 17.6A1.8 1.8 0 0 0 4 20.3h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.9 1.9 0 0 0-3.4 0z' },
      { tag: 'path', d: 'M12 9v4M12 17h.01' }
    ],
    check: [
      { tag: 'path', d: 'm5 12.5 4.2 4.2L19 7' }
    ],
    arrowRight: [
      { tag: 'path', d: 'M5 12h14m-6-6 6 6-6 6' }
    ],
    link: [
      { tag: 'path', d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' },
      { tag: 'path', d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }
    ]
  };

  function createIconSvg(name, size) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size || 20));
    svg.setAttribute('height', String(size || 20));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    var shapes = ICON_PATHS[name] || ICON_PATHS.globe;
    for (var i = 0; i < shapes.length; i++) {
      var spec = shapes[i];
      var el = document.createElementNS(SVG_NS, spec.tag);
      for (var key in spec) {
        if (key !== 'tag' && Object.prototype.hasOwnProperty.call(spec, key)) {
          el.setAttribute(key, spec[key]);
        }
      }
      svg.appendChild(el);
    }
    return svg;
  }

  /**
   * Preset color themes (checked for solid scan contrast).
   */
  var COLOR_PRESETS = [
    { id: 'classic', label: 'Classic', fg: '#000000', bg: '#FFFFFF' },
    { id: 'avezom', label: 'Purple', fg: '#4C1D95', bg: '#FFFFFF' },
    { id: 'indigo', label: 'Indigo', fg: '#1E1B4B', bg: '#FFFFFF' },
    { id: 'emerald', label: 'Emerald', fg: '#065F46', bg: '#FFFFFF' },
    { id: 'royal', label: 'Royal Blue', fg: '#1E3A8A', bg: '#FFFFFF' },
    { id: 'burgundy', label: 'Burgundy', fg: '#881337', bg: '#FFFFFF' },
    { id: 'lavender', label: 'Soft Lavender', fg: '#2E1065', bg: '#F5F3FF' }
  ];

  /**
   * Glossy inline quick color tiles (matches reference design palette).
   */
  var QUICK_COLORS = [
    { id: 'purple', label: 'Purple', hex: '#6D28D9' },
    { id: 'blue', label: 'Blue', hex: '#2563EB' },
    { id: 'cyan', label: 'Cyan', hex: '#0891B2' },
    { id: 'green', label: 'Green', hex: '#16A34A' },
    { id: 'amber', label: 'Amber', hex: '#F59E0B' },
    { id: 'orange', label: 'Orange', hex: '#EA580C' },
    { id: 'pink', label: 'Pink', hex: '#DB2777' }
  ];

  var DEFAULT_STYLE = {
    fgColor: '#6D28D9',
    bgColor: '#FFFFFF',
    size: 512,
    ecc: 'M',
    margin: 4,
    transparent: false
  };

  /* ------------------------------------------------------------------------
     Shared site chrome (all pages: index, privacy, terms, contact)
     ------------------------------------------------------------------------ */
  function initFooterYear() {
    var year = String(new Date().getFullYear());
    var els = document.querySelectorAll('.current-year');
    for (var i = 0; i < els.length; i++) {
      els[i].textContent = year;
    }
  }

  function initHeader() {
    var header = document.getElementById('siteHeader');
    var toggle = document.getElementById('menuToggle');
    var mobileNav = document.getElementById('mobileNav');

    if (header) {
      var onScroll = function () {
        if (window.scrollY > 12) header.classList.add('is-scrolled');
        else header.classList.remove('is-scrolled');
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    if (toggle && mobileNav) {
      var setMenuOpen = function (open) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        mobileNav.classList.toggle('is-open', open);
        mobileNav.hidden = !open;
      };

      toggle.addEventListener('click', function () {
        var isOpen = toggle.getAttribute('aria-expanded') === 'true';
        setMenuOpen(!isOpen);
      });

      var links = mobileNav.querySelectorAll('a');
      for (var i = 0; i < links.length; i++) {
        links[i].addEventListener('click', function () {
          setMenuOpen(false);
        });
      }

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
          setMenuOpen(false);
          toggle.focus();
        }
      });

      document.addEventListener('click', function (e) {
        if (
          toggle.getAttribute('aria-expanded') === 'true' &&
          !mobileNav.contains(e.target) &&
          !toggle.contains(e.target)
        ) {
          setMenuOpen(false);
        }
      });

      window.addEventListener('resize', function () {
        if (window.innerWidth > 960 && toggle.getAttribute('aria-expanded') === 'true') {
          setMenuOpen(false);
        }
      });
    }
  }

  function initFaqAccordion() {
    var buttons = document.querySelectorAll('.faq-question');
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var expanded = btn.getAttribute('aria-expanded') === 'true';
          var panelId = btn.getAttribute('aria-controls');
          var panel = panelId ? document.getElementById(panelId) : null;
          var item = btn.closest('.faq-item');

          btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
          if (panel) panel.hidden = expanded;
          if (item) item.classList.toggle('is-open', !expanded);
        });
      })(buttons[i]);
    }
  }

  /* ------------------------------------------------------------------------
     QR Generator Controller (homepage only)
     ------------------------------------------------------------------------ */
  function initQrStudio() {
    var form = document.getElementById('qrGeneratorForm');
    if (!form || !window.AvezomQRTypes || !window.AvezomQREngine) return;

    var Types = window.AvezomQRTypes;
    var Engine = window.AvezomQREngine;

    var state = {
      activeType: 'website',
      formValues: {},
      style: {
        fgColor: DEFAULT_STYLE.fgColor,
        bgColor: DEFAULT_STYLE.bgColor,
        size: DEFAULT_STYLE.size,
        ecc: DEFAULT_STYLE.ecc,
        margin: DEFAULT_STYLE.margin,
        transparent: DEFAULT_STYLE.transparent
      },
      currentQr: null,
      currentPayload: '',
      currentDisplayPayload: '',
      currentTypeId: '',
      currentVersion: 0,
      currentEcc: DEFAULT_STYLE.ecc,
      currentBytes: 0,
      parts: [],
      activePartIndex: 0
    };

    // DOM References
    var typeTabsEl = document.getElementById('qrTypeTabs');
    var typesShowcaseEl = document.getElementById('typesShowcaseGrid');
    var formFieldsEl = document.getElementById('qrFormFields');
    var activeTypeIconEl = document.getElementById('activeTypeIcon');
    var activeTypeTitleEl = document.getElementById('activeTypeTitle');
    var activeTypeSubtitleEl = document.getElementById('activeTypeSubtitle');
    var formErrorBanner = document.getElementById('formErrorBanner');
    var formErrorText = document.getElementById('formErrorText');
    var formNoticeBanner = document.getElementById('formNoticeBanner');
    var formNoticeText = document.getElementById('formNoticeText');
    var formClearBtn = document.getElementById('formClearBtn');

    // Customization DOM
    var fgPicker = document.getElementById('fgColorPicker');
    var fgHex = document.getElementById('fgColorHex');
    var bgPicker = document.getElementById('bgColorPicker');
    var bgHex = document.getElementById('bgColorHex');
    var bgControlWrap = document.getElementById('bgColorControl');
    var presetSwatchesEl = document.getElementById('presetSwatches');
    var quickColorDock = document.getElementById('quickColorDock');
    var quickSizeDock = document.getElementById('quickSizeDock');
    var advancedStylePanel = document.getElementById('advancedStylePanel');
    var sizeSelect = document.getElementById('qrSizeSelect');
    var eccSelect = document.getElementById('qrEccSelect');
    var marginRange = document.getElementById('qrMarginRange');
    var marginValueBadge = document.getElementById('qrMarginBadge');
    var transparentCheckbox = document.getElementById('qrTransparentCheckbox');
    var contrastPill = document.getElementById('contrastPill');
    var styleWarningBanner = document.getElementById('styleWarningBanner');
    var styleWarningText = document.getElementById('styleWarningText');
    var resetStyleBtn = document.getElementById('resetStyleBtn');

    // Preview DOM
    var previewStage = document.getElementById('previewStage');
    var previewPlaceholder = document.getElementById('previewPlaceholder');
    var previewCanvasWrap = document.getElementById('previewCanvasWrap');
    var qrCanvas = document.getElementById('qrCanvas');
    var previewMeta = document.getElementById('previewMeta');
    var metaType = document.getElementById('metaType');
    var metaSize = document.getElementById('metaSize');
    var metaEcc = document.getElementById('metaEcc');
    var multiPartNav = document.getElementById('multiPartNav');
    var prevPartBtn = document.getElementById('prevPartBtn');
    var nextPartBtn = document.getElementById('nextPartBtn');
    var partLabel = document.getElementById('partLabel');
    var downloadAllPartsBtn = document.getElementById('downloadAllPartsBtn');
    var downloadPngBtn = document.getElementById('downloadPngBtn');
    var downloadSvgBtn = document.getElementById('downloadSvgBtn');
    var copyImageBtn = document.getElementById('copyImageBtn');
    var shareQrBtn = document.getElementById('shareQrBtn');
    var shareSupportNote = document.getElementById('shareSupportNote');
    var resetAllBtn = document.getElementById('resetAllBtn');
    var statusMessage = document.getElementById('previewStatus');
    var encodedDetails = document.getElementById('encodedDetails');
    var encodedCode = document.getElementById('encodedCode');
    var encodedPrivacyHint = document.getElementById('encodedPrivacyHint');

    // Detect Clipboard / Share capabilities safely
    var canCopyImage = Boolean(
      window.isSecureContext &&
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof window.ClipboardItem === 'function'
    );

    var canNativeShare = Boolean(
      window.isSecureContext &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function'
    );

    if (!canCopyImage && copyImageBtn) {
      copyImageBtn.hidden = true;
    }
    if (!canNativeShare && shareQrBtn) {
      shareQrBtn.hidden = true;
    }
    if ((!canCopyImage || !canNativeShare) && shareSupportNote) {
      var missing = [];
      if (!canCopyImage) missing.push('copying images');
      if (!canNativeShare) missing.push('direct sharing');
      shareSupportNote.textContent =
        'Note: ' + missing.join(' and ') + ' require HTTPS and a supported browser. PNG and SVG downloads work offline everywhere.';
      shareSupportNote.hidden = false;
    }

    function setBanner(banner, textEl, message) {
      if (!banner || !textEl) return;
      if (message) {
        textEl.textContent = message;
        banner.hidden = false;
      } else {
        textEl.textContent = '';
        banner.hidden = true;
      }
    }

    function announceStatus(message, isError) {
      if (!statusMessage) return;
      statusMessage.textContent = message || '';
      statusMessage.className = isError ? 'alert alert-error' : 'alert alert-success';
      statusMessage.hidden = !message;
    }

    function getFieldValues(typeId) {
      if (!state.formValues[typeId]) {
        state.formValues[typeId] = {};
      }
      return state.formValues[typeId];
    }

    function clearFieldValidationMarks() {
      var invalids = formFieldsEl.querySelectorAll('[aria-invalid="true"]');
      for (var i = 0; i < invalids.length; i++) {
        invalids[i].removeAttribute('aria-invalid');
      }
    }

    /* Render Type Tabs */
    function renderTypeTabs() {
      typeTabsEl.textContent = '';
      Types.types.forEach(function (typeObj, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'type-tab';
        btn.id = 'tab-' + typeObj.id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', 'qrFormPanel');
        btn.setAttribute('aria-selected', typeObj.id === state.activeType ? 'true' : 'false');
        btn.setAttribute('tabindex', typeObj.id === state.activeType ? '0' : '-1');
        btn.dataset.typeId = typeObj.id;
        btn.appendChild(createIconSvg(typeObj.icon, 18));

        var span = document.createElement('span');
        span.textContent = typeObj.shortLabel;
        btn.appendChild(span);

        btn.addEventListener('click', function () {
          selectType(typeObj.id, false);
        });

        btn.addEventListener('keydown', function (e) {
          var nextIdx = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % Types.types.length;
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + Types.types.length) % Types.types.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = Types.types.length - 1;
          if (nextIdx !== -1) {
            e.preventDefault();
            var nextType = Types.types[nextIdx];
            selectType(nextType.id, false);
            var targetBtn = document.getElementById('tab-' + nextType.id);
            if (targetBtn) {
              targetBtn.focus();
              targetBtn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
            }
          }
        });

        typeTabsEl.appendChild(btn);
      });
    }

    /* Render QR Types Showcase Grid */
    function renderShowcaseGrid() {
      if (!typesShowcaseEl) return;
      typesShowcaseEl.textContent = '';
      Types.types.forEach(function (typeObj) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'type-showcase-card';

        var iconWrap = document.createElement('span');
        iconWrap.className = 'icon-3d ' + typeObj.colorClass;
        iconWrap.appendChild(createIconSvg(typeObj.icon, 24));
        card.appendChild(iconWrap);

        var title = document.createElement('h3');
        title.textContent = typeObj.label;
        card.appendChild(title);

        var desc = document.createElement('p');
        desc.textContent = typeObj.subtitle;
        card.appendChild(desc);

        var cta = document.createElement('span');
        cta.className = 'type-card-cta';
        cta.textContent = 'Create ' + typeObj.shortLabel;
        cta.appendChild(createIconSvg('arrowRight', 15));
        card.appendChild(cta);

        card.addEventListener('click', function () {
          selectType(typeObj.id, true);
        });

        typesShowcaseEl.appendChild(card);
      });
    }

    /* Render dynamic fields for active QR type */
    function renderFormFields(typeObj) {
      var values = getFieldValues(typeObj.id);
      formFieldsEl.textContent = '';

      // Header sync
      activeTypeIconEl.className = 'icon-3d ' + typeObj.colorClass;
      activeTypeIconEl.textContent = '';
      activeTypeIconEl.appendChild(createIconSvg(typeObj.icon, 24));
      activeTypeTitleEl.textContent = typeObj.label;
      activeTypeSubtitleEl.textContent = typeObj.subtitle;

      var formPanel = document.getElementById('qrFormPanel');
      if (formPanel) {
        formPanel.setAttribute('aria-labelledby', 'tab-' + typeObj.id);
      }

      var rowsMap = {};
      var renderedOrder = [];

      typeObj.fields.forEach(function (field) {
        if (values[field.name] === undefined && field.defaultValue !== undefined) {
          values[field.name] = field.defaultValue;
        }
        if (field.row) {
          if (!rowsMap[field.row]) {
            var rowDiv = document.createElement('div');
            rowDiv.className = 'form-row';
            rowsMap[field.row] = rowDiv;
            renderedOrder.push(rowDiv);
          }
          rowsMap[field.row].appendChild(buildFieldElement(typeObj, field, values));
        } else {
          renderedOrder.push(buildFieldElement(typeObj, field, values));
        }
      });

      renderedOrder.forEach(function (el) {
        formFieldsEl.appendChild(el);
      });

      // Wi-Fi password toggle interaction with security select
      if (typeObj.id === 'wifi') {
        syncWifiSecurityState();
      }

      // Contextual note
      if (typeObj.note) {
        var noteBox = document.createElement('div');
        noteBox.className = 'type-note';
        noteBox.appendChild(createIconSvg('info', 18));
        var noteText = document.createElement('span');
        noteText.textContent = typeObj.note;
        noteBox.appendChild(noteText);
        formFieldsEl.appendChild(noteBox);
      }
    }

    function syncWifiSecurityState() {
      var secEl = document.getElementById('field-wifi-security');
      var pwdEl = document.getElementById('field-wifi-password');
      var pwdToggle = document.getElementById('wifiPasswordToggle');
      if (!secEl || !pwdEl) return;
      var isOpen = secEl.value === 'nopass';
      pwdEl.disabled = isOpen;
      if (pwdToggle) pwdToggle.disabled = isOpen;
      if (isOpen) {
        pwdEl.placeholder = 'No password required for open network';
      } else {
        pwdEl.placeholder = 'Enter Wi-Fi password';
      }
    }

    function buildFieldElement(typeObj, field, values) {
      var fieldId = 'field-' + typeObj.id + '-' + field.name;

      if (field.type === 'checkbox') {
        var wrap = document.createElement('div');
        wrap.className = 'field-group';
        var label = document.createElement('label');
        label.className = 'checkbox-label';
        label.setAttribute('for', fieldId);

        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = fieldId;
        cb.name = field.name;
        cb.checked = Boolean(values[field.name]);
        cb.addEventListener('change', function () {
          values[field.name] = cb.checked;
        });

        var span = document.createElement('span');
        span.textContent = field.label;

        label.appendChild(cb);
        label.appendChild(span);
        wrap.appendChild(label);
        return wrap;
      }

      var group = document.createElement('div');
      group.className = 'field-group';

      var labelRow = document.createElement('div');
      labelRow.className = 'field-label-row';

      var lbl = document.createElement('label');
      lbl.className = 'field-label';
      lbl.setAttribute('for', fieldId);
      lbl.textContent = field.label;
      labelRow.appendChild(lbl);

      if (field.required) {
        var req = document.createElement('span');
        req.className = 'required-tag';
        req.textContent = 'Required';
        labelRow.appendChild(req);
      } else {
        var opt = document.createElement('span');
        opt.className = 'optional-tag';
        opt.textContent = 'Optional';
        labelRow.appendChild(opt);
      }
      group.appendChild(labelRow);

      var hintId = field.hint ? fieldId + '-hint' : '';
      var input;

      if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.className = 'field-textarea';
        input.rows = 4;
      } else if (field.type === 'select') {
        input = document.createElement('select');
        input.className = 'field-select';
        (field.options || []).forEach(function (optData) {
          var option = document.createElement('option');
          option.value = optData.value;
          option.textContent = optData.label;
          input.appendChild(option);
        });
      } else {
        input = document.createElement('input');
        input.type = field.type;
        input.className = 'field-input';
      }

      input.id = fieldId;
      input.name = field.name;
      if (field.placeholder) input.placeholder = field.placeholder;
      if (field.autocomplete) input.autocomplete = field.autocomplete;
      if (field.inputmode) input.setAttribute('inputmode', field.inputmode);
      if (hintId) input.setAttribute('aria-describedby', hintId);
      input.value = values[field.name] !== undefined ? String(values[field.name]) : '';

      var counterEl = null;
      var updateCounter = function () {
        if (!counterEl) return;
        var val = input.value || '';
        var bytes = Types.utf8ByteLength(val);
        var mode = val ? Engine.detectOptimalMode(val) : 'Byte';
        var modeLen = mode === 'Byte' ? bytes : val.length;
        var selectedMax = Engine.getMaxCapacity(mode, state.style.ecc);
        var maxL = Engine.getMaxCapacity(mode, 'L');
        var unit = mode === 'Byte' ? 'bytes' : 'chars';
        if (modeLen > maxL) {
          var estParts = Math.ceil(bytes / 1950);
          counterEl.textContent = val.length + ' chars · ' + bytes + ' bytes · auto-splits into ~' + estParts + ' QR parts';
          counterEl.style.color = '#6D28D9';
          counterEl.style.fontWeight = '700';
        } else if (modeLen > selectedMax) {
          counterEl.textContent = val.length + ' chars · ' + modeLen + ' / ' + maxL + ' ' + unit + ' (auto-uses ECC L)';
          counterEl.style.color = '#92400E';
          counterEl.style.fontWeight = '700';
        } else {
          counterEl.textContent = val.length + ' chars · ' + modeLen + ' / ' + selectedMax + ' ' + unit + (mode !== 'Byte' ? ' (' + mode + ')' : '');
          counterEl.style.color = '';
          counterEl.style.fontWeight = '';
        }
      };

      input.addEventListener('input', function () {
        values[field.name] = input.value;
        input.removeAttribute('aria-invalid');
        setBanner(formErrorBanner, formErrorText, '');
        updateCounter();
      });

      input.addEventListener('change', function () {
        values[field.name] = input.value;
        if (typeObj.id === 'wifi' && field.name === 'security') {
          syncWifiSecurityState();
        }
        updateCounter();
      });

      if (field.showPasswordToggle) {
        var pwdWrap = document.createElement('div');
        pwdWrap.className = 'password-wrap';
        pwdWrap.appendChild(input);

        var toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'wifiPasswordToggle';
        toggleBtn.className = 'password-toggle';
        toggleBtn.setAttribute('aria-pressed', 'false');
        toggleBtn.setAttribute('aria-label', 'Show Wi-Fi password');
        toggleBtn.textContent = 'Show';
        toggleBtn.addEventListener('click', function () {
          var showing = input.type === 'text';
          input.type = showing ? 'password' : 'text';
          toggleBtn.setAttribute('aria-pressed', showing ? 'false' : 'true');
          toggleBtn.setAttribute('aria-label', showing ? 'Show Wi-Fi password' : 'Hide Wi-Fi password');
          toggleBtn.textContent = showing ? 'Show' : 'Hide';
        });

        pwdWrap.appendChild(toggleBtn);
        group.appendChild(pwdWrap);
      } else if (typeObj.id === 'website' && field.name === 'url') {
        var urlWrap = document.createElement('div');
        urlWrap.className = 'input-with-icon';
        var leadIcon = document.createElement('span');
        leadIcon.className = 'input-lead-icon';
        leadIcon.appendChild(createIconSvg('link', 19));
        urlWrap.appendChild(leadIcon);
        urlWrap.appendChild(input);
        group.appendChild(urlWrap);
      } else {
        group.appendChild(input);
      }

      if (field.showCounter || field.showClear) {
        var metaBar = document.createElement('div');
        metaBar.className = 'field-meta-bar';
        if (field.showCounter) {
          counterEl = document.createElement('span');
          counterEl.setAttribute('aria-live', 'polite');
          metaBar.appendChild(counterEl);
          updateCounter();
        }
        if (field.showClear) {
          var clearTxtBtn = document.createElement('button');
          clearTxtBtn.type = 'button';
          clearTxtBtn.className = 'btn btn-ghost btn-sm';
          clearTxtBtn.textContent = 'Clear text';
          clearTxtBtn.addEventListener('click', function () {
            input.value = '';
            values[field.name] = '';
            input.focus();
            updateCounter();
          });
          metaBar.appendChild(clearTxtBtn);
        }
        group.appendChild(metaBar);
      }

      if (field.hint) {
        var hint = document.createElement('p');
        hint.className = 'field-hint';
        hint.id = hintId;
        hint.textContent = field.hint;
        group.appendChild(hint);
      }

      return group;
    }

    function selectType(typeId, scrollAndFocus) {
      state.activeType = typeId;
      var tabs = typeTabsEl.querySelectorAll('.type-tab');
      for (var i = 0; i < tabs.length; i++) {
        var isActive = tabs[i].dataset.typeId === typeId;
        tabs[i].setAttribute('aria-selected', isActive ? 'true' : 'false');
        tabs[i].setAttribute('tabindex', isActive ? '0' : '-1');
      }

      var typeObj = Types.getTypeById(typeId);
      renderFormFields(typeObj);
      setBanner(formErrorBanner, formErrorText, '');
      setBanner(formNoticeBanner, formNoticeText, '');

      if (scrollAndFocus) {
        var genSection = document.getElementById('generator');
        if (genSection) {
          genSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        var activeTab = document.getElementById('tab-' + typeId);
        if (activeTab) {
          activeTab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        }
        setTimeout(function () {
          var firstInput = formFieldsEl.querySelector('input, textarea, select');
          if (firstInput) firstInput.focus({ preventScroll: true });
        }, 360);
      }
    }

    /* Render Glossy Quick Color Swatch Dock */
    function renderQuickColorDock() {
      if (!quickColorDock) return;
      quickColorDock.textContent = '';
      var fgUpper = state.style.fgColor.toUpperCase();

      QUICK_COLORS.forEach(function (c) {
        var isActive = fgUpper === c.hex.toUpperCase();
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'color-tile';
        btn.style.background = c.hex;
        btn.setAttribute('aria-label', c.label + ' QR color (' + c.hex + ')');
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        if (isActive) btn.textContent = '✓';

        btn.addEventListener('click', function () {
          state.style.fgColor = c.hex;
          if (state.style.transparent === false && state.style.bgColor === c.hex) {
            state.style.bgColor = '#FFFFFF';
          }
          syncStyleControls();
          refreshPreviewIfGenerated(false);
        });
        quickColorDock.appendChild(btn);
      });

      // Rainbow custom color picker opener
      var rainbowBtn = document.createElement('button');
      rainbowBtn.type = 'button';
      rainbowBtn.className = 'color-tile color-tile-rainbow';
      rainbowBtn.setAttribute('aria-label', 'Open custom hex color picker');
      rainbowBtn.setAttribute('title', 'Custom color');
      rainbowBtn.addEventListener('click', function () {
        if (advancedStylePanel) {
          advancedStylePanel.open = true;
        }
        fgPicker.focus();
        fgPicker.click();
      });
      quickColorDock.appendChild(rainbowBtn);
    }

    function syncQuickSizePills() {
      if (!quickSizeDock) return;
      var pills = quickSizeDock.querySelectorAll('.size-pill');
      for (var i = 0; i < pills.length; i++) {
        var isMatch = Number(pills[i].getAttribute('data-size')) === state.style.size;
        pills[i].setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      }
    }

    /* Render Color Preset Swatches */
    function renderColorPresets() {
      renderQuickColorDock();
      presetSwatchesEl.textContent = '';
      var fgUpper = state.style.fgColor.toUpperCase();
      var bgUpper = state.style.bgColor.toUpperCase();

      COLOR_PRESETS.forEach(function (preset) {
        var isActive = !state.style.transparent && fgUpper === preset.fg && bgUpper === preset.bg;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch-btn';
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        btn.setAttribute('aria-label', preset.label + ' color preset (' + preset.fg + ' on ' + preset.bg + ')');

        var dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.background = 'linear-gradient(135deg, ' + preset.fg + ' 55%, ' + preset.bg + ' 55%)';
        if (isActive) {
          dot.textContent = '✓';
        }
        btn.appendChild(dot);

        var label = document.createElement('span');
        label.textContent = preset.label;
        btn.appendChild(label);

        btn.addEventListener('click', function () {
          state.style.fgColor = preset.fg;
          state.style.bgColor = preset.bg;
          state.style.transparent = false;
          syncStyleControls();
          refreshPreviewIfGenerated(false);
        });

        presetSwatchesEl.appendChild(btn);
      });
    }

    function updateContrastWarnings() {
      var warnings = [];

      if (state.style.transparent) {
        contrastPill.className = 'contrast-pill is-transparent';
        contrastPill.textContent = 'Transparent BG';
        warnings.push('Transparent backgrounds can reduce scan reliability when placed over dark or busy surfaces. Always ensure strong contrast behind the QR code.');
      } else {
        var info = Engine.getContrastInfo(state.style.fgColor, state.style.bgColor);
        if (info.isInverted) {
          contrastPill.className = 'contrast-pill is-warn';
          contrastPill.textContent = 'Inverted · ' + info.ratio.toFixed(2) + ':1';
          warnings.push('Light QR modules on a dark background (inverted colors) fail to scan on many cameras. Dark foreground on a light background is strongly recommended.');
        } else if (info.isLowContrast) {
          contrastPill.className = 'contrast-pill is-warn';
          contrastPill.textContent = 'Low contrast · ' + info.ratio.toFixed(2) + ':1';
          warnings.push('Color contrast is low (' + info.ratio.toFixed(2) + ':1). Choose darker modules and a lighter background for more reliable scanning.');
        } else {
          contrastPill.className = 'contrast-pill is-good';
          contrastPill.textContent = 'Contrast ' + info.ratio.toFixed(2) + ':1';
        }
      }

      if (state.style.margin < 4) {
        warnings.push('A quiet zone of at least 4 modules is recommended by the QR standard. Smaller margins may cause scanning issues.');
      }

      if (warnings.length) {
        styleWarningText.textContent = warnings.join(' ');
        styleWarningBanner.hidden = false;
      } else {
        styleWarningText.textContent = '';
        styleWarningBanner.hidden = true;
      }
    }

    function syncStyleControls() {
      fgPicker.value = state.style.fgColor;
      fgHex.value = state.style.fgColor;
      bgPicker.value = state.style.bgColor;
      bgHex.value = state.style.bgColor;
      sizeSelect.value = String(state.style.size);
      eccSelect.value = state.style.ecc;
      marginRange.value = String(state.style.margin);
      marginValueBadge.textContent = state.style.margin + ' modules';
      transparentCheckbox.checked = state.style.transparent;

      bgPicker.disabled = state.style.transparent;
      bgHex.disabled = state.style.transparent;
      bgControlWrap.classList.toggle('is-disabled', state.style.transparent);

      renderColorPresets();
      syncQuickSizePills();
      updateContrastWarnings();

      // Update plain text counter if visible because ECC capacity may change
      if (state.activeType === 'text') {
        var textArea = document.getElementById('field-text-text');
        if (textArea) textArea.dispatchEvent(new Event('input'));
      }
    }

    function updatePreviewVisuals() {
      if (!state.currentQr) {
        previewStage.classList.remove('has-qr', 'is-transparent');
        previewPlaceholder.hidden = false;
        previewCanvasWrap.hidden = true;
        previewMeta.hidden = true;
        if (multiPartNav) multiPartNav.hidden = true;
        encodedDetails.hidden = true;
        downloadPngBtn.disabled = true;
        downloadSvgBtn.disabled = true;
        if (copyImageBtn) copyImageBtn.disabled = true;
        if (shareQrBtn) shareQrBtn.disabled = true;
        return;
      }

      Engine.renderToCanvas(qrCanvas, state.currentQr, state.style);
      previewStage.classList.add('has-qr');
      previewStage.classList.toggle('is-transparent', state.style.transparent);
      previewPlaceholder.hidden = true;
      previewCanvasWrap.hidden = false;

      var typeObj = Types.getTypeById(state.currentTypeId);
      var isMulti = state.parts.length > 1;
      metaType.textContent = isMulti
        ? typeObj.label + ' (' + (state.activePartIndex + 1) + '/' + state.parts.length + ')'
        : typeObj.label;
      metaSize.textContent = state.style.size + ' × ' + state.style.size + ' px';
      metaEcc.textContent = 'ECC ' + state.currentEcc + ' · v' + state.currentVersion;
      previewMeta.hidden = false;

      if (multiPartNav) {
        multiPartNav.hidden = !isMulti;
        if (isMulti) {
          partLabel.textContent = 'Part ' + (state.activePartIndex + 1) + ' of ' + state.parts.length;
          prevPartBtn.disabled = state.activePartIndex <= 0;
          nextPartBtn.disabled = state.activePartIndex >= state.parts.length - 1;
        }
      }

      encodedCode.textContent = state.currentDisplayPayload;
      encodedPrivacyHint.hidden = state.currentTypeId !== 'wifi';
      encodedDetails.hidden = false;

      downloadPngBtn.disabled = false;
      downloadSvgBtn.disabled = false;
      if (copyImageBtn) copyImageBtn.disabled = false;
      if (shareQrBtn) shareQrBtn.disabled = false;
    }

    function applyPartAtIndex(index) {
      if (!state.parts.length) return;
      var safeIdx = Math.max(0, Math.min(state.parts.length - 1, index));
      var part = state.parts[safeIdx];
      state.activePartIndex = safeIdx;
      state.currentQr = part.qr;
      state.currentDisplayPayload = part.displayPayload;
      state.currentVersion = part.version;
      state.currentEcc = part.ecc;
      state.currentBytes = part.byteLength;
      updatePreviewVisuals();
    }

    function refreshPreviewIfGenerated(rebuildMatrix) {
      if (!state.currentPayload) return;
      if (rebuildMatrix) {
        // Multi-part series stay at ECC L for maximum capacity per part
        if (state.parts.length > 1) {
          updatePreviewVisuals();
          return;
        }
        var qrRes = Engine.createQrMatrixAutoEcc(state.currentPayload, state.style.ecc);
        if (!qrRes.ok) {
          // Switching to higher ECC overflowed: keep rendering cleanly via split
          var splitRes = Engine.splitIntoQrChunks(state.currentPayload);
          if (!splitRes.ok) {
            setBanner(formErrorBanner, formErrorText, splitRes.error);
            return;
          }
          state.parts = splitRes.parts;
          applyPartAtIndex(0);
          setBanner(formNoticeBanner, formNoticeText,
            'Content exceeds a single QR code limit, so it was split into ' + splitRes.totalParts + ' numbered scannable QR parts.');
          return;
        }
        state.parts = [];
        state.activePartIndex = 0;
        state.currentQr = qrRes.qr;
        state.currentVersion = qrRes.version;
        state.currentEcc = qrRes.ecc;
        state.currentBytes = qrRes.byteLength;
        setBanner(formErrorBanner, formErrorText, '');
      }
      updatePreviewVisuals();
    }

    /* Form Submission -> Validate & Generate QR Code */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldValidationMarks();
      setBanner(formErrorBanner, formErrorText, '');
      setBanner(formNoticeBanner, formNoticeText, '');
      announceStatus('', false);

      var typeObj = Types.getTypeById(state.activeType);
      var values = getFieldValues(typeObj.id);
      var result = Types.buildAndValidate(typeObj.id, values);

      if (!result.ok) {
        setBanner(formErrorBanner, formErrorText, result.error);
        if (result.fieldErrors) {
          var firstInvalid = null;
          Object.keys(result.fieldErrors).forEach(function (fieldName) {
            var el = document.getElementById('field-' + typeObj.id + '-' + fieldName);
            if (el) {
              el.setAttribute('aria-invalid', 'true');
              if (!firstInvalid) firstInvalid = el;
            }
          });
          if (firstInvalid) firstInvalid.focus();
        }
        return;
      }

      var allNotices = (result.notices || []).slice();
      var qrRes = Engine.createQrMatrixAutoEcc(result.payload, state.style.ecc);

      if (qrRes.ok) {
        state.parts = [];
        state.activePartIndex = 0;
        state.currentQr = qrRes.qr;
        state.currentPayload = result.payload;
        state.currentDisplayPayload = result.displayPayload;
        state.currentTypeId = typeObj.id;
        state.currentVersion = qrRes.version;
        state.currentEcc = qrRes.ecc;
        state.currentBytes = qrRes.byteLength;

        if (qrRes.eccLowered) {
          allNotices.push(
            'Auto-switched error correction from ' + qrRes.requestedEcc + ' to ' + qrRes.ecc +
            ' so all ' + qrRes.byteLength.toLocaleString() + ' bytes fit in a single standard QR code.'
          );
        }

        if (allNotices.length) {
          setBanner(formNoticeBanner, formNoticeText, allNotices.join(' '));
        }

        updatePreviewVisuals();
        announceStatus(typeObj.label + ' QR code generated locally (' + state.style.size + ' × ' + state.style.size + ' px). Always test with multiple devices before printing or sharing.', false);
      } else {
        // Content exceeds ISO/IEC 18004 single Version 40 limit -> split into numbered scannable parts!
        var splitRes = Engine.splitIntoQrChunks(result.payload);
        if (!splitRes.ok) {
          setBanner(formErrorBanner, formErrorText, splitRes.error);
          return;
        }

        state.parts = splitRes.parts;
        state.currentPayload = result.payload;
        state.currentTypeId = typeObj.id;
        applyPartAtIndex(0);

        allNotices.push(
          'A single standard QR code holds at most 2,953 UTF-8 bytes (ISO/IEC 18004). Your ' +
          splitRes.totalBytes.toLocaleString() + '-byte content was automatically split into ' +
          splitRes.totalParts + ' numbered, scannable QR codes. Use Prev / Next or Download All Parts.'
        );
        setBanner(formNoticeBanner, formNoticeText, allNotices.join(' '));
        announceStatus('Long content split into ' + splitRes.totalParts + ' scannable QR code parts (' + splitRes.totalBytes.toLocaleString() + ' bytes total). Viewing Part 1 of ' + splitRes.totalParts + '.', false);
      }

      // On compact mobile layouts, gently scroll preview into view
      if (window.innerWidth < 960) {
        var previewCard = document.getElementById('previewCard');
        if (previewCard) {
          previewCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    });

    /* Style control bindings (lightweight debounce for color pickers) */
    var colorTimer = null;
    function scheduleColorRefresh() {
      if (colorTimer) clearTimeout(colorTimer);
      colorTimer = setTimeout(function () {
        renderColorPresets();
        updateContrastWarnings();
        refreshPreviewIfGenerated(false);
      }, 60);
    }

    fgPicker.addEventListener('input', function () {
      state.style.fgColor = fgPicker.value.toUpperCase();
      fgHex.value = state.style.fgColor;
      scheduleColorRefresh();
    });

    fgHex.addEventListener('input', function () {
      var raw = fgHex.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
        state.style.fgColor = Engine.safeHex(raw, '#000000');
        fgPicker.value = state.style.fgColor;
        scheduleColorRefresh();
      }
    });

    fgHex.addEventListener('blur', function () {
      fgHex.value = state.style.fgColor;
    });

    bgPicker.addEventListener('input', function () {
      state.style.bgColor = bgPicker.value.toUpperCase();
      bgHex.value = state.style.bgColor;
      scheduleColorRefresh();
    });

    bgHex.addEventListener('input', function () {
      var raw = bgHex.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
        state.style.bgColor = Engine.safeHex(raw, '#FFFFFF');
        bgPicker.value = state.style.bgColor;
        scheduleColorRefresh();
      }
    });

    bgHex.addEventListener('blur', function () {
      bgHex.value = state.style.bgColor;
    });

    sizeSelect.addEventListener('change', function () {
      state.style.size = Number(sizeSelect.value) || 512;
      syncQuickSizePills();
      refreshPreviewIfGenerated(false);
    });

    if (quickSizeDock) {
      var sizePills = quickSizeDock.querySelectorAll('.size-pill');
      for (var s = 0; s < sizePills.length; s++) {
        (function (pill) {
          pill.addEventListener('click', function () {
            var nextSize = Number(pill.getAttribute('data-size')) || 512;
            state.style.size = nextSize;
            sizeSelect.value = String(nextSize);
            syncQuickSizePills();
            refreshPreviewIfGenerated(false);
          });
        })(sizePills[s]);
      }
    }

    eccSelect.addEventListener('change', function () {
      state.style.ecc = eccSelect.value || 'M';
      if (state.activeType === 'text') {
        var textArea = document.getElementById('field-text-text');
        if (textArea) textArea.dispatchEvent(new Event('input'));
      }
      refreshPreviewIfGenerated(true);
    });

    marginRange.addEventListener('input', function () {
      state.style.margin = Number(marginRange.value) || 4;
      marginValueBadge.textContent = state.style.margin + ' modules';
      updateContrastWarnings();
      refreshPreviewIfGenerated(false);
    });

    transparentCheckbox.addEventListener('change', function () {
      state.style.transparent = transparentCheckbox.checked;
      syncStyleControls();
      refreshPreviewIfGenerated(false);
    });

    resetStyleBtn.addEventListener('click', function () {
      state.style = {
        fgColor: DEFAULT_STYLE.fgColor,
        bgColor: DEFAULT_STYLE.bgColor,
        size: DEFAULT_STYLE.size,
        ecc: DEFAULT_STYLE.ecc,
        margin: DEFAULT_STYLE.margin,
        transparent: DEFAULT_STYLE.transparent
      };
      syncStyleControls();
      refreshPreviewIfGenerated(true);
      announceStatus('Style settings reset to defaults.', false);
    });

    /* Clear / Reset All Form Data from page memory */
    function clearAllData() {
      state.formValues = {};
      state.currentQr = null;
      state.currentPayload = '';
      state.currentDisplayPayload = '';
      state.currentTypeId = '';
      state.currentVersion = 0;
      state.currentBytes = 0;
      state.parts = [];
      state.activePartIndex = 0;

      // Wipe canvas pixels immediately
      var ctx = qrCanvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, qrCanvas.width, qrCanvas.height);

      encodedCode.textContent = '';
      encodedDetails.open = false;

      renderFormFields(Types.getTypeById(state.activeType));
      setBanner(formErrorBanner, formErrorText, '');
      setBanner(formNoticeBanner, formNoticeText, '');
      updatePreviewVisuals();
      announceStatus('All entered data and the preview have been cleared from memory.', false);
    }

    formClearBtn.addEventListener('click', clearAllData);
    resetAllBtn.addEventListener('click', clearAllData);

    /* Download & Share Actions */
    function getFilename(ext, partIdx) {
      var typeObj = Types.getTypeById(state.currentTypeId || state.activeType);
      if (state.parts.length > 1) {
        var idx = typeof partIdx === 'number' ? partIdx : state.activePartIndex;
        return 'avezom-qr-' + typeObj.filenameSlug + '-part-' + (idx + 1) + '-of-' + state.parts.length + '.' + ext;
      }
      return 'avezom-qr-' + typeObj.filenameSlug + '.' + ext;
    }

    if (prevPartBtn) {
      prevPartBtn.addEventListener('click', function () {
        applyPartAtIndex(state.activePartIndex - 1);
        announceStatus('Viewing Part ' + (state.activePartIndex + 1) + ' of ' + state.parts.length + '.', false);
      });
    }

    if (nextPartBtn) {
      nextPartBtn.addEventListener('click', function () {
        applyPartAtIndex(state.activePartIndex + 1);
        announceStatus('Viewing Part ' + (state.activePartIndex + 1) + ' of ' + state.parts.length + '.', false);
      });
    }

    if (downloadAllPartsBtn) {
      downloadAllPartsBtn.addEventListener('click', function () {
        if (!state.parts.length) return;
        var offscreen = document.createElement('canvas');
        var total = state.parts.length;
        var seq = Promise.resolve();
        state.parts.forEach(function (part, idx) {
          seq = seq.then(function () {
            Engine.renderToCanvas(offscreen, part.qr, state.style);
            return Engine.canvasToPngBlob(offscreen).then(function (blob) {
              triggerDownloadBlob(blob, getFilename('png', idx));
              return new Promise(function (resolve) { setTimeout(resolve, 180); });
            });
          });
        });
        seq.then(function () {
          announceStatus('Downloaded all ' + total + ' PNG QR code parts.', false);
        }).catch(function () {
          announceStatus('Could not export all parts. Please download each part individually.', true);
        });
      });
    }

    function triggerDownloadBlob(blob, filename) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
    }

    downloadPngBtn.addEventListener('click', function () {
      if (!state.currentQr) return;
      Engine.renderToCanvas(qrCanvas, state.currentQr, state.style);
      var filename = getFilename('png');
      Engine.canvasToPngBlob(qrCanvas)
        .then(function (blob) {
          triggerDownloadBlob(blob, filename);
          announceStatus('Downloaded ' + filename + ' (' + state.style.size + ' × ' + state.style.size + ' px).', false);
        })
        .catch(function () {
          announceStatus('Could not export PNG in this browser. Please try another browser.', true);
        });
    });

    downloadSvgBtn.addEventListener('click', function () {
      if (!state.currentQr) return;
      var svgString = Engine.renderToSvg(state.currentQr, state.style);
      var blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      var filename = getFilename('svg');
      triggerDownloadBlob(blob, filename);
      announceStatus('Downloaded vector file ' + filename + '.', false);
    });

    if (copyImageBtn && canCopyImage) {
      copyImageBtn.addEventListener('click', function () {
        if (!state.currentQr) return;
        Engine.canvasToPngBlob(qrCanvas)
          .then(function (blob) {
            var item = new window.ClipboardItem({ 'image/png': blob });
            return navigator.clipboard.write([item]);
          })
          .then(function () {
            announceStatus('QR code image copied to clipboard.', false);
          })
          .catch(function () {
            announceStatus('Clipboard copy was blocked by your browser. Please use Download PNG instead.', true);
          });
      });
    }

    if (shareQrBtn && canNativeShare) {
      shareQrBtn.addEventListener('click', function () {
        if (!state.currentQr) return;
        Engine.canvasToPngBlob(qrCanvas)
          .then(function (blob) {
            var filename = getFilename('png');
            var file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              return navigator.share({
                title: 'Avezom QR Code',
                files: [file]
              });
            }
            throw new Error('File sharing unsupported');
          })
          .then(function () {
            announceStatus('Share dialog completed.', false);
          })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return;
            announceStatus('Direct image sharing is not supported on this device. Please use Download PNG.', true);
          });
      });
    }

    /* Footer QR type quick-links */
    var typeLinks = document.querySelectorAll('[data-select-qr-type]');
    for (var j = 0; j < typeLinks.length; j++) {
      (function (link) {
        link.addEventListener('click', function (e) {
          var targetType = link.getAttribute('data-select-qr-type');
          if (targetType) {
            e.preventDefault();
            selectType(targetType, true);
          }
        });
      })(typeLinks[j]);
    }

    /* Check URL hash for direct type deep link (safe allowlist only, no user data) */
    var hashType = window.location.hash.replace('#type-', '');
    if (hashType && Types.types.some(function (t) { return t.id === hashType; })) {
      state.activeType = hashType;
    }

    /* Initialize Studio with a live sample scannable QR code for https://www.avezom.com */
    state.formValues.website = { url: 'https://www.avezom.com' };
    renderTypeTabs();
    renderShowcaseGrid();
    syncStyleControls();
    selectType(state.activeType, false);

    // Pre-generate real crisp purple QR preview matching the visual design
    var initBuilt = Types.buildAndValidate('website', state.formValues.website);
    if (initBuilt.ok) {
      var initQr = Engine.createQrMatrixAutoEcc(initBuilt.payload, state.style.ecc);
      if (initQr.ok) {
        state.currentQr = initQr.qr;
        state.currentPayload = initBuilt.payload;
        state.currentDisplayPayload = initBuilt.displayPayload;
        state.currentTypeId = 'website';
        state.currentVersion = initQr.version;
        state.currentEcc = initQr.ecc;
        state.currentBytes = initQr.byteLength;
      }
    }
    updatePreviewVisuals();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initFooterYear();
    initHeader();
    initFaqAccordion();
    initQrStudio();
  });
})();
