# Przekazanie pracy · 27.12.2026

**UI-12** · ChatGPT · `develop` · kod [439a281](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/439a281cad9e165db68cb9d87e71e7846419e029) na podstawie `84bf18d`. [PR #5](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/pull/5) zawiera także UI-11 w `9d6c63a`. Wydanie [e5774de](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/e5774de2601f6abb9aad1966075f481b142dd73c) opublikowano za zgodą właściciela. Rezerwacja zwolniona.

- `app/boards.js` zawiera edycję płyt i przykład regału. `app/app.js`, `app/cabinets.js`, `app/dimensions.js`, `app/viewport.js`, `app/index.html` i `app/style.css` łączą ją z modelem, wyborem i dokumentami. Opis zapisu znajduje się w PRODUCT.md, obsługa w README.md.
- Zaktualizowano `tests/prototype.test.cjs` i `tests/kitchen-browser.test.cjs`. Lokalnie `node scripts/check.cjs` z Chromium 143 przez CHROME_BIN dał 174/174 bez pominięć. Sprawdzono projekcje wszystkich płyt w trzech rzutach, ruch 3D i cofanie. Osobno sprawdzono mysz, emulację dotyku, przeciąganie zasłoniętej półki, JSON i odświeżenie w 1280 × 800 i 390 × 844 z WebGL oraz 360 × 700 bez WebGL.

Po scaleniu [GitHub Actions](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/actions/runs/52074210878) zakończył testy (174/174), złożenie paczki i publikację Pages. Porównano sumę SHA-256 archiwum, oba pliki revision.txt i zawartość wszystkich 14 plików aplikacji w katalogu głównym i dev z wydanym kodem. Na żywo potwierdzono obecność kafelka i przykładu bez zastępowania bieżącego autozapisu.

Do odbioru otwórz **Nowy projekt → Przykłady i wzorce → Regał z płyt**. Przesuń półkę, zmień jej głębokość w rzucie z boku, porównaj z formatką i wczytaj zapisany JSON. Zmiany UI-11 sprawdź w zwykłej szafce z frontem. Wyniki i ograniczenia zapisuj w [TASKS.md](TASKS.md).
