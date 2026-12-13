/**
 * Seeds the public half of the database: site copy and public content blocks.
 * Deliberately does NOT insert the sample leads, projects or quotations from the
 * development JSON store — those must never reach a production database.
 *
 *   bun run db:seed
 */
import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const prisma = new PrismaClient();

const storePath = path.resolve(process.cwd(), 'data/stepinside-store.json');
const store = JSON.parse(readFileSync(storePath, 'utf-8')) as {
  cms: {
    announcementVisible: boolean;
    announcementText: { en: string; ar: string };
    heroHeadline: { en: string; ar: string };
    heroSubheadline: { en: string; ar: string };
    contactEmail: string;
    supportEmail: string;
    headquarters: { en: string; ar: string };
    linkedinUrl: string;
  };
  solutions: unknown[];
  industries: unknown[];
  caseStudies: unknown[];
  faqs: unknown[];
  models: Array<{
    id: string;
    name: string;
    slug: string;
    category: string;
    modelType: string;
    format: 'GLB' | 'glTF' | 'USDZ';
    fileSizeKb: number;
    polyCount: number;
    compressionStatus: string;
    version: string;
    status: 'PUBLISHED' | 'REVIEW' | 'DRAFT';
    updatedAt: string;
  }>;
};

const FORMAT = { GLB: 'GLB', glTF: 'GLTF', USDZ: 'USDZ' } as const;

async function main() {
  const { cms } = store;

  await prisma.cmsSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      announcementVisible: cms.announcementVisible,
      announcementTextEn: cms.announcementText.en,
      announcementTextAr: cms.announcementText.ar,
      heroHeadlineEn: cms.heroHeadline.en,
      heroHeadlineAr: cms.heroHeadline.ar,
      heroSubheadlineEn: cms.heroSubheadline.en,
      heroSubheadlineAr: cms.heroSubheadline.ar,
      contactEmail: cms.contactEmail,
      supportEmail: cms.supportEmail,
      headquartersEn: cms.headquarters.en,
      headquartersAr: cms.headquarters.ar,
      linkedinUrl: cms.linkedinUrl,
    },
  });

  const blocks: Array<[string, unknown]> = [
    ['solutions', store.solutions],
    ['industries', store.industries],
    ['caseStudies', store.caseStudies],
    ['faqs', store.faqs],
  ];
  for (const [key, data] of blocks) {
    await prisma.contentBlock.upsert({
      where: { key },
      update: { data: data as object, isPublic: true },
      create: { key, data: data as object, isPublic: true },
    });
  }

  for (const model of store.models) {
    await prisma.model3D.upsert({
      where: { slug: model.slug },
      update: {},
      create: {
        id: model.id,
        name: model.name,
        slug: model.slug,
        category: model.category,
        modelType: model.modelType,
        format: FORMAT[model.format],
        fileSizeKb: model.fileSizeKb,
        polyCount: model.polyCount,
        compressionStatus: model.compressionStatus as 'DRACO_OPTIMIZED',
        version: model.version,
        status: model.status,
      },
    });
  }

  const counts = {
    cms: await prisma.cmsSettings.count(),
    blocks: await prisma.contentBlock.count(),
    models: await prisma.model3D.count(),
    leads: await prisma.lead.count(),
  };
  console.log('[seed] public content ready', counts);
}

main()
  .catch((error) => {
    console.error('[seed] failed', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
