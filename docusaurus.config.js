const {existsSync, readFileSync} = require('node:fs');
const path = require('node:path');
const {themes} = require('prism-react-renderer');

function readEngineVersion(folder) {
  const {repository, release, commit, branch} = JSON.parse(
    readFileSync(path.join(__dirname, folder, '_engine.json'), 'utf8'),
  );
  if (typeof repository !== 'string' || !/^[^/\s]+\/[^/\s]+$/.test(repository)) {
    throw new Error(`${folder}/_engine.json needs "repository" like "ergogen/ergogen".`);
  }
  const match = typeof release === 'string' && /^v((\d+)\.(\d+)\.(\d+))$/.exec(release);
  if (!match) {
    throw new Error(`${folder}/_engine.json needs "release" like "v4.3.0".`);
  }
  if (typeof commit !== 'string' || !/^[0-9a-f]{7,40}$/i.test(commit)) {
    throw new Error(`${folder}/_engine.json needs a git "commit" hash.`);
  }
  if (branch !== undefined && (typeof branch !== 'string' || branch.trim() === '')) {
    throw new Error(`${folder}/_engine.json "branch" must be a non-empty string when set.`);
  }
  const version = match[1];
  const major = Number(match[2]);
  const minorNum = Number(match[3]);
  const patchNum = Number(match[4]);
  const line = `${major}.${minorNum}`;
  const unreleased = Boolean(branch);
  const tokens = {
    repository,
    release,
    version,
    major: String(major),
    minor: line,
    nextMajor: `${major + 1}.0.0`,
    nextMinor: `${major}.${minorNum + 1}.0`,
    nextPatch: `${major}.${minorNum}.${patchNum + 1}`,
    commit,
    ref: unreleased ? commit : release,
    ...(unreleased && {branch}),
  };
  return {label: version, line, unreleased, tokens};
}

const current = readEngineVersion('docs');
const versionsFile = path.join(__dirname, 'versions.json');
const snapshots = existsSync(versionsFile)
  ? JSON.parse(readFileSync(versionsFile, 'utf8'))
  : [];

if (snapshots.includes(current.line)) {
  throw new Error(
    `docs/_engine.json still names v${current.label}, which is already snapshotted.`,
  );
}
if (current.unreleased && snapshots.length === 0) {
  throw new Error(
    'docs/_engine.json sets "branch" without a released snapshot in versions.json.',
  );
}

const versions = {
  current: {label: current.label, ...(current.unreleased && {noIndex: true})},
};
const engineTokensByFolder = new Map([['docs', current.tokens]]);
for (const name of snapshots) {
  const folder = `versioned_docs/version-${name}`;
  const snapshot = readEngineVersion(folder);
  if (snapshot.unreleased) {
    throw new Error(`${folder}/_engine.json cannot set "branch" on a released snapshot.`);
  }
  if (snapshot.line !== name) {
    throw new Error(
      `${folder}/_engine.json names v${snapshot.label}, outside line ${name}.`,
    );
  }
  versions[name] = {label: snapshot.label};
  engineTokensByFolder.set(folder, snapshot.tokens);
}

function engineTokensForFile(filePath) {
  const rel = path.relative(__dirname, path.resolve(__dirname, filePath)).split(path.sep);
  if (rel[0] === 'docs') {
    return engineTokensByFolder.get('docs');
  }
  if (rel[0] === 'versioned_docs' && rel[1]) {
    return engineTokensByFolder.get(`versioned_docs/${rel[1]}`);
  }
  return undefined;
}

const lastVersion = current.unreleased ? snapshots[0] : 'current';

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
    preprocessor({filePath, fileContent}) {
      const tokens = engineTokensForFile(filePath);
      if (!tokens) {
        return fileContent;
      }
      return fileContent.replace(/\{\{engine\.([^}]*)\}\}/g, (match, key) => {
        if (!Object.prototype.hasOwnProperty.call(tokens, key)) {
          throw new Error(`Unknown engine token "${match}" in ${filePath}.`);
        }
        return tokens[key];
      });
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
          lastVersion,
          versions,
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
          {
            type: 'docsVersionDropdown',
            position: 'right',
            dropdownActiveClassDisabled: true,
            ...(current.unreleased && {
              versions: {
                current: {label: `${current.label} (unreleased)`},
                ...Object.fromEntries(snapshots.map(name => [name, {}])),
              },
            }),
          },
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
