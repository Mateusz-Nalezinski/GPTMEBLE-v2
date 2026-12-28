# Przekazanie · UI-21–24 · 28.12.2026

Kod [d5e8ea6](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/d5e8ea6de58f1cc9cd182fa685a9d05882735a65) na podstawie `d41d05f`. Praca w `develop` z aktualnego `main`. Rezerwacja zwolniona.

- `app/view-tools.js` przechowuje tylko tymczasowe dane widoku. `app/room-fit.js` dostarcza pary brył do kontroli kontaktu oraz przyciągania. Ruch pionowy i odczyty są w `app/guides.js`. Wymiary dopasowanego cokołu wyznacza `app/surfaces.js`.
- `app/appliances.js` rozwiązuje wymiary obu części sprzętu i obsługuje wybór oraz edycję. Przesuwanie wykorzystuje `BoardUI.moveBox`. Integracja obejmuje `app/boards.js`, `app/cabinets.js`, `app/panels.js` i `app/dimensions.js`. Geometria widoków i ruch szuflad korzystają z `app/app.js` oraz `app/viewport.js`. Menu znajduje się w `app/index.html` i `app/style.css`.
- `node scripts/check.cjs` lokalnie 231/231, w tym 12 nowych scenariuszy w `tests/prototype.test.cjs`. Sprawdzono m.in. wybór przez przezroczystą płytę, ruch szuflady w kolejnych klatkach, opór nogi w obu kierunkach, powrót po cofnięciu i odczyt danych. Testy Three.js zastępują renderer GPU, sterowanie kamerą i płótno tekstur. Nie uruchamiano przeglądarki.

Instrukcja obsługi jest w [README.md](README.md), zasady i format danych w [PRODUCT.md](PRODUCT.md), a pozostałe prace w [TASKS.md](TASKS.md).
