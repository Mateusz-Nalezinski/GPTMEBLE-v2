# Przekazanie · UI-28 · 29.12.2026

Kod [6543af4](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/6543af4c2ac953806fdda1c40f8ce27895b72f8c) na podstawie develop 6e73d7c. Właściciel zlecił publikację na main. Rezerwacja zwolniona.

- app/gtv-cad.js odpowiada za lokalny import i dobór. app/app.js, app/index.html i app/viewport.js podłączają panel i ruch. Bez zmian doboru technicznego i formatu projektu.
- tests/prototype.test.cjs zawiera niezależne dane syntetyczne. node scripts/check.cjs lokalnie 251/251. Oddzielnie przetestowano prywatny ZIP i scenę Three.js w Node z zastępczym rendererem. AXIS PRO 500 mm dał przesunięcia 0, 250 i 500 mm. Bez testu GPU w przeglądarce.
- [README.md](README.md) opisuje obsługę, [PRODUCT.md](PRODUCT.md) źródła i ograniczenia, [STATUS.md](STATUS.md) stan. Następny krok to odbiór UI-28 i sprawdzenie braków w [TASKS.md](TASKS.md). Nie dołączać brył do publikacji bez potwierdzonych praw.
