# SILENT AUCTION 6.0

[Play the public game](https://silent-auction.longether512.chatgpt.site/) in a desktop or mobile browser. Use **Multiplayer → Create room**, then share the six-character code or the invitation link. Guests pick a nickname and click **Ready up**. The host starts the auction. All bidding money is fictional.

## Season 6 · Betrayal

- **The Mole**, **Deal or Steal**, **Russian Auction**, **Bank Heist**, **Dictator**, **Gift of Death**, **1v1 Duel** and **Absolute Chaos** use a private multiplayer room. **Debt Simulator** and **Body Swap** are also available solo. Select a mode for its rules. A host can transfer the lobby or call an inactivity vote.
- **Party** allows one accepted agreement per player per lot. A handshake permits betrayal. A signed proxy purchase reserves cash until bidding closes and the requester sits out. Deal or Steal replaces negotiations with a ten-second resale window. The buyer sets a price, and a rival must accept before time expires. In The Mole, select **Vote** after the last reveal.
- Eligible private tables deal three one-use cards per player for the whole match. The host controls cards and event chance. Absolute Chaos triggers events every five seconds. Prohibited moves are checked in the room on the server. Ranked play and cups exclude these moves.
- **Friends → Messages · Rivalry · Clans** includes friend chat, up to 100 shared game results, gear transfers, private groups for eight and clans for 24. Gifting transfers ownership. Weekly clan wins count from the later of Monday UTC and the time each member joined. Daily login bonuses cycle over seven days.
- In **Settings**, select a graphics preset and an auctioneer personality. High and Ultra enable real-time shadows. In the results dialog share a 1080 × 1920 PNG or open the last replay. Availability of native sharing and video encoding depends on the device.
- After changing a Season 6 model run `node --import tsx scripts/silhouettes.mjs` to regenerate its clue paths.

## Party update

**Play** always opens the mode selector. Pick one of 30 modes and preview any of the 17 venues. Open Custom to host with house rules. Select **Settings → Language** for English or Serbian Latin. The game uses the device’s available speech voices. Mode names and collectible names stay recognizable across languages.

- **Storage Wars 2.0** gives five seconds to rotate a garage with six finds before the door closes. **Fake or Real** hides $20 counterfeits. **Jackpot** adds 10% of each accepted bid to the final pot. **Chaos Mode** rolls a rule per round.
- **Secret Roles** awards $200 for completing a private objective. In **Hot Potato**, the last player holding the fuse loses $450. In **Trust Issues**, agree on a partner before bidding and secretly share or betray. In **King of the Table**, the buyer picks the next rule at reveal.
- Private room hosts can choose rounds, starting bankroll, time, base bomb chance and automatic rematches. Mode-specific rules take precedence. Share a QR code, vote for a venue and mode, then ready up. Rematches require agreement. Smaller formats retain fixed capacities.
- Open **Party** to send sound effects, declare a value or use one trick while bidding. Offensive tricks are disabled in team formats, Sudden Death, ranked duels and cups. The black market is also disabled in ranked duels and cups.
- **Vault & shop → Inventory → Gear** has 24 accessories including colored bursts and bid trails. A case costs 120 earned coins and always drops a new piece. The 155 collectible finds include 84 variants across 14 model families and 50 additional 3D models. **League** shows accepted friends, two weekly crew goals and a rotating monthly challenge. Crew scoring resets Monday at midnight UTC.
- Signed-in players may use an optional voice relay configured through TURN_URL (comma-separated URLs) and TURN_SECRET (shared secret). The server issues short-lived credentials. Never store secrets in the source tree.

## Pick a table

- **Storage Wars** auctions a whole locker. One private hint concerns the front find. The server adds three distinct non-explosive finds to the winner's inventory and combines their values.
- **Russian Roulette** hides one live bomb among six lots. **Millionaire** starts with $100,000 and scales bids and returns. **Endless Auction** restocks AI rivals until a human goes broke or buys a bomb.
- **Team Battle** shares cash across adjacent pairs. In **Boss Auction**, three seats share $1,500 against the Baron's $2,200. **Impostor** gives a randomly selected human one chance to plant a false clue during each inspection.
- **Classic** defaults to five lots. Solo uses three AI bidders. A room accepts two to eight people and fills seats with AI up to four.
- **Sudden Death** gives everyone unlimited funds. Two losing purchases or one bomb eliminate you. The last survivor wins. If nobody bids, the table rotates a mandatory $100 opening purchase among active seats. There is no final round limit or shop in this mode.
- **Mystery Duo** pairs exactly two friends against two AI bidders. Your team has a shared $1,000 wallet and two different private clues. You cannot bid against your teammate. Each partner may pass independently. Choose **Voice off** to enable your microphone. Both partners must opt in. Voice is available at all multiplayer tables. It uses peer-to-peer WebRTC with STUN. Restrictive networks may block calls without a TURN relay. Use HTTPS or localhost for microphone access. Going into the background switches the microphone off.

Select **Play** to choose a mode and venue, then **Play solo** or **Host room**. The two-person icon marks modes that require friends. Use **Bidder Club** to customize a portrait, mask and skin and see XP, levels, ranks and stats. Room creators select a shared mode and venue in the creation form. The nine venues are Vault, Casino, Bunker, Docks, Yacht, Prison, Kyoto, Orbit and Manor. Guest progress stays on the current device. Completed lots award 10 XP, profitable purchases add 25, finishing gives 25 and an outright victory gives 100 instead of 25. Each 200 XP grants a level. Ranks advance every three levels.

## Online accounts and leaderboard

Open **Sign in** in the hosted game, use ChatGPT sign-in and choose a permanent public bidder name. The initial outfit is copied from this device. Guest XP stays separate because only server-settled games count online. Registered bidders play both solo and multiplayer on the server. Ranked clocks keep running in menus. Only the latest table joined on an account can earn rewards. Profile stats, XP, equipped outfit and favorites sync via D1. Levels and ranks are derived from XP.

**Leaderboard** shows the top 50 and your own global place after the first scored round. Select Elo, XP, wins or best profit. Ties share a place. Search names and star up to 49 players to compare with them under **Friends**. Stars are private and one-way. Public scores show the chosen name, outfit and game results. Sign-in identifiers and emails are never included in the board.

To connect the installed iOS app, sign in through a browser and select **Account → Link the iPhone app → Get code**. Enter that private, one-use code under **Link device** in the app within five minutes. It grants access to the game profile for 30 days. Use **Unlink this device** in the app or **Unlink all** from the browser to revoke access. A room code is separate and can be shared with friends.

## Vault & Shop

Create a profile for 250 virtual coins. Coins have no cash value and are separate from each match's bidding budget. Ranked rounds pay 5 coins, or 15 when your purchase makes a profit. Match completion pays another 15, or 50 for a win. Your 3D collection records every purchase, including duplicates and losses. Buy permanent masks, skins or animated auras and equip one special style at a time on top of your Bidder Club outfit.

- **Inventory** opens the 3D Showroom and individual finds. Confirm a sale for coins or dismantle a duplicate for a shard. The Shop workshop crafts two styles and the limited aura rotates monthly in UTC. Acquired items stay unlocked.
- **Trades** allows a one-for-one offer to an accepted friend for 24 hours. Items are checked and exchanged together at acceptance. Either player can cancel a pending offer.
- **History** lists the last 25 matches with up to 50 recent lots per match, bids, values, net results and Elo changes.
- **Daily** has one free spin and three missions. The spin, mission counters and claims reset at midnight UTC.
- **Battle Pass** has ten free tiers based on the current calendar month's ranked XP. Claim rewards before the next month starts in UTC. Exclusive cosmetics rotate between two sets. Repeat unlocks convert into 300 coins.
- **Trophies** has six lifetime achievements. Earn a championship by winning a cup final.

The server calculates loot and earnings together with the auction result. Conditional updates prevent simultaneous tabs from spending or claiming the same balance twice. Guests can preview the rewards without creating a profile.

## Arena

- **Ranked** matches similar Elo ratings in Classic alongside two AI bidders. The starting rating is 1200. The search widens by 10 points per second from a 150-point gap. Only the two humans affect the rating, with a K factor of 32. Leaving a live duel forfeits it.
- **Friends** supports requests, online presence, removal and joining a friend's room. This is separate from starring profiles for leaderboard comparison. Invite people from a lobby or opt into inviting all friends when creating a room. Invitations last up to two minutes and disappear when play starts.
- **Cups** hosts private 8 or 16 person brackets. Share the tournament code. Once full, all players must enter their assigned four-person table. The highest placed human advances, with earlier seats breaking ties. Return to Cups to enter the final. An eight-person bracket has two finalists and two AI seats. Brackets expire after two hours.
- **Watch** accepts a room code when the host permits spectators. Hosts can copy watch links in the lobby. Classic streamers can allow signed-in spectators to vote to force a pass next round. One vote per account per round, and tied votes cancel the effect. The feed shows public bids, balances and reveals.
- In **Night Shift**, the first four lots feature random changes to rarity, starting price or the clock. In multiplayer **Traitor**, a randomly chosen human sees the exact item each round. Everyone learns the identity of the insider at the reveal.

Browser invite alerts require opt-in, service worker support and Web Push. The production Worker uses an AUCTION_VAPID secret containing a private P-256 JWK. Never commit that key. Only invitation notifications are sent. Native iOS invite alerts appear as an opt-in when the Worker has APNS_KEY (the multiline Apple signing key), APNS_KEY_ID and APNS_TEAM_ID configured as secrets. Use APNS_SANDBOX=1 for a development-signed build and production APNs for distribution. Keep all credentials out of source control. Without these secrets, in-game invitations remain available.

## Read the table

The first solo play includes a guided table tour. Replay from **How to play → Guided table tour**. Silas uses the selected language when a compatible speech voice is installed. The live auctioneer, volume and reduced motion controls are in Settings. Muting the game silences narration. Guest solo menus pause the round. A multiplayer timer keeps running.

Inspect with a single flashlight, X-ray or stethoscope before or during bidding. A player gets one private clue. Use **Bluff** to send quick lines or reactions. The Common, Rare, Epic, Legendary and Mythic tiers add 0%, 10%, 20%, 30% or 40% to positive item values. A raise extends bidding by up to 1.2 seconds. In a room, inspection lasts at most 25 seconds and results last 14 seconds. The table can advance as soon as everyone is ready.

A buyer receives the item's value and pays the bid. A negative value costs extra. A sold bomb ends Classic or Duo immediately. At zero or below you go bankrupt, except for a round-three rescue loan of $500 with $850 due at settlement. After a reveal, **Black market** lets you buy a false tip, spyglass, forced pass or loss insurance for the next lot. If funds are insufficient, the full trick price plus 50% goes on your tab. Insurance halves non-bomb losses. Unpaid debt triggers the Debt Collector ending. Classic, Night Shift, Team Battle, Traitor, Millionaire, Boss Auction, Impostor and Mystery Duo finish with a golden double-or-nothing crate. Each seat must bid at least half its own wallet. Gross return is either twice the bid or zero.

Replays are generated locally in supported WebGL and MediaRecorder browsers. Watch and save vertical clips from the reveal or Bidder Club. The current session keeps up to five clips. Stay in the foreground for about 20 seconds after the final scores to create a silent 15-second vertical recap. It replays the best available openings if fewer than three were recorded. Individual clips include game effects. Player microphones, voice chat and speech synthesis are excluded. Save clips before reloading.

## Development

Use Node 22.13+ and npm. Install with `npm ci`. Run `npm test` for rules, private views, concurrent moves, cloud persistence and model tests. Run `npm run dev` for development. Use `npm run build` and `npm start` to serve the web build on port 5173 and the same-origin WebSocket endpoint. Set HOST or PORT to change the binding. The standalone `dist/Silent-Auction.html` supports offline solo play.

The local Node server in `server/start.ts` uses `server/socket.ts` and in-memory rooms. The public Worker uses `server/worker.ts`, `server/table.ts` and a D1 binding named DB. The two services run separate rooms with the same `server/room.ts` and `src/game.ts` rules. Use `npm run cloud` for the Worker bundle and apply all migrations in order from `cloud/drizzle` to a new D1 database. Sites handles sign-in for the public Worker. Deploy only behind a platform that strips external identity headers and supplies verified identity to the Worker. Local WebSocket and standalone builds are guest-only. The Worker build replaces dist, so run the web build again before starting the local server. The hosted service uses request sequence numbers and revision-checked writes to handle contention and retries. Reloading in the same browser attempts to restore a seat. Multiplayer reserves a disconnected seat for roughly two minutes while play continues. Solo sessions persist for 24 hours and pause during extended absences. Guest solo saves are local, and signed solo saves require the same account and browser seat token. Leaving forfeits your seat and an AI takes over. After a game choose Rematch on all devices to return to the same lobby.

## iOS

Run `npm run ios`, then open `ios/Auction.xcodeproj` in Xcode, select your development team, and run the Auction scheme on your paired iPhone. The native app opens the public game in WKWebView, includes a local fallback for offline solo play, and supports sharing MP4 clips through the iOS share sheet. The included development project does not contain provisioning profiles or signing keys. A development installation may require renewal when its profile expires.

The signed target uses the Push Notifications capability and the bundle identifier `com.djurke23.silentauction`. For a distribution candidate, rebuild the offline HTML and archive the Release scheme for generic iOS. Confirm the production push environment and APNs delivery, review app privacy details, complete device testing and validate the signed archive in Organizer before any TestFlight upload. No distribution credentials are stored here.

See [ART.md](ART.md) for the original art prompts. The 3D models, new venues and character overlays are procedural.
