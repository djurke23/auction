import type { DB } from './database'
import { items } from '../src/items'
import type { Offer } from '../src/rewards'

const valid = (i: unknown): i is number => typeof i === 'number' && Number.isInteger(i) && !!items[i]
const path = (i: number) => '$."' + i + '"'

export async function exchange(db: DB, owner: string, input: Record<string, unknown>) {
  const { action, id, offer, want, handle } = input
  const now = Date.now()
  const stale = { error: 'Offer unavailable. Check friendship and both collections.' }
  if (action === 'offer') {
    if (typeof handle !== 'string' || !valid(offer) || !valid(want) || offer === want) return stale
    await db.prepare('DELETE FROM deals WHERE expires<=?').bind(now).run()
    const inserted = await db
      .prepare(
        `INSERT INTO deals(id,sender,recipient,offer,want,expires)
     SELECT ?,me.owner,friend.owner,?,?,? FROM bidders me,bidders friend
     WHERE me.owner=? AND friend.slug=? AND json_extract(me.loot,?)>0
     AND EXISTS(SELECT 1 FROM links WHERE a=min(me.owner,friend.owner) AND b=max(me.owner,friend.owner) AND accepted=1)
     AND (SELECT count(*) FROM deals WHERE sender=me.owner)<12`,
      )
      .bind(crypto.randomUUID(), offer, want, now + 86400000, owner, handle.toLowerCase(), path(offer))
      .run()
    if (!inserted.meta.changes) return stale
  }
  if (action === 'cancelOffer' && typeof id === 'string') {
    await db
      .prepare('DELETE FROM deals WHERE id=? AND (recipient=? OR sender=?)')
      .bind(id, owner, owner)
      .run()
  }
  if (action === 'acceptOffer' && typeof id === 'string') {
    const row = await db
      .prepare('SELECT sender,offer,want FROM deals WHERE id=? AND recipient=? AND expires>?')
      .bind(id, owner, now)
      .first<{ sender: string; offer: number; want: number }>()
    if (!row) return stale
    const [a, b] = [owner, row.sender].sort()
    // A one-use claim gates both transfers inside the same transaction.
    const claim = crypto.randomUUID()
    const give = path(row.offer),
      take = path(row.want)
    const transfer = (who: string, out: string, inc: string) =>
      db
        .prepare(
          `UPDATE bidders SET loot=json_set(
     CASE WHEN json_extract(loot,?)=1 THEN json_remove(loot,?) ELSE json_set(loot,?,json_extract(loot,?)-1) END,
     ?,coalesce(json_extract(loot,?),0)+1) WHERE owner=? AND EXISTS(SELECT 1 FROM deals WHERE id=? AND claim=?)`,
        )
        .bind(out, out, out, out, inc, inc, who, id, claim)
    const [r] = await db.batch([
      db
        .prepare(
          `UPDATE deals SET claim=? WHERE id=? AND claim IS NULL AND expires>? AND
      EXISTS(SELECT 1 FROM links WHERE a=? AND b=? AND accepted=1)
      AND EXISTS(SELECT 1 FROM bidders WHERE owner=sender AND json_extract(loot,?)>0)
      AND EXISTS(SELECT 1 FROM bidders WHERE owner=recipient AND json_extract(loot,?)>0)`,
        )
        .bind(claim, id, now, a, b, give, take),
      transfer(row.sender, give, take),
      transfer(owner, take, give),
      db.prepare('DELETE FROM deals WHERE id=? AND claim=?').bind(id, claim),
    ])
    if (!r.meta.changes) return stale
  }
  const offers = await db
    .prepare(
      `SELECT id,offer,want,expires,recipient=? AS incoming,p.handle FROM deals JOIN bidders p ON p.owner=CASE WHEN recipient=? THEN sender ELSE recipient END WHERE (recipient=? OR sender=?) AND expires>? ORDER BY expires DESC LIMIT 60`,
    )
    .bind(owner, owner, owner, owner, now)
    .all<Offer>()
  return { offers: offers.results }
}
