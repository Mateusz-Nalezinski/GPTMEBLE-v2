# GPTMEBLE V2 — kontrakt produktu

Wersja robocza: v0.1.0-ui-prototype. Status: do odbioru właściciela; test techniczny nie jest akceptacją produktu.

## Cel
W zwykłej przeglądarce osoba bez doświadczenia stolarskiego projektuje pomieszczenie i meble, a po wdrożeniu i zweryfikowaniu silników uzyskuje dokumentację wykonawczą. Prostota wygrywa z liczbą funkcji.

## Zasady interfejsu
- Trzy poziomy: pomieszczenie → mebel → korpus. Można rozpocząć od samej szafki.
- Duży centralny widok; po lewej graficzne kafelki zależne od zaznaczenia. Bez stałego drzewa, wielu paneli i pływających palet.
- Kliknięcie wolnej przestrzeni pozwala dodać wyposażenie. Podziały tworzą nowe pola; szybkie przeciąganie i dokładne wymiary uzupełniają się.
- Hierarchiczna nawigacja, jeden model projektu dla wszystkich widoków, cofanie/ponawianie i zapis/odczyt.
- Domyślna płyta 18 mm, szczeliny 3 mm; techniczne opcje w Zaawansowanych. Automatyczny dobór okuć docelowy, ręczny jako opcja zaawansowana.
- Polski domyślnie, przygotowanie do wielu języków. Tłumaczenie EN prototypu jest częściowe.
- Interfejs własny, inspirowany prostotą programów CAD i konfiguratorów, bez kopiowania ich wyglądu.

## Zakres docelowy i stan prototypu
| Obszar | Prototyp UI | Docelowo po akceptacji |
| --- | --- | --- |
| Pomieszczenie | Obrys prostokątny, ściany, otwory, przesuwanie i obrót mebli | Dowolne obrysy, precyzyjny rzut, kolizje i rozmieszczenie |
| Mebel | Kilka korpusów, wymiary, materiał, blendy i cokoły jako parametry | Złożone zabudowy, blaty, połączenia, szablony |
| Korpus | Klikalne pola, półki, przegrody, drążki, szuflady i fronty; kreator szuflad z edycją bezpośrednio na rysunku | Weryfikowana geometria i konstrukcja |
| Fronty | Wybór rodzaju, schemat widoczności | Zwykłe, wpuszczane, półnakładane, klapy, łamane, przesuwne, uchwyty/TIP-ON; poprawny ruch i mocowania |
| Okucia | Przykładowe rodziny, bez rzeczywistego doboru | Weryfikowane modele i katalogi producentów, auto/ręczny dobór, BOM, wiercenia |
| 3D | Aksonometria Canvas, bez rzeczywistego silnika 3D | Spójny model 3D, ruch, przekroje, kolizje |
| Produkcja | Demonstracyjne formatki, montaż, wycena i CSV | Zweryfikowane wymiary, wiercenia, oklejanie, BOM, montaż, wycena, eksport |
| AI | Brak integracji | Udokumentowany, wersjonowany format parametryczny; import modeli/projektów generowanych przez GPT z opisu, rysunku lub wizualizacji, własne biblioteki i eksport |

## Kreator szuflad — decyzje właściciela
- Jedno okno kontekstowe: liczba, osadzenie frontu (nakładany / wpuszczany / za drzwiami), otwieranie (uchwyt / naciśnięcie / chwyt za krawędź) i rozwiązanie GTV/Blum. Bez listy „Edytowana szuflada”: kliknięcie frontu na rysunku wybiera jedną szufladę, kliknięcie tła lub „Wszystkie” przywraca ustawienia zestawu. Granice przeciągane; kliknięcie wymiaru pozwala wpisać wysokość. Zmiana liczby wyrównuje fronty. Zakres ilości 1–12 (zachowana zgodność z poprzednim formularzem), z demonstracyjną kontrolą dostępnej przestrzeni.
- Jeden model danych: `drawerConfig.version=1` w liściu projektu V2, rodzaj frontu i wiersze z wagą wysokości oraz intencją systemu/otwierania. Starsze liście `count/system` odczytywane bez nadpisywania pliku. Zatwierdzenie jest jedną operacją undo/redo; anulowanie nie zmienia projektu. Formatki, 2D i schemat 3D korzystają z tej samej geometrii frontów.
- Domyślna płyta 18 i szczelina 3 mm. Nakładany front dochodzi do obrysu korpusu lub osi wspólnej przegrody, minus odpowiedni luz: pełny na wolnej krawędzi, połowa przy wspólnym podziale / sąsiednim module zabudowy; wpuszczany: światło pola minus szczelina po obu stronach. Dla samodzielnego 600 mm: 594 mm nakładany / 558 mm wpuszczany; dwustronne sąsiedztwo modułów: 597 mm nakładany. Sąsiedztwo modułów przyjęto wg kolejności korpusów. Wewnętrzny front za drzwiami ma tylko poglądowe wymiary, zależne docelowo od systemu.
- Chwyt przy obniżonym froncie ma osobną szczelinę (próbne 30 mm, regulowane 15–60 mm); nie jest domyślną szczeliną 3 mm. Minimalna wysokość frontu 45 mm to wyłącznie ograniczenie demonstracji. Luz aktywacji P2O w głąb nie jest szczeliną między frontami. Ilustracje są oryginalnymi schematami konstrukcji, nie kopiami modeli producenta.
- Warianty katalogowe: dostarczone GTV 2025 s. 160–233 i Blum 2027/2028 s. 194–195, 252–253, 296–297, 348 i 402–415; AXIS PRO P2O (wszystkie 5 wysokości) i MODERN BOX P2O (A/C) potwierdzone także w ofertach GTV: https://gtv.com.pl/produkt/uniwersalne-systemy-szuflad-gtv-axis-pro-2/ oraz https://gtv.com.pl/produkt/PB-D-P2O300A/ i https://gtv.com.pl/produkt/PB-D-P2O400C/. Blum TIP-ON BLUMOTION: https://www.blum.com/pl/pl/products/motion-technologies/tip-on-blumotion/overview/. P2O ukryte dla niepotwierdzonych kombinacji (m.in. GTV MODERN BOX PRO/SQUARE/METALBOX, Blum METABOX i wewnętrzne); nie oznacza to, że producent nie oferuje żadnego takiego rozwiązania. Skrzynki płytowe mają demonstracyjny wybór MODERN SLIDE PRO, prowadnic kulkowych GTV lub TANDEM. Pełne warianty wewnętrzne, zlewozmywakowe, długości, udźwigi, mocowania i numery katalogowe wymagają dalszej pracy po odbiorze UI. Bez produkcyjnego resolvera okuć.

