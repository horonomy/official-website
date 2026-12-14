// Docusaurus renders the company, blog and documentation routes. The cinematic
// routes are standalone documents so their canvas and animation clock own the viewport.
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);
const ts = require('typescript');

const headMarker = '<!-- corporate-head -->';
const contactMarker = '<!-- company-resources -->';

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

// Reuse the corporate TypeScript client modules in the two standalone pages.
// Browsers require explicit extensions. The consent stylesheet is linked in the head.
async function writeAnalytics(siteDir, output) {
  const sources = path.join(siteDir, 'src/analytics');
  const target = path.join(output, 'company-site');
  await fs.mkdir(target, {recursive: true});
  for (const name of ['publicPage', 'trackEvent', 'navbarEvents', 'gtagRouteTracker', 'consentBanner']) {
    const source = await fs.readFile(path.join(sources, name + '.ts'), 'utf8');
    const js = ts.transpileModule(source, {
      compilerOptions: {module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022},
    }).outputText
      .replace(/^import ['"]\.\/consentBanner\.css['"];?$/m, '')
      .replace(/(from ['"]\.\/[\w-]+)(['"])/g, '$1.mjs$2');
    await fs.writeFile(path.join(target, name + '.mjs'), js);
  }
  await fs.copyFile(path.join(sources, 'consentBanner.css'), path.join(target, 'consent.css'));
  await fs.writeFile(path.join(target, 'page.mjs'), [
    "import './consentBanner.mjs';",
    "import './navbarEvents.mjs';",
    "import {onRouteDidUpdate} from './gtagRouteTracker.mjs';",
    'onRouteDidUpdate({location: window.location, previousLocation: null});',
  ].join('\n'));
}

function pageHead(html, canonical, settings) {
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  return [
    '<link rel="canonical" href="' + canonical + '">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:title" content="' + escapeHtml(title) + '">',
    description ? '<meta property="og:description" content="' + description + '">' : '',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta property="og:image" content="' + new URL('/img/og-image.png', canonical).href + '">',
    '<link rel="stylesheet" href="/company-site/consent.css">',
    '<script>' + settings.consentDefaultScript + '</script>',
    '<script async src="https://www.googletagmanager.com/gtag/js?id=' + settings.measurementId + '"></script>',
    '<script>' + settings.gtagConfigScript + '</script>',
    '<script type="module" src="/company-site/page.mjs"></script>',
  ].join('\n');
}

module.exports = function cinematicSite(context, settings) {
  const {siteDir, siteConfig} = context;
  const source = path.join(siteDir, 'cinematic');
  const output = path.join(siteDir, '.cinematic-site');
  let homeDocument;
  return {
    name: 'horonom-cinematic-site',
    getPathsToWatch() {
      return ['cinematic/public/**/*', 'cinematic/notices/*', 'cinematic/registry.mjs', 'src/analytics/*', 'src/data/product-registry.data.mjs']
        .map(pattern => path.join(siteDir, pattern));
    },
    async loadContent() {
      await fs.rm(output, {recursive: true, force: true});
      const publicDir = path.join(source, 'public');
      await fs.cp(publicDir, output, {
        recursive: true,
        filter: file => file !== path.join(publicDir, 'index.html'),
      });
      await fs.cp(path.join(source, 'notices'), path.join(output, 'notices'), {recursive: true});
      await run(process.execPath, [path.join(source, 'registry.mjs')]);
      await writeAnalytics(siteDir, output);
      for (const route of ['', 'atlas/']) {
        const file = path.join(output, route, 'index.html');
        let html = await fs.readFile(path.join(publicDir, route, 'index.html'), 'utf8');
        assert.ok(html.includes(headMarker));
        html = html.replace(headMarker, () => pageHead(html, new URL('/' + route, siteConfig.url).href, settings));
        if (!route) {
          assert.ok(html.includes(contactMarker));
          html = html.replace(contactMarker, '<a href="mailto:' + escapeHtml(settings.contact) + '">Contact</a>');
        }
        if (route) await fs.writeFile(file, html);
        else homeDocument = html;
      }
    },
    configureWebpack() {
      if (process.env.NODE_ENV !== 'development') return {};
      return {devServer: {setupMiddlewares(_middlewares, server) {
        // Docusaurus combines middleware arrays. Register this exact route before
        // their history fallback and leave their middleware array intact.
        server.app.get('/', (_req, res) => res.type('html').send(homeDocument));
        return [];
      }}};
    },
    async postBuild({outDir}) {
      // SSG writes a root page for SPA navigation. Direct visits get the cinema.
      await fs.writeFile(path.join(outDir, 'index.html'), homeDocument);
    },
  };
};
