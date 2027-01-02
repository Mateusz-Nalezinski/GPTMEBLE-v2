# Przekazanie · QA36 · 02.01.2027

Rezerwacja zwolniona. Zmiany na podstawie 7fff6d6, kod [eb92e8b](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/eb92e8bdaa16ebb81cba99e70df2744174757e76). Poprawki dotyczą ruchu skrzydeł i szuflad, walidacji wierceń, położenia kuchni L, komunikatów i widoczności okuć. Zmienione pliki w app oraz tests pokazuje commit. Opisy i porównania w TASKS.md, zasady w PRODUCT.md.

- Node 289/289 w tym 11 nowych prób QA36. Osobno tests/kitchen-browser.test.cjs 1/1 z Chromium 158 i WebGL2 SwiftShader. Adapter Playwright zwrócił HTML po wykonaniu testu zamiast flagi dump-dom niedostępnej w użytym wydaniu headless. Bez pominiętych asercji.
- Próby HTTP w Chromium obejmowały oba komunikaty blokujące, import po błędzie, przykład kuchni, start klapy gazowej, trzy narożniki i podgląd okuć bez frontów. Po zmianach wykonano próby celowane. Pełne 377 kontroli dotyczy wcześniejszego audytu.
- Kolejny zakres to UI-35 w TASKS.md oraz sprawdzenie fizyczne okuć. Prześwit i ruch w podglądzie nie potwierdzają poprawności montażu.
