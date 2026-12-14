function getSettingBooleanState(key, defaultOn) {
  const storedValue = localStorage.getItem(key);
  if (storedValue === '1') return true;
  if (storedValue === '0') return false;
  return defaultOn;
}

const isEnabled = (key, defaultOn = true) => getSettingBooleanState(key, defaultOn);

function getPreferredLanguage() {
  const storedValue = localStorage.getItem('language');
  if (storedValue === 'en' || storedValue === 'pt-br') {
    return storedValue;
  }

  return window.location.pathname.startsWith('/br/') || window.location.pathname === '/br' ? 'pt-br' : 'en';
}

function getLocalizedPath(pathname = window.location.pathname, language = getPreferredLanguage()) {
  const normalizedPath = pathname === '/br' || pathname === '/br/'
    ? '/'
    : pathname.startsWith('/br/')
      ? pathname.slice(3) || '/'
      : pathname;

  const cleanPath = normalizedPath === '' ? '/' : normalizedPath;

  if (cleanPath === '/archived.html' || cleanPath.startsWith('/archived/')) {
    return cleanPath;
  }

  if (language === 'pt-br') {
    return cleanPath === '/' ? '/br/' : `/br${cleanPath}`;
  }

  return cleanPath;
}

function getLocalizedHref(href, language = getPreferredLanguage()) {
  if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) {
    return href;
  }

  const url = new URL(href, window.location.href);
  url.pathname = getLocalizedPath(url.pathname, language);
  return `${url.pathname}${url.search}${url.hash}`;
}

function applyLanguage() {
  const language = getPreferredLanguage();
  const currentPath = window.location.pathname;
  const targetPath = getLocalizedPath(currentPath, language);

  document.documentElement.lang = language === 'pt-br' ? 'pt-BR' : 'en';
  document.documentElement.dataset.language = language;

  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    const localizedHref = getLocalizedHref(href, language);
    if (localizedHref !== href) {
      link.setAttribute('href', localizedHref);
    }
  });

  if (targetPath !== currentPath) {
    const targetUrl = `${targetPath}${window.location.search}${window.location.hash}`;
    window.location.replace(targetUrl);
  }
}

function applyBlur() {
  const blurEnabled = isEnabled('blurEnabled');
  const mainBlurSetting = document.getElementById('main-blur-setting');
  if (mainBlurSetting) mainBlurSetting.style.display = blurEnabled ? 'flex' : 'none';
  const storedMainBlur = Number(localStorage.getItem('mainBlurLevel') ?? 10);
  const mainBlur = Number.isFinite(storedMainBlur) ? Math.min(20, Math.max(0, storedMainBlur)) : 10;
  const blurValue = blurEnabled ? `blur(${mainBlur}px) saturate(180%)` : 'none';

  document.documentElement.style.setProperty('--main-blur', `${blurEnabled ? mainBlur : 0}px`);
  document.documentElement.style.setProperty('--main-saturation', blurEnabled ? '180%' : '100%');

  document.querySelectorAll('.social-bg, .popup-overlay, .popup-empty')
    .forEach(el => {
      el.style.backdropFilter = blurValue;
      el.style.webkitBackdropFilter = blurValue;
    });

  document.documentElement.classList.toggle('blur-disabled', !blurEnabled);
}


