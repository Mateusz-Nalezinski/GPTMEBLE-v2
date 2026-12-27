# Przekazanie · UI-16 · 27.12.2026

Kod [08cd098](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/08cd098b6a2147bf82db6652f719a5961c088441) na podstawie `990ada5` z `main`. Rezerwacja zwolniona.

- `app/panels.js` wyprowadza formatki z parametrów mebli, łączy je z planem mocowań i obsługuje zmiany V2. `app/panel-editor.js` zawiera wspólny edytor i rysunki obróbki. Włączono je w `app/index.html`, `app/style.css`, `app/app.js`, `app/boards.js`, `app/cabinets.js` i `app/viewport.js`.
- `node scripts/check.cjs` lokalnie 205/205. Dziewięć nowych scenariuszy w `tests/prototype.test.cjs` obejmuje zgodność widoków z zestawieniem, kopiowanie, cofanie, odczyt V2, podstawowe kontrole obróbki, obrysy i wspólne elementy zabudowy.
- Zasady danych i ograniczenia są w PRODUCT.md, obsługa w README.md. Stan odbioru w TASKS.md. Nie uruchamiano przeglądarki.

Do odbioru przez właściciela wybierz kuchnię L, zmień obrzeże i słoje blendy, następnie otwórz tę samą płytę z listy formatek. Po dodaniu otworu sprawdź jego stronę i wymiary na rysunku w Montażu oraz po ponownym otwarciu projektu.
