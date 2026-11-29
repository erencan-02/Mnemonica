import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const GITHUB_USER = 'erencan-02';
const REPO = 'Mnemonica';
// GitHub Pages serves the site under /<repo>/; other hosts (e.g. the Capacitor mobile app) set BASE_URL=/ when building.
const BASE_URL = process.env.BASE_URL ?? `/${REPO}/`;
// The native app (Capacitor) builds with MNEMONICA_APP=1: it ships the files itself and needs no service worker.
const IS_APP = Boolean(process.env.MNEMONICA_APP);

const config: Config = {
  title: 'Mnemonica Trainer',
  tagline: "Learn Juan Tamariz's memorized stack",
  favicon: 'img/favicon.svg',

  future: {
    v4: true,
  },

  // GitHub Pages: https://<user>.github.io/<repo>/
  url: `https://${GITHUB_USER}.github.io`,
  baseUrl: BASE_URL,
  organizationName: GITHUB_USER,
  projectName: REPO,
  trailingSlash: false,

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Installable as an app ("Add to Home Screen" on iPhone, "Install app" on Android): works offline
  // once launched from the home screen, and updates itself with every deploy.
  plugins: IS_APP
    ? []
    : [
        [
          '@docusaurus/plugin-pwa',
          {
            // Lets pages built as <name>.html load offline too (see src/sw.js).
            swCustom: require.resolve('./src/sw.js'),
            pwaHead: [
              {tagName: 'link', rel: 'manifest', href: `${BASE_URL}manifest.json`},
              {tagName: 'meta', name: 'theme-color', content: '#ffffff'},
              {tagName: 'meta', name: 'mobile-web-app-capable', content: 'yes'},
              {tagName: 'meta', name: 'apple-mobile-web-app-capable', content: 'yes'},
              {tagName: 'meta', name: 'apple-mobile-web-app-status-bar-style', content: 'default'},
              {tagName: 'meta', name: 'apple-mobile-web-app-title', content: 'Mnemonica'},
              {tagName: 'link', rel: 'apple-touch-icon', href: `${BASE_URL}img/pwa/apple-touch-icon.png`},
            ],
          },
        ],
      ],

  presets: [
    [
      'classic',
      {
        docs: false,
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Mnemonica',
      logo: {
        alt: 'Mnemonica Trainer',
        src: 'img/favicon.svg',
      },
      items: [
        {to: '/', label: 'Practice', position: 'left', activeBaseRegex: `^${BASE_URL}(play)?$`},
        {to: '/stack', label: 'Stack', position: 'left'},
        {to: '/position-grid', label: 'Grid', position: 'left'},
        {to: '/statistics', label: 'Statistics', position: 'left'},
        {to: '/flip', label: 'Flip', position: 'left'},
        {href: `https://github.com/${GITHUB_USER}/${REPO}`, label: 'GitHub', position: 'right'},
        // Gear button opening the settings dialog, see src/theme/NavbarItem/ComponentTypes.tsx.
        {type: 'custom-settings', position: 'right'},
      ],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