function animateBlurChange(update) {
  const root = document.documentElement;
  if (root.classList.contains('reduced-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  const targets = Array.from(document.querySelectorAll('.topnav, .social-bg, .popup-overlay, .popup-empty'));
  const before = targets.map(element => getComputedStyle(element).backdropFilter);
  root.classList.add('blur-transitioning');
  update();
  targets.forEach((element, index) => {
    const after = getComputedStyle(element).backdropFilter;
    if (before[index] === after) return;
    element.animate([{ backdropFilter: before[index] }, { backdropFilter: after }], {
      duration: 450,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
    });
  });
  window.setTimeout(() => root.classList.remove('blur-transitioning'), 650);
}

function applyBackgroundBlur() {
  const blurEnabled = isEnabled('backgroundBlur', true);
  const wallpaperBlurSetting = document.getElementById('wallpaper-blur-setting');
  if (wallpaperBlurSetting) wallpaperBlurSetting.style.display = blurEnabled ? 'flex' : 'none';
  const storedBlur = Number(localStorage.getItem('wallpaperBlurLevel') ?? 2.5);
  const blurLevel = Number.isFinite(storedBlur) ? Math.min(20, Math.max(0, storedBlur)) : 2.5;
  const blurValue = blurEnabled && blurLevel > 0 ? `blur(${blurLevel}px)` : 'none';
  document.documentElement.style.setProperty('--wallpaper-blur', blurValue);
}

function applySurfaceOpacity() {
  const mainOpacity = Math.min(100, Math.max(0, Number(localStorage.getItem('mainOpacity') ?? 78)));
  const cardOpacity = Math.min(100, Math.max(0, Number(localStorage.getItem('cardOpacity') ?? 78)));
  document.documentElement.style.setProperty('--main-opacity', `${mainOpacity}%`);
  document.documentElement.style.setProperty('--card-opacity', `${cardOpacity}%`);
}

function applyExperimentalBoldness() {
  const enabled = isEnabled('experimentalFeaturesEnabled', false);
  const rawValue = Number(localStorage.getItem('experimentalBoldness') ?? 700);
  const clampedValue = Number.isFinite(rawValue) ? Math.min(900, Math.max(400, rawValue)) : 700;
  document.documentElement.style.setProperty('--experimental-boldness', `${clampedValue}`);
  document.documentElement.classList.toggle('experimental-features-enabled', enabled);
}

function applyExperimentalRoundness() {
  const storedValue = Number(localStorage.getItem('experimentalRoundness') ?? 14);
  const roundness = Number.isFinite(storedValue) ? Math.min(24, Math.max(0, storedValue)) : 14;
  document.documentElement.style.setProperty('--experimental-roundness', `${roundness}px`);
}

function toggleClass(id, className, invert = false, defaultOn = true) {
  const enabled = isEnabled(id, defaultOn);
  const shouldApply = invert ? !enabled : enabled;
  document.documentElement.classList.toggle(className, shouldApply);
}

const rowDisplayAnimations = new WeakMap();
let settingsMotionReady = false;
window.addEventListener('load', () => requestAnimationFrame(() => { settingsMotionReady = true; }));

function prefersReducedMotion() {
  return document.documentElement.classList.contains('reduced-motion')
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function setRowDisplay(element, show, options = {}) {
  if (!element) return;
  const { display = 'flex', hidden = false, instant = false } = options;
  const finish = visible => {
    if (hidden) {
      element.hidden = !visible;
      element.style.display = '';
    } else {
      element.style.display = visible ? display : 'none';
    }
  };
  const running = rowDisplayAnimations.get(element);
  if (running && running.show === show) return;
  if (running) {
    running.animation.cancel();
    rowDisplayAnimations.delete(element);
    element.style.overflow = '';
    element.style.boxSizing = '';
  }
  const shown = getComputedStyle(element).display !== 'none';
  if (shown === show || instant || !settingsMotionReady || prefersReducedMotion()) {
    finish(show);
    return;
  }
  if (show) {
    finish(true);
    element.style.animation = 'none';
  }
  const rect = element.getBoundingClientRect();
  const computed = getComputedStyle(element);
  const gap = parseFloat(getComputedStyle(element.parentElement).rowGap) || 0;
  const natural = {
    height: `${rect.height}px`,
    opacity: 1,
    transform: 'translateY(0) scale(1)',
    paddingTop: computed.paddingTop,
    paddingBottom: computed.paddingBottom,
    marginTop: computed.marginTop,
    borderTopWidth: computed.borderTopWidth,
    borderBottomWidth: computed.borderBottomWidth
  };
  const collapsed = {
    height: '0px',
    opacity: 0,
    transform: `translateY(${-Math.min(rect.height, 28)}px) scale(0.94)`,
    paddingTop: '0px',
    paddingBottom: '0px',
    marginTop: `${-gap}px`,
    borderTopWidth: '0px',
    borderBottomWidth: '0px'
  };
  element.style.overflow = 'hidden';
  element.style.boxSizing = 'border-box';
  const animation = element.animate(show ? [collapsed, natural] : [natural, collapsed], {
    duration: 340,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: show ? 'none' : 'forwards'
  });
  rowDisplayAnimations.set(element, { animation, show });
  animation.onfinish = () => {
    rowDisplayAnimations.delete(element);
    element.style.overflow = '';
    element.style.boxSizing = '';
    if (!show) finish(false);
    animation.cancel();
  };
}

function applyBg() {
  toggleClass('bgEnabled', 'no-bg', true);
}

function applyReducedAnimation() {
  toggleClass('reducedAnimation', 'reduced-motion', false, false);
}

function applyFont() {
  let fontFamily = localStorage.getItem('fontFamily') || 'plusjakarta';
  const selectedFontFamily = fontFamily;
  const boldEnabled = isEnabled('fontBold', false);
  document.documentElement.classList.toggle('font-bold-enabled', boldEnabled);
  const boldnessSetting = document.getElementById('boldness-intensity-setting');
  setRowDisplay(boldnessSetting, boldEnabled);
  const customFontData = localStorage.getItem('customFontData') || '';
  const hasCustomFont = /^data:[^;]+;base64,/.test(customFontData);
  if (!localStorage.getItem('fontFamily')) localStorage.setItem('fontFamily', fontFamily);
  if (fontFamily === 'googlesansbold') fontFamily = 'googlesansrounded';
  if (fontFamily === 'custom' && !hasCustomFont) {
    fontFamily = 'plusjakarta';
  }
  const customFontSetting = document.getElementById('custom-font-setting');
  setRowDisplay(customFontSetting, selectedFontFamily === 'custom');
  const boldSetting = document.querySelector('[data-setting-key="fontBold"]')?.closest('.setting-item');
  if (boldSetting) boldSetting.style.display = fontFamily === 'adwaita' ? 'none' : '';
  const customFontStyle = document.getElementById('custom-font-face');
  if (hasCustomFont) {
    const style = customFontStyle || document.createElement('style');
    style.id = 'custom-font-face';
    style.textContent = `@font-face { font-family: UserCustomFont; src: url("${customFontData}"); font-display: swap; }`;
    if (!customFontStyle) document.head.appendChild(style);
  } else {
    customFontStyle?.remove();
  }
  document.documentElement.classList.toggle('adwaita-font', fontFamily === 'adwaita');
  document.documentElement.classList.toggle('sfpro-font', fontFamily === 'sfpro');
  document.documentElement.classList.toggle('inter-font', fontFamily === 'inter');
  document.documentElement.classList.toggle('google-font', fontFamily === 'googlesansrounded');
  document.documentElement.classList.toggle('plus-jakarta-font', fontFamily === 'plusjakarta');
  document.documentElement.classList.toggle('arial-font', fontFamily === 'arial');
  document.documentElement.classList.toggle('custom-font', fontFamily === 'custom' && hasCustomFont);
}

function setExperimentalSettingsAccess(unlocked = localStorage.getItem('experimentalFeaturesUnlocked') === '1') {
  document.querySelectorAll('.experimental-settings-section').forEach(section => {
    section.hidden = !unlocked;
  });
  document.querySelectorAll('.settings-main').forEach(main => {
    main.classList.toggle('experimental-settings-unlocked', unlocked);
  });
}

function setExperimentalSettingsVisibility(visible, animate = true) {
  document.querySelectorAll('.experimental-settings').forEach(settings => {
    if (!visible) {
      settings.hidden = true;
      settings.classList.remove('is-visible');
      return;
    }

    settings.hidden = false;
    settings.classList.remove('is-visible');
    if (animate && !document.documentElement.classList.contains('reduced-motion')) {
      void settings.offsetHeight;
      requestAnimationFrame(() => settings.classList.add('is-visible'));
    } else {
      settings.classList.add('is-visible');
    }
  });
}

function showExperimentalUnlockToast(message) {
  let toast = document.querySelector('.easter-egg-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'easter-egg-toast';
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(window.easterEggToastTimeout);
  window.easterEggToastTimeout = window.setTimeout(() => { toast.hidden = true; }, 2200);
}

function showExperimentalUnlockDialog() {
  if (document.getElementById('experimental-unlock-overlay')) return;

  const portuguese = document.documentElement.lang === 'pt-BR';
  const overlay = document.createElement('div');
  overlay.id = 'experimental-unlock-overlay';
  overlay.className = 'experimental-unlock-overlay';
  overlay.innerHTML = `
    <form class="experimental-unlock-dialog" role="dialog" aria-modal="true" aria-labelledby="experimental-unlock-title">
      <h2 id="experimental-unlock-title">${portuguese ? 'ativar modo experimental?' : 'enable experimental mode?'}</h2>
      <p>${portuguese ? 'tem certeza de que deseja ativar os recursos experimentais?' : 'are you sure you want to enable experimental mode?'}</p>
      <label for="experimental-unlock-password">${portuguese ? 'senha' : 'password'}</label>
      <input id="experimental-unlock-password" type="password" autocomplete="off" required>
      <small>${portuguese ? 'dica: primeiro nome online na página inicial' : 'hint: first online name on home page'}</small>
      <p class="experimental-unlock-error" aria-live="polite"></p>
      <div class="experimental-unlock-actions">
        <button type="button" class="custom-file-button" data-cancel-unlock>${portuguese ? 'cancelar' : 'cancel'}</button>
        <button type="submit" class="custom-file-button">${portuguese ? 'ativar' : 'enable'}</button>
      </div>
    </form>
  `;
  document.body.appendChild(overlay);

  const form = overlay.querySelector('form');
  const passwordInput = overlay.querySelector('input');
  const error = overlay.querySelector('.experimental-unlock-error');
  let closing = false;
  const close = () => {
    if (closing) return;
    closing = true;
    if (document.documentElement.classList.contains('reduced-motion')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay.remove();
      return;
    }
    overlay.classList.add('is-closing');
    window.setTimeout(() => overlay.remove(), 180);
  };

  overlay.querySelector('[data-cancel-unlock]').addEventListener('click', close);
  overlay.addEventListener('click', event => {
    if (event.target === overlay) close();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (passwordInput.value !== 'aurora') {
      error.textContent = portuguese ? 'senha incorreta.' : 'incorrect password.';
      passwordInput.select();
      return;
    }

    localStorage.setItem('experimentalFeaturesUnlocked', '1');
    localStorage.setItem('experimentalFeaturesEnabled', '1');
    setExperimentalSettingsAccess(true);
    document.querySelectorAll('[data-setting-key="experimentalFeaturesEnabled"]').forEach(checkbox => {
      checkbox.checked = true;
      checkbox.disabled = false;
      checkbox.closest('.setting-item')?.classList.remove('experimental-locked');
    });
    setExperimentalSettingsVisibility(true);
    applyAllSettings();
    close();
    showExperimentalUnlockToast(portuguese ? 'modo experimental ativado!' : 'experimental mode enabled!');
  });

  passwordInput.focus();
}

function setupJ7PrimePopupUnlock() {
  if (localStorage.getItem('experimentalFeaturesUnlocked') === '1') return;

  document.addEventListener('click', event => {
    const trigger = event.target instanceof Element
      ? event.target.closest('.device-card-trigger[data-device-title]')
      : null;
    if (!trigger || !/j7 prime/i.test(trigger.dataset.deviceTitle || '')
      || localStorage.getItem('experimentalFeaturesUnlocked') === '1') return;

    const popupOpens = Number(sessionStorage.getItem('j7PrimePopupOpens') || 0) + 1;
    sessionStorage.setItem('j7PrimePopupOpens', String(popupOpens));
    if (popupOpens < 3) return;

    const portuguese = document.documentElement.lang === 'pt-BR';
    if (popupOpens < 7) {
      const remaining = 7 - popupOpens;
      showExperimentalUnlockToast(portuguese
        ? `faltam ${remaining} popups para ativar o modo experimental.`
        : `${remaining} more popup opens to enable experimental mode.`);
      return;
    }

    showExperimentalUnlockDialog();
  });
}

setupJ7PrimePopupUnlock();

function applySocialLabels() {
  toggleClass('socialLabelsEnabled', 'show-social-labels', false);
  toggleClass('toolDescriptionsEnabled', 'hide-tool-descriptions', true);
}

let luckyNumberValue = null;

function getLuckyNumber() {
  if (luckyNumberValue === null) {
    const digits = 1 + Math.floor(Math.random() * 4);
    const min = digits === 1 ? 1 : Math.pow(10, digits - 1);
    const max = Math.pow(10, digits) - 1;
    luckyNumberValue = min + Math.floor(Math.random() * (max - min + 1));
  }
  return luckyNumberValue;
}

function applyLuckyNumber() {
  const enabled = isEnabled('luckyNumberEnabled', false);
  document.documentElement.classList.toggle('hide-lucky-number', !enabled);
  if (!document.body) return;

  let badge = document.querySelector('.lucky-number');
  if (!badge) {
    badge = document.createElement('div');
    badge.className = 'lucky-number';
    badge.innerHTML = '<span class="lucky-number-label"></span><span class="lucky-number-value"></span>';
    document.body.appendChild(badge);
  }

  const portuguese = getPreferredLanguage() === 'pt-br';
  const label = portuguese ? 'número da sorte' : 'lucky number';
  const value = String(getLuckyNumber());
  badge.querySelector('.lucky-number-label').textContent = `${label}: `;
  badge.querySelector('.lucky-number-value').textContent = value;
  badge.setAttribute('aria-label', `${label}: ${value}`);
  badge.setAttribute('aria-hidden', String(!enabled));
}

function applyFigcaptionVisibility() {
  const showFigcaptions = isEnabled('showFigcaptions', true);
  document.documentElement.classList.toggle('hide-figcaptions', !showFigcaptions);
}

const autoAccentFallback = '#88c0d0';
const autoAccentDefaultGradient = ['#0f172a', '#4f46e5', '#ec4899', '#22d3ee'];

function isMaterialThemeSelected() {
  return ['material', 'material-dark', 'material-light'].includes(localStorage.getItem('theme') || '');
}

function hexToHslParts(hex) {
  const [red, green, blue] = hex.slice(1).match(/.{2}/g).map(channel => parseInt(channel, 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (delta !== 0) {
    if (maximum === red) hue = ((green - blue) / delta) % 6;
    else if (maximum === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { hue, saturation, lightness };
}

function hslPartsToHex(hue, saturation, lightness) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const section = hue / 60;
  const secondary = chroma * (1 - Math.abs(section % 2 - 1));
  const [red, green, blue] = section < 1 ? [chroma, secondary, 0]
    : section < 2 ? [secondary, chroma, 0]
    : section < 3 ? [0, chroma, secondary]
    : section < 4 ? [0, secondary, chroma]
    : section < 5 ? [secondary, 0, chroma]
    : [chroma, 0, secondary];
  const offset = lightness - chroma / 2;
  return `#${[red, green, blue].map(channel => Math.round((channel + offset) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function normalizeAutoAccent(red, green, blue) {
  const hex = `#${[red, green, blue].map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
  const { hue, saturation, lightness } = hexToHslParts(hex);
  return hslPartsToHex(hue, Math.min(0.85, Math.max(saturation, Math.min(0.3, saturation + 0.15))), Math.min(0.6, Math.max(0.4, lightness)));
}

function pickDominantColor(data) {
  const buckets = new Map();
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 128) continue;
    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];
    const { saturation, lightness } = hexToHslParts(`#${[red, green, blue].map(channel => channel.toString(16).padStart(2, '0')).join('')}`);
    const weight = 0.05 + saturation * (1 - Math.abs(2 * lightness - 1)) * (lightness < 0.1 || lightness > 0.92 ? 0.1 : 1);
    const key = (red >> 5) << 6 | (green >> 5) << 3 | (blue >> 5);
    const bucket = buckets.get(key) || { weight: 0, red: 0, green: 0, blue: 0 };
    bucket.weight += weight;
    bucket.red += red * weight;
    bucket.green += green * weight;
    bucket.blue += blue * weight;
    buckets.set(key, bucket);
  }
  let best = null;
  buckets.forEach(bucket => {
    if (!best || bucket.weight > best.weight) best = bucket;
  });
  if (!best) return autoAccentFallback;
  return normalizeAutoAccent(best.red / best.weight, best.green / best.weight, best.blue / best.weight);
}

function hashString(value) {
  const step = Math.max(1, Math.floor(value.length / 512));
  let hash = 0;
  for (let index = 0; index < value.length; index += step) hash = (hash * 31 + value.charCodeAt(index)) | 0;
  return `${hash.toString(36)}-${value.length}`;
}

// Keep the stored wallpaper names and accents from the original images.
const builtInWallpapers = new Map([
  ['Metro.jpg', { file: 'Metro.webp', accent: '#6d92c5' }],
  ['background.jpg', { file: 'background.webp', accent: '#7198c1' }],
  ['setup.jpg', { file: 'setup.webp', accent: '#0f25bd' }],
  ['water.jpg', { file: 'water.webp', accent: '#0f69bd' }],
  ['Flowers.jpg', { file: 'Flowers.webp', accent: '#4294f0' }]
]);

function getWallpaper(savedWallpaper = localStorage.getItem('wallpaper') || 'Metro.jpg') {
  if (savedWallpaper !== 'custom') return { name: savedWallpaper };

  const customImage = localStorage.getItem('customWallpaper') || '';
  return /^data:image\/[^;]+;base64,/.test(customImage)
    ? { name: 'custom', customImage }
    : { name: 'Metro.jpg' };
}

function getWallpaperUrl(name) {
  if (name === 'Metro.jpg' && window.matchMedia('(max-width: 767px) and (max-height: 900px)').matches) {
    return '/images/Metro-small.webp';
  }
  return `/images/${builtInWallpapers.get(name)?.file || name}`;
}

function getWallpaperAccentSource() {
  const { name, customImage } = getWallpaper();
  if (name === 'gradient') return { key: name, gradient: true };
  if (name === 'no-bg' || name === 'pattern') return { key: name, none: true };
  if (name === 'custom') return { key: `custom:${hashString(customImage)}`, src: customImage };
  return { key: name, src: getWallpaperUrl(name) };
}

function getGradientAccentHex() {
  let best = autoAccentFallback;
  let bestScore = -1;
  for (let index = 1; index <= 4; index++) {
    const stored = localStorage.getItem(`gradientColor${index}`);
    const color = /^#[0-9a-f]{6}$/i.test(stored || '') ? stored : autoAccentDefaultGradient[index - 1];
    const { saturation, lightness } = hexToHslParts(color);
    const score = saturation * (1 - Math.abs(2 * lightness - 1));
    if (score > bestScore) {
      bestScore = score;
      best = color;
    }
  }
  const { hue, saturation, lightness } = hexToHslParts(best);
  return hslPartsToHex(hue, Math.min(0.85, Math.max(0.3, saturation)), Math.min(0.6, Math.max(0.4, lightness)));
}

function readAutoAccentCache() {
  try {
    return JSON.parse(localStorage.getItem('autoAccentCache')) || {};
  } catch (error) {
    return {};
  }
}

const autoAccentPending = new Set();

function requestAutoAccent(source) {
  if (autoAccentPending.has(source.key)) return;
  autoAccentPending.add(source.key);
  const finish = hex => {
    const cache = readAutoAccentCache();
    cache[source.key] = hex;
    const keys = Object.keys(cache);
    if (keys.length > 12) delete cache[keys[0]];
    try {
      localStorage.setItem('autoAccentCache', JSON.stringify(cache));
    } catch (error) {
      localStorage.removeItem('autoAccentCache');
    }
    autoAccentPending.delete(source.key);
    applyAccentColor();
  };
  const image = new Image();
  image.onload = () => {
    let hex = autoAccentFallback;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 48;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0, 48, 48);
      hex = pickDominantColor(context.getImageData(0, 0, 48, 48).data);
    } catch (error) {
      hex = autoAccentFallback;
    }
    finish(hex);
  };
  image.onerror = () => finish(autoAccentFallback);
  image.src = source.src;
}

function getAutoAccentHex() {
  const source = getWallpaperAccentSource();
  const builtIn = builtInWallpapers.get(source.key);
  if (builtIn) return builtIn.accent;
  if (source.gradient) return getGradientAccentHex();
  if (source.none) return autoAccentFallback;
  const cached = readAutoAccentCache()[source.key];
  if (cached) return cached;
  requestAutoAccent(source);
  return null;
}

function syncAutoAccentOption() {
  const select = document.querySelector('[data-setting-key="accentColor"]');
  const option = select?.querySelector('option[value="auto"]');
  if (!option) return;
  const material = isMaterialThemeSelected();
  const root = document.documentElement;
  const fromTheme = root.matches('.theme-aurora, .theme-holo');
  option.textContent = root.lang.startsWith('pt')
    ? (fromTheme ? 'automático (tema)' : 'automático (papel de parede)')
    : (fromTheme ? 'automatic (theme)' : 'automatic (wallpaper)');
  option.hidden = material;
  option.disabled = material;
  const stored = localStorage.getItem('accentColor') || 'auto';
  if (material && select.value === 'auto') select.value = 'nord';
  else if (!material && stored === 'auto' && select.value !== 'auto') select.value = 'auto';
}

function applyAccentColor() {
  let accent = localStorage.getItem('accentColor') || 'auto';
  if (accent === 'auto' && isMaterialThemeSelected()) accent = 'nord';
  const root = document.documentElement;
  const holidayTheme = root.matches('.holiday-christmas, .holiday-halloween');
  const themeAccent = accent === 'auto' && root.matches('.theme-aurora, .theme-holo');
  const accentSetting = document.querySelector('[data-setting-key="accentColor"]')?.closest('.setting-item');
  if (accentSetting) accentSetting.hidden = holidayTheme;
  const customAccentSetting = document.getElementById('custom-accent-setting');
  setRowDisplay(customAccentSetting, !holidayTheme && accent === 'custom', { instant: holidayTheme });

  root.classList.remove('accent-navy', 'accent-nord', 'accent-custom');
  const customColor = localStorage.getItem('customAccentColor') || '#5d94c2';
  let accentHex = accent === 'custom' ? customColor : accentSeeds[accent];
  if (accent === 'auto' && !themeAccent) accentHex = getAutoAccentHex();
  const colorMatch = accentHex ? /^#([0-9a-f]{6})$/i.exec(accentHex) : null;
  const customProperties = [
    '--accent-color-primary', '--accent-color-primary-opaque', '--accent-color-hover',
    '--accent-color-hover-opaque', '--accent-color-button-bg', '--accent-color-button-bg-opaque',
    '--accent-color-glow', '--accent-color-link'
  ];

  if (accentPresets[accent]) {
    Object.entries(accentPresets[accent]).forEach(([property, value]) => root.style.setProperty(property, value));
  } else if (colorMatch) {
    const channels = colorMatch[1].match(/.{2}/g).map(channel => parseInt(channel, 16));
    const [red, green, blue] = channels;
    const linkColor = channels.map(channel => Math.round(channel + (255 - channel) * 0.58));
    root.classList.add('accent-custom');
    root.style.setProperty('--accent-color-primary', `rgba(${red}, ${green}, ${blue}, 0.12)`);
    root.style.setProperty('--accent-color-primary-opaque', `rgba(${red}, ${green}, ${blue}, 0.58)`);
    root.style.setProperty('--accent-color-hover', `rgba(${red}, ${green}, ${blue}, 0.24)`);
    root.style.setProperty('--accent-color-hover-opaque', `rgba(${red}, ${green}, ${blue}, 0.85)`);
    root.style.setProperty('--accent-color-button-bg', `rgba(${red}, ${green}, ${blue}, 0.48)`);
    root.style.setProperty('--accent-color-button-bg-opaque', `rgba(${red}, ${green}, ${blue}, 0.72)`);
    root.style.setProperty('--accent-color-glow', `rgba(${red}, ${green}, ${blue}, 0.34)`);
    root.style.setProperty('--accent-color-link', `rgb(${linkColor.join(', ')})`);
  } else {
    customProperties.forEach(property => root.style.removeProperty(property));
    if (!themeAccent && (accent === 'navy' || accent === 'nord' || accent === 'auto')) {
      root.classList.add(`accent-${accent === 'auto' ? 'nord' : accent}`);
    }
  }
}

function getAutomaticTheme(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 9 || (month === 10 && day === 1)) return 'halloween';
  if (month === 11 && day <= 26) return 'christmas';
  return 'default';
}

function updateHalloweenBatOverlay(activeTheme) {
  const existingOverlay = document.getElementById('halloween-bat-overlay');
  if (activeTheme !== 'halloween') {
    existingOverlay?.remove();
    return;
  }
  if (existingOverlay || !document.body) return;

  const batPositions = [
    { left: '7%', top: '16%', size: 27, duration: 17, delay: -4, driftX: '4vw', driftY: '3vh' },
    { left: '19%', top: '39%', size: 22, duration: 22, delay: -12, driftX: '-3vw', driftY: '-2vh' },
    { left: '33%', top: '11%', size: 31, duration: 19, delay: -7, driftX: '5vw', driftY: '4vh' },
    { left: '47%', top: '50%', size: 20, duration: 24, delay: -15, driftX: '-5vw', driftY: '-3vh' },
    { left: '61%', top: '27%', size: 25, duration: 16, delay: -9, driftX: '3vw', driftY: '-4vh' },
    { left: '76%', top: '43%', size: 29, duration: 21, delay: -18, driftX: '-4vw', driftY: '2vh' },
    { left: '90%', top: '13%', size: 23, duration: 18, delay: -6, driftX: '2vw', driftY: '3vh' }
  ];
  const overlay = document.createElement('div');
  overlay.id = 'halloween-bat-overlay';
  overlay.className = 'halloween-bat-overlay';
  overlay.setAttribute('aria-hidden', 'true');

  batPositions.forEach(position => {
    const bat = document.createElement('span');
    bat.className = 'halloween-bat';
    bat.textContent = '\u{1F987}';
    bat.style.left = position.left;
    bat.style.top = position.top;
    bat.style.setProperty('--bat-size', `${position.size}px`);
    bat.style.setProperty('--bat-duration', `${position.duration}s`);
    bat.style.setProperty('--bat-delay', `${position.delay}s`);
    bat.style.setProperty('--bat-drift-x', position.driftX);
    bat.style.setProperty('--bat-drift-y', position.driftY);
    overlay.appendChild(bat);
  });

  document.body.appendChild(overlay);
}

const accentSeeds = {
  red: '#e5484d', orange: '#f2772d', yellow: '#e5b800', green: '#21784f',
  teal: '#12a594', cyan: '#00a2c7', purple: '#8e4ec6', pink: '#d6409f'
};

const accentPresets = {
  orange: {
    '--accent-color-primary': 'rgba(112, 58, 25, 0.2)',
    '--accent-color-primary-opaque': 'rgba(170, 83, 31, 0.78)',
    '--accent-color-hover': 'rgba(151, 78, 31, 0.32)',
    '--accent-color-hover-opaque': 'rgba(196, 102, 42, 0.9)',
    '--accent-color-button-bg': 'rgba(160, 77, 27, 0.64)',
    '--accent-color-button-bg-opaque': 'rgba(160, 77, 27, 0.86)',
    '--accent-color-glow': 'rgba(242, 119, 45, 0.36)',
    '--accent-color-link': '#ffc18b'
  },
  green: {
    '--accent-color-primary': 'rgba(30, 91, 68, 0.2)',
    '--accent-color-primary-opaque': 'rgba(30, 112, 78, 0.78)',
    '--accent-color-hover': 'rgba(33, 120, 79, 0.3)',
    '--accent-color-hover-opaque': 'rgba(40, 140, 92, 0.9)',
    '--accent-color-button-bg': 'rgba(33, 120, 79, 0.64)',
    '--accent-color-button-bg-opaque': 'rgba(33, 120, 79, 0.86)',
    '--accent-color-glow': 'rgba(46, 160, 105, 0.32)',
    '--accent-color-link': '#a7e4c2'
  }
};

const materialAccentSeeds = { default: '#5d94c2', navy: '#4052b5', nord: '#88c0d0', ...accentSeeds };

const materialSchemeSpec = {
  light: [
    ['primary', 'p', 40], ['on-primary', 'p', 100], ['primary-container', 'p', 90], ['on-primary-container', 'p', 10],
    ['secondary', 's', 40], ['on-secondary', 's', 100], ['secondary-container', 's', 90], ['on-secondary-container', 's', 10],
    ['tertiary', 't', 40], ['on-tertiary', 't', 100], ['tertiary-container', 't', 90], ['on-tertiary-container', 't', 10],
    ['surface', 'n', 98], ['on-surface', 'n', 10], ['surface-variant', 'nv', 90], ['on-surface-variant', 'nv', 30],
    ['outline', 'nv', 50], ['outline-variant', 'nv', 80], ['inverse-surface', 'n', 20], ['inverse-on-surface', 'n', 95],
    ['inverse-primary', 'p', 80], ['surface-dim', 'n', 87], ['surface-bright', 'n', 98],
    ['surface-container-lowest', 'n', 100], ['surface-container-low', 'n', 96], ['surface-container', 'n', 94],
    ['surface-container-high', 'n', 92], ['surface-container-highest', 'n', 90]
  ],
  dark: [
    ['primary', 'p', 80], ['on-primary', 'p', 20], ['primary-container', 'p', 30], ['on-primary-container', 'p', 90],
    ['secondary', 's', 80], ['on-secondary', 's', 20], ['secondary-container', 's', 30], ['on-secondary-container', 's', 90],
    ['tertiary', 't', 80], ['on-tertiary', 't', 20], ['tertiary-container', 't', 30], ['on-tertiary-container', 't', 90],
    ['surface', 'n', 6], ['on-surface', 'n', 90], ['surface-variant', 'nv', 30], ['on-surface-variant', 'nv', 80],
    ['outline', 'nv', 60], ['outline-variant', 'nv', 30], ['inverse-surface', 'n', 90], ['inverse-on-surface', 'n', 20],
    ['inverse-primary', 'p', 40], ['surface-dim', 'n', 6], ['surface-bright', 'n', 24],
    ['surface-container-lowest', 'n', 4], ['surface-container-low', 'n', 10], ['surface-container', 'n', 12],
    ['surface-container-high', 'n', 17], ['surface-container-highest', 'n', 22]
  ]
};

const materialErrorColors = {
  light: { 'error': '#b3261e', 'on-error': '#ffffff', 'error-container': '#f9dedc', 'on-error-container': '#410e0b' },
  dark: { 'error': '#f2b8b5', 'on-error': '#601410', 'error-container': '#8c1d18', 'on-error-container': '#f9dedc' }
};

const materialTokenNames = [
  ...materialSchemeSpec.light.map(entry => entry[0]),
  ...Object.keys(materialErrorColors.light)
];

const materialIncompatibleSettings = [
  '[data-setting-key="wallpaper"]',
  '[data-setting-key="mainOpacity"]',
  '[data-setting-key="cardOpacity"]',
  '[data-setting-key="experimentalRoundness"]',
  '#open-blur-settings-editor'
];

function isMaterialTheme() {
  return document.documentElement.classList.contains('theme-material');
}

function hctYFromLstar(lstar) {
  const ft = (lstar + 16) / 116;
  const cubed = ft * ft * ft;
  return (cubed > 216 / 24389 ? cubed : lstar / (24389 / 27)) * 100;
}

const hctConditions = (() => {
  const adaptingLuminance = 200 / Math.PI * hctYFromLstar(50) / 100;
  const whiteR = 95.047 * 0.401288 + 100 * 0.650173 + 108.883 * -0.051461;
  const whiteG = 95.047 * -0.250268 + 100 * 1.204414 + 108.883 * 0.045854;
  const whiteB = 95.047 * -0.002079 + 100 * 0.048952 + 108.883 * 0.953127;
  const surround = 1;
  const d = Math.min(1, Math.max(0, surround * (1 - (1 / 3.6) * Math.exp((-adaptingLuminance - 42) / 92))));
  const rgbD = [whiteR, whiteG, whiteB].map(value => d * (100 / value) + 1 - d);
  const k = 1 / (5 * adaptingLuminance + 1);
  const k4 = Math.pow(k, 4);
  const k4F = 1 - k4;
  const fl = k4 * adaptingLuminance + 0.1 * k4F * k4F * Math.cbrt(5 * adaptingLuminance);
  const n = hctYFromLstar(50) / 100;
  const nbb = 0.725 / Math.pow(n, 0.2);
  const adapted = [whiteR * rgbD[0], whiteG * rgbD[1], whiteB * rgbD[2]].map(value => {
    const factor = Math.pow(fl * value / 100, 0.42);
    return 400 * factor / (factor + 27.13);
  });
  return {
    rgbD, fl, n, nbb, nc: surround, c: 0.69, z: 1.48 + Math.sqrt(n),
    aw: (40 * adapted[0] + 20 * adapted[1] + adapted[2]) / 20 * nbb
  };
})();

function materialSeedHue(hex) {
  const { rgbD, fl, n, nbb, nc, c, z, aw } = hctConditions;
  const [red, green, blue] = hex.slice(1).match(/.{2}/g).map(value => {
    const channel = parseInt(value, 16) / 255;
    return (channel <= 0.040449936 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)) * 100;
  });
  const x = 0.41233895 * red + 0.35762064 * green + 0.18051042 * blue;
  const y = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const zz = 0.01932141 * red + 0.11916382 * green + 0.95034478 * blue;
  const adapt = value => {
    const factor = Math.pow(fl * Math.abs(value) / 100, 0.42);
    return Math.sign(value) * 400 * factor / (factor + 27.13);
  };
  const rA = adapt(rgbD[0] * (0.401288 * x + 0.650173 * y - 0.051461 * zz));
  const gA = adapt(rgbD[1] * (-0.250268 * x + 1.204414 * y + 0.045854 * zz));
  const bA = adapt(rgbD[2] * (-0.002079 * x + 0.048952 * y + 0.953127 * zz));
  const a = (11 * rA - 12 * gA + bA) / 11;
  const b = (rA + gA - 2 * bA) / 9;
  const hue = Math.atan2(b, a) * 180 / Math.PI;
  return hue < 0 ? hue + 360 : hue;
}

