# Przekazanie · UI-25–27 · 28.12.2026

Kod [971b771](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/971b771f17c7534a397d5e328b96a5d7b2e1495b) na podstawie `b09a326`. Praca w `develop` z aktualnego `main`. Rezerwacja zwolniona.

- `app/drawer-build.js` wylicza formatki, okucia i obszar ruchu. `app/fitting-plan.js` rozdziela osie, otwory i frezowanie. `app/drawers.js`, `app/fronts.js` i `app/openings.js` dostarczają dane doboru. Wymiary i pozycje są przeliczane po zmianie projektu.
- Podłączenie obejmuje `app/app.js`, `app/viewport.js`, `app/index.html`, `app/board-mode.js`, `app/boards.js`, `app/dimensions.js`, `app/panels.js` i `app/panel-editor.js`. Nowe drzwi 18/3 korzystają początkowo z tabeli Blum. Zachowano wybory z zapisanych projektów.
- `node scripts/check.cjs` lokalnie 244/244. W `tests/prototype.test.cjs` dodano 13 scenariuszy, w tym test nierównego nałożenia na przegrodę, zmiany systemu i blokady przy braku 1 mm miejsca. Sprawdzono rzeczywistą geometrię Three.js z zastępczym rendererem. Bez testów w przeglądarce i prób warsztatowych.

Obsługę opisuje [README.md](README.md), dane i karty [PRODUCT.md](PRODUCT.md). Odbiór i dalsze sprawdzanie mocowań są w [TASKS.md](TASKS.md).

## DATA-01 · 28.12.2026 · develop

Audyt CAD na bazie `a983718`. Rezerwacja zwolniona. Zmienione PRODUCT.md, TASKS.md, STATUS.md i HANDOFF.md, bez zmian kodu ani modeli. Potwierdzono źródła, zweryfikowano liczniki inwentarza; zakres nie obejmuje prób plików ani testów geometrii. GTV priorytet: uzyskać zgodę na publikację i następnie sprawdzić mocowania, formatki, osie ruchu oraz alternatywy. Nie scalać do main bez zgody. Warunki prawne i dokładne braki w istniejących dokumentach.
