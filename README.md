# GPTMEBLE V2

**v0.1.0-ui-prototype — do odbioru właściciela.**

Prywatny projekt UI First: prosty edytor pomieszczeń, mebli i korpusów. To prototyp interakcji, nie program do produkcji.

## Uruchomienie

Otwórz `app/index.html` w aktualnej przeglądarce. Nie potrzeba instalacji, serwera ani konta. Three.js do widoku 3D jest w zestawie. Przykładowy projekt szafy uruchamia się od razu.

- Wybierz Mebel → Korpus lub Nowy → Pojedyncza szafka. Wybierz miejsce, przeznaczenie i wymiary; przełącz tryb zaawansowany, aby zmienić konstrukcję. Ustawienia korpusu pozwalają wrócić do edycji. Schematy sprzętów nie są dokumentacją montażową.
- Kliknij wolne pole i wybierz kafelek Półka, Przegroda, Szuflady, Drążek lub Front.
- W kreatorze szuflad ilość i typ frontu dotyczą zestawu; kliknij konkretną szufladę na rysunku, aby edytować jej ustawienia. Przeciągaj krawędź albo kliknij wymiar. GTV/Blum i warianty na dole są demonstracyjnym doborem rodziny. Dla GTV skrzynka płytowa na prowadnicach kulkowych ma niezależną wysokość boku; Metalbox pokazuje cztery wysokości metalowych boków i opcjonalny domyk. Dla Blum TANDEM wybiera się pełny/częściowy wysuw i grubość boku (sprzęgło lub bolce w zaawansowanych), MOVENTO — klasę obciążenia i cieńszy bok 16 mm, a METABOX — wysokość, reling/BOXSIDE i opcjonalny BLUMOTION. Zatwierdzenie zapisuje cały zestaw; dwuklik szuflad w korpusie otwiera ponowną edycję.
- Kliknij półkę, szuflady lub front, aby zobaczyć pasujące kafelki. Przeciągnij krawędź podziału albo wpisz jej położenie. Przycisk Pokaż wnętrze / Pokaż fronty przełącza widok.
- Przejdź do Mebel lub Pomieszczenie; dwuklik otwiera edycję elementu.
- W 3D przeciągnij, aby obrócić model. Kółko przybliża, prawy przycisk przesuwa. Na telefonie użyj dwóch palców do przybliżania i przesuwania. Kliknij półkę lub front, żeby wyświetlić kafelki. Przy braku WebGL 2 pozostaje prosty podgląd. Zapis i odczyt używają lokalnego JSON. Autozapis przechowuje ostatni projekt w tej samej przeglądarce; nowy projekt lub import zastępuje kopię. Zachowuj osobne pliki JSON na dłużej.

## Testy

Node.js 24 (bez instalowania zależności):

```sh
node --check app/drawers.js
node --check app/cabinets.js
node --check app/viewport.js
node --check app/app.js
node --test tests/prototype.test.cjs
```

Testy uruchamiają oryginalny JS w kontrolowanym środowisku z atrapą DOM/Canvas; sprawdzają zdarzenia i stan, nie wygląd ani dokładność konstrukcyjną. Odbiór wizualny należy wykonać w prawdziwej przeglądarce.

## Pochodzenie

Trzy pliki aplikacji odzyskano bez zmian treści z archiwum wdrożenia prywatnego prototypu (commit źródłowy `c8b7af5dec097bb008ba37f4421c38d2e0dc5e99`). Przeniesiono je z `dist/` do `app/`. Nie kopiowano konfiguracji hostingu, katalogów producentów ani kodu ze starego repozytorium.

Założenia i kryteria odbioru: [PRODUCT.md](PRODUCT.md). Zasady pracy: [AGENTS.md](AGENTS.md).

**Dane próbne. Nie zamawiaj na ich podstawie materiałów ani okuć i nie używaj ich do produkcji.**

## Rozwój hybrydowy

Pracujemy na develop; stabilne main zmienia się wyłącznie po zatwierdzonym PR.
Zacznij od [AGENTS.md](AGENTS.md), [STATUS.md](STATUS.md), [TASKS.md](TASKS.md) i [HANDOFF.md](HANDOFF.md).
Uruchom `node scripts/check.cjs` (Node 24, bez npm).
Przykładowe rozszerzenie JSON i kontrakt: [app/extensions/README.md](app/extensions/README.md).
W GitHub Actions powstaje artefakt aplikacji; po udanym deploy preview jest w ścieżce /dev/. Zapis lokalny preview jest oddzielony od stabilnej aplikacji.