function hctSolveLinear(hue, chroma, tone) {
  const { rgbD, fl, n, nbb, nc, c, z, aw } = hctConditions;
  const targetY = hctYFromLstar(tone);
  const radians = hue * Math.PI / 180;
  const hueSin = Math.sin(radians);
  const hueCos = Math.cos(radians);
  const tCoefficient = 1 / Math.pow(1.64 - Math.pow(0.29, n), 0.73);
  const p1 = 0.25 * (Math.cos(radians + 2) + 3.8) * (50000 / 13) * nc * nbb;
  const unadapt = value => {
    const magnitude = Math.abs(value);
    const base = Math.max(0, 27.13 * magnitude / (400 - magnitude));
    return Math.sign(value) * (100 / fl) * Math.pow(base, 1 / 0.42);
  };
  let j = Math.sqrt(targetY) * 11;
  for (let step = 0; step < 5; step++) {
    const normalized = j / 100;
    const alpha = chroma === 0 || j === 0 ? 0 : chroma / Math.sqrt(normalized);
    const t = Math.pow(alpha * tCoefficient, 1 / 0.9);
    const p2 = aw * Math.pow(normalized, 1 / c / z) / nbb;
    const gamma = 23 * (p2 + 0.305) * t / (23 * p1 + 11 * t * hueCos + 108 * t * hueSin);
    const a = gamma * hueCos;
    const b = gamma * hueSin;
    const r = unadapt((460 * p2 + 451 * a + 288 * b) / 1403) / rgbD[0];
    const g = unadapt((460 * p2 - 891 * a - 261 * b) / 1403) / rgbD[1];
    const bl = unadapt((460 * p2 - 220 * a - 6300 * b) / 1403) / rgbD[2];
    const x = 1.86206786 * r - 1.01125463 * g + 0.14918677 * bl;
    const y = 0.38752654 * r + 0.62144744 * g - 0.00897398 * bl;
    const zz = -0.0158415 * r - 0.03412294 * g + 1.04996444 * bl;
    const linear = [
      3.2413774792 * x - 1.5376652403 * y - 0.4988536685 * zz,
      -0.9691452513 * x + 1.8758853451 * y + 0.0415658562 * zz,
      0.0556209407 * x - 0.2040259135 * y + 1.0571799111 * zz
    ];
    if (linear.some(value => value < 0) || y <= 0) return null;
    if (step === 4 || Math.abs(y - targetY) < 0.002) {
      return linear.some(value => value > 100.01) ? null : linear;
    }
    j -= (y - targetY) * j / (2 * y);
  }
  return null;
}

function materialToneColor(hue, chroma, tone) {
  if (tone <= 0) return '#000000';
  if (tone >= 100) return '#ffffff';
  let linear = chroma < 0.0001 ? null : hctSolveLinear(hue, chroma, tone);
  if (!linear && chroma >= 0.0001) {
    let low = 0;
    let high = chroma;
    for (let step = 0; step < 22; step++) {
      const middle = (low + high) / 2;
      const candidate = hctSolveLinear(hue, middle, tone);
      if (candidate) {
        low = middle;
        linear = candidate;
      } else {
        high = middle;
      }
    }
  }
  const gray = hctYFromLstar(tone);
  const channels = linear || [gray, gray, gray];
  const encoded = channels.map(channel => {
    const value = Math.min(1, Math.max(0, channel / 100));
    const gamma = value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
    return Math.round(gamma * 255).toString(16).padStart(2, '0');
  });
  return `#${encoded.join('')}`;
}

