# Kolejka zadań GPTMEBLE V2

Jedyny rejestr zadań, problemów i odbiorów. Kryteria produktu zawiera [PRODUCT.md](PRODUCT.md). Wyniki automatyczne i akceptacja właściciela to odrębne etapy.

| ID | Priorytet | Zadanie i kryterium | Wykonawca | Stan i pozostałe prace |
|---|---|---|---|---|
| UI-12 | P0 | Mebel własny z płyt, pozycje i wymiary w 2D, ruch w 3D, formatki i wymiana JSON | ChatGPT | Kod [439a281](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/439a281cad9e165db68cb9d87e71e7846419e029) w [PR #5](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/pull/5). Lokalnie 174/174. Naprawiono wybór płyty z listy i pod zasłaniającą ją płytą, styki po zmianie obrysu i kopię na ścianie. Zweryfikowano zapis, odczyt, CSV, WebGL i Canvas. Do odbioru na urządzeniu. Płyty osiowe, łączenia i okucia ręczne. |
| UI-11 | P0 | Jeden edytor frontu, przeciąganie płyt i zmiana wymiarów w 2D zgodna z 3D i formatkami | ChatGPT | Kod [9d6c63a](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/commit/9d6c63a15328abfa541dbc1a616c71ef56bc1497) na develop. Lokalne 167/167. Usunięto zapis ze skrótu oraz nakładanie się etykiet na opis drugiego rzędu i przyciski widoku. Uzupełniono kontrolę pozycji sąsiada. Do odbioru na urządzeniu, w tym z klawiaturą ekranową. Właściciel zlecił publikację całości w [PR #5](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/pull/5). |
| UI-10 | P0 | Zgodność modelu 2D i 3D po zmianie kamery, ściany, skali i zaznaczenia | ChatGPT | Opublikowano w 4bf6945. Kod 8319790 i cb763a9 w app/app.js, app/viewport.js, app/three.min.js i tests. Testy projekcji, Canvas i ruchu w 3D do obrysu pokoju w czterech kierunkach przeszły. Po przesunięciu zachowane położenie sąsiada. Odbiór na urządzeniu pozostaje otwarty. |
| UI-09 | P1 | Czytelne menu projektu, zestawienia, powiadomienia i praca dotykowa | ChatGPT | Opublikowano w 4bf6945. Kod 8319790 i cb763a9 w app/index.html, app/style.css, app/app.js i tests. Poprawiono nakładanie przycisków, wyłączanie opcji w historii, ponowną edycję po kolizji, tryb po imporcie i edycję ukrytego piętra. Sprawdzono w Chromium. Pozostaje odbiór na urządzeniu. |
| UI-08 | P1 | Zgodny z planem kierunek elewacji i bezpośrednia edycja kuchni | ChatGPT | Podstawa 4b3d1f1, rozszerzenie w UI-10. Do odbioru na własnym projekcie. |
| UI-07 | P1 | Osobne dodawanie mebli i szafek z poziomu pomieszczenia | ChatGPT | Wdrożone w kodzie. Do odbioru. |
| UI-06 | P0 | Niezależne moduły na czterech ścianach i odczyt starszego zapisu | ChatGPT | Testy przechodzą. Do odbioru na starszych plikach właściciela. |
| UI-05 | P1 | Przesuwanie w dwóch osiach, wybór piętra i kontrola przeszkód | ChatGPT | Ruch i filtry sprawdzone. Pozostają kolizje ze ścianami wewnętrznymi, dokładne obrysy narożne i otwieranie. |
| UI-04 | P1 | Wybór ściany i ruch pojedynczej szafki przy sąsiedzie | ChatGPT | Sprawdzono w WebGL 2. Pozostają obrysy uchwytów i ciągła kontrola przeszkód między meblami. |
| UI-03 | P1 | Kuchnia L, słupki, wieńce i mocowanie blend | ChatGPT | Przykład L i dwa ramiona w testach. Do odbioru styk blatów i cokołów, dno 600 i wieniec 564 przy płycie 18 mm oraz mocowania według producenta. Pozostają dowolne kąty i odbicie układu. |
| UI-02 | P2 | Uproszczone okucia, widok montażowy i pomieszczenie 3D | Codex / Antigravity | Po UI-01. Linie ścian i otworów są widoczne na podłodze. Pozostaje wysokość i geometria przestrzenna pomieszczenia oraz pełne przesłanianie w trybie bez WebGL. |
| UI-01 | P1 | Odbiór kuchni, okapu, narożników i oklein według PRODUCT.md | Właściciel + AI | Do odbioru wizualnego i technicznego. |
| HYB-01 | P0 | Integracja na develop i wydania z main | ChatGPT / Codex | PR #2 scalony wcześniej. Od 27.12.2026 obowiązuje develop i zgoda właściciela przed scalaniem. |
| HYB-02 | P0 | Import JSON szablonu projektu | Instant + CI | Testy importu i ochrony poprzedniego projektu przechodzą. Pozostaje odbiór. |
| HYB-03 | P0 | Testy PR i publikacja Pages | Codex / Actions | PR #4 scalony za zgodą właściciela. [Wdrożenie 4bf6945](https://github.com/Mateusz-Nalezinski/GPTMEBLE-v2/actions/runs/52026294943) sprawdzone pod oboma adresami. Osobna publikacja develop wymaga zmiany procesu wdrożenia. |
| HYB-04 | P0 | Wymagany PR, aktualny wynik CI i reguły środowiska Pages | Właściciel | Oczekuje weryfikacji ustawień. |
| DATA-01 | P1 | Wydzielenie i walidacja danych okuć | Instant + Codex | Do zaprojektowania na podstawie dokumentacji producentów. |
