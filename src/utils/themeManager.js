/**
 * UNIWAY Customization & Theme Management Service
 * Supports Light (Warm Cream) and Dark (Deep Ink) themes
 * with custom accent palettes: Muted Lavender, Sage Green, and Deep Ink.
 */

export const ACCENT_PALETTES = {
  lavender: {
    id: 'lavender',
    nameAr: 'خزامى هادئ (Muted Lavender)',
    /* الهوية المعتمدة: زر أساسي #635EA4 (أبيض فوقه 5.73:1 AA) — #7772B5 يبقى للديكور والتدرجات */
    primary: '#635EA4',
    primaryHover: '#524D8F',
    primaryLight: '#F0EFFA',
    primaryBorder: '#C8C5E8',
    darkPrimary: '#8E89D0',
    darkPrimaryHover: '#A29DE0',
    darkPrimaryLight: '#2A2C40',
    darkPrimaryBorder: '#524F7D'
  },
  sage: {
    id: 'sage',
    nameAr: 'أخضر ميرمية (Sage Green)',
    primary: '#447C5B',
    primaryHover: '#37684B',
    primaryLight: '#EDF5F0',
    primaryBorder: '#A6CFB8',
    darkPrimary: '#73B08C',
    darkPrimaryHover: '#88C29F',
    darkPrimaryLight: '#1E3327',
    darkPrimaryBorder: '#3A5C47'
  },
  deepInk: {
    id: 'deepInk',
    nameAr: 'حبر عميق (Deep Ink)',
    primary: '#303247',
    primaryHover: '#232536',
    primaryLight: '#EDEBF5',
    primaryBorder: '#8A88AC',
    darkPrimary: '#9593BC',
    darkPrimaryHover: '#ADAACF',
    darkPrimaryLight: '#26283C',
    darkPrimaryBorder: '#4E5070'
  }
};

export const THEME_PALETTES = ACCENT_PALETTES;

export function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('uniway_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {
    // ignore localStorage errors
  }
  return 'light';
}

export function applyTheme(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
  }
  try {
    localStorage.setItem('uniway_theme', theme);
  } catch (e) {
    // ignore
  }

  // Re-apply current accent so that darkPrimary or lightPrimary matches active theme
  const currentAccent = getInitialAccent();
  applyAccent(currentAccent);
}

export function getInitialAccent() {
  if (typeof window === 'undefined') return 'lavender';
  try {
    const saved = localStorage.getItem('uniway_accent');
    if (saved && ACCENT_PALETTES[saved]) return saved;
  } catch (e) {
    // ignore
  }
  return 'lavender';
}

export function applyAccent(accentId) {
  if (typeof document === 'undefined') return;
  const palette = ACCENT_PALETTES[accentId] || ACCENT_PALETTES.lavender;
  const root = document.documentElement;
  const isDark = root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark';

  const primary = isDark ? palette.darkPrimary : palette.primary;
  const primaryHover = isDark ? palette.darkPrimaryHover : palette.primaryHover;
  const primaryLight = isDark ? palette.darkPrimaryLight : palette.primaryLight;
  const primaryBorder = isDark ? palette.darkPrimaryBorder : palette.primaryBorder;

  root.style.setProperty('--app-primary', primary);
  root.style.setProperty('--app-primary-hover', primaryHover);
  root.style.setProperty('--app-primary-light', primaryLight);
  root.style.setProperty('--app-primary-border', primaryBorder);
  root.style.setProperty('--brand-muted-lavender', primary);

  try {
    localStorage.setItem('uniway_accent', accentId);
  } catch (e) {
    // ignore
  }
}
