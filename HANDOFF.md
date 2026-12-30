# Przekazanie · UI-30 · 29.12.2026

Kod [b1139e0](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/b1139e0606150dd4c13655f71a3cf5b42b1e2bfe) na podstawie 28fedfb. Właściciel zlecił publikację na main. Rezerwacja zwolniona.

- app/gtv, gtv-library.js, gtv-cad.js i scripts/gtv-lite.py obsługują modele Lite. app/fitting-access.js, drawers.js, fronts.js, index.html i style.css ograniczają wybór marki, zachowując obliczenia starych projektów. Zasady w [PRODUCT.md](PRODUCT.md), obsługa w [README.md](README.md).
- node scripts/check.cjs lokalnie 259/259. W tests/prototype.test.cjs testy aktywnej konfiguracji GTV i osobno dotychczasowych funkcji obu marek. W tests/gtv-assets.test.cjs kontrola geometrii po dekodowaniu. Powtórne generowanie identyczne bajtowo. Poza repo porównano pozycje trójkątów i granice każdej części ze wzorcem oraz dobór dla 217 wariantów. Bez odbioru WebGL i warsztatowego.
- Następne kroki w [TASKS.md](TASKS.md) pod UI-28, UI-29 i DATA-02. Nie włączać Blum przy uzupełnianiu GTV.