- GTV 2025 s. 139–147: prowadnice kulkowe boczne jako odrębny system skrzynki płytowej. Wybór: VERSALITE PLUS+ H45 (40 kg, domyk), H45 standard (35 kg), PRO H45 (50 kg), H53 (100 kg), VERSALITE PRO H45 (30 kg, P2O + domyk) oraz H45 P2O (25 kg, bez domyku). Dwie ostatnie tylko przy otwieraniu naciskiem; pozostałe przy uchwycie/chwycie. H45/H53 oznacza profil prowadnicy, nie wysokość skrzynki, która jest niezależnie edytowalna. Kafelki pokazują nominalny udźwig i typ zamykania, notatka zakres długości i wyjątki wysuwu. Dla wewnętrznych skrzynek z prowadnicą boczną rzeczywisty luz drzwi i montaż pozostają do weryfikacji.
- GTV 2025 s. 160–162: METALBOX H54/H86/H118/H150, 25 kg, częściowy wysuw. Zamykanie standardowe lub osobny spowalniacz AM-MBSOFT-P2 (długości 350–550 mm; przecięcie z dostępnością danego boku podawane w notatce). P2O niepotwierdzone. Reling RS-SZ (400/450/500 mm, biały) opisany w zaawansowanych, bez automatycznego doboru. Wybór domyku zapisywany w polu `metalSoft`; starsze projekty nie mają dopisywanego spowalniacza automatycznie. Ilustracje rozróżniają płytową skrzynkę z teleskopami bocznymi i metalowy bok z rolkami oraz pokazują opcjonalny domyk; nie są modelami CAD producenta. Podane udźwigi są katalogowe, a nie zweryfikowaną nośnością projektu.

Nie traktować szkiców, podglądów, przykładowych obliczeń ani pozycji katalogowych jako zweryfikowanej technologii meblowej. Nie ma jeszcze silnika produkcyjnego, pełnej walidacji geometrii ani kinematyki, pełnego tłumaczenia. Rozkrój wyłączono z bieżącego zakresu na decyzję właściciela; powrót wymaga osobnej decyzji.

## Odbiór UI (przed pracą nad silnikiem)
- [ ] Utworzyć pomieszczenie, zmienić wymiary, dodać drzwi/okno i umieścić mebel.
- [ ] Przejść do mebla i korpusu; użyć kafelków bez szukania w menu.
- [ ] Podzielić pole, dodać wyposażenie, przesunąć podział, zmienić wymiar i cofnąć operację.
- [ ] Dodać zestaw szuflad, wskazać pojedynczy front na rysunku, zmienić wysokość i otwieranie, sprawdzić szczeliny, przełączyć GTV/Blum i potwierdzić filtrowanie wariantów. Anulowanie nie zmienia projektu; zatwierdzenie można cofnąć jednym krokiem.
- [ ] Zmienić widok i sprawdzić, czy pokazuje ten sam projekt.
- [ ] Zapisać i ponownie otworzyć projekt; sprawdzić przejrzystość komunikatów i danych próbnych.
- [ ] Właściciel akceptuje sposób obsługi i wygląd albo wskazuje poprawki.

Dalszy etap dopiero po akceptacji: jeden przekrój funkcjonalny od początku do końca (np. podstawowy korpus). Każde następne okucie osobno, z dokumentacją producenta, rzeczywistymi wymiarami i oceną właściciela.
