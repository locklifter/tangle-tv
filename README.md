# Tangle pour la télé

Un jeu de mots pour Google TV et Android TV : la télé montre la grille, chacun joue avec son téléphone. Les parties passent par le site web du jeu, ou par la télé elle-même si le site ne répond pas.

- `tangle-tv-*.apk` : l'application à installer.
- `latest.txt` : la version la plus récente. L'application le lit pour proposer ses mises à jour.
- `web/` : la version pour navigateur, avec son conteneur Docker (`ghcr.io/locklifter/tangle-tv`). Elle s'installe comme une app et permet de jouer sans être sur le même Wi-Fi.

*A word game for Google TV and Android TV. The app reads `latest.txt` to offer its own updates.*

## Sources et licences / Credits

- Mots anglais / English words: `word-list` (MIT).
- Mots français / French words: `an-array-of-french-words` (MIT); Grammalecte 7.7, via `word-arena-lexicon` and `ozlemo-lexique` (MPL 2.0); Wiktionary, Québec words (CC BY-SA).
- Mots courants / Everyday words: FrequencyWords, Hermit Dave (CC BY-SA 4.0).
- Musique et effets / Music and effects: made with FluidR3 GM, Frank Wen (MIT).
- Polices / Fonts: Lilita One and Nunito (SIL Open Font License).
- Code QR: `qrcode-generator` 1.4.4 (MIT).
