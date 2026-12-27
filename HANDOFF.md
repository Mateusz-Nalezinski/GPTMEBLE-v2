# Przekazanie pracy · 27.12.2026

**UI-11** · ChatGPT · `develop` · [kod 9d6c63a](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/9d6c63a15328abfa541dbc1a616c71ef56bc1497) na podstawie `3c56367`. Rezerwacja zwolniona.

- `app/fronts.js` i `app/style.css` zawierają wspólny edytor frontu. Kafelki zmieniają podgląd aż do zatwierdzenia.
- `app/index.html`, `app/dimensions.js`, `app/app.js` i `app/cabinets.js` obsługują wpisywanie wymiarów, przeciąganie płyt i walidację po zmianie rozmiaru. Zachowano model JSON V2. Reguły i instrukcje są w PRODUCT.md i README.md.
- Zaktualizowano `tests/prototype.test.cjs` i `tests/kitchen-browser.test.cjs`. Lokalnie `node scripts/check.cjs` z Chromium 143 przez CHROME_BIN dał 167/167 bez pominięć. Sprawdzono rzeczywiste wymiary brył WebGL przed i po przełączeniu kamer oraz ścieżkę Canvas. W odrębnych próbach przeglądarkowych sprawdzono mysz, emulację dotyku i układ na ośmiu rozmiarach ekranu.

Do odbioru na telefonie pobierz archiwum aplikacji z testów PR, rozpakuj je i otwórz `index.html`. Wybierz pole i **Front**, ustaw osadzenie i zatwierdź. Przesuń bok oraz górę korpusu. Wpisz **680,5 mm** na linii szerokości. Przełącz widok 2D → 3D → 2D, a następnie cofnij zmianę. Przy narożniku w rzucie z góry wysokość ustawia przycisk **Wys.** Wynik odbioru należy odnotować w [TASKS.md](TASKS.md).

Wersja opublikowana pozostaje na `main` w `4bf6945`. Poprzednia zgoda dotyczyła wyłącznie PR #4. Ograniczenia kolizji i stan odbioru technicznego pozostają w TASKS.md.
