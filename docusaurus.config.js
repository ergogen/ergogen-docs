const {existsSync} = require('node:fs');
const path = require('node:path');
const {themes} = require('prism-react-renderer');

// With JSDoc @type annotations, IDEs can provide config autocompletion
/** @type {import('@docusaurus/types').Config} */
(module.exports = {
  title: 'Ergogen docs',
  tagline: 'Ergonomic keyboard layout generator',
  url: process.env.SITE_URL ?? 'https://ergogen.github.io',
  baseUrl: process.env.BASE_URL ?? '/',
  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  favicon: 'img/ergogen.png',
  organizationName: 'ergogen',
  projectName: 'ergogen-docs',

  plugins: [require.resolve('./plugins/empty-indexes')],
  presets: [
    [
      '@docusaurus/preset-classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
          routeBasePath: '/',
          breadcrumbs: false,
          // Please change this to your repo.
          editUrl: 'https://github.com/ergogen/ergogen-docs/edit/main/',
        },
        blog: existsSync(path.join(__dirname, 'blog')) ? {} : false,
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'dark'
      },
      navbar: {
        title: 'Ergogen docs',
        logo: {
          alt: 'Ergogen docs logo',
          src: 'img/ergogen.png',
        },
        items: [
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Documentation',
                to: process.env.BASE_URL ?? '/',
              },
            ],
          },
          {
            title: 'Absolem',
            items: [
              {
                label: 'Absolem blogpost',
                to: 'https://zealot.hu/absolem/',
              },
            ],
          },
          {
            title: 'Community',
            items: [
              {
                label: 'Discord',
                to: 'http://discord.ergogen.xyz',
              },
            ],
          }
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Ergogen. Built with Docusaurus.`,
      },
      prism: {
        theme: themes.github,
        darkTheme: themes.dracula,
        defaultLanguage: 'yaml'
      },
    }),
});
