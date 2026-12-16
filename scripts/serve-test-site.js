'use strict';

// Renders src/ with LiquidJS and serves it for the browser tests, so they run
// without Ruby. It covers only the Liquid this site uses. The published site is
// built with Jekyll: use "npm start" or "npm run build" for that.
//
// Set BASEURL (for example /dhcw-prototype-kit-site) to serve under a folder, and
// CLARITY_PROJECT_ID to see the site with the cookie banner.

const fs = require('fs');
const http = require('http');
const path = require('path');
const yaml = require('js-yaml');
const { Liquid } = require('liquidjs');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const PORT = Number(process.argv[2]) || 4174;
const BASEURL = process.env.BASEURL || '';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const read = (...parts) => fs.readFileSync(path.join(SRC, ...parts), 'utf8');

const site = {
  ...yaml.load(fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8')),
  data: { nav: yaml.load(read('_data/nav.yml')) },
  clarity_enabled: Boolean(process.env.CLARITY_PROJECT_ID),
};
if (process.env.CLARITY_PROJECT_ID) site.clarity_project_id = process.env.CLARITY_PROJECT_ID;

const engine = new Liquid();

engine.registerFilter('relative_url', (url) => BASEURL + url);

// Jekyll's include tag: {% include file.html name="text" other=variable %}
engine.registerTag('include', {
  parse(token) {
    const [, file, params] = token.args.trim().match(/^(\S+)\s*([\s\S]*)$/);
    this.file = file;
    this.params = [...params.matchAll(/([\w-]+)=("[^"]*"|\S+)/g)];
  },
  *render(context) {
    const include = {};
    for (const [, name, value] of this.params) {
      include[name] = value.startsWith('"') ? value.slice(1, -1) : yield context.get(value.split('.'));
    }
    return yield this.liquid.parseAndRender(read('_includes', this.file), { ...context.getAll(), include });
  },
});

function frontMatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  return match ? { data: yaml.load(match[1]) || {}, body: raw.slice(match[0].length) } : { data: {}, body: raw };
}

async function render(url) {
  const { data, body } = frontMatter(read(url));
  const page = { ...data, url };
  let content = await engine.parseAndRender(body, { page, site });
  let layout = data.layout;
  while (layout) {
    const parent = frontMatter(read('_layouts', `${layout}.html`));
    content = await engine.parseAndRender(parent.body, { page, site, content });
    layout = parent.data.layout;
  }
  return content;
}

http
  .createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const url = path.posix.normalize(decodeURIComponent(pathname.slice(BASEURL.length)));
    const file = path.join(SRC, url);
    const allowed = pathname.startsWith(`${BASEURL}/`) && file.startsWith(SRC + path.sep) && !url.startsWith('/_');
    if (!allowed || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404, { 'Content-Type': 'text/plain' });
      response.end(`Not found: ${pathname}`);
      return;
    }
    try {
      const type = path.extname(file);
      const body = type === '.html' ? await render(url) : fs.readFileSync(file);
      response.writeHead(200, { 'Content-Type': TYPES[type] || 'application/octet-stream' });
      response.end(body);
    } catch (error) {
      console.error(`${url}: ${error.message}`);
      response.writeHead(500, { 'Content-Type': 'text/plain' });
      response.end(error.message);
    }
  })
  .listen(PORT, () => console.log(`Serving the test site at http://localhost:${PORT}${BASEURL}/index.html`));
