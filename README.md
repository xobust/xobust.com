# homepage

Source for [xobust.com](https://xobust.com). Built with [Astro](https://astro.build) into static files.

```sh
pnpm install
pnpm dev       # local site with drafts, at http://localhost:4321
pnpm build     # type-check and build into dist/, without drafts
pnpm test      # open every built page in Chromium (once: pnpm exec playwright install chromium)
```

## Writing a post

Add a markdown file to `src/content/blog/`. The file name becomes the address: `my-post.md` is `/blog/my-post/`.

```yaml
---
title: My post
summary: One or two sentences, shown in lists, RSS and link previews.
date: 2027-01-15
tags: [go, postgres]
draft: true        # remove to publish
---
```

`test-article.md` shows the available formatting. A missing or misspelled field fails the build.

## Where things are

| Path | What |
|---|---|
| `src/data/` | name, links and the project list |
| `src/pages/` | one file per page |
| `src/demo/` | the home page effect: `scene.frag` draws it, `post.frag` adds the CRT finish |
| `src/styles/global.css` | colours, type and layout |
| `public/404.html` | standalone 404 page, not part of the Astro layout |
| `public/_headers` | response headers on Cloudflare |

## Pictures made from the effect

After changing the torus, regenerate the favicon and the picture shown when the site is shared:

```sh
pnpm build && node tests/favicon.mjs && node tests/social-image.mjs
```

## Hosting

Cloudflare Workers static assets, configured in `wrangler.jsonc`. Domains and redirects live in the
separate `infra` repo.
