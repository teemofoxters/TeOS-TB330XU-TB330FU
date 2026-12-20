// High-resolution vector wallpapers faithfully matching all TeOS 1.0 era references

function svgWin81Wallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffb900"/><stop offset="55%" stop-color="#f7ad00"/><stop offset="100%" stop-color="#eaa000"/></linearGradient>
    <linearGradient id="leftOrange" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#df5200"/><stop offset="100%" stop-color="#ef6c00"/></linearGradient>
    <linearGradient id="leftFacet" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f6c778"/><stop offset="100%" stop-color="#e59724"/></linearGradient>
    <linearGradient id="midOrange" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#f59b00"/><stop offset="65%" stop-color="#e87900"/><stop offset="100%" stop-color="#d45e00"/></linearGradient>
    <linearGradient id="creamFace" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2ebe2"/><stop offset="100%" stop-color="#d9cec1"/></linearGradient>
    <linearGradient id="creamShadow" x1="0" y1="0" x2="1" y2="0.5"><stop offset="0%" stop-color="#9e876d"/><stop offset="100%" stop-color="#c2b29f"/></linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <polygon points="0,295 315,465 0,985" fill="url(#leftOrange)"/>
  <polygon points="315,465 110,1200 0,1200 0,985" fill="url(#leftFacet)"/>
  <polygon points="110,1200 220,765 995,825 940,1200" fill="url(#midOrange)"/>
  <polygon points="995,825 940,1200 1070,1200" fill="url(#creamShadow)"/>
  <polygon points="995,825 1785,1200 1070,1200" fill="url(#creamFace)"/>
  <polyline points="995,825 1785,1200" fill="none" stroke="#c88600" stroke-width="5" stroke-opacity="0.55"/>
</svg>`;
}

function svgWin7AeroWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <radialGradient id="sky" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="#2bb8ff"/><stop offset="45%" stop-color="#0b77d1"/><stop offset="100%" stop-color="#053b82"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="36%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/><stop offset="100%" stop-color="#2bb8ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#sky)"/>
  <rect width="1920" height="1200" fill="url(#glow)"/>
  <path d="M-100,1080 C420,900 1120,960 1560,1240" fill="none" stroke="#ffffff" stroke-opacity="0.48" stroke-width="14"/>
  <path d="M-80,1150 C520,880 1180,820 1980,980" fill="none" stroke="#a6e6ff" stroke-opacity="0.32" stroke-width="6"/>
  <path d="M520,1200 C560,640 760,260 1120,0" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="4"/>
  <!-- Iconic 4-pane Aero glowing window -->
  <g transform="translate(730, 355) rotate(-6)">
    <path d="M20,40 Q115,0 205,40 L185,220 Q95,180 0,220 Z" fill="#f25022" fill-opacity="0.94"/>
    <path d="M225,52 Q320,92 415,52 L395,232 Q300,272 205,232 Z" fill="#7fba00" fill-opacity="0.94"/>
    <path d="M0,245 Q95,205 185,245 L165,425 Q75,385 -20,425 Z" fill="#00a4ef" fill-opacity="0.94"/>
    <path d="M205,257 Q300,297 395,257 L375,437 Q280,477 185,437 Z" fill="#ffb900" fill-opacity="0.94"/>
    <ellipse cx="205" cy="235" rx="180" ry="140" fill="#ffffff" fill-opacity="0.22"/>
  </g>
</svg>`;
}

function svgWin11BloomWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c3d9ee"/><stop offset="55%" stop-color="#b5cfe9"/><stop offset="100%" stop-color="#c9def2"/></linearGradient>
    <linearGradient id="p1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5cc8ff"/><stop offset="100%" stop-color="#0052d4"/></linearGradient>
    <linearGradient id="p2" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2da6ff"/><stop offset="100%" stop-color="#003594"/></linearGradient>
    <linearGradient id="p3" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#0b63e5"/><stop offset="100%" stop-color="#002b73"/></linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <!-- Layered Windows 11 Bloom petals -->
  <ellipse cx="1050" cy="460" rx="460" ry="310" fill="url(#p1)" transform="rotate(-24 1050 460)"/>
  <ellipse cx="830" cy="640" rx="450" ry="280" fill="url(#p2)" transform="rotate(-14 830 640)"/>
  <ellipse cx="1150" cy="760" rx="420" ry="260" fill="url(#p3)" transform="rotate(24 1150 760)"/>
  <ellipse cx="960" cy="590" rx="340" ry="220" fill="url(#p1)" fill-opacity="0.72" transform="rotate(-8 960 590)"/>
