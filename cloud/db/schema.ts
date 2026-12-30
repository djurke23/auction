import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core'
export const rooms = sqliteTable('rooms', {
  code: text('code').primaryKey(),
  revision: integer('revision').notNull(),
  state: text('state').notNull(),
  expires: integer('expires').notNull(),
})
export const bidders = sqliteTable(
  'bidders',
  {
    owner: text('owner').primaryKey(),
    active: text('active'),
    handle: text('handle').notNull(),
    slug: text('slug').notNull().unique(),
    look: integer('look').notNull(),
    xp: integer('xp').notNull().default(0),
    games: integer('games').notNull().default(0),
    wins: integer('wins').notNull().default(0),
    won: integer('won').notNull().default(0),
    best: integer('best').notNull().default(0),
    gain: integer('gain').notNull().default(0),
  },
  (t) => [index('bidder_xp').on(t.xp), index('bidder_wins').on(t.wins), index('bidder_best').on(t.best)],
)
export const rivals = sqliteTable(
  'rivals',
  {
    owner: text('owner').notNull(),
    slug: text('slug').notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.slug] })],
)
export const devices = sqliteTable(
  'bidder_devices',
  {
    digest: text('digest').primaryKey(),
    owner: text('owner').notNull(),
    expires: integer('expires').notNull(),
    pending: integer('pending').notNull(),
  },
  (t) => [index('device_owner').on(t.owner), index('device_expiry').on(t.expires)],
)
