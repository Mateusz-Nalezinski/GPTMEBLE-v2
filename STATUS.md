UI-05 · wdrożono rzut XY i cztery widoki ścian. Test Chrome i publikacja w Actions dla main.

# Aktualny tryb pracy · 26.12.2026

Praca i publikacja z main. PR #2 scalony w 65f62af. UI-04 przeszło 140/140 testów na PR. Rezerwacja wolna. Aktualny wynik publikacji w GitHub Actions dla HEAD main.

## Historia przed przejściem na main

# Stan prac (2026-12-25)

- Produkt: patrz PRODUCT.md; prototyp UI, przed odbiorem właściciela.
- Punkt wyjścia main: 50c323286c05fdf2fa4a80a9576c811282ed2897; 119/119 testów Node 24 lokalnie.
- Zawartość: korpusy, fronty, szuflady, AGD schematyczne, narożniki, obrzeża, okap, 3D i zapisy JSON V2. Nie potwierdzono poprawności produkcyjnej.
- Rozwój: develop, Draft PR do main; status CI sprawdzaj na karcie Checks konkretnego SHA.
- Ochrona: API pokazało main jako protected:false i brak rulesetów. Endpoint szczegółowy odmówił odczytu. Właściciel powinien włączyć wymaganie PR oraz aktualnego CI; nie zmieniamy konfiguracji z poziomu kodu.
- Wersja rozwojowa: artefakt Actions oraz docelowo /dev/ w Pages, o ile środowisko github-pages dopuszcza develop. Stabilna aplikacja z main w katalogu głównym. Nie uznawaj publikacji za dokonaną bez udanego deploy.

- System hybrydowy: 130/130 testów lokalnych Node 24 (w tym 11 nowych), walidacja przykładu PASS. Lokalny Chromium nie uruchamia się (brak binarnego /usr/lib/chromium/chromium); rzeczywisty smoke test należy sprawdzić w CI.


- 26.12.2026 · UI-03: układ L i dwa widoki ścian, rezerwacja słupków, wieńce wpuszczane oraz schemat mocowania blend. `node scripts/check.cjs` 134/134 testów, walidacja przykładu PASS, Node 24.24.0. Chromium lokalnie niedostępny (brak binarnego w /opt/codex/browsers/chromium); CI i odbiór rzeczywistego 3D nadal wymagane. Wzorce próbne zachowane.

- 26.12.2026 · UI-04, develop. Wybór ścian i niezależne przesuwanie. CI c47d4ea 139/139, w tym Chrome WebGL2. Po dodaniu przenoszenia między ścianami lokalnie 139 PASS, 1 pominięty z braku Chrome. Końcowy wynik w Actions.

- UI-06: poprawiono edycję ściany i indywidualne przenoszenie modułów. Kod na develop zgodnie z bieżącą instrukcją użytkownika; main bez zmian. Rzeczywisty Chrome lokalnie niedostępny, test przeglądarkowy w CI PR.
- UI-06: lokalnie node scripts/check.cjs — 147 zaliczonych, 1 pominięty (brak Chrome), 0 błędów; walidacja rozszerzenia przeszła.