</svg>`;
}

function svgWin10HeroWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <radialGradient id="heroBg" cx="68%" cy="46%" r="72%">
      <stop offset="0%" stop-color="#0c5aa6"/><stop offset="48%" stop-color="#06284d"/><stop offset="100%" stop-color="#020c1a"/>
    </radialGradient>
    <linearGradient id="beam" x1="1" y1="0.4" x2="0" y2="0.6">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.58"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#heroBg)"/>
  <!-- Dramatic diagonal light rays -->
  <polygon points="1180,350 0,120 0,480 1180,560" fill="url(#beam)"/>
  <polygon points="1180,620 0,680 0,1040 1180,820" fill="url(#beam)"/>
  <!-- Perspective glowing Hero window on right -->
  <polygon points="1180,340 1440,295 1440,565 1180,565" fill="#1da1f2" fill-opacity="0.78" stroke="#8be0ff" stroke-width="3"/>
  <polygon points="1460,292 1780,235 1780,565 1460,565" fill="#0ea5e9" fill-opacity="0.86" stroke="#bae6fd" stroke-width="3"/>
  <polygon points="1180,585 1440,585 1440,855 1180,810" fill="#0284c7" fill-opacity="0.72" stroke="#7dd3fc" stroke-width="3"/>
  <polygon points="1460,585 1780,585 1780,915 1460,858" fill="#0369a1" fill-opacity="0.82" stroke="#bae6fd" stroke-width="3"/>
</svg>`;
}

function svgWin2000Wallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <rect width="1920" height="1200" fill="#3a6ea5"/>
</svg>`;
}

function svgMacOS9Wallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <pattern id="happyMac" width="220" height="220" patternUnits="userSpaceOnUse">
      <rect width="220" height="220" fill="#686a9e"/>
      <g transform="translate(68, 56) rotate(-10)" fill="none" stroke="#5b5d8f" stroke-width="6">
        <rect x="0" y="0" width="76" height="88" rx="8"/>
        <path d="M38,16 L32,48 L44,48"/>
        <circle cx="24" cy="30" r="3" fill="#5b5d8f"/>
        <circle cx="54" cy="30" r="3" fill="#5b5d8f"/>
        <path d="M22,62 Q38,74 56,62"/>
      </g>
    </pattern>
  </defs>
  <rect width="1920" height="1200" fill="url(#happyMac)"/>
</svg>`;
}

function svgMavericksWaveWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="emerald" x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0%" stop-color="#1ca67c"/><stop offset="45%" stop-color="#0f7c6e"/><stop offset="100%" stop-color="#06304c"/>
    </linearGradient>
    <linearGradient id="ocean" x1="0" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#2c6fa3"/><stop offset="55%" stop-color="#184775"/><stop offset="100%" stop-color="#0c2642"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#emerald)"/>
  <!-- Curled ocean wave crest -->
  <path d="M0,380 C480,520 1120,660 1920,940 L1920,1200 L0,1200 Z" fill="url(#ocean)"/>
  <path d="M0,480 C520,620 1240,780 1920,1040 L1920,1200 L0,1200 Z" fill="#11375c" fill-opacity="0.58"/>
  <path d="M1340,0 C1420,380 1560,640 1920,820 L1920,0 Z" fill="#084852" fill-opacity="0.62"/>
  <path d="M0,380 C480,520 1120,660 1920,940" fill="none" stroke="#a6f2e2" stroke-opacity="0.32" stroke-width="10"/>
</svg>`;
}

function svgYosemiteHalfDomeWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="0.8">
      <stop offset="0%" stop-color="#ffd5a6"/><stop offset="42%" stop-color="#f29b7e"/><stop offset="78%" stop-color="#9e6d8e"/><stop offset="100%" stop-color="#4e466e"/>
    </linearGradient>
    <linearGradient id="granite" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e3ad84"/><stop offset="45%" stop-color="#8b7670"/><stop offset="100%" stop-color="#3c3a45"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#sky)"/>
  <!-- Half Dome granite silhouette -->
  <path d="M520,1200 L640,640 L860,210 C1080,140 1320,140 1540,220 L1920,380 L1920,1200 Z" fill="url(#granite)"/>
  <!-- Dark right granite cliff shadow -->
  <path d="M1260,340 L1920,380 L1920,1200 L1140,1200 Z" fill="#2d313d" fill-opacity="0.62"/>
  <!-- Foreground forest ridge -->
  <path d="M0,1200 L0,960 L210,880 L480,1040 L920,960 L1420,1080 L1920,960 L1920,1200 Z" fill="#1f252b"/>
</svg>`;
}

function svgPixelTabletWallpaper(p) {
  const c1 = p?.bg1 || '#8aa6bd';
  const c2 = p?.bg2 || '#a9bec9';
  const c3 = p?.bg3 || '#cfdbe0';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c1}"/><stop offset="52%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#sky)"/>
  <!-- Misty Pixel Tablet distant mountains -->
  <path d="M0,620 L380,470 L780,530 L1160,410 L1580,520 L1920,460 L1920,860 L0,860 Z" fill="${c1}" fill-opacity="0.45"/>
  <path d="M0,740 C480,680 1280,710 1920,670 L1920,1200 L0,1200 Z" fill="${c2}" fill-opacity="0.68"/>
  <!-- Calm lake & soft reed horizon -->
  <rect x="0" y="900" width="1920" height="300" fill="#d9e3e8" fill-opacity="0.35"/>
