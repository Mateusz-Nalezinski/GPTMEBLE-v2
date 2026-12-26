# Kolejka zadań

| ID | Priorytet | Zadanie | Tryb | Stan / odbiór |
|---|---|---|---|---|
| HYB-01 | P0 | Praca na main zgodnie z decyzją właściciela | ChatGPT/Codex | PR #2 scalony |
| HYB-02 | P0 | Import JSON szablonu projektu | Instant + CI | wdrożenie do weryfikacji |
| HYB-03 | P0 | CI i Pages z main | Codex/Actions | sprawdź Actions dla HEAD main |
| HYB-04 | P0 | Wymagany PR, check CI i reguły środowiska Pages | właściciel | oczekuje weryfikacji ustawień |
| UI-01 | P1 | Odbiór kuchni, okapu, narożników i oklein zgodnie z PRODUCT.md | właściciel + AI | do odbioru wizualnego |
| DATA-01 | P1 | Dane okuć odseparowane od kodu i ich walidacja | Instant + Codex | do zaprojektowania; dokumentacja producentów |
| UI-02 | P2 | Uproszczone okucia, widok montażowy, pomieszczenie 3D | Codex/Antigravity | po odbiorze UI-01 |
| UI-03 | P1 | Kuchnia L, słupki bez kolizji z wiszącymi, wieńce i mocowanie blend | ChatGPT | implementacja, Node 134/134; do odbioru WebGL i montażu; patrz PRODUCT.md |
| UI-04 | P1 | Wybór ściany na rzucie, przeciąganie pojedynczych modułów i blokada nakładania | ChatGPT | wdrożone do odbioru na urządzeniu, app/app.js, app/viewport.js, app/style.css, tests |
| UI-05 | P1 | Cztery widoki ścian, niezależny ruch XY i wybór piętra zabudowy | ChatGPT | do odbioru na telefonie, pozostały ściany wewnętrzne, dokładne obrysy narożne i otwieranie |
| UI-06 | P0 | Bezpośrednia elewacja i niezależne moduły na czterech ścianach | ChatGPT | implementacja do odbioru; testy regresji północ/południe, stary zapis, dodawanie i blat; CI w Draft PR |

| UI-07 | P1 | Osobne dodawanie mebli i modułów kuchennych | ChatGPT | implementacja na main; CI i odbiór oczekują |

Nowe zadanie: ID, cel, kryterium odbioru, stan, właściciel/sesja i pliki. Szczegóły produktu wyłącznie w PRODUCT.md. Nie zaznaczaj odbioru bez właściciela.



UI-03: kryterium: przykład L z dwoma niezależnymi elewacjami, poprawne położenie słupka, wspólny obrys blatu/cokołu, dno 600 i wieniec górny 564 dla płyty 18 mm, montaż blendy ze wskazaniem boku. Pozostałe: dowolne kąty/odbicie układu, rzeczywiste mocowania producenta i odbiór właściciela.

UI-04 · Do weryfikacji na telefonie i przy wczytaniu starszych układów. Pozostaje symulacja ruchu frontów, obrysy uchwytów i ciągła kontrola przeszkód między osobnymi meblami.
