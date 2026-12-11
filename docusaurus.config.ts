import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import {brand} from './src/config/brand';

// Deployment target: the custom domain, so baseUrl stays "/". GitHub project
// pages (umni-su.github.io/docs) are not supported: docs use absolute routes
// (`/docs/...`) which Docusaurus does not prefix with baseUrl.
// For a temporary subdomain, set DOCS_URL and DOCS_BASE_URL in the build env.
const siteUrl = process.env.DOCS_URL || brand.url;
const siteBaseUrl = process.env.DOCS_BASE_URL || '/';

const config: Config = {
  title: brand.title,
  tagline: brand.tagline,
  favicon: brand.favicon,

  future: {
    v4: true,
  },

  url: siteUrl,
  baseUrl: siteBaseUrl,

  organizationName: 'umni-su',
  projectName: 'docs',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  i18n: {
    defaultLocale: 'ru',
    locales: ['ru', 'en'],
    localeConfigs: {
      ru: {
        label: 'Русский',
        htmlLang: 'ru',
      },
      en: {
        label: 'English',
        htmlLang: 'en',
      },
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          editUrl: `${brand.docsRepo}/edit/main/`,
          showLastUpdateTime: true,
          showLastUpdateAuthor: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themes: ['@docusaurus/theme-mermaid'],

  plugins: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['ru', 'en'],
        highlightSearchTermsOnTargetPage: true,
        searchResultLimits: 8,
        searchBarShortcutHint: true,
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: brand.name,
      logo: {
        alt: brand.logo.alt,
        src: brand.logo.light,
        srcDark: brand.logo.dark,
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docs',
          position: 'left',
          label: 'Документация',
        },
        {
          to: '/docs/umni-uni',
          label: 'Прошивка',
          position: 'left',
        },
        {
          to: '/docs/umni-uni-tool',
          label: 'UNI TOOL',
          position: 'left',
        },
        {
          to: '/docs/ecosystem',
          label: 'Экосистема',
          position: 'left',
        },
        {
          to: '/docs/contributing',
          label: 'Разработчикам',
          position: 'left',
        },
        {
          type: 'localeDropdown',
          position: 'right',
        },
        {
          href: brand.github,
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Документация',
          items: [
            {label: 'UMNI Uni', to: '/docs/umni-uni'},
            {label: 'UMNI UNI TOOL', to: '/docs/umni-uni-tool'},
            {label: 'Экосистема', to: '/docs/ecosystem'},
            {label: 'УМНЫЙ К1', to: '/docs/devices/umni-c1'},
          ],
        },
        {
          title: 'Проект',
          items: [
            {label: 'umni.su', href: brand.site},
            {label: 'docs.umni.su', href: brand.url},
            {label: 'GitHub', href: brand.github},
          ],
        },
        {
          title: 'Разработчикам',
          items: [
            {label: 'Как помочь с документацией', to: '/docs/contributing'},
            {label: 'Исходники прошивки', href: 'https://github.com/umni-su/umni-uni'},
            {label: 'Исходники UNI TOOL', href: 'https://github.com/umni-su/umni-uni-tool'},
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} UMNI. Собрано на Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'powershell', 'json', 'cmake', 'ini', 'http'],
    },
    mermaid: {
      options: {
        theme: 'neutral',
      },
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