</svg>`;
}

function svgIos7BokehWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#87d4f2"/><stop offset="45%" stop-color="#5ea9e8"/><stop offset="78%" stop-color="#5282db"/><stop offset="100%" stop-color="#4e59b8"/>
    </linearGradient>
    <radialGradient id="b" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.48"/><stop offset="70%" stop-color="#d4f1ff" stop-opacity="0.18"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <circle cx="340" cy="280" r="220" fill="url(#b)"/>
  <circle cx="1520" cy="320" r="260" fill="url(#b)"/>
  <circle cx="980" cy="540" r="300" fill="url(#b)"/>
  <circle cx="520" cy="760" r="190" fill="url(#b)"/>
  <circle cx="1360" cy="840" r="240" fill="url(#b)"/>
  <circle cx="820" cy="240" r="140" fill="url(#b)"/>
  <circle cx="1180" cy="940" r="170" fill="url(#b)"/>
</svg>`;
}

function svgIos26LiquidWallpaper() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#edf7fb"/><stop offset="38%" stop-color="#c3ebf0"/><stop offset="72%" stop-color="#2c84d6"/><stop offset="100%" stop-color="#072f85"/>
    </linearGradient>
    <radialGradient id="aqua" cx="35%" cy="55%" r="52%">
      <stop offset="0%" stop-color="#58e1c8" stop-opacity="0.88"/><stop offset="65%" stop-color="#28b8c9" stop-opacity="0.52"/><stop offset="100%" stop-color="#0c52b8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cobalt" cx="76%" cy="58%" r="55%">
      <stop offset="0%" stop-color="#1153d6" stop-opacity="0.92"/><stop offset="65%" stop-color="#0a2d8f" stop-opacity="0.72"/><stop offset="100%" stop-color="#072f85" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/>
  <ellipse cx="640" cy="740" rx="720" ry="460" fill="url(#aqua)" transform="rotate(-14 640 740)"/>
  <ellipse cx="1380" cy="680" rx="680" ry="520" fill="url(#cobalt)" transform="rotate(18 1380 680)"/>
  <path d="M0,480 C440,260 980,740 1920,380 L1920,0 L0,0 Z" fill="#ffffff" fill-opacity="0.46"/>
</svg>`;
}

function svgWaveWallpaper(c1, c2, c3, c4) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient>
    <radialGradient id="glow" cx="72%" cy="32%" r="55%"><stop offset="0%" stop-color="${c4}" stop-opacity="0.55"/><stop offset="100%" stop-color="${c2}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/><rect width="1920" height="1200" fill="url(#glow)"/>
  <path d="M0,760 C420,620 760,960 1240,780 C1560,660 1760,720 1920,640 L1920,1200 L0,1200 Z" fill="${c3}" fill-opacity="0.32"/>
  <path d="M0,880 C480,760 920,1080 1440,860 C1680,760 1820,820 1920,790 L1920,1200 L0,1200 Z" fill="${c4}" fill-opacity="0.22"/>
</svg>`;
}

function svgGridWallpaper(c1, c2, c3, label) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="65%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient>
    <pattern id="grid" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M 96 0 L 0 0 0 96" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/></pattern>
  </defs>
  <rect width="1920" height="1200" fill="url(#bg)"/><rect width="1920" height="1200" fill="url(#grid)"/>
  <text x="960" y="1130" text-anchor="middle" fill="#ffffff" fill-opacity="0.22" font-family="sans-serif" font-size="22" letter-spacing="4">${label}</text>
</svg>`;
}

function svgSolidPattern(c1, c2) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1200" width="1920" height="1200">
  <defs><pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${c1}"/><rect width="2" height="2" fill="${c2}" fill-opacity="0.45"/></pattern></defs>
  <rect width="1920" height="1200" fill="url(#dots)"/>
</svg>`;
}

module.exports = {
  svgWin81Wallpaper,
  svgWin7AeroWallpaper,
  svgWin11BloomWallpaper,
  svgWin10HeroWallpaper,
  svgWin2000Wallpaper,
  svgMacOS9Wallpaper,
  svgMavericksWaveWallpaper,
  svgYosemiteHalfDomeWallpaper,
  svgPixelTabletWallpaper,
  svgIos7BokehWallpaper,
  svgIos26LiquidWallpaper,
  svgWaveWallpaper,
  svgGridWallpaper,
  svgSolidPattern
};
