# Przekazanie · UI-14 · 27.12.2026

Kod [3ba11e4](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/3ba11e4a9e4cefba01be3b18f9710a5547a2d5be). Praca na `main`. Uwzględniono wpisy o wydaniu UI-13 z `296ce92`. Właściciel zlecił prowadzenie dalszych prac bezpośrednio na `main` i przejął testy w przeglądarce. Rezerwacja zwolniona.

- `app/boards.js` wiąże krawędzie formatki z powierzchniami modelu i długościami obrzeży. Rysunek jest w górnej części panelu od razu po wyborze płyty. Strzałki 3D omijają oś grubości. `app/style.css`, `app/app.js`, `app/cabinets.js`, `app/viewport.js` i `app/index.html` obsługują panel, czerwone krawędzie, kierunek słojów i wersje zasobów.
- Skrypt `scripts/check.cjs` i automatyczna kontrola w `.github/workflows/pages.yml` obejmują składnię, rozszerzenia i testy w Node.js. Lokalnie 187/187. W `tests/prototype.test.cjs` sprawdzono trzy orientacje płyt, cztery uchwyty, dwa kierunki słojów, krawędzie, długości, cofanie i zapis. Osobny scenariusz `tests/kitchen-browser.test.cjs` dostosowano do panelu i pozostawiono wyłączony. Nie uruchamiano przeglądarki.
- Zasady pracy są w AGENTS.md, znaczenie A1, A2, B1 i B2 w PRODUCT.md, obsługa w README.md. Stan odbioru wyłącznie w [TASKS.md](TASKS.md).

Przykład do odbioru przez właściciela to **Regał z płyt → Półka**. Na rysunku formatki dotknij środka i krawędzi „Przód”. Po przejściu do 3D powinna być widoczna surowa krawędź. Grubość pozostaje w formularzu **Edytuj**.
