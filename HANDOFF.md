# Przekazanie · UI-31 · 30.12.2026

Kod [2a42c59](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/2a42c59ab8c327bf596d0234bf0ad6652d21f76f), podstawa develop 835fff5. Rezerwacja zwolniona. Zgodnie z dyspozycją właściciela prace UI-31 tylko na develop.

- W app zmieniono drawer-build.js, gtv-cad.js, gtv-library.js, gtv/, fronts.js, fitting-plan.js, panels.js, viewport.js, app.js oraz index.html. Generator offline w scripts/gtv-lite.py. Do Git trafiają tylko modele Lite.
- node scripts/check.cjs — 264/264 lokalnie. tests/gtv-assets.test.cjs sprawdza 222 pliki Lite i próbki płyt ze 114 złożeń, tests/prototype.test.cjs sprawdza rozkrój, styki, osie i ruch. Bez odbioru w przeglądarce ani montażu próbnego.
- [PRODUCT.md](PRODUCT.md) opisuje zasady i karty. Następne kontrole w [TASKS.md](TASKS.md) pod UI-31, DATA-04 i DATA-05. Zachować blokadę nowych rozwiązań Blum.
