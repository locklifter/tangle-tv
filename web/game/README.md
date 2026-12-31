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
- `app.js`, `style.css`, `index.html`: the screens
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