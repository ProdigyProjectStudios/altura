import { migrate } from "drizzle-orm/node-postgres/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import path from "node:path";

export async function migrateDatabase() {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is required to run database migrations in production");
    }
    return;
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const db = drizzle({ client: pool });
    await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "migrations") });
  } finally {
    await pool.end();
  }
}

if (process.argv[1]?.endsWith("migrate.ts") || process.argv[1]?.endsWith("migrate.js")) {
  migrateDatabase()
    .then(() => console.log("Database migrations completed."))
    .catch((error) => {
      console.error("Database migrations failed:", error);
      process.exitCode = 1;
    });
}