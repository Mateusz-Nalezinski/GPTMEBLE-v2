# GPTMEBLE V2

**v0.1.0-ui-prototype — do odbioru właściciela.**

Prywatny projekt UI First: prosty edytor pomieszczeń, mebli i korpusów. To prototyp interakcji, nie program do produkcji.

## Uruchomienie

Otwórz `app/index.html` w aktualnej przeglądarce. Nie potrzeba instalacji, serwera ani konta. Lokalna biblioteka Three.js obsługuje wspólny model 2D i 3D. Przykładowy projekt szafy uruchamia się od razu.

- [Otwórz klapę gazową GTV w 3D](https://mateusz-nalezinski.github.io/GPTMEBLE-v2/?demo=gas). Pierwsze otwarcie pokazuje szafkę wiszącą z otwartą klapą. Wybierz „Pokaż wnętrze”, aby zobaczyć mechanizm w pozycji zamkniętej. Przykład ma własny zapis w przeglądarce. Pokazane zawiasy są poglądowe.
- **GPTMEBLE Lite · GTV**. [Otwórz szafkę AXIS PRO w 3D](https://mateusz-nalezinski.github.io/GPTMEBLE-v2/?demo=gtv). Na stronie modele pobierają się automatycznie po wyborze okucia GTV. Przykład ma własny zapis. Potrzebujesz WebGL 2 i obsługi DecompressionStream gzip. Przy uruchomieniu z dysku użyj lokalnego serwera HTTP w katalogu app albo zaimportuj plik w **Zestawienia → Okucia → Modele 3D GTV**. ZIP i własne pliki są opcjonalne. Przy braku modelu pozostaje schemat. Szczegóły w [PRODUCT.md](PRODUCT.md).
- Kliknij nazwę projektu, aby otworzyć plik JSON lub utworzyć projekt. Wypróbuj **Nowy projekt → Przykłady i wzorce → Kuchnia L**.
- Wybierz **Pomieszczenie** i kliknij nazwę ściany. Dwuklik szafki otwiera jej wnętrze. W 2D kółko myszy lub dwa palce zmieniają skalę. Przeciągnij tło po powiększeniu. Naciśnij wartość procentową, aby przywrócić cały widok.
- W **Pomieszczeniu** kliknij od razu rodzaj szafki, np. **Dolna**, **Wisząca**, **Wysoka** lub **Narożna**. Po zatwierdzeniu program znajdzie wolne miejsce. W 2D i 3D przeciągnij szafkę, aby ją przesunąć. W zestawie kuchennym **Obróć szafkę** oddziela i obraca wskazany element, a **Obróć zestaw** obraca całość.
- Kliknij dwukrotnie lub stuknij dwa razy widoczną krawędź prostokątnej formatki w **Korpus → 2D** albo w 3D. Powtórzenie przywraca poprzedni stan oklejenia.
- Kliknij nazwę w **Zestawienia → Formatki** albo zaznacz płytę w 3D i użyj przycisku w lewym panelu. Możesz ustawić materiał, obrócić słoje i zmienić oklejenie poszczególnych krawędzi. Wymiary korpusu nadal zmienisz w jego ustawieniach.
- W **Otwory i frezowanie** wybierz stronę płyty. Wpisz pozycję i wymiary w mm, kliknij **Dodaj otwór** lub **Dodaj frez prostokątny**, następnie **Zapisz**. Rysunki znajdziesz w **Montażu**. Współrzędne U i V liczymy od lewej i od dołu, patrząc na wybraną stronę od zewnątrz.
- W **Zestawieniach** są też okucia, instrukcja montażu i wycena.
- Wybierz Nowy projekt → Pojedyncza szafka. Wybierz miejsce, przeznaczenie i wymiary; przełącz tryb zaawansowany, aby zmienić konstrukcję. Ustawienia korpusu pozwalają wrócić do edycji. Schematy sprzętów nie są dokumentacją montażową.
- W **Korpus → 2D** przeciągnij bok, górę albo dół. Kliknij wymiar, aby wpisać dokładną wartość w mm, np. 600,5. Enter zatwierdza, Esc anuluje. Na ścianie lub w widoku mebla chwyć zielony uchwyt zaznaczonej szafki.
- Kliknij wolne pole i wybierz kafelek Półka, Przegroda, Szuflady, Drążek lub Front. **Front** i **Edytuj front** otwierają ten sam panel. Ustaw rodzaj frontu i sposób otwierania, sprawdź podgląd i zatwierdź.
- Kliknij szufladę na rysunku, żeby zmienić jej ustawienia. Przeciągnij krawędź albo kliknij wymiar. Liczba szuflad i rodzaj frontu dotyczą całego zestawu. Dwuklik w korpusie otwiera ponowną edycję.
- Kliknij półkę, szuflady lub front, aby zobaczyć pasujące kafelki. Przeciągnij krawędź podziału albo wpisz jej położenie. Przycisk Pokaż wnętrze / Pokaż fronty przełącza widok.
- Przejdź do Mebel lub Pomieszczenie; dwuklik otwiera edycję elementu.
- W 3D przeciągnij tło, aby obrócić model. Przycisk 2D przywraca rzut bez perspektywy. Kółko przybliża, prawy przycisk przesuwa. Na telefonie użyj dwóch palców do przybliżania i przesuwania. Kliknij półkę lub front, żeby wyświetlić kafelki. Przy braku WebGL 2 pozostaje prosty podgląd. Zapis i odczyt używają lokalnego JSON. Autozapis przechowuje ostatni projekt w tej samej przeglądarce; nowy projekt lub import zastępuje kopię. Zachowuj osobne pliki JSON na dłużej.

## Szuflady i mocowania

- Wybierz **Szuflady** i ustaw system. Program dobiera najdłuższe prowadnice mieszczące się w głębokości wnęki. Możesz je skrócić w **Ustawienia zaawansowane → Długość prowadnic**.
- Gdy szuflada się nie mieści, sprawdź komunikat przy podglądzie. Zmień podział, wariant lub długość prowadnic. Jeśli wysuw blokuje ściana lub inny mebel, możesz też przesunąć szafkę. Zatwierdzenie będzie dostępne po usunięciu kolizji.
- Dno, tył i pozostałe części płytowe mają własne formatki. Metalowe boki, profile i szyny znajdziesz w okuciach. W **Montażu** i na **Formatce** krzyżyk oznacza oś mocowania. Gdy brakuje średnicy lub głębokości, dobierz wiertło i ogranicznik według instrukcji konkretnego kompletu. Przed wierceniem sprawdź szablon i stronę płyty.
- Nowe drzwi mają domyślnie GTV INHC 2BAG. Dla nałożenia 15 mm sprawdź szablon, program nie generuje niepotwierdzonych wierceń. Blum jest tymczasowo wyłączony. Wczytanie starszego projektu zachowuje dotychczasowe okucia. Zmiana na GTV jest opcjonalna i wymaga zatwierdzenia.

## Edycja gotowej szafki

- Wybierz szafkę i kliknij **Edytuj płyty**. Wskaż płytę na rysunku albo na liście. Możesz zmienić jej wymiary, położenie, słoje i oklejenie. Półka i przegroda dzielą pole. Do swobodnego dodawania służy **Inna płyta**.
- **Gotowe** przywraca poprzedni widok. Zmiany zapisują się w trakcie pracy. Cofanie działa po każdej operacji. Położenie szafki i wyposażenie pozostają w projekcie.
- **Wymiaruj** na rysunku 2D włącza lub wyłącza dodatkowe odległości w mm. Przybliż rysunek, gdy w polu brakuje miejsca na opis. W 3D podczas zmiany płyty widać aktualne wymiary A × B × grubość.
- W pomieszczeniu włącz **Podnoś** albo przytrzymaj Shift i przeciągnij mebel w pionie. Na widoku ściany przeciągnij bezpośrednio w górę lub w dół. Możesz też wpisać wartość **Od podłogi**. Podczas ruchu widać odstępy po bokach oraz nad i pod meblem.

## Narzędzia widoku i sprzęt

- W 3D wskaż płytę i wybierz **Ukryj** po prawej. Na rzucie pokoju możesz tak samo odsłonić dolne szafki pod blatem. W **Edytuj płyty → Z góry** ukryjesz pojedynczą płytę. Przez półprzezroczysty element można klikać. Przywróć go przez **Pokaż** albo **Pokaż wszystko**.
- W 2D kliknij **Pomiar** i wskaż dwa punkty albo przeciągnij linię. Shift trzyma poziom lub pion, Alt pomija przyciąganie. Esc kończy mierzenie. **Usuń pomiary** czyści bieżący rzut. Widoczność i linie są tymczasowe i pozostają poza zapisem projektu.
- Na poziomie **Korpus** wybierz **＋ Sprzęt** lub nazwę urządzenia. Ustaw osobno wymiary części wewnętrznej i panelu zewnętrznego. W 2D przeciągnij sprzęt, dwuklikiem otworzysz jego wymiary. Gdy zasłaniają go drzwi, kliknij **Pokaż wnętrze**. Wzory są poglądowe. Sprawdź instrukcję montażu wybranego modelu.
- W 3D kliknij środek frontu szuflady w korpusie. **Wysuń szuflady** i **Wsuń szuflady** sterują całym zestawem w wybranej szafce, również w pomieszczeniu.
- W pomieszczeniu 3D sąsiednie krawędzie przyciągają się z odległości do 25 mm. Alt pozwala ustawić odstęp ręcznie. Przy zbyt dużym cofnięciu cokołu program zatrzyma go przy nóżkach.

## Blaty i cokoły

1. Wskaż pierwszą szafkę dolną. Dla kilku szafek wybierz **Zaznacz kilka** i kliknij pozostałe w tym samym rzędzie. Ponowne kliknięcie wyłącza szafkę z wyboru.
2. Wybierz **Dodaj blat** albo **Dodaj cokół**. Dla cokołu wybierz szafki na nóżkach. Dla blatu możesz wybrać 600, 900 lub 1200 mm głębokości albo wpisać własny wymiar. Domyślna grubość wynosi 38 mm.
3. Aby dodać element bez wybierania szafek, użyj kafelka **Blat** lub **Cokół** w pomieszczeniu. Zaznacz go, aby zmienić wymiary, wysokość i materiał albo przeciągnąć w inne miejsce. Na rzucie warstwa **Blaty i cokoły** ułatwia wskazanie elementu nad lub pod szafkami.
4. Przy przesuwaniu szafek osobno utworzony blat lub cokół zachowuje położenie. Dotychczasowe automatyczne elementy w starych projektach i przykładach nadal działają według zapisanych ustawień.

## Mebel własny

1. W menu projektu wybierz **Nowy projekt → Mebel własny**. W istniejącym pomieszczeniu użyj bezpośrednio kafelka **Mebel własny**. Podaj szerokość, wysokość i głębokość obrysu w mm.
2. Spróbuj kolejno dodać lewy i prawy bok, dno, górę, półkę i plecy. Przy obrysie 600 × 720 × 510 mm oraz bokach 18 mm półka ma szerokość 564 mm. Po dodaniu pleców 3 mm i potwierdzeniu skrócenia płyt ma głębokość 507 mm. **Inna płyta** pozwala wpisać własne wymiary, ułożenie i odległości.
3. Wybierz płytę na rysunku lub na liście pod kafelkami. Przeciągnij ją w widoku z przodu, z boku albo z góry. Zielone uchwyty zmieniają rozmiar. Kliknięcie liczby otwiera pole wymiaru. Aby zmienić cały mebel, wybierz **Obrys mebla**.
4. W **2D → Przód** kliknij **+** w prostokątnej wnęce między pionowymi płytami. Wybierz **Front** lub **Szuflady**. W pustym polu możesz też wstawić półkę lub przegrodę. Przesunięcie półki dopasuje wyposażenie do nowego wymiaru. Kafelek **Płyty** przywraca narzędzia do budowy mebla. **Płyta czołowa** to samodzielna formatka bez mechanizmu otwierania.
5. W **3D** zaznacz płytę. Strzałkami zmienisz dwa wymiary formatki. Przeciągnij strzałkę albo kliknij ją i wpisz wymiar w mm. Grubość możesz ustawić w **Edytuj**. Przy WebGL przeciąganie samej płyty przesuwa ją, a przeciąganie tła obraca widok.
6. W 2D strzałki na klawiaturze przesuwają zaznaczoną płytę o 1 mm, z Shift o 10 mm. Alt podczas przeciągania wyłącza przyciąganie. **Powiel** i **Usuń** mają skróty Ctrl+D i Delete.
7. Wybierz płytę i spójrz na rysunek w panelu **Formatka**. Kliknij środek, żeby obrócić słoje o 90°. Klikaj podpisane krawędzie, żeby wyłączyć lub przywrócić oklejanie. Zielony znak ✓ oznacza obrzeże, czerwona linia przerywana oznacza surową krawędź. Nowe płyty mają zaznaczone wszystkie cztery krawędzie. Kopie zachowują ustawienia oryginału.
8. W **Edytuj** zmienisz materiał, ułożenie i wymiary. Sprawdź **Zestawienia → Formatki**. Łączniki płyt i zgodność proponowanych okuć z konstrukcją wymagają sprawdzenia.

Gotowy projekt do ćwiczeń znajdziesz w **Nowy projekt → Przykłady i wzorce → Regał z płyt**. Przed jego otwarciem zapisz własną pracę do pliku.

## Testy

Node.js 24 (bez instalowania zależności):

```sh
node scripts/check.cjs
```

Skrypt sprawdza składnię, rozszerzenia, model, obsługę edytora w Node.js i zgodność zapisu. Sprawdzenie wyglądu i działania w przeglądarce wykonuje właściciel.

## Pochodzenie

Trzy pliki aplikacji odzyskano bez zmian treści z archiwum wdrożenia prywatnego prototypu (commit źródłowy `c8b7af5dec097bb008ba37f4421c38d2e0dc5e99`). Przeniesiono je z `dist/` do `app/`. Nie kopiowano konfiguracji hostingu, katalogów producentów ani kodu ze starego repozytorium.

Założenia i kryteria odbioru: [PRODUCT.md](PRODUCT.md). Zasady pracy: [AGENTS.md](AGENTS.md).

**Dane próbne. Nie zamawiaj na ich podstawie materiałów ani okuć i nie używaj ich do produkcji.**

## Rozwój hybrydowy

Pracujemy na `main`. Zacznij od AGENTS.md, PRODUCT.md, TASKS.md, STATUS.md i HANDOFF.md.
Uruchom `node scripts/check.cjs`. Kontrakt rozszerzeń jest w app/extensions/README.md.
GitHub Actions sprawdza kod i publikuje stronę z `main`. Gdy reguły GitHuba wymagają PR, jego bazą jest bieżące `main`. Adres `/dev/` zawiera kopię wydania z osobnym autozapisem.
