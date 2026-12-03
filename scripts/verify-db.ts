import { PrismaClient } from "@prisma/client";

async function main() {
  const pooledUrl = process.env.DATABASE_URL;
  if (!pooledUrl) {
    throw new Error("DATABASE_URL is not set in environment.");
  }

  // 1. Test pooled connection (runtime)
  const pooledClient = new PrismaClient();
  try {
    const dbRow = await pooledClient.$queryRawUnsafe<Array<{ db: string }>>(
      "SELECT current_database() AS db"
    );
    const tables = await pooledClient.$queryRawUnsafe<Array<{ tablename: string }>>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    );
    console.log("Pooled connection OK. Database:", dbRow[0]?.db);
    console.log("Existing public tables (" + tables.length + "):", tables.map((t) => t.tablename));
  } finally {
    await pooledClient.$disconnect();
  }

  // 2. Test direct connection (migrations)
  const directUrl = process.env.DIRECT_URL || pooledUrl.replace("-pooler.", ".");
  const directClient = new PrismaClient({
    datasources: { db: { url: directUrl } },
  });
  try {
    await directClient.$queryRawUnsafe("SELECT 1 AS ok");
    console.log("Direct connection OK.");
  } finally {
    await directClient.$disconnect();
  }

  // 3. If schema tables exist, run safe CRUD smoke check (create -> read -> update -> delete)
  const crudClient = new PrismaClient();
  try {
    const tableCheck = await crudClient.$queryRawUnsafe<Array<{ exists: boolean }>>(
      "SELECT to_regclass('public.\"ContactInquiry\"') IS NOT NULL AS exists"
    );
    if (tableCheck[0]?.exists) {
      const created = await crudClient.contactInquiry.create({
        data: {
          name: "DB Verification Probe",
          email: "verify-probe@resolvex.local",
          company: "ResolveX QA",
          message: "Automated Neon CRUD verification check.",
        },
      });
      const fetched = await crudClient.contactInquiry.findUnique({
        where: { id: created.id },
      });
      if (!fetched) throw new Error("CRUD Read failed after Create.");

      const updated = await crudClient.contactInquiry.update({
        where: { id: created.id },
        data: { status: "VERIFIED" },
      });
      if (updated.status !== "VERIFIED") throw new Error("CRUD Update failed.");

      await crudClient.contactInquiry.delete({
        where: { id: created.id },
      });
      const deleted = await crudClient.contactInquiry.findUnique({
        where: { id: created.id },
      });
      if (deleted !== null) throw new Error("CRUD Delete failed.");

      const [userCount, orgCount, complaintCount] = await Promise.all([
        crudClient.user.count(),
        crudClient.organization.count(),
        crudClient.complaint.count(),
      ]);
      console.log("CRUD verification (Create/Read/Update/Delete) PASSED.");
      console.log(
        `Seeded counts -> Users: ${userCount}, Organizations: ${orgCount}, Complaints: ${complaintCount}`
      );
    }
  } finally {
    await crudClient.$disconnect();
  }
}

main().catch((err) => {
  console.error("Verification failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
