import {sqliteTable,text,integer,index} from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{code:text('code').primaryKey(),state:text('state').notNull(),version:integer('version').notNull(),expires:integer('expires').notNull()},t=>[index('rooms_expiry_idx').on(t.expires)]);
