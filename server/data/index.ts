import type { Repository } from './repository.ts';
import { JsonRepository } from './json-repository.ts';
import { PrismaRepository } from './prisma-repository.ts';

let repository: Repository | null = null;

/**
 * Postgres when DATABASE_URL is configured, the local JSON document otherwise.
 * The JSON store is a development fallback only: it cannot be shared between
 * instances and must never back a production deployment.
 */
export function getRepository(): Repository {
  if (repository) return repository;
  if (process.env.DATABASE_URL) {
    repository = new PrismaRepository();
  } else {
    repository = new JsonRepository();
  }
  return repository;
}

export function setRepository(next: Repository | null): void {
  repository = next;
}

export type { Repository } from './repository.ts';
