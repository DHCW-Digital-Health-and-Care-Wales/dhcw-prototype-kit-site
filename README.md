# DHCW prototype kit website

Guides for creating and testing prototypes of Digital Health and Care Wales
services with the [DHCW prototype kit](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-prototype-kit).

This repository is only the website. Related repositories:

| Repository | Contains |
| --- | --- |
| [`dhcw-prototype-kit`](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-prototype-kit) | The template people copy to make a prototype |
| [`dhcw-design-system`](https://github.com/DHCW-Digital-Health-and-Care-Wales/dhcw-design-system) | The components, styles and their documentation |

When the kit changes, check whether these guides need to change too.

## Run the site

You need Node.js 22.12 or later, and Ruby 3.3 with Bundler. Without Ruby, you can
still look at the site: run `npm run prepare:site`, then
`node scripts/serve-test-site.js`, and go to <http://localhost:4174/index.html>.

```sh
npm install
bundle install
npm start
```

Go to <http://localhost:4000>. Pages reload when you save a change.

## Where things are

| To change | Edit |
| --- | --- |
| Pages | `src/*.html` and the folders beside them |
| Side navigation | `src/_data/nav.yml` |
| Header, footer and other shared parts | `src/_includes` |
| Page layouts | `src/_layouts` |
| Screenshots | `src/assets/screenshots` |
| The design system address | `design_system_url` in `_config.yml` |

Link to pages with `{{ '/guides.html' | relative_url }}`, and to the design
system with `{{ site.design_system_url }}/index.html`.

## Search

`scripts/build-search-index.js` lists every page for the search box each time the
site is built, so new pages are found without any extra work. If you change a page
while `npm start` is running, run `npm run build:search` to refresh the list.

## Styles

The site has no styles of its own. The CSS, JavaScript and logos come from the
[`dhcw-design-system`](https://www.npmjs.com/package/dhcw-design-system) package,
and are copied to `src/dist` when you build. To move to a newer version:

```sh
npm install dhcw-design-system@latest
npm run test:e2e
```

## Tests

```sh
npm test                          # checks the pages, links and navigation
npx playwright install chromium   # once, before the first browser test
npm run test:e2e                  # tests every page in a browser
```

The browser tests render the pages with `scripts/serve-test-site.js` rather than
Jekyll, so they run without Ruby. The Pages workflow builds the real Jekyll site.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/), as set out in
[`.github/copilot-commit-message-instructions.md`](.github/copilot-commit-message-instructions.md).

## Analytics

The site can use Microsoft Clarity, with a cookie banner. Nothing is sent to Clarity
unless a visitor accepts. To turn it on:

1. Put the Clarity project ID in `clarity_project_id` in `_config.yml`.
2. In **Settings**, then **Secrets and variables**, then **Actions**, then
   **Variables**, add a repository variable called `CLARITY_ENABLED` with the value `true`.
3. Run the **Deploy to GitHub Pages** workflow.

The cookie and privacy policies change to match. Set the variable to `false` and
deploy again to turn it off. If the policy changes in a way that needs new consent,
change the version number in `src/assets/cookie-consent.js` and
`src/_includes/cookie-banner-head.html`.

## Versions

Versions follow [Semantic Versioning](https://semver.org/) and come from the commit
messages, as in the design system. Do not edit the version by hand. When a change
to the website reaches `main` and the tests pass, CI updates `package.json`, adds a
tag and creates a GitHub release.

| Commit | Use it for | Version |
| --- | --- | --- |
| `feat!` or `BREAKING CHANGE:` | Changes that break links to the site, such as moving pages | Major (minor before 1.0.0) |
| `feat` | A new page or feature | Minor |
| `fix` | A correction to a page | Patch |
| Anything else | Wording, tests, dependencies and so on | No new version |

To choose a version, such as 1.0.0 at launch, add a `Release-As: 1.0.0` line to the
commit message.

## Publishing

Every push to `main` publishes the site to GitHub Pages, whether or not it
makes a new version. In **Settings**, then
**Pages**, the source must be **GitHub Actions**.

## Licence

The code is available under the [MIT licence](LICENSE), and the content under the
[Open Government Licence v3.0](LICENSE-CONTENT.md). The logos are not covered by
either licence.
