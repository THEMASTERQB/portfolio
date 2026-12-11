import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const COMPETENCIES = ["C1.1", "C1.2", "C1.3", "C1.4", "C1.5", "C1.6"] as const;
export const LEVELS = ["notions", "intermediaire", "avance", "expert"] as const;

export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  city: text("city").notNull(),
  email: text("email").notNull(),
  school: text("school").notNull(),
  tagline: text("tagline").notNull(),
  about: text("about").notNull(),
});

export const skills = sqliteTable("skills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  detail: text("detail").notNull(),
  level: text("level", { enum: LEVELS }).notNull(),
  sort: integer("sort").notNull(),
});

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  competency: text("competency", { enum: COMPETENCIES }).notNull(),
  period: text("period").notNull(),
  context: text("context").notNull(),
  description: text("description").notNull(),
  technologies: text("technologies").notNull(),
  sort: integer("sort").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const documents = sqliteTable("documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  blobKey: text("blob_key").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
