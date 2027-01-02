# Tangle

A party word game: the board goes on the TV, everyone swipes words on their phone, words that only one player finds count double. Also solo rounds, a journey, a daily puzzle, parties where everyone plays together, a shop and statistics.

## Run it at home, with no accounts

1. Install Node.js 18 or later on the computer that will show the game.
2. In this folder run `node server.js`.
3. Open `http://localhost:4646` in that computer's browser and put it on the TV.
4. Choose "Start a party on this screen". Phones on the same Wi-Fi scan the code.

`PORT` changes the port. `DATA_DIR` names a folder where everyone's results are kept; without it they stay on each device. If you host it online, set `PUBLIC_URL` to its address so the code points there.

## Scoring

Three letters score 1 point and every further letter adds 1. With two or more players, a word that only one of them finds counts double. The host can choose to give shared words no points. Scores stay secret until the big reveal at the end of the party.

The winner gets a crown, and wears it in the next party. It gets finer with each win in a row: wool, silver, gold, jewels, royal (5) and legendary (7).

## Languages

EN/FR in the header switches the screens and the words. In a party the TV's choice sets the words for everyone. Accents do not matter: E on the board counts as É, È, Ê or Ë.

## Files

- `core.js`: rules, board generation, solver, scoring and statistics sums
- `remote.js`: arrows, OK and Back in the TV app
- `net.js`: connects devices (claude.ai room or `server.js`) and stores finished rounds
- `index.html`: loads the scripts and the styles. Their order matters: the scripts share their names, only `start.js`, the last one, starts the game, and a later style wins over an earlier one. A new file only needs its line there
- `join.js`: the files below are sent as one `app.js` and one `style.css`, so that a phone asks for fewer files
- `state.js`: what every screen shares: small helpers, the word lists, the language, and who plays
- `room.js`: the place behind the game, its light and curtain, the settings of the sound, and the companions' moods
- `board.js`: draws a board and the yarn on its letters
- `home.js`: the front page, and the pages before a round played alone
- `round.js`: a round on this device: touching letters, words, the clock, and the powers of a wool fight
- `results.js`: after a round played alone: the count, the results, and what a word means
- `reveal.js`: the count of a party word by word, the final climb and the crowning
- `party.js`: what the big screen and the phones of a party share: special rounds, teams, the connection
- `host.js`: the big screen leads the party: its phases, scores and messages
- `bigscreen.js`: what the big screen of a party shows
- `phone.js`: a phone in a party: finding one, joining, and its pages
- `closet.js`: showing off, the wardrobe and the page of the shop (its prices are in shop.js)
- `ledger.js`: draws the statistics (stats.js says what there is to show) and the board of a round with its words (`boardOf` in results.js)
- `trail.js`: draws the map of the journey and the end of one of its boards (pages.js says what there is to show)
- `pages.js`: results on the home server, statistics, the household and the journey: the pages around stats.js, family.js and quest.js
- `start.js`: loaded last: clicks and keys, the way back, the start of the game, and new versions
- `base.css`: colours, light, buttons, forms, companions, the board and a round. The styles are loaded in the order of index.html: a later file wins over an earlier one
- `party.css`: a party on the big screen: lobby, clock, reveal, teams, between rounds
- `pages.css`: accessories, seasons, daylight, the journey, the tabs, reading from the sofa, statistics
- `places.css`: the places behind the game, the paws of the companions and the curtain
- `podium.css`: the crowning, the podium, the reveal, and a phone on its side
- `count.css`: the sceptre, the presents of a wool fight and the count of a round
- `shop.css`: the shop, wool buttons, parties open in the house, and the reactions
- `front.css`: the front pages and waiting rooms, and the end of a party
- `phone.css`: the phone: a round, the wardrobe, the shop, the household, the journey, options, settings and joining
- `night.css`: what the remote is on, the panels of the count, and lamplight at night
- `felt.css`: felt icons, cloth titles, three ranks of buttons, the wool clock and the lamp on the winner
- `shelves.css`: the podium of the house, records, real shelves, knitted statistics, and solo in pictures
- `fight.css`: the wool fight (fight.js)
- `tv.css`: the household, the statistics and the trophies on the TV
- `daily.css`: the daily puzzle, and the end of a journey board
- `spools.css`: the spools of the count and of the podium
- `climb.css`: the final climb, the meaning of a word, small messages, the settings on the TV, special rounds
- `words.txt`: accepted words (from the MIT-licensed `word-list` package)
- `common.txt`: everyday words, for "left behind" lists (frequencies from FrequencyWords by Hermit Dave, CC BY-SA 4.0)
- `lang.js`: the French text for every screen
- `words.fr.txt`: accepted French words, about 431,000. Built by `build_fr2.py` from `an-array-of-french-words` (MIT), the Grammalecte 7.7 dictionary through `word-arena-lexicon` and `ozlemo-lexique` (MPL 2.0), Wiktionary's Québec words through `sirop-de-mots` (CC BY-SA 4.0), Wiktionary through `wikipron` (CC BY-SA), and Québec words added by hand
- `common.fr.txt`: everyday French words (frequencies from FrequencyWords by Hermit Dave, CC BY-SA 4.0)
- `qrcode.js`: qrcode-generator 1.4.4, MIT

## The pictures

The companions (`cat0` to `cat21`; `art.js` says which are cats, dogs, sold in the shop or at rest), crowns, letters and rooms are `.webp` sheets, knitted stitch by stitch by Python scripts kept next to the game in `tangle-wool`. `sprites.js` says where each part sits in its sheet. Keep the `.webp` files in the same folder as `server.js`.

- `audio.js`: plays the music and effects; `sounds.js` says where each one starts
- `music-*.mp3`, `effects.mp3`: made by `make_sound.py` from FluidR3 GM, recorded instruments by Frank Wen (MIT licence); the cats are synthesised