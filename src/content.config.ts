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
    houses: z.string().optional(),
    access: z.string().optional(),
    visited: z.string(),
    textBy: z.string(),
    photosBy: z.string(),
    bookChapter: z.string(),
    images: z.array(z.object({ src: z.string(), caption: z.string(), kind: z.enum(['photo', 'plan']).default('photo') })),
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { towns };
