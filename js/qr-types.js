/* ==========================================================================
   Avezom QR — QR Type Definitions, Validation & Payload Formatters
   Pure client-side processing. All user input is treated as untrusted.
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * UTF-8 byte length helper (uses TextEncoder when available).
   */
  function utf8ByteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
    var bytes = 0;
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) bytes += 1;
      else if (code < 0x800) bytes += 2;
      else if (code >= 0xd800 && code <= 0xdbff) {
        bytes += 4;
        i += 1;
      } else bytes += 3;
    }
    return bytes;
  }

  /**
   * Escape special characters for Wi-Fi QR payloads (ZXing format).
   * Backslash MUST be escaped first.
   */
  function escapeWifi(value) {
    return String(value || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/"/g, '\\"')
      .replace(/:/g, '\\:');
  }

  /**
   * Escape special characters for vCard 3.0 values (RFC 2426).
   */
  function escapeVCard(value) {
    return String(value || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  /**
   * Escape special characters for iCalendar text values (RFC 5545).
   */
  function escapeICal(value) {
    return String(value || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  }

  /**
   * Validate an http/https URL. Automatically prepends https:// if omitted.
   */
  function normalizeAndValidateUrl(rawInput) {
    var raw = String(rawInput || '').trim();
    if (!raw) {
      return { ok: false, error: 'Please enter a website URL.' };
    }
    if (/\s/.test(raw)) {
      return { ok: false, error: 'URLs cannot contain spaces. Please check your link.' };
    }

    var addedScheme = false;
    var candidate = raw;
    var hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw);

    if (hasScheme) {
      if (!/^https?:\/\//i.test(raw)) {
        return { ok: false, error: 'Only http:// and https:// website URLs are supported here.' };
      }
    } else {
      candidate = 'https://' + raw;
      addedScheme = true;
    }

    var parsed;
    try {
      parsed = new URL(candidate);
    } catch (e) {
      return { ok: false, error: 'Please enter a valid website URL (for example, https://avezom.com).' };
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Only http:// and https:// website URLs are supported.' };
    }

    var host = parsed.hostname;
    var isLocalhost = host === 'localhost';
    var isIPv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    var isIPv6 = host.indexOf(':') !== -1;
    var hasValidDomain = host.indexOf('.') !== -1 &&
      !/^\./.test(host) &&
      !/\.$/.test(host) &&
      host.indexOf('..') === -1 &&
      /\.[a-zA-Z0-9-]{2,}$/.test(host);

    if (!isLocalhost && !isIPv4 && !isIPv6 && !hasValidDomain) {
      return { ok: false, error: 'Please enter a valid domain name (for example, avezom.com or https://avezom.com).' };
    }

    return {
      ok: true,
      url: parsed.href,
      addedScheme: addedScheme
    };
  }

  /**
   * Practical email validation without backtracking hazards.
   */
  function isValidEmail(email) {
    var trimmed = String(email || '').trim();
    if (!trimmed || trimmed.length > 254) return false;
    return /^[^\s@<>()\[\]\\,;:"']+@[^\s@<>()\[\]\\,;:"']+\.[a-zA-Z]{2,}$/.test(trimmed);
  }

  /**
   * Validate international-friendly phone number and return sanitized dial string.
   */
  function normalizePhone(rawInput, allowEmpty) {
    var raw = String(rawInput || '').trim();
    if (!raw) {
      if (allowEmpty) return { ok: true, value: '', digits: '' };
      return { ok: false, error: 'Please enter a phone number.' };
    }
    if (!/^[+\d\s().-]+$/.test(raw)) {
      return { ok: false, error: 'Use only digits, spaces, hyphens, parentheses, and an optional leading + sign.' };
    }
    var hasPlus = raw.charAt(0) === '+';
    if (raw.slice(1).indexOf('+') !== -1) {
      return { ok: false, error: 'The + sign should only appear at the start of the country code.' };
    }
    var digits = raw.replace(/\D/g, '');
    if (digits.length < 5 || digits.length > 18) {
      return { ok: false, error: 'Please enter a valid phone number (5 to 18 digits).' };
    }
    return {
      ok: true,
      value: (hasPlus ? '+' : '') + digits,
      digits: digits
    };
  }

  /**
   * Format a datetime-local string (YYYY-MM-DDTHH:mm) as iCal floating local time.
   */
  function parseLocalDateTime(raw) {
    var match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(raw || '').trim());
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var hour = Number(match[4]);
    var minute = Number(match[5]);
    var second = match[6] ? Number(match[6]) : 0;

    var dt = new Date(year, month - 1, day, hour, minute, second);
    if (
      dt.getFullYear() !== year ||
      dt.getMonth() !== month - 1 ||
      dt.getDate() !== day ||
      dt.getHours() !== hour ||
      dt.getMinutes() !== minute
    ) {
      return null;
    }

    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return {
      date: dt,
      ical: '' + year + pad(month) + pad(day) + 'T' + pad(hour) + pad(minute) + pad(second)
    };
  }

  function formatUtcTimestamp(date) {
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    return '' +
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      'T' +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      'Z';
  }

  function generateUid() {
    var rand = '';
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      var arr = new Uint8Array(6);
      global.crypto.getRandomValues(arr);
      for (var i = 0; i < arr.length; i++) {
        rand += ('0' + arr[i].toString(16)).slice(-2);
      }
    } else {
      rand = Math.random().toString(16).slice(2, 14);
    }
    return 'avezom-' + Date.now() + '-' + rand + '@qr.avezom.com';
  }

  /**
   * QR Type catalog matching Section 6 of the specification.
   */
  var QR_TYPES = [
    {
      id: 'website',
      label: 'Website URL',
      shortLabel: 'URL',
      filenameSlug: 'website',
      subtitle: 'Link directly to any web page, portfolio, or menu.',
      colorClass: 'bg-violet',
      icon: 'globe',
      note: 'Tip: Include https:// for best compatibility. If you enter a domain without a protocol, Avezom QR adds https:// automatically.',
      fields: [
        { name: 'url', label: 'Website URL', type: 'url', required: true, placeholder: 'https://avezom.com', autocomplete: 'url', inputmode: 'url', hint: 'Example: https://avezom.com or avezom.com' }
      ]
    },
    {
      id: 'text',
      label: 'Plain Text',
      shortLabel: 'Text',
      filenameSlug: 'text',
      subtitle: 'Share a note, code snippet, coupon, or short message.',
      colorClass: 'bg-amber',
      icon: 'text',
      note: 'Shorter text creates simpler QR codes that are faster and easier to scan from a distance.',
      fields: [
        { name: 'text', label: 'Text Content', type: 'textarea', required: true, placeholder: 'Type or paste the text you want to encode...', showCounter: true, showClear: true, hint: 'A single standard QR code holds up to 2,953 UTF-8 bytes (more for digits or uppercase text). Longer content is automatically split into numbered, scannable QR parts.' }
      ]
    },
    {
      id: 'wifi',
      label: 'Wi-Fi',
      shortLabel: 'Wi-Fi',
      filenameSlug: 'wifi',
      subtitle: 'Let guests join your wireless network with a quick scan.',
      colorClass: 'bg-sky',
      icon: 'wifi',
      note: 'Wi-Fi QR code support depends on the scanning device and operating system. Your network password stays strictly in your browser.',
      fields: [
        { name: 'ssid', label: 'Network Name (SSID)', type: 'text', required: true, placeholder: 'e.g., Office-Guest-WiFi', autocomplete: 'off', hint: 'Exact name of your Wi-Fi network (case-sensitive).' },
        { name: 'security', label: 'Security Type', type: 'select', required: true, defaultValue: 'WPA', options: [
          { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
          { value: 'WEP', label: 'WEP (legacy)' },
          { value: 'nopass', label: 'Open Network (No password)' }
        ] },
        { name: 'password', label: 'Password', type: 'password', required: false, placeholder: 'Enter Wi-Fi password', autocomplete: 'new-password', showPasswordToggle: true, hint: 'Hidden by default. Special characters (; , : " \\) are escaped automatically.' },
        { name: 'hidden', label: 'Hidden network (SSID is not broadcast)', type: 'checkbox', required: false, defaultValue: false }
      ]
    },
    {
      id: 'vcard',
      label: 'Contact / vCard',
      shortLabel: 'vCard',
      filenameSlug: 'vcard',
      subtitle: 'Share a digital contact card that saves right to phones.',
      colorClass: 'bg-emerald',
      icon: 'vcard',
      note: 'Enter at least a name or company, plus one contact method (phone, email, website, or address). Fewer fields keep the QR code easier to scan.',
      fields: [
        { name: 'firstName', label: 'First Name', type: 'text', row: 'name', placeholder: 'e.g., Priya', autocomplete: 'off' },
        { name: 'lastName', label: 'Last Name', type: 'text', row: 'name', placeholder: 'e.g., Nair', autocomplete: 'off' },
        { name: 'phone', label: 'Phone Number', type: 'tel', row: 'comm', placeholder: '+1 555 234 5678', autocomplete: 'off', inputmode: 'tel' },
        { name: 'email', label: 'Email Address', type: 'email', row: 'comm', placeholder: 'name@example.com', autocomplete: 'off', inputmode: 'email' },
        { name: 'company', label: 'Company', type: 'text', row: 'work', placeholder: 'e.g., Avezom', autocomplete: 'off' },
        { name: 'jobTitle', label: 'Job Title', type: 'text', row: 'work', placeholder: 'e.g., Product Designer', autocomplete: 'off' },
        { name: 'website', label: 'Website', type: 'url', placeholder: 'https://example.com', autocomplete: 'off', inputmode: 'url' },
        { name: 'address', label: 'Address', type: 'text', placeholder: 'Street, City, Postal Code, Country', autocomplete: 'off' }
      ]
    },
    {
      id: 'email',
      label: 'Email',
      shortLabel: 'Email',
      filenameSlug: 'email',
      subtitle: 'Open a pre-addressed email draft with subject and message.',
      colorClass: 'bg-rose',
      icon: 'email',
      note: 'Scanning opens the user’s default email app with your recipient, subject, and message pre-filled.',
      fields: [
        { name: 'to', label: 'Email Address', type: 'email', required: true, placeholder: 'hello@example.com', autocomplete: 'off', inputmode: 'email' },
        { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Inquiry from QR code', autocomplete: 'off' },
        { name: 'body', label: 'Message', type: 'textarea', placeholder: 'Optional default message text...' }
      ]
    },
    {
      id: 'phone',
      label: 'Phone',
      shortLabel: 'Phone',
      filenameSlug: 'phone',
      subtitle: 'Make it effortless for visitors to call a number.',
      colorClass: 'bg-indigo',
      icon: 'phone',
      note: 'Include your country code for international callers (for example, +1 for US/Canada, +44 for UK, or +91 for India).',
      fields: [
        { name: 'phone', label: 'Phone Number', type: 'tel', required: true, placeholder: '+1 555 234 5678', autocomplete: 'off', inputmode: 'tel', hint: 'Standard international format with leading + is recommended.' }
      ]
    },
    {
      id: 'sms',
      label: 'SMS',
      shortLabel: 'SMS',
      filenameSlug: 'sms',
      subtitle: 'Pre-fill a text message to a specific phone number.',
      colorClass: 'bg-teal',
      icon: 'sms',
      note: 'SMS QR behavior and pre-filled message support can vary between mobile operating systems and messaging apps.',
      fields: [
        { name: 'phone', label: 'Phone Number', type: 'tel', required: true, placeholder: '+1 555 234 5678', autocomplete: 'off', inputmode: 'tel', hint: 'Include the country code when possible.' },
        { name: 'message', label: 'Message', type: 'textarea', placeholder: 'Optional pre-filled SMS message...' }
      ]
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      shortLabel: 'WhatsApp',
      filenameSlug: 'whatsapp',
      subtitle: 'Launch a WhatsApp chat with an optional greeting message.',
      colorClass: 'bg-green',
      icon: 'whatsapp',
      note: 'WhatsApp must be installed on the scanning device or accessible through WhatsApp Web. Include the country code—formatting characters like +, spaces, and hyphens are removed automatically.',
      fields: [
        { name: 'phone', label: 'WhatsApp Number (with country code)', type: 'tel', required: true, placeholder: '+1 555 234 5678', autocomplete: 'off', inputmode: 'tel', hint: 'Example: +15552345678 or 447700900123' },
        { name: 'message', label: 'Optional Message', type: 'textarea', placeholder: 'Hi! I scanned your QR code...' }
      ]
    },
    {
      id: 'location',
      label: 'Location',
      shortLabel: 'Location',
      filenameSlug: 'location',
      subtitle: 'Encode geographic coordinates for easy map navigation.',
      colorClass: 'bg-orange',
      icon: 'location',
      note: 'Uses a standard geo: link. Avezom QR never requests your device location. Which map app opens depends on the scanner’s device settings.',
      fields: [
        { name: 'latitude', label: 'Latitude', type: 'text', row: 'coords', required: true, placeholder: 'e.g., 37.7749', inputmode: 'decimal', hint: 'Between -90 and 90' },
        { name: 'longitude', label: 'Longitude', type: 'text', row: 'coords', required: true, placeholder: 'e.g., -122.4194', inputmode: 'decimal', hint: 'Between -180 and 180' }
      ]
    },
    {
      id: 'calendar',
      label: 'Calendar Event',
      shortLabel: 'Event',
      filenameSlug: 'calendar',
      subtitle: 'Share event details, times, and locations as an iCalendar code.',
      colorClass: 'bg-fuchsia',
      icon: 'calendar',
      note: 'Calendar event scanning support can vary between devices and calendar apps. Always test with your target phones before printing.',
      fields: [
        { name: 'title', label: 'Event Title', type: 'text', required: true, placeholder: 'e.g., Product Launch Meetup', autocomplete: 'off' },
        { name: 'start', label: 'Start Date & Time', type: 'datetime-local', row: 'dates', required: true },
        { name: 'end', label: 'End Date & Time', type: 'datetime-local', row: 'dates', required: true },
        { name: 'location', label: 'Location', type: 'text', placeholder: 'e.g., Main Conference Hall', autocomplete: 'off' },
        { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Optional agenda or event notes...' }
      ]
    }
  ];

  function getTypeById(id) {
    for (var i = 0; i < QR_TYPES.length; i++) {
      if (QR_TYPES[i].id === id) return QR_TYPES[i];
    }
    return QR_TYPES[0];
  }

  /**
   * Build and validate the QR payload for the specified type.
   */
  function buildAndValidate(typeId, values) {
    var v = values || {};
    var notices = [];
    var fieldErrors = {};

    if (typeId === 'website') {
      var res = normalizeAndValidateUrl(v.url);
      if (!res.ok) {
        return { ok: false, error: res.error, fieldErrors: { url: res.error } };
      }
      if (res.addedScheme) {
        notices.push('Added https:// automatically: ' + res.url);
      }
      return { ok: true, payload: res.url, displayPayload: res.url, notices: notices };
    }

    if (typeId === 'text') {
      var text = String(v.text || '');
      if (!text.trim()) {
        var msg = 'Please enter some text to encode.';
        return { ok: false, error: msg, fieldErrors: { text: msg } };
      }
      return { ok: true, payload: text, displayPayload: text, notices: notices };
    }

    if (typeId === 'wifi') {
      var ssid = String(v.ssid || '');
      var security = String(v.security || 'WPA');
      var password = String(v.password || '');
      var hidden = Boolean(v.hidden);

      if (!ssid.trim()) {
        var ssidErr = 'Please enter the Wi-Fi network name (SSID).';
        return { ok: false, error: ssidErr, fieldErrors: { ssid: ssidErr } };
      }
      if (['WPA', 'WEP', 'nopass'].indexOf(security) === -1) {
        security = 'WPA';
      }
      if (security !== 'nopass' && !password) {
        notices.push('No password entered for a protected network. Confirm this is intentional or choose Open Network.');
      }

      var parts = [
        'T:' + security,
        'S:' + escapeWifi(ssid)
      ];
      var displayParts = [
        'T:' + security,
        'S:' + escapeWifi(ssid)
      ];

      if (security !== 'nopass' && password) {
        parts.push('P:' + escapeWifi(password));
        displayParts.push('P:' + '•'.repeat(Math.min(password.length, 12)) + ' (hidden)');
      }
      if (hidden) {
        parts.push('H:true');
        displayParts.push('H:true');
      }

      var wifiPayload = 'WIFI:' + parts.join(';') + ';;';
      var wifiDisplay = 'WIFI:' + displayParts.join(';') + ';;';
      return { ok: true, payload: wifiPayload, displayPayload: wifiDisplay, notices: notices };
    }

    if (typeId === 'vcard') {
      var firstName = String(v.firstName || '').trim();
      var lastName = String(v.lastName || '').trim();
      var phone = String(v.phone || '').trim();
      var email = String(v.email || '').trim();
      var company = String(v.company || '').trim();
      var jobTitle = String(v.jobTitle || '').trim();
      var website = String(v.website || '').trim();
      var address = String(v.address || '').trim();

      var hasIdentity = Boolean(firstName || lastName || company);
      var hasContact = Boolean(phone || email || website || address);

      if (!hasIdentity) {
        return {
          ok: false,
          error: 'Please enter a first name, last name, or company to create a useful contact card.',
          fieldErrors: { firstName: 'Add a name or company.' }
        };
      }
      if (!hasContact) {
        return {
          ok: false,
          error: 'Please include at least one contact detail (phone, email, website, or address).',
          fieldErrors: { phone: 'Add at least one contact detail.' }
        };
      }

      var cleanPhone = '';
      if (phone) {
        var phoneRes = normalizePhone(phone, true);
        if (!phoneRes.ok) {
          fieldErrors.phone = phoneRes.error;
          return { ok: false, error: phoneRes.error, fieldErrors: fieldErrors };
        }
        cleanPhone = phoneRes.value;
      }

      if (email && !isValidEmail(email)) {
        fieldErrors.email = 'Please enter a valid email address.';
        return { ok: false, error: fieldErrors.email, fieldErrors: fieldErrors };
      }

      var cleanWebsite = '';
      if (website) {
        var webRes = normalizeAndValidateUrl(website);
        if (!webRes.ok) {
          fieldErrors.website = webRes.error;
          return { ok: false, error: webRes.error, fieldErrors: fieldErrors };
        }
        cleanWebsite = webRes.url;
        if (webRes.addedScheme) {
          notices.push('Added https:// to contact website: ' + cleanWebsite);
        }
      }

      var fullName = [firstName, lastName].filter(Boolean).join(' ') || company;
      var lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:' + escapeVCard(lastName) + ';' + escapeVCard(firstName) + ';;;',
        'FN:' + escapeVCard(fullName)
      ];

      if (company) lines.push('ORG:' + escapeVCard(company));
      if (jobTitle) lines.push('TITLE:' + escapeVCard(jobTitle));
      if (cleanPhone) lines.push('TEL;TYPE=CELL:' + cleanPhone);
      if (email) lines.push('EMAIL;TYPE=INTERNET:' + escapeVCard(email));
      if (cleanWebsite) lines.push('URL:' + escapeVCard(cleanWebsite));
      if (address) lines.push('ADR;TYPE=HOME:;;' + escapeVCard(address) + ';;;;');
      lines.push('END:VCARD');

      var vcardPayload = lines.join('\r\n');
      return { ok: true, payload: vcardPayload, displayPayload: vcardPayload, notices: notices };
    }

    if (typeId === 'email') {
      var to = String(v.to || '').trim();
      var subject = String(v.subject || '').trim();
      var body = String(v.body || '');

      if (!to) {
        return { ok: false, error: 'Please enter a recipient email address.', fieldErrors: { to: 'Email is required.' } };
      }
      if (!isValidEmail(to)) {
        return { ok: false, error: 'Please enter a valid email address (for example, name@example.com).', fieldErrors: { to: 'Invalid email address.' } };
      }

      var params = [];
      if (subject) params.push('subject=' + encodeURIComponent(subject));
      if (body.trim()) params.push('body=' + encodeURIComponent(body));
      var mailto = 'mailto:' + encodeURIComponent(to) + (params.length ? '?' + params.join('&') : '');
      // Keep @ readable for common mobile parsers while encoding special query chars
      mailto = mailto.replace(/^mailto:([^?]+)/, function (_, addr) {
        return 'mailto:' + decodeURIComponent(addr);
      });
      return { ok: true, payload: mailto, displayPayload: mailto, notices: notices };
    }

    if (typeId === 'phone') {
      var telRes = normalizePhone(v.phone, false);
      if (!telRes.ok) {
        return { ok: false, error: telRes.error, fieldErrors: { phone: telRes.error } };
      }
      var telPayload = 'tel:' + telRes.value;
      return { ok: true, payload: telPayload, displayPayload: telPayload, notices: notices };
    }

    if (typeId === 'sms') {
      var smsRes = normalizePhone(v.phone, false);
      if (!smsRes.ok) {
        return { ok: false, error: smsRes.error, fieldErrors: { phone: smsRes.error } };
      }
      var smsMessage = String(v.message || '');
      var smsPayload = 'sms:' + smsRes.value + (smsMessage.trim() ? '?body=' + encodeURIComponent(smsMessage) : '');
      return { ok: true, payload: smsPayload, displayPayload: smsPayload, notices: notices };
    }

    if (typeId === 'whatsapp') {
      var rawWa = String(v.phone || '').trim();
      if (!rawWa) {
        return { ok: false, error: 'Please enter a WhatsApp phone number including country code.', fieldErrors: { phone: 'Number is required.' } };
      }
      if (!/^[+\d\s().-]+$/.test(rawWa)) {
        return { ok: false, error: 'Use only digits and standard phone formatting (+, spaces, hyphens, parentheses).', fieldErrors: { phone: 'Invalid characters.' } };
      }
      var waDigits = rawWa.replace(/\D/g, '');
      if (waDigits.length < 7 || waDigits.length > 15) {
        return { ok: false, error: 'Please enter 7 to 15 digits including the country code (for example, +15552345678).', fieldErrors: { phone: 'Check country code and length.' } };
      }
      var waMsg = String(v.message || '');
      var waUrl = 'https://wa.me/' + waDigits + (waMsg.trim() ? '?text=' + encodeURIComponent(waMsg) : '');
      if (rawWa !== waDigits) {
        notices.push('Formatted number for WhatsApp link: ' + waDigits);
      }
      return { ok: true, payload: waUrl, displayPayload: waUrl, notices: notices };
    }

    if (typeId === 'location') {
      var latRaw = String(v.latitude || '').trim();
      var lngRaw = String(v.longitude || '').trim();

      if (!latRaw) {
        return { ok: false, error: 'Please enter a latitude between -90 and 90.', fieldErrors: { latitude: 'Latitude is required.' } };
      }
      if (!lngRaw) {
        return { ok: false, error: 'Please enter a longitude between -180 and 180.', fieldErrors: { longitude: 'Longitude is required.' } };
      }
      if (!/^-?\d+(\.\d+)?$/.test(latRaw)) {
        return { ok: false, error: 'Latitude must be a valid decimal number between -90 and 90.', fieldErrors: { latitude: 'Invalid latitude format.' } };
      }
      if (!/^-?\d+(\.\d+)?$/.test(lngRaw)) {
        return { ok: false, error: 'Longitude must be a valid decimal number between -180 and 180.', fieldErrors: { longitude: 'Invalid longitude format.' } };
      }

      var lat = Number(latRaw);
      var lng = Number(lngRaw);
      if (!isFinite(lat) || lat < -90 || lat > 90) {
        return { ok: false, error: 'Latitude must be between -90 and 90.', fieldErrors: { latitude: 'Out of range (-90 to 90).' } };
      }
      if (!isFinite(lng) || lng < -180 || lng > 180) {
        return { ok: false, error: 'Longitude must be between -180 and 180.', fieldErrors: { longitude: 'Out of range (-180 to 180).' } };
      }

      var geoPayload = 'geo:' + latRaw + ',' + lngRaw;
      return { ok: true, payload: geoPayload, displayPayload: geoPayload, notices: notices };
    }

    if (typeId === 'calendar') {
      var title = String(v.title || '').trim();
      var startRaw = String(v.start || '').trim();
      var endRaw = String(v.end || '').trim();
      var loc = String(v.location || '').trim();
      var desc = String(v.description || '').trim();

      if (!title) {
        return { ok: false, error: 'Please enter an event title.', fieldErrors: { title: 'Event title is required.' } };
      }
      var startParsed = parseLocalDateTime(startRaw);
      if (!startParsed) {
        return { ok: false, error: 'Please select a valid start date and time.', fieldErrors: { start: 'Valid start date/time required.' } };
      }
      var endParsed = parseLocalDateTime(endRaw);
      if (!endParsed) {
        return { ok: false, error: 'Please select a valid end date and time.', fieldErrors: { end: 'Valid end date/time required.' } };
      }
      if (endParsed.date.getTime() <= startParsed.date.getTime()) {
        return { ok: false, error: 'End date and time must be after the start date and time.', fieldErrors: { end: 'Must be after start time.' } };
      }

      var calLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Avezom QR//EN',
        'BEGIN:VEVENT',
        'UID:' + generateUid(),
        'DTSTAMP:' + formatUtcTimestamp(new Date()),
        'DTSTART:' + startParsed.ical,
        'DTEND:' + endParsed.ical,
        'SUMMARY:' + escapeICal(title)
      ];
      if (loc) calLines.push('LOCATION:' + escapeICal(loc));
      if (desc) calLines.push('DESCRIPTION:' + escapeICal(desc));
      calLines.push('END:VEVENT');
      calLines.push('END:VCALENDAR');

      var calPayload = calLines.join('\r\n');
      return { ok: true, payload: calPayload, displayPayload: calPayload, notices: notices };
    }

    return { ok: false, error: 'Unsupported QR code type.' };
  }

  global.AvezomQRTypes = {
    types: QR_TYPES,
    getTypeById: getTypeById,
    buildAndValidate: buildAndValidate,
    utf8ByteLength: utf8ByteLength,
    escapeWifi: escapeWifi,
    escapeVCard: escapeVCard,
    escapeICal: escapeICal,
    normalizeAndValidateUrl: normalizeAndValidateUrl
  };
})(window);
