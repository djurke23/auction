import { Fragment } from 'react'
import { descriptions } from '../rules'
export let language = 'en'
try {
  language = localStorage.getItem('auction.language') === 'sr' ? 'sr' : 'en'
} catch {}
export function setLanguage(lang: string) {
  language = lang
  document.documentElement.lang = lang === 'sr' ? 'sr-Latn' : 'en'
  try {
    localStorage.setItem('auction.language', lang)
  } catch {}
}
if (typeof document !== 'undefined') setLanguage(language)
const text: Record<string, string> = {
  [descriptions['The Mole']]:
    'Krtica dobija 200 dolara kad drugi kupac izgubi. Posle poslednjeg otvaranja glasajte da joj oduzmete bonuse.',
  [descriptions['Deal or Steal']]:
    'Posle pobede imaš 10 sekundi da preprodaš zatvoren sanduk. Novi kupac zadržava sadržaj.',
  [descriptions['Russian Auction']]:
    'Redom birate jedan od šest sanduka. U jednom je bomba. Svi licitirate za izabrani sanduk.',
  [descriptions['Bank Heist']]:
    'Svaka isplativa kupovina dodaje 300 dolara u sef. Podelite plen ili pobegni sa svime. Dva lopova gube plen.',
  [descriptions.Dictator]:
    'Voditelj vidi predmet, ne licitira i dobija četvrtinu prodajne cene. Menjate se svake runde.',
  [descriptions['Debt Simulator']]:
    'Svi dugujete 2.000 dolara. Prvi otplati dug ili završi sa najboljim saldom.',
  [descriptions['Gift of Death']]:
    'Izaberi protivnika. Ako pobediš, plaćaš ponudu i poklanjaš mu sadržaj, čak i bombu.',
  [descriptions['Body Swap']]: 'Svake dve runde svi menjate novčanike. Isplaniraj potrošnju unapred.',
  [descriptions['1v1 Duel']]: 'Dva prijatelja, tri sanduka i bez botova. Pobedi sa više novca.',
  [descriptions['Absolute Chaos']]:
    'Na svakih pet sekundi licitacije stiže novi događaj. Koristi karte i prati vreme.',
  [descriptions.Classic]:
    'Pet rundi sa 1.000 dolara. Pobeđuje najbogatiji. Zlatni sanduk u finalu donosi duplo ili ništa.',
  [descriptions['Storage Wars 2.0']]:
    'Prevuci prstom da razgledaš garažu. Imaš pet sekundi. Jednom ponudom kupuješ svih šest predmeta.',
  [descriptions['Chaos Mode']]: 'Svaka runda ima novo pravilo. U privatnoj sobi imaš i jedan trik po rundi.',
  [descriptions['Secret Roles']]: 'Ispuni tajni zadatak za dodatnih 200 dolara u svakoj rundi.',
  [descriptions['Hot Potato']]: 'Prosledi fitilj pre kraja licitacije. Ko ga na kraju drži, gubi 450 dolara.',
  [descriptions['Trust Issues']]:
    'Udruži se tokom pregleda. Podelite 400 dolara ili izdajte partnera. Ako oboje kradete, oboje gubite.',
  [descriptions['Fake or Real']]:
    'Kopije vrede samo 20 dolara. Obrati pažnju na miris plastike i šupalj zvuk.',
  [descriptions.Jackpot]:
    'Deset posto svake prihvaćene ponude ide u fond. Ko kupi poslednji sanduk, osvaja ceo fond.',
  [descriptions['King of the Table']]: 'Pobednik licitacije bira pravilo naredne runde.',
  [descriptions['Storage Wars']]:
    'Jedna ponuda za celo skladište. Trag se odnosi na prvi predmet. Dobijaš sva tri i njihovu ukupnu vrednost.',
  [descriptions['Russian Roulette']]: 'Šest sanduka, jedna bomba. Odustani na vreme.',
  [descriptions.Millionaire]: 'Počinješ sa 100.000 dolara. Vrednosti i ponude su sto puta veće.',
  [descriptions['Team Battle']]: 'Dva tima po dvoje. Susedi dele novac i ne mogu da nadmaše ponudu saigrača.',
  [descriptions['Endless Auction']]:
    'Preživi što više rundi. Botovi dopunjuju budžet. Bankrot ili bomba kod igrača završava igru.',
  [descriptions['Boss Auction']]: 'Troje deli 1.500 dolara protiv Barona koji ima 2.200 dolara.',
  [descriptions.Impostor]: 'Svake runde jedan tajni prevarant može da podmetne lažan trag.',
  [descriptions['Sudden Death']]:
    'Neograničen novac. Dva gubitka ili bomba te izbacuju. Ako svi odustanu, neko mora da kupi.',
  [descriptions['Mystery Duo']]:
    'Delite 1.000 dolara protiv dva bota. Razgovarajte o različitim tragovima preko mikrofona.',
  [descriptions['Night Shift']]:
    'Iznenađenje u svakoj rundi. Vreme, početna cena ili retkost sanduka mogu da se promene.',
  [descriptions.Traitor]: 'Jedan igrač vidi skriveni predmet. Odluči kome veruješ.',
}
const labels = `
Play|Igraj
Multiplayer|Sa ekipom
How to play|Kako se igra
3D Collection|3D kolekcija
Vault & shop|Trezor i radnja
Reward vault|Trezor nagrada
Bidder Club|Klub igrača
Settings|Podešavanja
About|O igri
Avatar · Skins · XP|Avatar · Izgled · XP
Leaderboard|Rang-lista
Account|Nalog
Sound volume|Jačina zvuka
Mute audio|Isključi zvuk
Live auctioneer|Glas voditelja
Reduce motion|Smanji animacije
Language|Jezik
Done|Gotovo
Main menu|Glavni meni
Back to game|Nazad u igru
Choose a mode|Izaberi mod
Game mode|Mod igre
Originals|Originalni
Party • 5.0|Ekipa • 5.0
Choose a mode to see its rules.|Izaberi mod da vidiš pravila.
marks modes that require friends.|označava modove za ekipu.
Play solo|Igraj sam
Host room|Napravi sobu
Venue|Lokacija
Mode|Mod
Multiplayer only ·|Samo za ekipu ·
Create room|Napravi sobu
Join room|Uđi u sobu
Room code|Kod sobe
Room lobby|Čekaonica
Bidder name|Ime igrača
Your name|Tvoje ime
6 characters|6 znakova
Private|Privatno
Spectators|Publika
House rules ·|Pravila sobe ·
Starting cash|Početni novac
Rounds|Runde
Round|Runda
Bid clock|Trajanje
Bomb chance|Šansa za bombu
Auto rematch when everyone agrees|Odmah revanš kad se svi slože
Special mode rules override house rules. Custom games are unranked.|Posebna pravila moda imaju prednost. Prilagođene partije nisu rangirane.
Copy code|Kopiraj kod
Invite link|Link za poziv
Scan to join|Skeniraj za ulaz
Invite friends|Pozovi prijatelje
Vote on mode & venue ·|Glasanje za mod i lokaciju ·
Vote for this pair|Glasaj za ovaj izbor
votes|glasova
Most votes win at launch. Ties favour the original setup.|Pobeđuje većina. Ako je nerešeno, prednost ima početni izbor.
s clock ·|s za ponude ·
% base bomb chance|% šanse za bombu
Auto rematch|Brzi revanš
Return to lobby|Nazad u sobu
Bidders|Igrači
Open seat|Slobodno
You|Ti
Host|Domaćin
Ready|Spreman
Start auction|Pokreni aukciju
Ready up|Spreman sam
Cancel ready|Sačekaj
Leave room|Napusti sobu
All bidders ready.|Svi su spremni.
Invite a friend to start the auction.|Pozovi prijatelja za početak aukcije.
Waiting for everyone to ready up.|Čekamo da svi budu spremni.
Ready! Waiting for the host.|Čekamo domaćina.
Ready up when you’re set to bid.|Potvrdi kada si spreman.
Reconnecting…|Povezivanje…
Reconnecting to your seat…|Povratak za sto…
Connecting…|Povezivanje…
Waiting…|Čekamo…
Live room · The clock keeps running.|Igra je uživo. Vreme teče.
Table Talk|Za stolom
No bluffs yet. Send the first one.|Još niko ne blefira. Počni prvi.
Voice off|Mikrofon
Live|Uživo
Retry mic|Probaj ponovo
Mic blocked|Mikrofon blokiran
Bluff|Blef
React|Reaguj
Your clue|Tvoj trag
clue|trag
Audio|Zvučni
Shadow|Senka
Scent|Miris
Inspection tools|Alati za proveru
1 use|1 izbor
Used|Iskorišćeno
Flashlight|Lampa
X-Ray Strip|Rendgen
Stethoscope|Stetoskop
Heavy|Teško
Vibrating|Vibrira
Light|Lagano
Slow, rhythmic ticking|Sporo ritmično kucanje
A sharp metallic clink|Zveket metala
A soft rustling sound|Tiho šuštanje
A heavy, hollow thud|Dubok šupalj udarac
A faint electric hum|Slabo zujanje
Dead silence|Potpuna tišina
Scratching from inside|Grebanje iznutra
A delicate ringing|Nežno zvonjenje
Liquid sloshing around|Bućkanje tečnosti
Starting bid|Početna cena
Ready to bid|Spreman sam
Start bidding|Pokreni licitaciju
Bid|Ponudi
All in|Sve
Pass|Odustani
Passed|Odustao
Opening bid|Prva ponuda
Team leads|Tim vodi
Team bid|Timska ponuda
You lead|Vodiš
Sitting out|Pauziraš
Half wallet|Pola novca
Top bid|Najviše
Current bid|Ponuda
Inspect|Provera
Going once|Prvi put
Going twice|Drugi put
Opening lot|Otvaranje
Actual value|Vrednost
You paid|Plaćaš
No bids|Bez ponuda
Bust|Gubitak
Profit|Dobit
Secret clues|Tajni tragovi
Next round|Sledeća runda
Final scores|Rezultati
You win!|Pobeda!
Team wins!|Tim je pobedio!
It’s a tie!|Nerešeno!
Final net worth|Konačni saldo
Your team|Tvoj tim
Play again|Igraj opet
Rematch|Revanš
Waiting for others…|Čekamo ostale…
Leave auction?|Napusti aukciju?
Leave|Izađi
Resume|Nastavi
End game and leave|Završi i izađi
First auction ·|Prva aukcija ·
Skip tour|Preskoči
Guided table tour|Vodič kroz igru
Welcome to the table|Dobro došli za sto
Your private clue|Tvoj tajni trag
Choose one tool|Izaberi jedan alat
Spot the bluff|Prepoznaj blef
Make a bid|Daj ponudu
Beat the clock|Pazi na vreme
You’re up|Ti si na redu
I’m Silas, your auctioneer. You each start with $1,000. Buy low and finish five rounds with the most cash.|Ja sam Silas, voditelj aukcije. Svako ima 1.000 dolara. Kupi jeftino i završi pet rundi sa najviše novca.
You get one hint about the crate. Listen for a sound, read a scent or study a shadow. A ticking watch can sound just like a bomb.|Imaš jedan trag. Poslušaj zvuk, proveri miris ili prouči senku. Sat može da kuca baš kao bomba.
Flashlight gives a one-second peek. X-ray shows a lasting slice. The stethoscope checks sound and weight. Pick one per round.|Lampa otkriva deo predmeta na sekund. Rendgenski snimak ostaje. Stetoskop proverava zvuk i težinu. Izaberi jedan alat po rundi.
The others have their own clues. Listen to what they say, then watch what they bid. They can lie.|Drugi imaju svoje tragove. Slušaj šta govore i prati koliko nude. Možda lažu.
Open for $100 or raise the price. All in risks your full balance. Pass sits out this crate. This is a preview, so your money is safe.|Počni sa 100 dolara ili podigni cenu. Možeš uložiti sve ili odustati. Ovo je proba pa ne rizikuješ novac.
Each raise adds up to 1.2 seconds. At zero the highest bidder pays. Win a $600 item for $200 and you gain $400.|Ponuda dodaje do 1,2 sekunde. Kad vreme istekne, plaća najbolji ponuđač. Ako platiš 200 za predmet vredan 600, dobijaš 400 dolara.
Use one inspection tool before bidding closes. When you’re ready, start the auction.|Iskoristi alat pre kraja licitacije. Pokreni aukciju kad budeš spreman.
Next|Dalje
Start|Počni
Continue|Nastavi
Close|Zatvori
Back|Nazad
Replay|Snimak
Save clip|Sačuvaj klip
Share clip|Podeli klip
`
const more = `
Accounts are available in the online game.|Nalozi su dostupni u onlajn igri.
Solo and multiplayer earn global XP. Only your latest table counts. Ranked clocks keep running in menus.|I solo i zajedničke partije donose XP. Računa se poslednji sto. Vreme u rangiranim partijama teče i u meniju.
Open Account in the app and enter your private code within 5 minutes. It grants 30 days of access to this game profile. Never share it.|Otvori Nalog u aplikaciji i unesi privatni kod za 5 minuta. Važi za 30 dana pristupa profilu. Nemoj deliti ovaj kod.
Unlink all|Odveži sve
Connecting to the auction house…|Povezivanje sa aukcijskom kućom…
Claim your name|Izaberi svoje ime
Public bidder name|Javno ime igrača
Choose a permanent name with 3–12 letters, numbers or underscores. Your name, outfit and results appear on the public leaderboard.|Izaberi stalno ime sa 3–12 slova, cifara ili donjih crta. Ime, izgled i rezultati se prikazuju na javnoj rang-listi.
You keep your outfit. Ranked XP starts at zero. Guest progress stays on this device.|Zadržavaš izgled. Rangirani XP počinje od nule. Gostujući napredak ostaje na uređaju.
Take your seat|Zauzmi mesto
One profile across devices|Jedan profil za sve uređaje
Save your rank, XP, outfit and stats online. Star friends to compare your results.|Sačuvaj rang, XP, izgled i statistiku na nalogu. Obeleži prijatelje zvezdicom za poređenje rezultata.
Sign in with ChatGPT|Prijava preko ChatGPT-a
In Safari, open|U Safariju otvori
, sign in, then choose Account → Link the iPhone app → Get code.|, prijavi se i izaberi Nalog → Poveži iPhone → Preuzmi kod.
Enter a device code|Unesi kod uređaja
Private code|Privatni kod
Link device|Poveži uređaj
Get code|Preuzmi kod
You can also play as a guest. Guest progress stays on this device.|Možeš igrati kao gost. Napredak ostaje na ovom uređaju.
W ·|P ·
played|odigrano
Global|Svet
Checking standings…|Provera plasmana…
Join the leaderboard|Uđi na rang-listu
Invites appear here. Use a push-enabled browser for background alerts.|Ovde stižu pozivi. Za obaveštenja u pozadini koristi pregledač sa podrškom za njih.
players · Share this cup code with your group|igrača · Podeli kod turnira sa ekipom
Table|Sto
Enter|Uđi
Knockout cup|Kup na ispadanje
Four per table. The highest placed human advances to the final. Ties go to the earlier seat. All players must enter their table. Brackets expire after two hours.|Četvoro za stolom. Najbolji igrač ide u finale. Ako je nerešeno, prednost ima ranije prijavljeni igrač. Svi moraju ući za svoj sto. Turnir ističe za dva sata.
players|igrača
Join cup|Uđi na turnir
Enter the code of a room with spectators enabled.|Unesi kod sobe koja dozvoljava publiku.
Stop watching|Prestani da gledaš
Take a ranked seat|Igraj za rang
Join matchmaking, collect trophies and invite friends with an online profile.|Pronađi rivala, skupljaj trofeje i pozivaj prijatelje sa naloga.
Ranked showdown|Rangirani duel
Face a similar Elo bidder and two AI rivals in Classic. Only the human duel affects Elo. Leaving forfeits the duel. The auction starts automatically when both players connect.|Igraš Classic protiv igrača sličnog ranga i dva bota. Samo duel igrača utiče na Elo. Izlazak je poraz. Aukcija počinje kada se oboje povežete.
One trick for round|Jedan trik za rundu
. You have|. Imaš
. If short, pay 50% extra at the end.|. Ako nemaš dovoljno, na kraju plaćaš 50% više.
Double or nothing|Duplo ili ništa
Match history|Istorija partija
· Value|· Vrednost
Trade desk|Razmena
Friend|Prijatelj
You give|Daješ
You request|Tražiš
Send offer|Pošalji ponudu
Add friends in Arena and collect a find to trade.|Dodaj prijatelje u Areni i osvoji predmet za razmenu.
Give|Daj
· Get|· Dobij
Accept trade|Prihvati razmenu
You and three rivals start with $1,000 each. Finish five rounds with the highest net worth.|Ti i tri rivala imate po 1.000 dolara. Pobedi sa najviše novca posle pet rundi.
Each bidder gets one clue. A ticking sound could be a watch or a bomb. Vex plays aggressively, Mira looks for bargains and Gus gambles. All three can bluff.|Svako ima jedan trag. Kucanje može biti sat ili bomba. Vex napada, Mira traži dobru cenu, Gus se kocka. Svi mogu da blefiraju.
Drag the crate to rotate it. Choose one tool before or during bidding. Try all three here for free.|Prevuci sanduk da ga okreneš. Izaberi jedan alat pre ili tokom licitacije. Ovde besplatno isprobaj sva tri.
Open at $100. Each raise adds up to 1.2 seconds to the 10-second clock. The highest bidder buys the crate.|Počni sa $100. Sat počinje sa 10 sekundi. Ponuda dodaje do 1,2 sekunde. Najviša ponuda kupuje sanduk.
Practice bid|Probna ponuda
All in offers your whole balance. Pass ends your bidding for the round. Once you lead, your bid stands.|Uloži sve ili odustani do kraja runde. Ako vodiš, ne možeš povući ponudu.
profit|dobit
Say you win a $1,200 gold bar for|Ako kupiš polugu vrednu $1.200 za
. You keep the difference. A negative item costs you extra.|, zadržavaš razliku. Predmet sa negativnom vrednošću se dodatno plaća.
Between lots you can buy a trick. If you go broke in round three, you can borrow $500 and owe $850. The gold finale starts at half your wallet and pays double or nothing.|Između rundi kupi trik. U trećoj rundi možeš posle bankrota pozajmiti $500, ali vraćaš $850. Zlatno finale počinje sa pola novca i donosi duplo ili ništa.
Rooms need a shared game server. Open the address sent by your host, or run npm start in the game folder on this computer.|Za sobe je potreban zajednički server. Otvori adresu domaćina ili pokreni npm start u fascikli igre.
Open local server|Otvori lokalni server
Invite all friends on creation|Odmah pozovi sve prijatelje
bidders · Starts automatically|igrača · Automatski početak
Leave queue|Napusti red
XP · Match bonus|XP · Bonus za partiju
Illustrated preview · WebGL unavailable|Ilustracija · WebGL nije dostupan
Resets in|Obnova za
Refresh daily rewards|Osveži dnevne nagrade
owned ·|u kolekciji ·
Recycle duplicate · +1 shard|Recikliraj duplikat · +1 krhotina
Buy lots in ranked play to keep their 3D collectibles here.|Ovde čuvaš 3D predmete kupljene u igri sa nalogom.
· Balance after purchase|· Preostaje posle kupovine
Recycle duplicates in Inventory to craft these styles.|Recikliraj duplikate u inventaru da izradiš ove stilove.
Craft ·|Izradi ·
Earn 5 coins per lot, 15 on a profitable buy. Finish for 15 or win for 50. Coins never affect bids.|Dobijaš 5 novčića po rundi ili 15 za dobru kupovinu. Završi partiju za 15 ili pobedi za 50. Novčići ne utiču na ponude.
25–200 coins · Every day|25–200 novčića · svakog dana
/3 claimed|/3 preuzeto
FREE BATTLE PASS ·|BESPLATNA SEZONA ·
/ 10 tiers|/ 10 nivoa
Earn ranked XP this month. Claim before the next month starts at midnight UTC. Duplicate styles pay 300 coins.|Sakupi XP i preuzmi nagrade pre ponoći po UTC na početku sledećeg meseca. Dupli stilovi donose 300 novčića.
cups won|osvojenih kupova
Mislead|Zavaraj
Spy ·|Špijun ·
Live bidding|Licitacija
Going once…|Prvi put…
Going twice…|Drugi put…
Sold!|Prodato!
Unsold|Neprodato
Peek at the upper left for 1 second.|Zaviri gore levo na jednu sekundu.
Expose a permanent 25% slice.|Trajno otkrij četvrtinu predmeta.
Amplify the sound and check the weight.|Pojačaj zvuk i proveri težinu.
A hint of expensive perfume|Trag skupog parfema
Smells like old leather|Miris stare kože
Dust and damp concrete|Prašina i vlažan beton
A whiff of burnt wiring|Miris nagorelih žica
Smells like wet fur|Miris mokrog krzna
Smells like wet cardboard|Miris vlažnog kartona
Cold metal and dust|Hladan metal i prašina
A suspiciously sharp tang|Sumnjivo oštar miris
A faint smell of plastic|Blag miris plastike
Flaking rust|Rđa koja se kruni
Warm bakelite|Topao bakelit
Fresh film|Nov film
Old leather|Stara koža
Lamp oil|Petrolej
Dusty cardboard|Prašnjav karton
Wild mint|Divlja nana
Ozone|Ozon
Cold metal|Hladan metal
Polished brass|Poliran mesing
Steel and grease|Čelik i mast
Cedar shavings|Strugotine kedra
Dry soil|Suva zemlja
Fine sand|Sitan pesak
Pine and varnish|Borovina i lak
Fresh plastic|Nova plastika
That shape looks pricey|Oblik deluje skupo
Weird shadow in there|Čudna senka
I smell smoke. Back off.|Osećam dim. Beži!
Sounds pretty empty to me.|Meni zvuči prazno.
I swear I saw gold!|Kunem se da je zlato!
I’m taking this one.|Ovo je moje.
You sure you can afford it?|Imaš li ti para za to?
Raise it. I dare you.|Podigni cenu ako smeš.
Easy money.|Lake pare.
Don’t even think about it.|Nemoj ni da pomisliš.
Something feels off...|Nešto mi je sumnjivo...
I’m watching the bids.|Pratim ponude.
The odds look decent.|Šanse deluju dobro.
Let’s see who blinks first.|Da vidimo ko će prvi da popusti.
I’ve seen this trick before.|Znam taj trik.
I got a good feeling!|Imam dobar osećaj!
My lucky socks are on.|Nosim srećne čarape.
Looks like rent money!|Ovo mi plaća kiriju!
What could go wrong?|Šta može poći po zlu?
My wallet says yes.|Novčanik kaže da.
Keep the junk.|Zadrži krš.
Too rich for me.|Preskupo za mene.
I like eating this week.|Moram i da jedem ove nedelje.
Try to keep up.|Probaj da me stigneš.
Worth the risk.|Vredi rizikovati.
Fortune favors the broke!|Sreća prati švorcere!
Last second steal!|U poslednjoj sekundi!
I hear ticking…|Čujem kucanje…
Smells like money!|Miriše na pare!
You can have it.|Neka ti ga.
All bluff.|Čist blef.
I saw gold!|Vidim zlato!
Worth $500 or more!|Vredi bar $500!
Worth under $500!|Vredi manje od $500!
Borrow $500 · repay $850|Pozajmi $500 · vrati $850
Target|Meta
Replace a rival’s clue with a misleading one.|Podmetni protivniku lažan trag.
Read a rival’s private clue at inspection.|Pročitaj protivnikov trag tokom pregleda.
Block one rival from bidding on the next lot.|Zabrani protivniku licitiranje u sledećoj rundi.
Recover half a loss. Bombs still eliminate you.|Povrati pola gubitka. Bomba te i dalje izbacuje.
Open three lots|Otvori tri sanduka
Top moments · 15s|Najbolji trenuci · 15s
Your Majesty has entered the chat.|Njegovo veličanstvo je stiglo.
Turns out time really is money.|Vreme je ipak novac.
A solid investment. Literally.|Čvrsta investicija. Bukvalno.
Going once. Going twice. Gone.|Prvi put. Drugi put. Ode sve.
It wants your wallet too.|Hoće i tvoj novčanik.
Premium, locally sourced oxygen.|Kiseonik vrhunskog kvaliteta.
That’s a whole lot of rent.|Eto kirije za celu godinu.
She knows where you live now.|Sad zna gde živiš.
Hazmat fees sold separately.|Čišćenje se posebno plaća.
Fashionably late. Filthy rich.|Kasniš sa stilom. Plivaš u parama.
Aged way past perfection.|Predugo je sazrevao.
Money really does grow in boxes.|Pare stvarno rastu u kutijama.
No signal. No refunds.|Nema signala. Nema povraćaja.
A toast to questionable decisions.|Živeli za sumnjive odluke.
Absolutely nailed it.|Pun pogodak.
One more game won’t hurt.|Još jedna partija neće škoditi.
That’s the good stuff.|E to je prava stvar.
Rich looks good on you.|Dobro ti stoji bogatstvo.
Finally, a bright idea.|Konačno svetla ideja.
Nine lives. Zero debts.|Devet života. Nula dugova.
It subscribed you to every streaming service.|Uključio ti je sve pretplate.
Broadcasting your bank balance live.|Prenos stanja na računu uživo.
Smile. You paid for the picture.|Osmeh! Slika je plaćena.
Important business. Questionable contents.|Ozbiljan posao. Sumnjiv sadržaj.
The brightest thing at this table.|Najsvetlija stvar za stolom.
A broken record. Again.|Opet ista ploča.
Do not drink your investment.|Ne pij svoju investiciju.
To the moon. Eventually.|Do Meseca. Jednog dana.
No protection against overbidding.|Nema odbrane od previsoke ponude.
You saw this coming.|Videlo se izdaleka.
The combination costs extra.|Šifra se dodatno plaća.
Checkmate or check please?|Šah-mat ili račun?
A very prickly purchase.|Baš bodljikava kupovina.
Time is money. Mostly time.|Vreme je novac. Uglavnom vreme.
Six strings and a very sore wallet.|Šest žica i izmučen novčanik.

Party|Ekipa
Party tricks|Trikovi
Report|Izveštaj
Round report|Izveštaj runde
Rule|Pravilo
Choose the next rule|Izaberi sledeće pravilo
Rush|Žurba
High stakes|Visoki ulozi
No tools|Bez alata
Blackout|Mrak
Reverse|Obrni
Pickpocket|Džeparoš
Fake bid|Lažna ponuda
Mirror|Ogledalo
Second chance|Druga šansa
Call bluff|Razotkrij blef
Soundboard|Zvukovi
Suspense|Napetost
Cash|Novac
Buzzer|Zujalica
Pass to|Prosledi
Pass fuse|Prosledi fitilj
Choose a partner|Izaberi partnera
Partnership requested|Zahtev za savez
Offer / accept pact|Ponudi ili prihvati savez
Both partners must choose each other. A check means they chose you.|Oboje morate izabrati onog drugog. Kvačica znači da te je neko izabrao.
Betray partner|Izdaj partnera
Switch to share|Ipak podeli
Bluff about the value|Blefiraj o vrednosti
Under $500|Ispod $500
$500 or more|$500 ili više
One trick during bidding|Jedan trik tokom licitacije
Mirror blocks and reflects the next attack. Call bluff pays $150 for catching a lie or costs $100.|Ogledalo vraća sledeći napad. Ako uhvatiš protivnika u laži dobijaš $150, a ako pogrešiš gubiš $100.
Silas awards ·|Silasove nagrade ·
Broker · Buy at a profit|Broker · Kupi uz dobit
Ghost · Pass before the gavel|Duh · Odustani pre kraja
Shark · Bid twice|Ajkula · Ponudi dvaput
Collector · Win this lot|Kolekcionar · Kupi sanduk
Scout · Inspect and pass|Izviđač · Proveri i odustani
High roller · Bid $500+|Kockar · Ponudi bar $500
Hustler · Get outbid|Mamac · Neka te nadmaše
Closer · Buy under $400|Trgovac · Kupi ispod $400
Black market|Crna berza
False tip|Lažna dojava
Spyglass|Špijunaža
Forced pass|Zabrana ponude
Insurance|Osiguranje
Inventory|Inventar
Shop|Radnja
Daily|Dnevno
Trophies|Trofeji
Gear|Oprema
League|Liga
Showroom|Galerija
Trades|Razmena
History|Istorija
Private collection|Lična kolekcija
Open mystery case · 120 coins|Otvori kutiju · 120 novčića
One random new accessory. Tap an unlocked piece to equip or remove it. Changes apply in your next room.|Jedan novi dodatak po izboru igre. Dodirni otključanu opremu da je staviš ili skineš. Promena važi od sledeće sobe.
Friends league|Liga prijatelja
Weekly · UTC|Nedeljno · UTC
Resets Monday. Earn 1 point per finish (up to 20) and 3 per win. Finish one game to join weekly crew challenges with accepted friends.|Od ponedeljka dobijaš 1 poen po partiji (do 20) i još 3 za pobedu. Završi jednu partiju za zajedničke izazove sa prijateljima.
Co-op & events|Izazovi i događaji
Crew · 6 games (4 per player max)|Ekipa · 6 partija (do 4 po osobi)
Crew · 3 wins (2 per player max)|Ekipa · 3 pobede (do 2 po osobi)
Buy a crate|Kupi sanduk
Finish a match|Završi partiju
First win|Prva pobeda
Make $500 on one lot|Zaradi $500 na jednom sanduku
Collect 8 different finds|Sakupi 8 različitih predmeta
Win 25 lots|Osvoji 25 sanduka
Finish 50 matches|Završi 50 partija
Win a tournament|Osvoji turnir
Refresh|Osveži
· Refresh|· Osveži
Claim|Preuzmi
Taken|Preuzeto
Equipped|Aktivno
Equip|Stavi
Locked|Zaključano
Added to inventory|Dodato u inventar
My styles|Moj izgled
My finds|Moji predmeti
Shop styles|Kupi izgled
Crate collection|Kolekcija predmeta
Midnight shop|Noćna radnja
Permanent styles|Trajni stilovi
Permanent|Trajno
Limited edition|Ograničeno izdanje
Workshop|Radionica
Daily missions|Dnevne misije
Lucky wheel|Točak sreće
One free spin|Jedno besplatno okretanje
Spin free|Zavrti
Collected|Preuzeto
Achievements|Dostignuća
coins|novčića
shards|krhotina
wins|pobeda
pts|poena
owned|u vlasništvu
Buy for|Kupi za
Cancel|Otkaži
Ranked|Rangirano
Friends|Prijatelji
Cups|Turniri
Watch|Gledaj
Invite|Pozovi
Join|Pridruži se
Accept|Prihvati
Remove|Ukloni
Add friend|Dodaj prijatelja
Open account|Otvori nalog
Sign in|Prijavi se
Sign out|Odjavi se
Edit outfit|Promeni izgled
Link the iPhone app|Poveži iPhone
Find a match|Pronađi meč
Wins|Pobede
Best profit|Najveća dobit
Unlink this device|Odveži uređaj
Create profile|Napravi profil
Loading…|Učitavanje…
Sign in to earn ranked XP|Prijavi se za rangirani XP
Sign in for 250 coins and a free spin|Prijavi se za 250 novčića i besplatno okretanje
Read the room|Upoznaj igrače
Inspect the crate|Pregledaj sanduk
Make an offer|Pošalji ponudu
Count your profit|Izračunaj dobit
Inspection phase|Pregled
Common|Običan
Rare|Redak
Epic|Epski
Legendary|Legendarni
Mythic|Mitski
Drag to inspect ·|Prevuci za pregled ·
An underground blind auction for up to eight friends. AI rivals fill empty seats. Every crate has a secret. Every bidder has a reason to lie.|Tajna aukcija za do osam prijatelja. Botovi popunjavaju mesta. Svaki sanduk skriva tajnu i svako ima razlog za blef.
Version 6.0 · 30 modes,|Verzija 6.0 · 30 modova,
Online account|Online nalog
Spectator chat|Čet gledalaca
Season 06 · Betrayal|Sezona 06 · Izdaja
Season 6|Sezona 6
Competitive|Takmičenje
Custom|Po meri
Chaos|Haos
Co-op|Zajedno
Choose a mode, then set house rules when hosting.|Izaberi mod i podesi pravila pri kreiranju sobe.
Host a room and share the code. Use Party for your role and private actions.|Napravi sobu i podeli kod. U odeljku Ekipa su tvoja uloga i tajni potezi.
Use one tool and compare the clue with the bids.|Iskoristi jedan alat i uporedi trag sa ponudama.
Raise or pass. Check the reveal and final balance.|Podigni ponudu ili odustani. Pogledaj otvaranje i konačno stanje.
How to play ·|Kako se igra ·
Graphics|Grafika
Low|Niska
Medium|Srednja
High|Visoka
Gentleman|Gospodin
Toxic|Provokator
Comedian|Komičar
Mafia Boss|Mafijaš
Event chance|Šansa za događaj
Cards|Karte
Cards ·|Karte ·
Negotiations|Pregovori
Resell crate|Preprodaj sanduk
Resale opens after bidding|Preprodaja počinje posle licitacije
Pay to pass|Plati za odustajanje
Buy clue|Kupi trag
Share profit|Podeli zaradu
Buy for me|Kupi za mene
Send offer|Pošalji ponudu
Amount|Iznos
Handshake|Na reč
Contract|Ugovor
Keep crate|Zadrži sanduk
Keep promise|Održi reč
Betray|Izdaj
Pay a rival to sit out this lot.|Plati protivniku da preskoči ovu licitaciju.
Get their clue now.|Saznaj protivnikov trag odmah.
Give half your profit if you win.|Podeli pola zarade ako pobediš.
Buy through them up to your limit. A contract reserves funds and passes your seat.|Drugi kupuje za tebe do zadatog iznosa. Ugovor rezerviše novac i preskačeš licitaciju.
Your promise can be broken.|Možeš da prekršiš obećanje.
The server enforces the contract.|Server garantuje izvršenje ugovora.
Offer sent|Ponuda poslata
Find the mole|Otkrij krticu
You are the mole|Ti si krtica
Who is the mole?|Ko je krtica?
Vote|Glasaj
Pick a crate|Izaberi sanduk
Run|Beži
Split|Podeli
Hide cash|Sakrij novac
Cash hidden|Novac sakriven
Wallets swapped|Novčanici zamenjeni
Frozen|Zamrznut
Police Raid|Racija
Power Outage|Nestanak struje
Money Rain|Kiša novca
Double Trouble|Dupla nevolja
Bomb Swap|Zamena bombe
Mirror World|Svet ogledala
Thief|Lopov
Lucky Seven|Srećna sedmica
Last Second|Poslednja sekunda
Haunted Crate|Ukleti sanduk
Reflect a hostile move|Vrati napad
Stop a rival for 3s|Zaustavi igrača na 3 s
Undo the last bid|Poništi poslednju ponudu
Block hostile moves|Blokiraj napade
See their cash and cards|Pogledaj novac i karte
Fake a blast on their screen|Lažna eksplozija na tuđem ekranu
Reveal the silhouette|Otkrij siluetu
Steal a random card|Ukradi nasumičnu kartu
Repeat the last card|Ponovi poslednju kartu
Survive one bomb|Preživi jednu bombu
Manage seats|Upravljaj mestima
Make host|Postavi domaćina
Vote AFK|Glas za izbacivanje
Share results|Podeli rezultat
Daily streak ·|Dnevni niz ·
Collected|Preuzeto
Clubs|Klubovi
Messages · Rivalry · Clans|Poruke · Rivalstvo · Klanovi
Messages|Poruke
Group|Grupa
Clan|Klan
Wars|Ratovi
Add a friend to unlock messages and rivalry.|Dodaj prijatelja za poruke i poređenje rezultata.
Rivalry ·|Rivalstvo ·
Showroom ·|Kolekcija ·
Gift gear|Pokloni opremu
Select accessory|Izaberi opremu
Confirm transfer|Potvrdi prenos
Group name|Ime grupe
Message|Poruka
Stolen $|Ukradeno $
Bluffs|Blefovi
Betrayals|Izdaje
Workshop|Radionica
Lost civilization|Izgubljena civilizacija
Deep space|Duboki svemir
Curiosities|Čudesa
Iron filings|Opiljci gvožđa
Machine oil|Mašinsko ulje
Sawdust|Piljevina
Hot rubber|Vruća guma
Wire insulation|Izolacija kablova
Metal polish|Sredstvo za poliranje
Steam|Para
Flaking rust|Rđa
Incense|Tamjan
Dusty clay|Prašnjava glina
Cold metal|Hladni metal
Dry soil|Suva zemlja
Fine sand|Sitan pesak
Old wine|Staro vino
Warm bakelite|Topao bakelit
Wild mint|Divlja nana
Pine and varnish|Bor i lak
Steel and grease|Čelik i mast
Lamp oil|Petrolej
Polished brass|Polirani mesing
Returns department closed.|Reklamacije ne primamo.
Silas wants it back.|Silas ga traži nazad.
Sold as seen.|Kupljeno u viđenom stanju.
possible finds and one tool per round. All money is fictional. Solo play works offline. Multiplayer needs a shared server.|predmeta i jedan alat po rundi. Novac je izmišljen. Solo igra radi bez interneta. Za igru s ekipom je potreban server.
`
for (const line of (labels + more).split('\n')) {
  const [key, value] = line.split('|')
  if (key && value) text[key] = value
}
export function tr(value: string): string {
  if (language !== 'sr') return value
  const key = value.trim().replace(/\s+/g, ' ')
  if (!key) return value
  const intro = 'I’m Silas, your auctioneer. '
  if (key.startsWith('Gold polish and ')) {
    const smell = key.slice(16)
    return 'Sredstvo za poliranje zlata i ' + tr(smell[0].toUpperCase() + smell.slice(1)).toLowerCase()
  }
  for (const suffix of ['. Mine.', '...', '!'])
    if (key.endsWith(suffix) && text[key.slice(0, -suffix.length)])
      return tr(key.slice(0, -suffix.length)) + (suffix === '. Mine.' ? '. Moje.' : suffix)
  const translated = Object.hasOwn(text, key)
    ? text[key]
    : key.startsWith(intro)
      ? 'Ja sam Silas, voditelj aukcije. ' + tr(key.slice(intro.length))
      : key
          .replace(/^Inspect · /, 'Pregled · ')
          .replace(/ wins!$/, ' pobeđuje!')
          .replace(/ blew up!$/, ' je eksplodirao!')
          .replace(/^Drag to inspect · /, 'Prevuci za pregled · ')
          .replace(/^Monthly · Play /, 'Mesečno · Igraj ')
          .replace(/^Locker (\d+) · (\d+) finds$/, 'Garaža $1 · $2 predmeta')
          .replace(/ paid$/, ' plaća')
          .replace(/ coins$/, ' novčića')
          .replace(/Reward unlocked/, 'Nagrada otključana')
          .replace(/^Tier /, 'Nivo ')
          .replace(/^Played · /, 'Odigrano · ')
  return translated === key ? value : value.replace(value.trim(), translated)
}
// Translate display strings only. Component props, form values, actions and protocol identifiers remain stable.
export function localProps(type: unknown, props: unknown) {
  if (
    language !== 'sr' ||
    (typeof type !== 'string' && type !== Fragment) ||
    !props ||
    typeof props !== 'object'
  )
    return props
  const p = props as Record<string, unknown>
  if (p.translate === 'no' || type === 'svg' || type === 'path') return props
  const label = (v: unknown) => (typeof v === 'string' ? tr(v) : v)
  const next = { ...p }
  for (const k of ['aria-label', 'placeholder', 'title']) if (k in p) next[k] = label(p[k])
  if ('children' in p) next.children = Array.isArray(p.children) ? p.children.map(label) : label(p.children)
  return next
}
