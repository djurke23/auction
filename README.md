# SILENT AUCTION

[Play the public game](https://silent-auction.longether512.chatgpt.site/) in a desktop or mobile browser. Use **Multiplayer → Create room**, then share the six-character code or the invitation link. Guests pick a nickname and click **Ready up**. The host starts the auction. All bidding money is fictional.

## Pick a table

- **Classic** puts four bidders around a table for up to five lots. Solo uses three AI bidders. A room accepts two to four people and fills remaining seats with AI.
- **Sudden Death** gives everyone unlimited funds. Two losing purchases or one bomb eliminate you. The last survivor wins. If nobody bids, the table rotates a mandatory $100 opening purchase among active seats. There is no final round limit or shop in this mode.
- **Mystery Duo** pairs exactly two friends against two AI bidders. Your team has a shared $1,000 wallet and two different private clues. You cannot bid against your teammate. Each partner may pass independently. Choose **Voice off** to enable your microphone. Both partners must opt in. Voice uses peer-to-peer WebRTC with STUN. Restrictive networks may block calls because there is no TURN relay. Use HTTPS or localhost for microphone access. Going into the background switches the microphone off.

Use **Bidder Club** to customize a portrait, mask and skin, select a solo mode, change venues, and see XP, levels, ranks and stats. Room creators select a shared mode and venue in the creation form. The four venues are Vault, Casino, Bunker and Docks. Guest progress stays on the current device. Completed lots award 10 XP, profitable purchases add 25, finishing gives 25 and an outright victory gives 100 instead of 25. Each 200 XP grants a level. Ranks advance every three levels.

## Online accounts and leaderboard

Open **Sign in** in the hosted game, use ChatGPT sign-in and choose a permanent public bidder name. The initial outfit is copied from this device. Guest XP stays separate because only server-settled games count online. Registered bidders play both solo and multiplayer on the server. Ranked clocks keep running in menus. Only the latest table joined on an account can earn rewards. Profile stats, XP, equipped outfit and favorites sync via D1. Levels and ranks are derived from XP.

**Leaderboard** shows the top 50 and your own global place after the first scored round. Select XP, wins or best profit. Ties share a place. Search names and star up to 49 players to compare with them under **Friends**. Stars are private and one-way. Public scores show the chosen name, outfit and game results. Sign-in identifiers and emails are never included in the board.

To connect the installed iOS app, sign in through a browser and select **Account → Link the iPhone app → Get code**. Enter that private, one-use code under **Link device** in the app within five minutes. It grants access to the game profile for 30 days. Use **Unlink this device** in the app or **Unlink all** from the browser to revoke access. A room code is separate and can be shared with friends.

## Read the table

The first solo play includes a guided table tour. Replay from **How to play → Guided table tour**. Silas uses available English speech voices. The live auctioneer, volume and reduced motion controls are in Settings. Muting the game silences narration. Guest solo menus pause the round. A multiplayer timer keeps running.

Inspect with a single flashlight, X-ray or stethoscope before or during bidding. A player gets one private clue. Use **Bluff** to send quick lines or reactions. The Common, Rare, Epic, Legendary and Mythic tiers add 0%, 10%, 20%, 30% or 40% to positive item values. A raise extends bidding by up to 1.2 seconds. In a room, inspection lasts at most 25 seconds and results last 14 seconds. The table can advance as soon as everyone is ready.

A buyer receives the item's value and pays the bid. A negative value costs extra. A sold bomb ends Classic or Duo immediately. At zero or below you go bankrupt, except for a round-three rescue loan of $500 with $850 due at settlement. After a reveal, **Black market** lets you buy a false tip, spyglass, forced pass or loss insurance for the next lot. If funds are insufficient, the full trick price plus 50% goes on your tab. Insurance halves non-bomb losses. Unpaid debt triggers the Debt Collector ending. Lot five is a golden double-or-nothing crate. Each seat must bid at least half its own wallet. Gross return is either twice the bid or zero.

Replays are generated locally in supported WebGL and MediaRecorder browsers. Watch and save vertical clips from the reveal or Bidder Club. The current session retains the latest and up to three high-impact earlier clips. Clips contain game effects only. Player microphones, voice chat and speech synthesis are excluded. Save clips before reloading.

## Development

Use Node 22.13+ and npm. Install with `npm ci`. Run `npm test` for rules, private views, concurrent moves, cloud persistence and model tests. Run `npm run dev` for development. Use `npm run build` and `npm start` to serve the web build on port 5173 and the same-origin WebSocket endpoint. Set HOST or PORT to change the binding. The standalone `dist/Silent-Auction.html` supports offline solo play.

The local Node server in `server/start.ts` uses `server/socket.ts` and in-memory rooms. The public Worker uses `server/worker.ts`, `server/table.ts` and a D1 binding named DB. The two services run separate rooms with the same `server/room.ts` and `src/game.ts` rules. Use `npm run cloud` for the Worker bundle and apply all migrations in order from `cloud/drizzle` to a new D1 database. Sites handles sign-in for the public Worker. Deploy only behind a platform that strips external identity headers and supplies verified identity to the Worker. Local WebSocket and standalone builds are guest-only. The Worker build replaces dist, so run the web build again before starting the local server. The hosted service uses request sequence numbers and revision-checked writes to handle contention and retries. Seats expire after 45 seconds without contact. Rooms expire after 60 seconds of inactivity. Leaving forfeits your seat and an AI takes over. After a game choose Rematch on all devices to return to the same lobby.

## iOS

Run `npm run ios`, then open `ios/Auction.xcodeproj` in Xcode, select your development team, and run the Auction scheme on your paired iPhone. The native app opens the public game in WKWebView, includes a local fallback for offline solo play, and supports sharing MP4 clips through the iOS share sheet. The included development project does not contain provisioning profiles or signing keys. A development installation may require renewal when its profile expires.

See [ART.md](ART.md) for the original art prompts. The 3D models, new venues and character overlays are procedural.
