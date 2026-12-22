/**
 * One-command local DB bootstrap: enables pgvector, pushes the Prisma schema,
 * then creates the HNSW index pgvector needs for fast cosine-similarity search
 * (this can't be expressed in schema.prisma, so it's done here with raw SQL).
 */
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

async function main() {
  const prisma = new PrismaClient();

  console.log("-> Enabling pgvector extension...");
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);
  await prisma.$disconnect();

  console.log("-> Pushing Prisma schema...");
  execSync("npx prisma db push", { stdio: "inherit" });

  console.log("-> Creating HNSW index on Chunk.embedding...");
  const prisma2 = new PrismaClient();
  await prisma2.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS chunk_embedding_hnsw_idx ON "Chunk" USING hnsw (embedding vector_cosine_ops);`
  );
  await prisma2.$disconnect();

  console.log("Done. Database is ready.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
