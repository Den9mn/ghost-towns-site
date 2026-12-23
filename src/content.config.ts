import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const towns = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/towns' }),
  schema: z.object({
    title: z.string(),
    key: z.string(),
    lang: z.enum(['es', 'en']),
    lead: z.string(),
    municipality: z.string(),
    province: z.string(),
    region: z.string(),
    lat: z.number(),
    lon: z.number(),
    abandoned: z.string().optional(),
    status: z.string().optional(),
    statusChecked: z.string().optional(),
    houses: z.string().optional(),
    access: z.string().optional(),
    visited: z.string(),
    textBy: z.string(),
    photosBy: z.string(),
    images: z.array(z.object({ src: z.string(), caption: z.string(), kind: z.enum(['photo', 'plan']).default('photo') })),
    related: z.array(z.string()).default([]),
  }),
});

// Thematic articles: the forces behind rural abandonment (reforestation, reservoirs, schools, doctors...).
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    key: z.string(), // shared by the ES and EN versions
    slug: z.string(), // URL segment in this language
    lang: z.enum(['es', 'en']),
    lead: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false), // drafts build only in dev, never in production
    // history = sourced reference article; essay = the author's own memories and opinions;
    // fiction = invented narrative, always shown with a visible fiction label.
    genre: z.enum(['history', 'essay', 'fiction']).default('history'),
    period: z.string(), // e.g. "1940–1985"
    keywords: z.array(z.string()).default([]),
    towns: z.array(z.string()).default([]), // town keys affected; town pages link back automatically
    sources: z.array(z.object({ text: z.string(), url: z.string().optional() })),
  }),
});

export const collections = { towns, articles };