function getMaterialSeed() {
  const accent = localStorage.getItem('accentColor') || 'nord';
  const customColor = localStorage.getItem('customAccentColor') || '#5d94c2';
  if (accent === 'custom' && /^#[0-9a-f]{6}$/i.test(customColor)) return customColor;
  return materialAccentSeeds[accent] || materialAccentSeeds.nord;
}

function applyMaterialPalette(mode) {
  const root = document.documentElement;
  materialTokenNames.forEach(name => root.style.removeProperty(`--md-sys-color-${name}`));
  if (!mode) return;

  const hue = materialSeedHue(getMaterialSeed());
  const palettes = {
    p: [hue, 36],
    s: [hue, 16],
    t: [(hue + 60) % 360, 24],
    n: [hue, 6],
    nv: [hue, 8]
  };
  materialSchemeSpec[mode].forEach(([name, palette, tone]) => {
    const [paletteHue, chroma] = palettes[palette];
    root.style.setProperty(`--md-sys-color-${name}`, materialToneColor(paletteHue, chroma, tone));
  });
  Object.entries(materialErrorColors[mode]).forEach(([name, value]) => {
    root.style.setProperty(`--md-sys-color-${name}`, value);
  });
}

function applyMaterialSettingsVisibility() {
  const material = isMaterialTheme();
  const darkModeRow = document.querySelector('[data-setting-key="darkModeEnabled"]')?.closest('.setting-item');
  setRowDisplay(darkModeRow, material, { hidden: true });
  syncAutoAccentOption();
  materialIncompatibleSettings.forEach(selector => {
    const row = document.querySelector(selector)?.closest('.setting-item');
    setRowDisplay(row, !material, { hidden: true });
  });
}

function markCurrentNavLink() {
  const normalize = path => path
    .replace(/^\/br(?=\/|$)/, '')
    .replace(/index\.html$/, '')
    .replace(/\.html$/, '')
    .replace(/\/$/, '') || '/';
  const current = normalize(window.location.pathname);
  const navs = document.querySelectorAll('.topnav');
  navs.forEach(nav => {
    nav.querySelectorAll('a[href]').forEach(link => {
      const target = normalize(new URL(link.getAttribute('href'), window.location.href).pathname);
      const isCurrentPage = target === current;
      link.classList.toggle('active', isCurrentPage);
      if (isCurrentPage) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  });

  const storageKey = 'navHighlightBounds';
  const transitionValue = sessionStorage.getItem(storageKey);
  if (transitionValue) {
    sessionStorage.removeItem(storageKey);
    const transition = JSON.parse(transitionValue);
    const destination = normalize(transition.destination);
    if (destination === current && transition.source !== current && !prefersReducedMotion()) {
      navs.forEach(nav => {
        const activeLink = nav.querySelector('a.active');
        if (!activeLink) return;
        const linkBounds = activeLink.getBoundingClientRect();
        if (!linkBounds.width || !linkBounds.height) return;
        activeLink.style.setProperty('--nav-highlight-x', `${transition.left - linkBounds.left}px`);
        activeLink.style.setProperty('--nav-highlight-y', `${transition.top - linkBounds.top}px`);
        activeLink.style.setProperty('--nav-highlight-scale-x', `${transition.width / linkBounds.width}`);
        activeLink.style.setProperty('--nav-highlight-scale-y', `${transition.height / linkBounds.height}`);
        activeLink.classList.add('nav-highlight-entering');
        function clearHighlight(event) {
          if (event.animationName !== 'nav-highlight-slide-in') return;
          activeLink.classList.remove('nav-highlight-entering');
          activeLink.style.removeProperty('--nav-highlight-x');
          activeLink.style.removeProperty('--nav-highlight-y');
          activeLink.style.removeProperty('--nav-highlight-scale-x');
          activeLink.style.removeProperty('--nav-highlight-scale-y');
          activeLink.removeEventListener('animationend', clearHighlight);
        }
        activeLink.addEventListener('animationend', clearHighlight);
      });
    }
  }

  navs.forEach(nav => {
    if (nav.dataset.highlightTransitionReady) return;
    nav.dataset.highlightTransitionReady = 'true';
    nav.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      const activeLink = nav.querySelector('a.active');
      if (!link || link.classList.contains('minimize-btn') || !activeLink
        || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        || prefersReducedMotion()) return;
      const targetUrl = new URL(link.getAttribute('href'), window.location.href);
      if (targetUrl.origin !== window.location.origin || normalize(targetUrl.pathname) === current) return;
      const activeBounds = activeLink.getBoundingClientRect();
      sessionStorage.setItem(storageKey, JSON.stringify({
        source: current,
        destination: normalize(targetUrl.pathname),
        left: activeBounds.left,
        top: activeBounds.top,
        width: activeBounds.width,
        height: activeBounds.height
      }));
    });
  });
}

function migrateMaterialTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'material-dark' || savedTheme === 'material-light') {
    localStorage.setItem('theme', 'material');
    localStorage.setItem('darkModeEnabled', savedTheme === 'material-dark' ? '1' : '0');
  }
}

function applyTheme() {
  migrateMaterialTheme();
  const savedTheme = localStorage.getItem('theme') || 'auto';
  const validThemes = ['auto', 'default', 'old', 'halloween', 'christmas', 'material', 'aurora', 'holo'];
  const theme = validThemes.includes(savedTheme) ? savedTheme : 'auto';
  const activeTheme = theme === 'auto' ? getAutomaticTheme() : theme;
  const root = document.documentElement;
  const materialMode = activeTheme === 'material' ? (isEnabled('darkModeEnabled', true) ? 'dark' : 'light') : null;

  root.classList.toggle('holiday-halloween', activeTheme === 'halloween');
  root.classList.toggle('holiday-christmas', activeTheme === 'christmas');
  root.classList.toggle('theme-old', activeTheme === 'old');
  root.classList.toggle('theme-aurora', activeTheme === 'aurora');
  root.classList.toggle('theme-holo', activeTheme === 'holo');
  root.classList.toggle('theme-material', materialMode !== null);
  root.classList.toggle('material-dark', materialMode === 'dark');
  root.classList.toggle('material-light', materialMode === 'light');

  const avatar = document.querySelector('.profile-avatar > img');
  const avatarSrc = activeTheme === 'christmas' ? '/images/profile-avatar-christmas.webp' : '/images/profile-avatar.webp';
  if (avatar && avatar.getAttribute('src') !== avatarSrc) avatar.src = avatarSrc;

  applyMaterialPalette(materialMode);
  updateHalloweenBatOverlay(activeTheme);
}

function applyWallpaper(animate = false) {
  const savedWallpaper = localStorage.getItem('wallpaper') || 'Metro.jpg';
  const { name: wallpaper, customImage } = getWallpaper(savedWallpaper);
  const root = document.documentElement;
  const customWallpaperSetting = document.getElementById('custom-wallpaper-setting');
  setRowDisplay(customWallpaperSetting, savedWallpaper === 'custom' && !isMaterialTheme());
  const applyWallpaperSettings = () => {
    root.classList.toggle('gradient-wallpaper', wallpaper === 'gradient');
    root.classList.toggle('gradient-static', wallpaper === 'gradient' && isEnabled('gradientStopMotion', false));
    root.classList.toggle('pattern-wallpaper', wallpaper === 'pattern');
    if (wallpaper === 'gradient') {
      applyGradientSettings();
    } else if (wallpaper === 'custom') {
      root.style.setProperty('--wallpaper-image', `url("${customImage}")`);
    } else if (wallpaper === 'no-bg' || wallpaper === 'pattern') {
      root.style.setProperty('--wallpaper-image', 'none');
    } else {
      root.style.setProperty('--wallpaper-image', `url(${getWallpaperUrl(wallpaper)})`);
    }
    toggleGradientSettings(wallpaper === 'gradient' && !isMaterialTheme());
  };
  if (animate) {
    root.classList.add('wallpaper-transitioning');
    window.setTimeout(() => {
      applyWallpaperSettings();
      root.classList.remove('wallpaper-transitioning');
    }, 120);
  } else {
    applyWallpaperSettings();
  }
}

function applyGradientSettings() {
  const customizeColors = isEnabled('gradientCustomizeColors', false);
  const defaultColors = ['#0f172a', '#4f46e5', '#ec4899', '#22d3ee'];
  const colors = [];

  for (let i = 1; i <= 4; i++) {
    const color = localStorage.getItem(`gradientColor${i}`);
    colors.push(color || defaultColors[i - 1]);
  }

  const activeColors = customizeColors ? colors : defaultColors;
  document.documentElement.style.setProperty('--gradient-colors', activeColors.join(', '));
  document.documentElement.style.setProperty('--wallpaper-image', `linear-gradient(135deg, ${activeColors.join(', ')})`);
}

function toggleGradientSettings(show) {
  document.querySelectorAll('.gradient-settings').forEach(el => {
    setRowDisplay(el, show);
  });
  document.querySelectorAll('.gradient-color-pickers').forEach(el => {
    const customizeColors = isEnabled('gradientCustomizeColors', false);
    setRowDisplay(el, show && customizeColors);
  });
}

function applyTopbarPosition() {
  const saved = localStorage.getItem('topbarPosition');
  const isMobile = window.matchMedia('(max-width: 600px)').matches;
  const defaultPosition = isMobile ? 'bottom' : 'top';
  const position = saved || defaultPosition;
  const validPositions = ['top', 'bottom', 'left', 'right'];
  const topbarPosition = validPositions.includes(position) ? position : defaultPosition;

  document.documentElement.classList.remove('topbar-top', 'topbar-bottom', 'topbar-left', 'topbar-right');
  document.documentElement.classList.add(`topbar-${topbarPosition}`);

  const select = document.querySelector('[data-setting-key="topbarPosition"]');
  if (select && !saved) {
    select.value = topbarPosition;
  }
}

function applyTopbarMinimized(animate = false) {
  const minimized = isEnabled('topbarMinimized', false);
  const root = document.documentElement;

  root.classList.toggle('topbar-minimized', minimized);
  document.querySelectorAll('.topnav a[data-full-label][data-minimized-label]')
    .forEach(link => {
      link.textContent = minimized ? link.dataset.minimizedLabel : link.dataset.fullLabel;
    });

  if (animate) {
    root.classList.remove('topbar-transitioning');
    void root.offsetWidth;
    root.classList.add('topbar-transitioning');
    window.setTimeout(() => {
      root.classList.remove('topbar-transitioning');
    }, 320);
  }
}

function setupMinimizeButton() {
  const btn = document.getElementById('minimizeBtn');
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const current = isEnabled('topbarMinimized', false);
      localStorage.setItem('topbarMinimized', current ? '0' : '1');
      applyTopbarMinimized(true);
      const checkbox = document.querySelector('.custom-checkbox[data-setting-key="topbarMinimized"]');
      if (checkbox) {
        checkbox.checked = !current;
      }
    });
  }
}

function getDefaultHomeWidgetLayout() {
  return {
    about: { enabled: true, order: 1, size: 'big', direction: 'vertical' },
    socials: { enabled: true, order: 2, size: 'small', direction: 'vertical' },
    status: { enabled: true, order: 3, size: 'small', direction: 'vertical' },
    profile: {
      enabled: true,
      order: 0,
      size: 'big',
      direction: 'vertical',
      contentOrder: ['name', 'typeit'],
      contentEnabled: { username: true, time: true, typeit: true }
    }
  };
}

function getHomeWidgetLayout() {
  const fallback = getDefaultHomeWidgetLayout();
  const saved = localStorage.getItem('homeWidgetLayout');
  if (!saved) return fallback;

  try {
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const hasProfileLayout = parsed.profile && typeof parsed.profile === 'object';
    const profileContentOrder = Array.isArray(parsed.profile?.contentOrder)
      ? parsed.profile.contentOrder
      : parsed.profile?.order;
    const savedProfileContentOrder = Array.isArray(profileContentOrder)
      ? [...new Set(profileContentOrder.filter(key => key === 'name' || key === 'typeit'))]
      : [];
    const parsedProfileOrder = Array.isArray(parsed.profile?.order)
      ? fallback.profile.order
      : Number(parsed.profile?.order ?? fallback.profile.order);
    return {
      about: {
        enabled: parsed.about?.enabled ?? true,
        order: Number(parsed.about?.order ?? 0),
        size: parsed.about?.size === 'small' ? 'small' : 'big',
        direction: parsed.about?.direction === 'vertical' ? 'vertical' : 'horizontal'
      },
      socials: {
        enabled: parsed.socials?.enabled ?? true,
        order: Number(parsed.socials?.order ?? 1),
        size: parsed.socials?.size === 'small' || !hasProfileLayout ? 'small' : 'big',
        direction: parsed.socials?.direction === 'vertical' ? 'vertical' : 'horizontal'
      },
      status: {
        enabled: parsed.status?.enabled ?? true,
        order: Number(parsed.status?.order ?? 2),
        size: parsed.status?.size === 'small' || !hasProfileLayout ? 'small' : 'big',
        direction: parsed.status?.direction === 'vertical' ? 'vertical' : 'horizontal'
      },
      profile: {
        enabled: parsed.profile?.enabled ?? true,
        order: Number.isFinite(parsedProfileOrder) ? parsedProfileOrder : fallback.profile.order,
        size: parsed.profile?.size === 'small' ? 'small' : 'big',
        direction: parsed.profile?.direction === 'vertical' ? 'vertical' : 'horizontal',
        contentOrder: [...savedProfileContentOrder, ...fallback.profile.contentOrder.filter(key => !savedProfileContentOrder.includes(key))],
        contentEnabled: {
          username: parsed.profile?.contentEnabled?.username ?? true,
          time: parsed.profile?.contentEnabled?.time ?? true,
          typeit: parsed.profile?.contentEnabled?.typeit ?? true
        }
      }
    };
  } catch (error) {
    return fallback;
  }
}

function saveHomeWidgetLayout(layout) {
  localStorage.setItem('homeWidgetLayout', JSON.stringify(layout));
}

const widgetPositionAnimationIds = new WeakMap();
const widgetPositionAnimations = new WeakMap();
let nextWidgetPositionAnimationId = 0;

