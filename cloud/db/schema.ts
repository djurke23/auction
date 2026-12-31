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
    elo: integer('elo').notNull().default(1200),
    materials: integer('materials').notNull().default(0),
    coins: integer('coins').notNull().default(250),
    vault: text('vault').notNull().default('{}'),
    loot: text('loot').notNull().default('{}'),
    style: integer('style').notNull().default(0),
    day: integer('day').notNull().default(0),
    lots: integer('lots').notNull().default(0),
    buys: integer('buys').notNull().default(0),
    finishes: integer('finishes').notNull().default(0),
    season: integer('season').notNull().default(0),
    points: integer('points').notNull().default(0),
    seen: integer('seen').notNull().default(0),
    cups: integer('cups').notNull().default(0),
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

export const links = sqliteTable(
  'links',
  {
    a: text('a').notNull(),
    b: text('b').notNull(),
    sender: text('sender').notNull(),
    accepted: integer('accepted').notNull(),
    inviter: text('inviter'),
    code: text('code'),
    sent: integer('sent').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.a, t.b] }), index('link_b').on(t.b)],
)
export const arena = sqliteTable('arena', {
  id: text('id').primaryKey(),
  data: text('data').notNull(),
  rev: integer('rev').notNull(),
  expires: integer('expires').notNull(),
})
export const alerts = sqliteTable(
  'alerts',
  {
    endpoint: text('endpoint').primaryKey(),
    owner: text('owner').notNull(),
  },
  (t) => [index('alert_owner').on(t.owner)],
)

export const deals = sqliteTable(
  'deals',
  {
    id: text('id').primaryKey(),
    sender: text('sender').notNull(),
    recipient: text('recipient').notNull(),
    offer: integer('offer').notNull(),
    want: integer('want').notNull(),
    expires: integer('expires').notNull(),
    claim: text('claim'),
  },
  (t) => [index('outgoing').on(t.sender), index('incoming').on(t.recipient)],
)
export const history = sqliteTable(
  'history',
  {
    owner: text('owner').notNull(),
    match: text('match').notNull(),
    ended: integer('ended').notNull(),
    data: text('data').notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.match] }), index('recent').on(t.owner, t.ended)],
)
