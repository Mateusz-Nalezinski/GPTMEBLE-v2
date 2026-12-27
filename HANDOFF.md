# Przekazanie · UI-17–20 · 27.12.2026

Kod [d0b8f7b](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/d0b8f7be4b6693112da6d7cbff271bddc27d7577) na podstawie `a0cdc24` z `main`. Rezerwacja zwolniona.

- Edytor gotowej szafki korzysta z `app/board-mode.js`, `app/boards.js`, `app/openings.js`, `app/panels.js` i `app/cabinets.js`. Narzędzia pomiarowe i ruch używają `app/guides.js` i `app/dimensions.js`. Osobne elementy obsługuje `app/surfaces.js`. Integracja w `app/app.js`, `app/viewport.js`, `app/index.html` i `app/style.css`.
- `node scripts/check.cjs` lokalnie 219/219. W `tests/prototype.test.cjs` scenariusze dla automatycznych odcinków korzystają z jawnych ustawień starszego pliku. Nowe scenariusze sprawdzają m.in. brak automatycznych elementów, dopasowanie w czterech kierunkach, warstwy, cofanie i walidację po odczycie.
- Na wyraźne zlecenie właściciela sprawdzono rzeczywistą aplikację w Chromium 143 z WebGL2 przez SwiftShader. Na komputerze zweryfikowano zmianę wymiaru płyty strzałką, podnoszenie, przesuwanie, etykiety, ściany, podział, front, zaznaczenie kilku szafek w obu widokach, blat, cokół i ponowny odczyt. W emulacji 390 × 844 sprawdzono narzędzia, projekcje i dodanie szafki narożnej.
- Zasady oraz źródła rozmiarów są w [PRODUCT.md](PRODUCT.md). Instrukcja obsługi jest w [README.md](README.md). Stan zadań zawiera [TASKS.md](TASKS.md).

Przy odbiorze na własnym urządzeniu warto sprawdzić dotykowe zaznaczanie cienkich płyt. Każde ramię kuchni L wymaga osobnego odcinka. Ręczne zmiany konstrukcji wymagają sprawdzenia podparcia i mocowań.