function animateWidgetPositions(elements, update) {
  const animationId = ++nextWidgetPositionAnimationId;
  const positions = new Map(elements.map(element => {
    widgetPositionAnimations.get(element)?.cancel();
    widgetPositionAnimationIds.set(element, animationId);
    return [element, element.getBoundingClientRect()];
  }));
  update();
  if (document.documentElement.classList.contains('reduced-motion')
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  requestAnimationFrame(() => {
    positions.forEach((before, element) => {
      if (!element.isConnected || widgetPositionAnimationIds.get(element) !== animationId) return;
      const after = element.getBoundingClientRect();
      const x = before.left - after.left;
      const y = before.top - after.top;
      const scaleX = after.width > 0 ? before.width / after.width : 1;
      const scaleY = after.height > 0 ? before.height / after.height : 1;
      if (x || y || scaleX !== 1 || scaleY !== 1) {
        const animation = element.animate([
          { transform: `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`, transformOrigin: 'top left' },
          { transform: 'translate(0, 0) scale(1, 1)', transformOrigin: 'top left' }
        ], { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        widgetPositionAnimations.set(element, animation);
      }
    });
  });
}

let homeWidgetReplay = null;

function takeHomeWidgetReplayLayout() {
  if (homeWidgetReplay) return homeWidgetReplay.layout;
  const raw = localStorage.getItem('homeWidgetLayoutReplay');
  if (raw === null) return null;
  localStorage.removeItem('homeWidgetLayoutReplay');
  if (document.documentElement.classList.contains('reduced-motion')
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  try {
    const previous = JSON.parse(raw);
    if (!previous || typeof previous !== 'object' || !previous.profile) return null;
    homeWidgetReplay = { layout: previous, scheduled: false };
    return previous;
  } catch (error) {
    return null;
  }
}

function applyHomeWidgetLayout(animate = false) {
  const widgets = Array.from(document.querySelectorAll('.home-category[data-widget]'));
  const profileCopy = document.querySelector('.profile-copy');
  if (!widgets.length && !profileCopy) return;

  const replayLayout = animate ? null : takeHomeWidgetReplayLayout();
  const layout = replayLayout || getHomeWidgetLayout();
  const orderedWidgets = widgets.sort((first, second) => {
    return (layout[first.dataset.widget]?.order ?? 0) - (layout[second.dataset.widget]?.order ?? 0);
  });
  const profileWidgets = profileCopy
    ? [profileCopy.querySelector('.pfp-name'), profileCopy.querySelector('.profile-typeit')].filter(Boolean)
    : [];
  const profileUsername = profileCopy?.querySelector('.pfp-name h3');
  const profileTime = profileCopy?.querySelector('.local-time');
  const profileTypeit = profileCopy?.querySelector('.profile-typeit');
  const update = () => {
    orderedWidgets.forEach(widget => {
      const key = widget.dataset.widget;
      const state = layout[key] || { enabled: true, order: 0, size: 'small' };
      widget.hidden = !state.enabled;
      widget.style.display = state.enabled ? '' : 'none';
      widget.style.order = String(state.order ?? 0);
      widget.dataset.widgetSize = state.size === 'small' ? 'small' : 'big';
      widget.dataset.widgetDirection = state.direction === 'vertical' ? 'vertical' : 'horizontal';
    });

    if (profileCopy) {
      profileCopy.dataset.widgetDirection = layout.profile.direction;
      if (profileUsername) profileUsername.hidden = !layout.profile.contentEnabled.username;
      if (profileTime) profileTime.hidden = !layout.profile.contentEnabled.time;
      if (profileTypeit) profileTypeit.hidden = !layout.profile.contentEnabled.typeit;
      layout.profile.contentOrder.forEach((key, index) => {
        const profileWidget = profileCopy.querySelector(key === 'name' ? '.pfp-name' : '.profile-typeit');
        if (profileWidget) profileWidget.style.order = String(index);
      });
    }
  };
  if (animate) animateWidgetPositions([...widgets, ...profileWidgets], update);
  else update();
  if (replayLayout && homeWidgetReplay && !homeWidgetReplay.scheduled) {
    homeWidgetReplay.scheduled = true;
    window.setTimeout(() => {
      homeWidgetReplay = null;
      applyHomeWidgetLayout(true);
    }, 700);
  }
}

function openHomeWidgetEditor() {
  const overlayId = 'home-widget-layout-overlay';
  let overlay = document.getElementById(overlayId);
  if (overlay?.classList.contains('is-closing')) {
    overlay.remove();
    overlay = null;
  }
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = overlayId;
    overlay.className = 'widget-layout-overlay';
    document.body.appendChild(overlay);
  }

  const layout = getHomeWidgetLayout();
  const portuguese = document.documentElement.lang === 'pt-BR';
  const widgetOrder = ['profile', 'about', 'socials', 'status'].sort((first, second) => {
    return (layout[first]?.order ?? 0) - (layout[second]?.order ?? 0);
  });
  const widgetNames = {
    profile: portuguese ? 'perfil' : 'profile',
    about: portuguese ? 'sobre mim' : 'about me',
    socials: portuguese ? 'minhas redes' : 'my socials',
    status: 'status'
  };
  const profileWidgetNames = {
    name: portuguese ? 'nome e horário' : 'username and time',
    typeit: portuguese ? 'mensagem typeit' : 'typeit message'
  };
  const profileContentLabels = {
    username: portuguese ? 'nome de usuário' : 'username',
    time: portuguese ? 'horário' : 'time',
    typeit: 'typeit'
  };
  const closeLabel = document.documentElement.lang === 'pt-BR' ? 'fechar' : 'close';
  const widgetsSectionLabel = 'widgets';
  const scaleControlLabel = portuguese ? 'tamanho do widget' : 'widget size';
  const sizeLabels = portuguese ? { small: 'pequeno', big: 'grande' } : { small: 'small', big: 'big' };
  const profileDirectionLabel = portuguese ? 'disposição' : 'arrangement';
  const profileSectionLabel = portuguese ? 'ordem do conteúdo do perfil' : 'profile content order';
  let profileOrder = [...layout.profile.contentOrder];
  const profileContentEnabled = { ...layout.profile.contentEnabled };
  let selectedWidget = widgetOrder.find(key => layout[key]?.enabled) || null;
  const widgetDirections = Object.fromEntries(widgetOrder.map(key => [
    key,
    layout[key]?.direction === 'vertical' ? 'vertical' : 'horizontal'
  ]));
  const draftSizes = Object.fromEntries(widgetOrder.map(key => [
    key,
    layout[key]?.size === 'small' ? 'small' : 'big'
  ]));

  const listMarkup = widgetOrder.map((key, index) => {
    const state = layout[key] || { enabled: true, order: index };
    return `
      <div class="widget-layout-item" data-widget="${key}" draggable="true">
        <div class="widget-layout-name">
          <input type="checkbox" data-widget-toggle="${key}" ${state.enabled ? 'checked' : ''}>
          <span>${widgetNames[key]}</span>
        </div>
        <div class="widget-layout-actions">
          <button type="button" data-move="up" data-widget="${key}" aria-label="move ${widgetNames[key]} up">↑</button>
          <button type="button" data-move="down" data-widget="${key}" aria-label="move ${widgetNames[key]} down">↓</button>
        </div>
      </div>
    `;
  }).join('');
  const profileListMarkup = profileOrder.map(key => {
    const contentKeys = key === 'name' ? ['username', 'time'] : ['typeit'];
    const toggles = contentKeys.map(contentKey => `
      <label class="widget-layout-profile-toggle">
        <input type="checkbox" data-profile-content-toggle="${contentKey}" ${profileContentEnabled[contentKey] ? 'checked' : ''} aria-label="${profileContentLabels[contentKey]}">
        <span>${profileContentLabels[contentKey]}</span>
      </label>
    `).join('');
    return `
      <div class="widget-layout-item widget-layout-profile-item" data-profile-widget="${key}" draggable="true">
        <div class="widget-layout-profile-content">
          <span>${profileWidgetNames[key]}</span>
          <div class="widget-layout-profile-toggles">${toggles}</div>
        </div>
        <div class="widget-layout-actions">
          <button type="button" data-profile-move="up" data-profile-widget="${key}" aria-label="move ${profileWidgetNames[key]} up">↑</button>
          <button type="button" data-profile-move="down" data-profile-widget="${key}" aria-label="move ${profileWidgetNames[key]} down">↓</button>
        </div>
      </div>
    `;
  }).join('');

  overlay.innerHTML = `
    <div class="widget-layout-popup" role="dialog" aria-modal="true" aria-label="customize home widgets">
      <div class="widget-layout-content">
        <div class="widget-layout-header">
          <h3>customize home widgets</h3>
          <button type="button" class="device-modal-close" data-close-widget-layout aria-label="${closeLabel}">×</button>
        </div>
        <div class="widget-layout-preview">
          <div class="widget-layout-preview-empty" hidden>no widgets enabled</div>
        </div>
        <div class="widget-layout-scale" hidden>
          <span class="widget-layout-control-label">${scaleControlLabel}</span>
          <div class="widget-layout-scale-options" role="group" aria-label="${scaleControlLabel}">
            <button type="button" class="widget-layout-scale-choice" data-scale-choice="small" aria-pressed="false">${sizeLabels.small}</button>
            <button type="button" class="widget-layout-scale-choice" data-scale-choice="big" aria-pressed="true">${sizeLabels.big}</button>
          </div>
        </div>
        <div class="widget-layout-direction" id="widget-arrangement-control">
          <span class="widget-layout-control-label" data-widget-direction-label>${profileDirectionLabel}</span>
          <div class="widget-layout-scale-options" role="group" aria-label="${profileDirectionLabel}">
            <button type="button" class="widget-layout-scale-choice" data-widget-direction="horizontal" aria-pressed="${widgetDirections[selectedWidget] === 'horizontal'}">horizontal</button>
            <button type="button" class="widget-layout-scale-choice" data-widget-direction="vertical" aria-pressed="${widgetDirections[selectedWidget] === 'vertical'}">vertical</button>
          </div>
        </div>
        <div class="widget-layout-settings-grid">
          <section class="widget-layout-widget-settings" aria-label="${widgetsSectionLabel}">
            <h4 class="widget-layout-section-title">${widgetsSectionLabel}</h4>
            <div class="widget-layout-list">${listMarkup}</div>
          </section>
          <section class="widget-layout-profile-settings" aria-label="${profileSectionLabel}">
            <h4 class="widget-layout-section-title">${profileSectionLabel}</h4>
            <div class="widget-layout-profile-list">${profileListMarkup}</div>
          </section>
        </div>
        <div class="widget-layout-footer">
          <button type="button" class="custom-file-button" data-close-widget-layout>cancel</button>
          <button type="button" class="custom-file-button" data-apply-widget-layout>apply</button>
        </div>
      </div>
    </div>
  `;

  const preview = overlay.querySelector('.widget-layout-preview');
  const list = overlay.querySelector('.widget-layout-list');
  const profileList = overlay.querySelector('.widget-layout-profile-list');
  const getOrderedItems = () => Array.from(list.querySelectorAll('.widget-layout-item'));
  const getDraftLayout = () => {
    const nextLayout = { ...getDefaultHomeWidgetLayout() };
    getOrderedItems().forEach((item, order) => {
      const key = item.dataset.widget;
      nextLayout[key] = {
        enabled: item.querySelector('[data-widget-toggle]').checked,
          order,
          size: draftSizes[key] || 'big',
          direction: widgetDirections[key] || 'horizontal'
      };
    });
    nextLayout.profile = {
      ...nextLayout.profile,
      contentOrder: [...profileOrder],
      contentEnabled: Object.fromEntries(Array.from(
        profileList.querySelectorAll('[data-profile-content-toggle]'),
        input => [input.dataset.profileContentToggle, input.checked]
      ))
    };
    return nextLayout;
  };
  const scaleControl = overlay.querySelector('.widget-layout-scale');
  const directionControl = overlay.querySelector('#widget-arrangement-control');
  const updateScaleControl = () => {
    scaleControl.hidden = !selectedWidget;
    directionControl.hidden = !selectedWidget;
    scaleControl.querySelectorAll('[data-scale-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(draftSizes[selectedWidget] === button.dataset.scaleChoice));
    });
    const currentDirection = widgetDirections[selectedWidget] || 'horizontal';
    const directionName = widgetNames[selectedWidget];
    const directionText = directionName ? `${profileDirectionLabel} (${directionName})` : profileDirectionLabel;
    const directionLabel = directionControl.querySelector('[data-widget-direction-label]');
    if (directionLabel.textContent !== directionText) {
      directionLabel.textContent = directionText;
      if (!document.documentElement.classList.contains('reduced-motion')
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        directionLabel.animate([
          { opacity: 0, transform: 'translateY(3px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 180, easing: 'ease-out' });
      }
    }
    directionControl.querySelector('[role="group"]').setAttribute('aria-label', directionText);
    directionControl.querySelectorAll('[data-widget-direction]').forEach(button => {
      button.setAttribute('aria-pressed', String(currentDirection === button.dataset.widgetDirection));
    });
  };
  let previewReady = false;
  const renderPreview = () => {
    const draft = getDraftLayout();
    const enabledKeys = getOrderedItems()
      .map(item => item.dataset.widget)
      .filter(key => draft[key].enabled);
    const existingCards = new Map(Array.from(preview.querySelectorAll('.widget-layout-preview-card'))
      .map(card => [card.dataset.widget, card]));
    const enabledSet = new Set(enabledKeys);
    existingCards.forEach((card, key) => {
      if (!enabledSet.has(key)) card.remove();
    });
    preview.querySelector('.widget-layout-preview-empty').hidden = enabledKeys.length > 0;
    enabledKeys.forEach((key, index) => {
      const isNewCard = !existingCards.has(key);
      const card = existingCards.get(key) || document.createElement('button');
      card.type = 'button';
      card.className = 'widget-layout-preview-card';
      card.dataset.widget = key;
      card.dataset.widgetSize = draftSizes[key] || 'big';
      card.dataset.widgetDirection = widgetDirections[key] || 'horizontal';
      card.style.order = String(index);
      card.setAttribute('aria-pressed', String(key === selectedWidget));
      card.draggable = true;
      card.textContent = widgetNames[key];
      preview.appendChild(card);
      if (isNewCard && previewReady && !document.documentElement.classList.contains('reduced-motion')
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        card.animate([
          { opacity: 0, transform: 'scale(0.88)' },
          { opacity: 1, transform: 'scale(1)' }
        ], { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
    });
    updateScaleControl();
  };
  const updatePositions = () => renderPreview();
  const animateEditorMovement = update => {
    const movingItems = [
      ...list.querySelectorAll('.widget-layout-item'),
      ...profileList.querySelectorAll('.widget-layout-profile-item'),
      ...preview.querySelectorAll('.widget-layout-preview-card')
    ];
    animateWidgetPositions(movingItems, update);
  };
  const moveItem = (key, targetKey, before) => {
    if (key === targetKey) return;
    const items = getOrderedItems();
    const dragged = items.find(item => item.dataset.widget === key);
    const target = items.find(item => item.dataset.widget === targetKey);
    if (!dragged || !target) return;
    animateEditorMovement(() => {
      list.insertBefore(dragged, before ? target : target.nextSibling);
      updatePositions();
    });
  };
  const moveProfileItem = (key, targetKey, before) => {
    if (key === targetKey) return;
    animateEditorMovement(() => {
      const fromIndex = profileOrder.indexOf(key);
      const targetIndex = profileOrder.indexOf(targetKey);
      if (fromIndex < 0 || targetIndex < 0) return;
      const [movedKey] = profileOrder.splice(fromIndex, 1);
      const nextTargetIndex = profileOrder.indexOf(targetKey);
      profileOrder.splice(nextTargetIndex + (before ? 0 : 1), 0, movedKey);
      profileOrder.forEach(profileKey => {
        profileList.appendChild(profileList.querySelector(`[data-profile-widget="${profileKey}"]`));
      });
    });
  };
  let draggedWidget = null;
  const closeEditor = () => {
    if (overlay.classList.contains('is-closing')) return;
    if (document.documentElement.classList.contains('reduced-motion')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay.remove();
      return;
    }
    overlay.classList.add('is-closing');
    overlay.classList.remove('show');
    window.setTimeout(() => {
      if (overlay.classList.contains('is-closing')) overlay.remove();
    }, 240);
  };

  renderPreview();
  previewReady = true;

  const closeButtons = overlay.querySelectorAll('[data-close-widget-layout]');
  closeButtons.forEach(button => button.addEventListener('click', closeEditor));

  overlay.querySelectorAll('[data-apply-widget-layout]').forEach(button => {
    button.addEventListener('click', () => {
      localStorage.setItem('homeWidgetLayoutReplay', JSON.stringify(layout));
      saveHomeWidgetLayout(getDraftLayout());
      applyHomeWidgetLayout(true);
      closeEditor();
    });
  });

  overlay.querySelectorAll('[data-move]').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.widget;
      const items = getOrderedItems();
      const index = items.findIndex(item => item.dataset.widget === key);
      const nextIndex = button.dataset.move === 'up' ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= items.length) return;
      const [item] = items.splice(index, 1);
      items.splice(nextIndex, 0, item);
      animateEditorMovement(() => {
        items.forEach(newItem => list.appendChild(newItem));
        updatePositions();
      });
    });
  });

  overlay.querySelectorAll('[data-widget-toggle]').forEach(input => {
    input.addEventListener('change', () => {
      animateEditorMovement(() => {
        selectedWidget = input.checked
          ? input.dataset.widgetToggle
          : selectedWidget === input.dataset.widgetToggle
            ? getOrderedItems().find(item => item.querySelector('[data-widget-toggle]').checked)?.dataset.widget || null
            : selectedWidget;
        renderPreview();
      });
    });
  });

  list.addEventListener('click', event => {
    if (event.target.closest('input, button')) return;
    const item = event.target.closest('.widget-layout-item');
    if (!item?.querySelector('[data-widget-toggle]').checked) return;
    selectedWidget = item.dataset.widget;
    renderPreview();
  });

  preview.addEventListener('click', event => {
    const card = event.target.closest('.widget-layout-preview-card');
    if (!card) return;
    selectedWidget = card.dataset.widget;
    renderPreview();
  });

  scaleControl.querySelectorAll('[data-scale-choice]').forEach(button => {
    button.addEventListener('click', () => {
      if (!selectedWidget) return;
      animateEditorMovement(() => {
        draftSizes[selectedWidget] = button.dataset.scaleChoice;
        renderPreview();
      });
    });
  });

  overlay.querySelectorAll('[data-widget-direction]').forEach(button => {
    button.addEventListener('click', () => {
      if (!selectedWidget) return;
      animateEditorMovement(() => {
        widgetDirections[selectedWidget] = button.dataset.widgetDirection;
        renderPreview();
      });
    });
  });

  profileList.querySelectorAll('[data-profile-move]').forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.profileWidget;
      const index = profileOrder.indexOf(key);
      const nextIndex = button.dataset.profileMove === 'up' ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= profileOrder.length) return;
      animateEditorMovement(() => {
        [profileOrder[index], profileOrder[nextIndex]] = [profileOrder[nextIndex], profileOrder[index]];
        profileOrder.forEach(profileKey => {
          profileList.appendChild(profileList.querySelector(`[data-profile-widget="${profileKey}"]`));
        });
      });
    });
  });

  let draggedProfileWidget = null;
  profileList.addEventListener('dragstart', event => {
    const item = event.target.closest('.widget-layout-profile-item');
    if (!item) return;
    draggedProfileWidget = item.dataset.profileWidget;
    item.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', draggedProfileWidget);
  });
  profileList.addEventListener('dragover', event => {
    if (draggedProfileWidget) event.preventDefault();
  });
  profileList.addEventListener('drop', event => {
    const target = event.target.closest('.widget-layout-profile-item');
    const key = event.dataTransfer.getData('text/plain') || draggedProfileWidget;
    if (!target || !key) return;
    event.preventDefault();
    const bounds = target.getBoundingClientRect();
    moveProfileItem(key, target.dataset.profileWidget, event.clientY < bounds.top + bounds.height / 2);
  });
  profileList.addEventListener('dragend', () => {
    profileList.querySelectorAll('.dragging').forEach(item => item.classList.remove('dragging'));
    draggedProfileWidget = null;
  });

  [list, preview].forEach(container => {
    const itemSelector = container === list ? '.widget-layout-item' : '.widget-layout-preview-card';
    container.addEventListener('dragstart', event => {
      const item = event.target.closest(itemSelector);
      if (!item) return;
      draggedWidget = item.dataset.widget;
      item.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedWidget);
    });
    container.addEventListener('dragover', event => {
      if (draggedWidget) event.preventDefault();
    });
    container.addEventListener('drop', event => {
      const target = event.target.closest(itemSelector);
      const key = event.dataTransfer.getData('text/plain') || draggedWidget;
      if (!target || !key) return;
      event.preventDefault();
      if (container === preview) {
        const items = getOrderedItems();
        const first = items.findIndex(item => item.dataset.widget === key);
        const second = items.findIndex(item => item.dataset.widget === target.dataset.widget);
        if (first >= 0 && second >= 0 && first !== second) {
          [items[first], items[second]] = [items[second], items[first]];
          animateEditorMovement(() => {
            items.forEach(item => list.appendChild(item));
            updatePositions();
          });
        }
      } else {
        const bounds = target.getBoundingClientRect();
        moveItem(key, target.dataset.widget, event.clientY < bounds.top + bounds.height / 2);
      }
    });
    container.addEventListener('dragend', () => {
      container.querySelectorAll('.dragging').forEach(item => item.classList.remove('dragging'));
      draggedWidget = null;
    });
  });

  overlay.addEventListener('click', event => {
    if (event.target === overlay) closeEditor();
  });

  void overlay.offsetWidth;
  requestAnimationFrame(() => overlay.classList.add('show'));
}

