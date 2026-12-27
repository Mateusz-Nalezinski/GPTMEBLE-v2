# Przekazanie · UI-15 · 27.12.2026

Kod [d2e9ae8](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/d2e9ae80831f06b2926d60d559a33de9b1d53b5f) na podstawie `64a01a5` z `main`. Rezerwacja zwolniona.

- `app/app.js` i `app/viewport.js` obsługują przeciąganie w pokoju, wybór modułu, obrót i dodawanie w wolnym miejscu. `app/boards.js` i `app/cabinets.js` obsługują oklejanie. `app/index.html` odświeża adresy zmienionych skryptów.
- `node scripts/check.cjs` lokalnie 196/196. W `tests/prototype.test.cjs` sprawdzono m.in. oba kierunki ruchu, chwyt blatu, pozycje sąsiadów po obrocie, brak miejsca, cofanie, dwuklik, podwójne stuknięcie i zapis oklejenia.
- Zasady i dane są w PRODUCT.md, obsługa w README.md. Dwuklik dotyczy prostokątnych formatek. Przy poziomej kamerze ruch jest boczny.

Przeglądarkę sprawdza właściciel. W **Pomieszczenie → 3D** przeciągnij szafkę z kuchni L, obróć ją osobno i sprawdź pozycję sąsiadów. W **Korpus** kliknij dwukrotnie tę samą krawędź w 2D, a potem w 3D. Powinien wrócić pierwotny stan oklejenia.
