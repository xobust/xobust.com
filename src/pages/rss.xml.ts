import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../data/site';
import { getPosts } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site!,
    items: posts.map(({ id, data }) => ({
      title: data.title, description: data.summary, pubDate: data.date, link: `/blog/${id}/`,
    })),
  });
}
