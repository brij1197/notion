import { index, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const $notes = pgTable(
  "notes",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    imageUrl: text("image_url"),
    userId: text("user_id").notNull(),
    editorState: text("editor_state"),
  },
  (table) => [index("notes_user_id_idx").on(table.userId)]
);

export type NoteType = typeof $notes.$inferInsert;

export const $aiUsage = pgTable(
  "ai_usage",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("ai_usage_user_kind_created_idx").on(
      table.userId,
      table.kind,
      table.createdAt
    ),
  ]
);
