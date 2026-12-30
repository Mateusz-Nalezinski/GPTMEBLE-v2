# Przekazanie · UI-34 · 30.12.2026

Kod [e9ce5c3](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/e9ce5c34b902d771c5bebd5579b2951b712fcd6a), podstawa 33b0baf na main. Rezerwacja zwolniona.

- app/fronts.js, app/fitting-plan.js, app/gtv-cad.js, app/viewport.js, app/room-fit.js, app/app.js, app/index.html i tests/prototype.test.cjs. Dodano testy prześwitu osi w bryłach, ograniczenie wysuwu PD-G0, pokazowe okucia SKR, narożników i PRO oraz ostrzeżenia przy ruchu.
- node scripts/check.cjs — 278/278 lokalnie, w tym testy modeli w Three.js bez przeglądarki. Użyto własnych brył i istniejących Lite. Dane źródłowe GTV pozostały poza Git.
- Szczegóły w [PRODUCT.md](PRODUCT.md#ui-34--dopasowanie-i-otwieranie-frontów-gtv), odbiór i zaległości w [TASKS.md](TASKS.md). Przed kolejną zmianą porównać [wydaną wersję](https://mateusz-nalezinski.github.io/GPTMEBLE-v2/revision.txt) z main i sprawdzić [Actions](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/actions/workflows/pages.yml). Przy przygotowaniu wydania UI-33 wciąż czekało w kolejce CI.