function initializeHomeWidgetEditor() {
  const button = document.getElementById('open-home-widget-editor');
  if (button) {
    button.addEventListener('click', openHomeWidgetEditor);
  }
  applyHomeWidgetLayout();
}

function openBlurSettingsEditor() {
  const trigger = document.getElementById('open-blur-settings-editor');
  if (!trigger || document.getElementById('blur-settings-overlay')) return;

  const portuguese = document.documentElement.lang === 'pt-BR';
  const labels = portuguese
    ? {
      title: 'configurações de desfoque', close: 'fechar', cancel: 'cancelar', apply: 'aplicar',
      preview: 'pré-visualização', main: 'desfoque da interface', mainLevel: 'intensidade do desfoque principal',
      wallpaper: 'desfoque do papel de parede', wallpaperLevel: 'intensidade do desfoque do papel de parede',
      surface: 'superfície principal', card: 'cartão', background: 'papel de parede'
    }
    : {
      title: 'blur settings', close: 'close', cancel: 'cancel', apply: 'apply',
      preview: 'preview', main: 'interface blur', mainLevel: 'main blur level',
      wallpaper: 'wallpaper blur', wallpaperLevel: 'wallpaper blur level',
      surface: 'main surface', card: 'card', background: 'wallpaper'
    };
  const draft = {
    blurEnabled: getSettingBooleanState('blurEnabled', true),
    mainBlurLevel: Number(localStorage.getItem('mainBlurLevel') ?? 10),
    backgroundBlur: getSettingBooleanState('backgroundBlur', true),
    wallpaperBlurLevel: Number(localStorage.getItem('wallpaperBlurLevel') ?? 2.5)
  };
  if (!Number.isFinite(draft.mainBlurLevel)) draft.mainBlurLevel = 10;
  if (!Number.isFinite(draft.wallpaperBlurLevel)) draft.wallpaperBlurLevel = 2.5;

  const overlay = document.createElement('div');
  overlay.id = 'blur-settings-overlay';
  overlay.className = 'widget-layout-overlay blur-settings-overlay';
  overlay.innerHTML = `
    <section class="widget-layout-popup blur-settings-popup" role="dialog" aria-modal="true" aria-labelledby="blur-settings-title">
      <header class="widget-layout-header">
        <h2 id="blur-settings-title">${labels.title}</h2>
        <button type="button" class="device-modal-close" data-close-blur-settings aria-label="${labels.close}">×</button>
      </header>
      <section class="blur-settings-preview-wrap" aria-label="${labels.preview}">
        <h3 class="widget-layout-section-title">${labels.preview}</h3>
        <div class="blur-settings-preview" data-blur-preview>
          <div class="blur-preview-wallpaper" data-preview-wallpaper></div>
          <span class="blur-preview-background-label">${labels.background}</span>
          <div class="blur-preview-surface" data-preview-surface>
            <strong>${labels.surface}</strong>
            <div class="blur-preview-card" data-preview-card>${labels.card}</div>
          </div>
        </div>
      </section>
      <div class="widget-layout-settings-grid blur-settings-grid">
        <section class="widget-layout-widget-settings" aria-label="${labels.main}">
          <h3 class="widget-layout-section-title">${labels.main}</h3>
          <div class="widget-layout-list blur-editor-list">
            <div class="widget-layout-item blur-editor-toggle">
              <span>${labels.main}</span>
              <label class="switch">
                <input type="checkbox" data-blur-key="blurEnabled" ${draft.blurEnabled ? 'checked' : ''}>
                <span class="slider"></span>
              </label>
            </div>
            <label class="widget-layout-item blur-editor-range" data-blur-range="mainBlurLevel">
              <span>${labels.mainLevel}</span>
              <input class="experimental-range" type="range" min="0" max="20" step="0.5" value="${draft.mainBlurLevel}" data-blur-key="mainBlurLevel" aria-label="${labels.mainLevel}">
              <output>${draft.mainBlurLevel}px</output>
            </label>
          </div>
        </section>
        <section class="widget-layout-profile-settings" aria-label="${labels.wallpaper}">
          <h3 class="widget-layout-section-title">${labels.wallpaper}</h3>
          <div class="widget-layout-list blur-editor-list">
            <div class="widget-layout-item blur-editor-toggle">
              <span>${labels.wallpaper}</span>
              <label class="switch">
                <input type="checkbox" data-blur-key="backgroundBlur" ${draft.backgroundBlur ? 'checked' : ''}>
                <span class="slider"></span>
              </label>
            </div>
            <label class="widget-layout-item blur-editor-range" data-blur-range="wallpaperBlurLevel">
              <span>${labels.wallpaperLevel}</span>
              <input class="experimental-range" type="range" min="0" max="20" step="0.5" value="${draft.wallpaperBlurLevel}" data-blur-key="wallpaperBlurLevel" aria-label="${labels.wallpaperLevel}">
              <output>${draft.wallpaperBlurLevel}px</output>
            </label>
          </div>
        </section>
      </div>
      <footer class="widget-layout-footer">
        <button type="button" class="custom-file-button" data-close-blur-settings>${labels.cancel}</button>
        <button type="button" class="custom-file-button" data-apply-blur-settings>${labels.apply}</button>
      </footer>
    </section>
  `;
  document.body.appendChild(overlay);
  trigger.setAttribute('aria-expanded', 'true');

  const previewWallpaper = overlay.querySelector('[data-preview-wallpaper]');
  const previewSurface = overlay.querySelector('[data-preview-surface]');
  const updatePreview = (animate = false) => {
    draft.blurEnabled = overlay.querySelector('[data-blur-key="blurEnabled"]').checked;
    draft.backgroundBlur = overlay.querySelector('[data-blur-key="backgroundBlur"]').checked;
    draft.mainBlurLevel = Number(overlay.querySelector('[data-blur-key="mainBlurLevel"]').value);
    draft.wallpaperBlurLevel = Number(overlay.querySelector('[data-blur-key="wallpaperBlurLevel"]').value);
    setRowDisplay(overlay.querySelector('[data-blur-range="mainBlurLevel"]'), draft.blurEnabled, { hidden: true, instant: !animate });
    setRowDisplay(overlay.querySelector('[data-blur-range="wallpaperBlurLevel"]'), draft.backgroundBlur, { hidden: true, instant: !animate });
    overlay.querySelector('[data-blur-key="mainBlurLevel"] + output').textContent = `${draft.mainBlurLevel}px`;
    overlay.querySelector('[data-blur-key="wallpaperBlurLevel"] + output').textContent = `${draft.wallpaperBlurLevel}px`;
    previewWallpaper.style.filter = draft.backgroundBlur && draft.wallpaperBlurLevel > 0
      ? `blur(${draft.wallpaperBlurLevel}px)`
      : 'none';
    previewSurface.style.backdropFilter = draft.blurEnabled
      ? `blur(${draft.mainBlurLevel}px) saturate(180%)`
      : 'none';
    previewSurface.style.webkitBackdropFilter = previewSurface.style.backdropFilter;
    previewSurface.dataset.blurEnabled = String(draft.blurEnabled);
  };
  const handleKeydown = event => {
    if (event.key === 'Escape') closeEditor();
  };
  const closeEditor = () => {
    document.removeEventListener('keydown', handleKeydown);
    trigger.setAttribute('aria-expanded', 'false');
    if (document.documentElement.classList.contains('reduced-motion')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay.remove();
      trigger.focus();
      return;
    }
    overlay.classList.remove('show');
    window.setTimeout(() => {
      overlay.remove();
      trigger.focus();
    }, 240);
  };

  overlay.querySelectorAll('[data-blur-key]').forEach(input => {
    input.addEventListener(input.type === 'range' ? 'input' : 'change', () => updatePreview(true));
  });
  overlay.querySelectorAll('[data-close-blur-settings]').forEach(button => {
    button.addEventListener('click', closeEditor);
  });
  overlay.querySelector('[data-apply-blur-settings]').addEventListener('click', () => {
    localStorage.setItem('blurEnabled', draft.blurEnabled ? '1' : '0');
    localStorage.setItem('mainBlurLevel', String(draft.mainBlurLevel));
    localStorage.setItem('backgroundBlur', draft.backgroundBlur ? '1' : '0');
    localStorage.setItem('wallpaperBlurLevel', String(draft.wallpaperBlurLevel));
    animateBlurChange(applyAllSettings);
    closeEditor();
  });
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closeEditor();
  });
  document.addEventListener('keydown', handleKeydown);

  updatePreview();
  void overlay.offsetWidth;
  requestAnimationFrame(() => overlay.classList.add('show'));
  overlay.querySelector('[data-blur-key="blurEnabled"]').focus();
}

function initializeDownloadSourcePicker() {
  const overlay = document.getElementById('toolkit-download-dialog');
  if (!overlay) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initializeDownloadSourcePicker, { once: true });
    }
    return;
  }
  if (overlay.dataset.initialized === 'true') return;
  overlay.dataset.initialized = 'true';

  const trigger = document.querySelector('[data-open-download-sources]');
  const closeButton = overlay.querySelector('[data-close-download-sources]');
  const firstSource = overlay.querySelector('.download-source-actions a');
  let closeTimeout;

  const closePicker = () => {
    if (overlay.hidden) return;
    document.removeEventListener('keydown', handleKeydown);
    trigger?.setAttribute('aria-expanded', 'false');
    if (document.documentElement.classList.contains('reduced-motion')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay.classList.remove('show');
      overlay.hidden = true;
      trigger?.focus();
      return;
    }

    overlay.classList.remove('show');
    window.clearTimeout(closeTimeout);
    closeTimeout = window.setTimeout(() => {
      overlay.hidden = true;
      trigger?.focus();
    }, 200);
  };
  const handleKeydown = event => {
    if (event.key === 'Escape') closePicker();
  };

  trigger?.addEventListener('click', () => {
    window.clearTimeout(closeTimeout);
    overlay.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', handleKeydown);
    void overlay.offsetWidth;
    requestAnimationFrame(() => {
      overlay.classList.add('show');
      firstSource?.focus();
    });
  });
  closeButton?.addEventListener('click', closePicker);
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closePicker();
  });
  overlay.querySelectorAll('.download-source-actions a').forEach(link => {
    link.addEventListener('click', closePicker);
  });
}

