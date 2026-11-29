import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const GITHUB_USER = 'erencan-02';
const REPO = 'Mnemonica';
// GitHub Pages serves the site under /<repo>/; other hosts (e.g. the Capacitor mobile app) set BASE_URL=/ when building.
const BASE_URL = process.env.BASE_URL ?? `/${REPO}/`;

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
