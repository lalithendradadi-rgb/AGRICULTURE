// Export your models here. Add one export per file
// export * from "./posts";
//
// Each model/table should ideally be split into different files.
// Each model/table should define a Drizzle table, insert schema, and types:
//
//   import { pgTable, text, serial } from "drizzle-orm/pg-core";
//   import { createInsertSchema } from "drizzle-zod";
//   import { z } from "zod/v4";
//
//   export const postsTable = pgTable("posts", {
//     id: serial("id").primaryKey(),
//     title: text("title").notNull(),
//   });
//
//   export const insertPostSchema = createInsertSchema(postsTable).omit({ id: true });
//   export type InsertPost = z.infer<typeof insertPostSchema>;
//   export type Post = typeof postsTable.$inferSelect;

import { createInsertSchema } from "drizzle-zod";
import { pgTable, real, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const farmsTable = pgTable("farms", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull(),
  name: text("name").notNull(),
  sizeAcres: real("size_acres").notNull(),
  soilType: text("soil_type").notNull(),
  irrigationType: text("irrigation_type").notNull(),
  crop: text("crop").notNull(),
  location: text("location").notNull(),
  healthScore: real("health_score").notNull().default(82),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const advisoriesTable = pgTable("advisories", {
  id: uuid("id").primaryKey().defaultRandom(),
  farmId: uuid("farm_id").notNull().references(() => farmsTable.id, { onDelete: "cascade" }),
  cropName: text("crop_name").notNull(),
  advisoryResponse: jsonb("advisory_response").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFarmSchema = createInsertSchema(farmsTable).omit({
  id: true,
  healthScore: true,
  createdAt: true,
});
export type InsertFarm = z.infer<typeof insertFarmSchema>;
export type Farm = typeof farmsTable.$inferSelect;
export type Advisory = typeof advisoriesTable.$inferSelect;