function initializeBlurSettingsEditor() {
  document.getElementById('open-blur-settings-editor')?.addEventListener('click', openBlurSettingsEditor);
}

function initializeCheckboxes() {
  document.querySelectorAll('.custom-checkbox[data-setting-key]').forEach(checkbox => {
    const key = checkbox.dataset.settingKey;
    const defaultOnForCheckbox = checkbox.dataset.defaultOn === 'false' ? false : true;

    checkbox.checked = getSettingBooleanState(key, defaultOnForCheckbox);

    if (key === 'experimentalFeaturesEnabled') {
      setExperimentalSettingsAccess(localStorage.getItem('experimentalFeaturesUnlocked') === '1');
      checkbox.disabled = false;
      checkbox.closest('.setting-item')?.classList.remove('experimental-locked');
      checkbox.title = '';
      setExperimentalSettingsVisibility(checkbox.checked, false);
    }

    if (key === 'gradientCustomizeColors') {
      document.querySelectorAll('.gradient-color-pickers').forEach(el => {
        setRowDisplay(el, checkbox.checked);
      });
    }

    checkbox.addEventListener('change', event => {
      const isChecked = event.target.checked;
      localStorage.setItem(key, isChecked ? '1' : '0');
      applyAllSettings(key === 'topbarMinimized');
      if (key === 'experimentalFeaturesEnabled') {
        setExperimentalSettingsVisibility(isChecked);
        event.target.disabled = false;
        event.target.closest('.setting-item')?.classList.remove('experimental-locked');
      }
      if (key === 'gradientCustomizeColors') {
        document.querySelectorAll('.gradient-color-pickers').forEach(el => {
          el.style.display = isChecked ? 'flex' : 'none';
        });
      }
    });
  });
}

function hexToHsl(hex) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return { hue: 209, saturation: 46, lightness: 56 };
  const [red, green, blue] = match[1].match(/.{2}/g).map(channel => parseInt(channel, 16) / 255);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  let hue = 0;
  let saturation = 0;

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (maximum === red) hue = ((green - blue) / delta) % 6;
    else if (maximum === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return {
    hue: Math.round(hue),
    saturation: Math.round(saturation * 100),
    lightness: Math.round(lightness * 100)
  };
}

