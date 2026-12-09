import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// DB 컬럼명은 snake_case, TS 속성명은 camelCase (drizzle `casing: "snake_case"` 설정과 짝).

const id = () => integer().primaryKey().generatedAlwaysAsIdentity();
const timestamptz = () => timestamp({ withTimezone: true });

export const categories = pgTable("categories", {
  id: id(),
  name: text().notNull().unique(),
  // Claude의 분류 기준으로 쓰인다.
  description: text().notNull().default(""),
  // '기타'처럼 삭제할 수 없고 삭제된 카테고리의 기사가 이동하는 시스템 카테고리.
  isSystem: boolean().notNull().default(false),
  createdAt: timestamptz().notNull().defaultNow(),
});

export const sources = pgTable("sources", {
  id: id(),
  name: text().notNull().unique(),
  feedUrl: text().notNull().unique("sources_feed_url_unique"),
  active: boolean().notNull().default(true),
});

export const articles = pgTable(
  "articles",
  {
    id: id(),
    sourceId: integer()
      .notNull()
      .references(() => sources.id, { onDelete: "restrict" }),
    // 원문 URL 기준으로 중복 수집을 막는다.
    url: text().notNull().unique(),
    titleOrig: text().notNull(),
    // 번역·요약·분류는 Claude 단계에서 채운다. 수집 직후에는 비어 있다(null = 미처리).
    titleKo: text(),
    summaryKo: text(),
    // 카테고리 삭제 시 '기타'로 옮기는 것은 앱 로직에서 처리한다.
    categoryId: integer().references(() => categories.id, { onDelete: "restrict" }),
    // RSS 항목에 날짜가 없을 수 있다.
    publishedAt: timestamptz(),
    // 원문 기사의 작성자. RSS 항목에 없을 수 있다.
    author: text(),
    fetchedAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [
    index("articles_published_at_idx").on(t.publishedAt.desc()),
    index("articles_category_id_idx").on(t.categoryId),
  ],
);

// 단일 행 테이블 (id는 항상 1).
export const notionConnection = pgTable(
  "notion_connection",
  {
    id: integer().primaryKey().default(1),
    // 암호화된 값만 저장한다.
    accessToken: text().notNull(),
    // OAuth 연결 후 저장 대상 DB를 지정하기 전에는 비어 있다.
    databaseId: text(),
    updatedAt: timestamptz().notNull().defaultNow(),
  },
  (t) => [check("notion_connection_single_row", sql`${t.id} = 1`)],
);

export const notionSaves = pgTable("notion_saves", {
  id: id(),
  // unique로 같은 기사를 Notion에 중복 저장하지 못하게 한다.
  articleId: integer()
    .notNull()
    .unique("notion_saves_article_id_unique")
    .references(() => articles.id, { onDelete: "cascade" }),
  notionPageId: text().notNull(),
  savedAt: timestamptz().notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Source = typeof sources.$inferSelect;
export type NewSource = typeof sources.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type NotionConnection = typeof notionConnection.$inferSelect;
export type NotionSave = typeof notionSaves.$inferSelect;
