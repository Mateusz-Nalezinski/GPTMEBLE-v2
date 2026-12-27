# Przekazanie · UI-13 · 27.12.2026

Kod [8574d97](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/8574d9711badb2d04746f726b7881b31731334fb) na podstawie `a7e4fa1`. Rezerwacja obejmuje wydanie UI-13 na develop. Właściciel wyraził zgodę na publikację po testach.

- `app/cabinets.js` odróżnia krawędź otworu od wnętrza za frontem. `app/openings.js` rozpoznaje wnęki i wiąże wyposażenie z identyfikatorami płyt. `app/boards.js` obsługuje podziały pól i strzałki wymiarów. `app/viewport.js`, `app/app.js`, `app/dimensions.js`, `app/index.html` i `app/style.css` łączą model z oboma widokami, obsługą, zapisem i zestawieniami. Zasady danych w PRODUCT.md, obsługa w README.md.
- Lokalnie `node scripts/check.cjs` z Chromium 143 przez CHROME_BIN dał 184/184 bez pominięć. Rozszerzono `tests/prototype.test.cjs` i `tests/kitchen-browser.test.cjs`. Sprawdzono cztery ściany i plan, WebGL 2 i Canvas, kierunki zmiany wymiarów, pola, formatki, cofanie i JSON. Osobno sprawdzono obsługę myszą i emulację dotyku w oknach 1280 × 800 i 390 × 844 z WebGL oraz 360 × 700 bez WebGL.

Do odbioru w przykładzie **Regał z płyt** kliknij + w lewym górnym polu, dodaj wpuszczany front i w polu poniżej wybierz szuflady. Przesuń półkę, porównaj wymiary frontu i szuflad. W 3D zaznacz płytę, kliknij strzałkę i zmień wymiar. Sprawdź cofanie i widok z przodu. Na planie własnego pomieszczenia porównaj tę samą parę szafek w 2D i 3D. Ograniczenia i pozostałe próby są w [TASKS.md](TASKS.md).