function hslToHex(hue, saturation, lightness) {
  const normalizedHue = ((Number(hue) % 360) + 360) % 360 / 60;
  const normalizedSaturation = Number(saturation) / 100;
  const normalizedLightness = Number(lightness) / 100;
  const chroma = (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const secondary = chroma * (1 - Math.abs(normalizedHue % 2 - 1));
  const channels = normalizedHue < 1 ? [chroma, secondary, 0]
    : normalizedHue < 2 ? [secondary, chroma, 0]
      : normalizedHue < 3 ? [0, chroma, secondary]
        : normalizedHue < 4 ? [0, secondary, chroma]
          : normalizedHue < 5 ? [secondary, 0, chroma]
            : [chroma, 0, secondary];
  const offset = normalizedLightness - chroma / 2;
  return `#${channels.map(channel => Math.round((channel + offset) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function openCustomColorPicker(trigger, key) {
  document.querySelectorAll('.custom-color-picker-overlay').forEach(existing => {
    existing.customColorTrigger?.setAttribute('aria-expanded', 'false');
    existing.remove();
  });

  const portuguese = document.documentElement.lang.toLowerCase().startsWith('pt');
  const labels = portuguese
    ? { title: 'cor de acento personalizada', hue: 'matiz', saturation: 'saturação', lightness: 'luminosidade', hex: 'código hexadecimal', close: 'fechar seletor', done: 'concluído' }
    : { title: 'custom accent color', hue: 'hue', saturation: 'saturation', lightness: 'lightness', hex: 'hex color', close: 'close color picker', done: 'done' };
  const storedColor = localStorage.getItem(key) || '#5d94c2';
  const initialColor = /^#[0-9a-f]{6}$/i.test(storedColor) ? storedColor.toLowerCase() : '#5d94c2';
  const initialHsl = hexToHsl(initialColor);
  const overlay = document.createElement('div');
  overlay.className = 'custom-color-picker-overlay';
  overlay.customColorTrigger = trigger;
  overlay.innerHTML = `
    <section class="custom-color-picker" role="dialog" aria-modal="true" aria-labelledby="customColorPickerTitle">
      <header class="custom-color-picker-header">
        <h2 id="customColorPickerTitle">${labels.title}</h2>
        <button type="button" class="custom-color-picker-close" data-close-color-picker aria-label="${labels.close}">×</button>
      </header>
      <div class="custom-color-picker-preview-row">
        <span class="custom-color-picker-preview" data-color-preview style="background-color: ${initialColor}"></span>
        <label class="custom-color-picker-hex-label">${labels.hex}
          <input class="custom-color-picker-hex" data-color-hex type="text" value="${initialColor}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${labels.hex}">
        </label>
      </div>
      <label class="custom-color-picker-channel">${labels.hue}
        <input type="range" min="0" max="360" value="${initialHsl.hue}" data-color-channel="hue" aria-label="${labels.hue}">
        <output>${initialHsl.hue}</output>
      </label>
      <label class="custom-color-picker-channel">${labels.saturation}
        <input type="range" min="0" max="100" value="${initialHsl.saturation}" data-color-channel="saturation" aria-label="${labels.saturation}">
        <output>${initialHsl.saturation}%</output>
      </label>
      <label class="custom-color-picker-channel">${labels.lightness}
        <input type="range" min="0" max="100" value="${initialHsl.lightness}" data-color-channel="lightness" aria-label="${labels.lightness}">
        <output>${initialHsl.lightness}%</output>
      </label>
      <footer class="custom-color-picker-footer">
        <button type="button" class="custom-file-button" data-close-color-picker>${labels.done}</button>
      </footer>
    </section>
  `;
  document.body.appendChild(overlay);
  trigger.setAttribute('aria-expanded', 'true');

  const hexInput = overlay.querySelector('[data-color-hex]');
  const preview = overlay.querySelector('[data-color-preview]');
  const channelInputs = Array.from(overlay.querySelectorAll('[data-color-channel]'));
  let isClosing = false;

  const applyColor = color => {
    const normalizedColor = color.toLowerCase();
    preview.style.backgroundColor = normalizedColor;
    hexInput.value = normalizedColor;
    trigger.querySelector('.custom-color-swatch').style.backgroundColor = normalizedColor;
    trigger.querySelector('.custom-color-value').textContent = normalizedColor;
    localStorage.setItem(key, normalizedColor);
    if (key === 'customAccentColor') {
      localStorage.setItem('accentColor', 'custom');
      const accentSelect = document.querySelector('[data-setting-key="accentColor"]');
      if (accentSelect) accentSelect.value = 'custom';
    }
    applyAllSettings();
  };

  const setChannels = color => {
    const hsl = hexToHsl(color);
    channelInputs.forEach(input => {
      input.value = hsl[input.dataset.colorChannel];
      input.nextElementSibling.textContent = input.dataset.colorChannel === 'hue'
        ? String(hsl.hue)
        : `${hsl[input.dataset.colorChannel]}%`;
    });
  };

  channelInputs.forEach(input => {
    input.addEventListener('input', () => {
      input.nextElementSibling.textContent = input.dataset.colorChannel === 'hue'
        ? input.value
        : `${input.value}%`;
      const color = hslToHex(
        overlay.querySelector('[data-color-channel="hue"]').value,
        overlay.querySelector('[data-color-channel="saturation"]').value,
        overlay.querySelector('[data-color-channel="lightness"]').value
      );
      hexInput.setAttribute('aria-invalid', 'false');
      applyColor(color);
    });
  });

  hexInput.addEventListener('input', () => {
    const color = hexInput.value.trim();
    const isValid = /^#[0-9a-f]{6}$/i.test(color);
    hexInput.setAttribute('aria-invalid', String(!isValid));
    if (!isValid) return;
    setChannels(color);
    applyColor(color);
  });

  const closePicker = () => {
    if (isClosing) return;
    isClosing = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', handleKeydown);
    if (document.documentElement.classList.contains('reduced-motion')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay.remove();
      trigger.focus();
      return;
    }
    overlay.classList.remove('is-open');
    window.setTimeout(() => {
      overlay.remove();
      trigger.focus();
    }, 240);
  };

  const handleKeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePicker();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(overlay.querySelectorAll('button, input'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  overlay.querySelectorAll('[data-close-color-picker]').forEach(button => {
    button.addEventListener('click', closePicker);
  });
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closePicker();
  });
  document.addEventListener('keydown', handleKeydown);
  void overlay.offsetWidth;
  requestAnimationFrame(() => overlay.classList.add('is-open'));
  hexInput.focus();
  hexInput.select();
}

function initializeColorPickers() {
  document.querySelectorAll('.custom-color[data-setting-key]').forEach(button => {
    const key = button.dataset.settingKey;
    const savedValue = localStorage.getItem(key);
    const color = /^#[0-9a-f]{6}$/i.test(savedValue || '') ? savedValue.toLowerCase() : '#5d94c2';
    button.querySelector('.custom-color-swatch').style.backgroundColor = color;
    button.querySelector('.custom-color-value').textContent = color;
    button.addEventListener('click', () => openCustomColorPicker(button, key));
  });
}

function initializeRangeInputs() {
  document.querySelectorAll('.experimental-range[data-setting-key]').forEach(input => {
    const key = input.dataset.settingKey;
    const value = localStorage.getItem(key) ?? input.value;
    input.value = value;
    const settingItem = input.closest('.setting-item');
    const output = settingItem?.querySelector('output');
    const rangeLabel = settingItem?.querySelector('[data-range-label]');
    const updateValueText = () => {
      const valueText = `${input.value}${input.dataset.unit || ''}`;
      if (output) {
        output.value = valueText;
        output.textContent = valueText;
      }
      if (rangeLabel) rangeLabel.textContent = `${input.dataset.label} (${valueText})`;
    };
    updateValueText();
    input.addEventListener('input', () => {
      localStorage.setItem(key, input.value);
      updateValueText();
      applyAllSettings();
    });
  });
}

function resetSettingsToDefaults() {
  const settingKeys = [
    'darkModeEnabled', 'potatoPreviousTheme', 'socialLabelsEnabled', 'toolDescriptionsEnabled', 'showFigcaptions', 'luckyNumberEnabled', 'topbarMinimized', 'fontBold', 'fontFamily',
    'language', 'topbarPosition', 'wallpaper', 'accentColor', 'timeFormat', 'theme', 'blurEnabled', 'backgroundBlur',
    'reducedAnimation', 'potatoEnabled', 'experimentalFeaturesEnabled', 'experimentalFeaturesUnlocked', 'customAccentColor',
    'customFontData', 'customWallpaper', 'mainOpacity', 'cardOpacity', 'mainBlurLevel', 'wallpaperBlurLevel', 'cardBlurLevel', 'experimentalRoundness',
    'gradientCustomizeColors', 'gradientStopMotion', 'gradientColor1', 'gradientColor2', 'gradientColor3', 'gradientColor4'
  ];
  settingKeys.forEach(key => localStorage.removeItem(key));
  saveHomeWidgetLayout(getDefaultHomeWidgetLayout());
  sessionStorage.removeItem('j7PrimePopupOpens');
  localStorage.setItem('experimentalBoldness', '700');
  localStorage.setItem('language', getPreferredLanguage());
  localStorage.setItem('languagePromptShown', '1');
  window.location.reload();
}

const resetSettingKeyMap = {
  accentColor: ['accentColor', 'customAccentColor'],
  fontFamily: ['fontFamily', 'customFontData'],
  wallpaper: ['wallpaper', 'customWallpaper']
};

function collectResettableSettings() {
  const portuguese = document.documentElement.lang === 'pt-BR';
  const on = portuguese ? 'ligado' : 'on';
  const off = portuguese ? 'desligado' : 'off';
  const groups = [];
  document.querySelectorAll('.settings-section').forEach(section => {
    if (getComputedStyle(section).display === 'none') return;
    const rows = [];
    section.querySelectorAll('.setting-item').forEach(row => {
      if (getComputedStyle(row).display === 'none') return;
      const label = row.querySelector(':scope > span')?.textContent.trim();
      if (!label) return;
      const control = row.querySelector('[data-setting-key]');
      let keys = null;
      let value = '';
      let widgets = false;
      if (control) {
        keys = resetSettingKeyMap[control.dataset.settingKey] || [control.dataset.settingKey];
        if (control.type === 'checkbox') value = control.checked ? on : off;
        else if (control.tagName === 'SELECT') value = control.selectedOptions[0]?.textContent.trim() || '';
        else if (control.type === 'range') value = row.querySelector('output')?.textContent.trim() || control.value;
        else value = row.querySelector('.custom-color-value')?.textContent.trim() || '';
      } else if (row.querySelector('#open-blur-settings-editor')) {
        keys = ['blurEnabled', 'mainBlurLevel', 'backgroundBlur', 'wallpaperBlurLevel', 'cardBlurLevel'];
      } else if (row.querySelector('#open-home-widget-editor')) {
        keys = [];
        widgets = true;
      }
      if (keys) rows.push({ label, value, keys, widgets });
    });
    if (rows.length) groups.push({ title: section.querySelector(':scope > h3')?.textContent.trim() || '', rows });
  });
  return groups;
}

function openResetSettingsEditor() {
  const trigger = document.getElementById('open-reset-settings-editor');
  if (!trigger || document.getElementById('reset-settings-overlay')) return;

  const portuguese = document.documentElement.lang === 'pt-BR';
  const labels = portuguese
    ? {
      title: 'restaurar uma configuração padrão', hint: 'escolha quais configurações voltam ao valor padrão.',
      close: 'fechar', cancel: 'cancelar', selectAll: 'selecionar tudo', clear: 'limpar', apply: 'restaurar'
    }
    : {
      title: 'reset a setting to default', hint: 'choose which settings go back to their default value.',
      close: 'close', cancel: 'cancel', selectAll: 'select all', clear: 'clear', apply: 'reset'
    };
  const escapeHtml = value => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const entries = [];
  const groupsHtml = collectResettableSettings().map(group => `
    <section class="settings-section">
      <h3>${escapeHtml(group.title)}</h3>
      ${group.rows.map(row => {
        const index = entries.push(row) - 1;
        return `<label class="setting-item">
        <span>${escapeHtml(row.label)}</span>
        <div class="reset-settings-control">
          <span class="reset-settings-value">${escapeHtml(row.value)}</span>
          <span class="switch"><input type="checkbox" data-reset-index="${index}" aria-label="${escapeHtml(row.label)}"><span class="slider"></span></span>
        </div>
      </label>`;
      }).join('')}
    </section>`).join('');

  const overlay = document.createElement('div');
  overlay.id = 'reset-settings-overlay';
  overlay.className = 'widget-layout-overlay reset-settings-overlay';
  overlay.innerHTML = `
    <section class="widget-layout-popup reset-settings-popup" role="dialog" aria-modal="true" aria-labelledby="reset-settings-title">
      <header class="widget-layout-header">
        <h2 id="reset-settings-title">${labels.title}</h2>
        <button type="button" class="device-modal-close" data-close-reset-settings aria-label="${labels.close}">×</button>
      </header>
      <p class="reset-settings-hint">${labels.hint}</p>
      <div class="reset-settings-preview">${groupsHtml}</div>
      <footer class="widget-layout-footer">
        <button type="button" class="custom-file-button" data-reset-toggle-all>${labels.selectAll}</button>
        <button type="button" class="custom-file-button" data-close-reset-settings>${labels.cancel}</button>
        <button type="button" class="custom-file-button" data-apply-reset-settings disabled>${labels.apply}</button>
      </footer>
    </section>
  `;
  document.body.appendChild(overlay);
  trigger.setAttribute('aria-expanded', 'true');

  const inputs = Array.from(overlay.querySelectorAll('[data-reset-index]'));
  const applyButton = overlay.querySelector('[data-apply-reset-settings]');
  const toggleAllButton = overlay.querySelector('[data-reset-toggle-all]');
  const updateSelection = () => {
    const count = inputs.filter(input => input.checked).length;
    applyButton.disabled = count === 0;
    applyButton.textContent = count ? `${labels.apply} (${count})` : labels.apply;
    toggleAllButton.textContent = count === inputs.length ? labels.clear : labels.selectAll;
    inputs.forEach(input => input.closest('.setting-item').classList.toggle('is-selected', input.checked));
  };
  const handleKeydown = event => {
    if (event.key === 'Escape') closeEditor();
  };
  const closeEditor = () => {
    document.removeEventListener('keydown', handleKeydown);
    trigger.setAttribute('aria-expanded', 'false');
    if (prefersReducedMotion()) {
      overlay.remove();
      trigger.focus();
      return;
    }
    overlay.classList.remove('show');
    window.setTimeout(() => {
      overlay.remove();
      trigger.focus();
    }, 240);
  };

  inputs.forEach(input => input.addEventListener('change', updateSelection));
  toggleAllButton.addEventListener('click', () => {
    const selectAll = inputs.some(input => !input.checked);
    inputs.forEach(input => { input.checked = selectAll; });
    updateSelection();
  });
  overlay.querySelectorAll('[data-close-reset-settings]').forEach(button => {
    button.addEventListener('click', closeEditor);
  });
  applyButton.addEventListener('click', () => {
    const selected = inputs.filter(input => input.checked).map(input => entries[Number(input.dataset.resetIndex)]);
    if (!selected.length) return;
    if (selected.length === entries.length) {
      resetSettingsToDefaults();
      return;
    }
    selected.forEach(entry => entry.keys.forEach(key => localStorage.removeItem(key)));
    if (selected.some(entry => entry.widgets)) saveHomeWidgetLayout(getDefaultHomeWidgetLayout());
    if (selected.some(entry => entry.keys.includes('language'))) localStorage.setItem('language', getPreferredLanguage());
    window.location.reload();
  });
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closeEditor();
  });
  document.addEventListener('keydown', handleKeydown);

  updateSelection();
  void overlay.offsetWidth;
  requestAnimationFrame(() => overlay.classList.add('show'));
  inputs[0]?.focus();
}

function initializeResetSettingsEditor() {
  document.getElementById('open-reset-settings-editor')?.addEventListener('click', openResetSettingsEditor);
}

function updateModeIndicator() {
  let indicator = document.querySelector('.mode-indicator');
  if (!indicator) {
    indicator = document.createElement('button');
    indicator.className = 'mode-indicator';
    indicator.type = 'button';
    document.body.appendChild(indicator);
  }

  const experimentalEnabled = isEnabled('experimentalFeaturesEnabled', false);
  const portuguese = document.documentElement.lang === 'pt-BR';
  indicator.textContent = portuguese ? 'modo experimental' : 'experimental mode';
  indicator.hidden = !experimentalEnabled;
  indicator.classList.toggle('easter-egg-control', false);
  document.documentElement.classList.toggle('mode-indicator-visible', !indicator.hidden);
}

let clockFormat;
let clockFormatter;

function updateLocalTime() {
  const clock = document.getElementById('current-time');
  if (!clock) return;

  const timeFormat = localStorage.getItem('timeFormat') || 'system';
  if (timeFormat !== clockFormat) {
    const options = { hour: 'numeric', minute: '2-digit' };
    if (timeFormat === '12' || timeFormat === '24') options.hour12 = timeFormat === '12';
    clockFormatter = new Intl.DateTimeFormat(undefined, options);
    clockFormat = timeFormat;
  }
  const now = new Date();
  const portuguese = document.documentElement.lang === 'pt-BR';
  let time = clockFormatter.format(now).toLowerCase();
  if (portuguese && clockFormatter.resolvedOptions().hour12) {
    const hourAndMinute = clockFormatter.formatToParts(now)
      .filter(part => part.type !== 'dayPeriod')
      .map(part => part.value)
      .join('')
      .trim();
    time = `${hourAndMinute} ${now.getHours() < 12 ? 'da manhã' : 'da tarde'}`;
  }
  const label = portuguese
    ? `agora são ${time} para a aurora rn`
    : `it is ${time} for aurora rn`;
  if (clock.textContent !== label) clock.textContent = label;
}

function initializeLocalTime() {
  if (!document.getElementById('current-time')) return;
  window.setInterval(() => {
    if (!document.hidden) updateLocalTime();
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateLocalTime();
  });
}

let themeTransitionTimeout;

function applyThemeWithTransition() {
  const root = document.documentElement;
  window.clearTimeout(themeTransitionTimeout);
  if (prefersReducedMotion()) {
    root.classList.remove('theme-transitioning');
    applyAllSettings();
    return;
  }

  root.classList.add('theme-transitioning');
  void root.offsetWidth;
  applyAllSettings();
  themeTransitionTimeout = window.setTimeout(() => {
    root.classList.remove('theme-transitioning');
  }, 500);
}

function initializeSelects() {
  document.querySelectorAll('.custom-select[data-setting-key]').forEach(select => {
    const key = select.dataset.settingKey;
    const savedValue = localStorage.getItem(key);

    if (savedValue) {
      select.value = savedValue;
    }
    if (key === 'accentColor') syncAutoAccentOption();

    select.addEventListener('change', (event) => {
      localStorage.setItem(key, event.target.value);
      if (key === 'theme') applyThemeWithTransition();
      else applyAllSettings(key === 'topbarMinimized', key === 'wallpaper');
      if (key === 'wallpaper') {
        toggleGradientSettings(event.target.value === 'gradient');
      }
    });
  });

  const wallpaperSelect = document.querySelector('[data-setting-key="wallpaper"]');
  if (wallpaperSelect) {
    toggleGradientSettings(wallpaperSelect.value === 'gradient');
  }
}

function applyAllSettings(animateTopbar = false, animateWallpaper = false) {
  applyLanguage();
  updateLocalTime();
  applyBlur();
  applyBackgroundBlur();
  applySurfaceOpacity();
  applyExperimentalBoldness();
  applyExperimentalRoundness();
  applyHomeWidgetLayout();
  applyBg();
  applyReducedAnimation();
  applyFont();
  applyTheme();
  applyAccentColor();
  applyMaterialSettingsVisibility();
  markCurrentNavLink();
  applySocialLabels();
  applyFigcaptionVisibility();
  applyLuckyNumber();
  applyWallpaper(animateWallpaper);
  applyTopbarPosition();
  applyTopbarMinimized(animateTopbar);
  updateModeIndicator();
}


applyBg();
applyFont();
applyTheme();
applyAccentColor();
applySocialLabels();
applyLuckyNumber();
applyWallpaper();
applyTopbarPosition();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => applyAllSettings(), { once: true });
  document.addEventListener('DOMContentLoaded', initializeCheckboxes);
  document.addEventListener('DOMContentLoaded', initializeHomeWidgetEditor);
  document.addEventListener('DOMContentLoaded', initializeBlurSettingsEditor);
  document.addEventListener('DOMContentLoaded', initializeDownloadSourcePicker);
  document.addEventListener('DOMContentLoaded', initializeResetSettingsEditor);
  document.addEventListener('DOMContentLoaded', initializeColorPickers);
  document.addEventListener('DOMContentLoaded', initializeRangeInputs);
  document.addEventListener('DOMContentLoaded', initializeSelects);
  document.addEventListener('DOMContentLoaded', initializeInputs);
  document.addEventListener('DOMContentLoaded', setupMinimizeButton);
  document.addEventListener('DOMContentLoaded', initializeLocalTime);
} else {
  applyAllSettings();
  initializeCheckboxes();
  initializeHomeWidgetEditor();
  initializeBlurSettingsEditor();
  initializeDownloadSourcePicker();
  initializeResetSettingsEditor();
  initializeColorPickers();
  initializeRangeInputs();
  initializeSelects();
  initializeInputs();
  setupMinimizeButton();
  initializeLocalTime();
}

function triggerPotatoMode(potatoToggle) {
  const isPotatoModeOn = potatoToggle.checked;
  const settingsToDisable = ['blurEnabled', 'socialLabelsEnabled', 'backgroundBlur'];
  const settingToEnable = 'topbarMinimized';

  settingsToDisable.forEach(key => {
    const targetCheckbox = document.querySelector(`[data-setting-key="${key}"]`);
    if (!targetCheckbox && (key === 'blurEnabled' || key === 'backgroundBlur')) {
      localStorage.setItem(key, isPotatoModeOn ? '0' : '1');
      const draftControl = document.querySelector(`#blur-settings-overlay [data-blur-key="${key}"]`);
      if (draftControl) draftControl.checked = !isPotatoModeOn;
      return;
    }
    if (targetCheckbox) {
      targetCheckbox.checked = !isPotatoModeOn;
      targetCheckbox.disabled = isPotatoModeOn;
      targetCheckbox.closest('.setting-item')?.classList.toggle('disabled-visual', isPotatoModeOn);
      targetCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  const enableTarget = document.querySelector(`[data-setting-key="${settingToEnable}"]`);
  if (enableTarget) {
    enableTarget.checked = isPotatoModeOn;
    enableTarget.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const reducedAnimationTarget = document.querySelector('[data-setting-key="reducedAnimation"]');
  if (reducedAnimationTarget) {
    reducedAnimationTarget.checked = isPotatoModeOn;
    localStorage.setItem('reducedAnimation', isPotatoModeOn ? '1' : '0');
    reducedAnimationTarget.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const themeSelect = document.querySelector('[data-setting-key="theme"]');
  if (themeSelect) {
    const currentTheme = localStorage.getItem('theme') || 'auto';
    if (isPotatoModeOn) {
      if (currentTheme !== 'material') localStorage.setItem('potatoPreviousTheme', currentTheme);
      themeSelect.value = 'material';
    } else {
      const previousTheme = localStorage.getItem('potatoPreviousTheme');
      if (previousTheme) themeSelect.value = previousTheme;
      localStorage.removeItem('potatoPreviousTheme');
    }
    themeSelect.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const wallpaperDropdown = document.querySelector('[data-setting-key="wallpaper"]') || document.getElementById('wallpaper');
  if (wallpaperDropdown) {
    if (isPotatoModeOn) {
      wallpaperDropdown.value = 'no-bg';
    } else {
      wallpaperDropdown.value = 'pattern';
    }
    wallpaperDropdown.dispatchEvent(new Event('change', { bubbles: true }));
  }
  applyAllSettings();
}

function initializeInputs() {
  document.querySelectorAll('.custom-text[data-setting-key]').forEach(input => {
    const key = input.dataset.settingKey;
    const saved = localStorage.getItem(key);
    if (saved) input.value = saved;

    input.addEventListener('input', (event) => {
      localStorage.setItem(key, event.target.value);
      applyAllSettings();
    });
  });

  document.querySelectorAll('.custom-file[data-setting-key]').forEach(input => {
    const key = input.dataset.settingKey;
    const filenameLabel = input.parentElement?.querySelector('.custom-file-label');
    const saved = localStorage.getItem(key);
    if (saved) {
      if (saved.startsWith('data:')) {
        if (filenameLabel) filenameLabel.textContent = key === 'customFontData' ? 'custom font loaded' : 'selected image';
      } else {
        if (filenameLabel) filenameLabel.textContent = saved.toLowerCase();
      }
    }

    if (key === 'customFontData') {
      input.addEventListener('change', event => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = loadEvent => {
          const dataUrl = loadEvent.target.result;
          const error = input.parentElement?.querySelector('.custom-font-error');
          try {
            localStorage.setItem(key, dataUrl);
          } catch (storageError) {
            if (error) error.hidden = false;
            console.warn('Failed to store the custom font in localStorage', storageError);
            return;
          }
          if (error) error.hidden = true;
          if (filenameLabel) filenameLabel.textContent = file.name.toLowerCase();
          applyAllSettings();
        };
        reader.readAsDataURL(file);
      });
      return;
    }

    input.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        const dataUrl = e.target.result;
        try {
          localStorage.setItem(key, dataUrl);
        } catch (err) {
          console.warn('Failed to store image in localStorage; using filename fallback', err);
          localStorage.setItem(key, file.name);
        }
        if (filenameLabel) filenameLabel.textContent = file.name.toLowerCase();
        applyAllSettings(false, true);
      };
      reader.readAsDataURL(file);
    });
  });
}
