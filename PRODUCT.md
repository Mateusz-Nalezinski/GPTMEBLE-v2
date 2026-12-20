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
- Warianty katalogowe: dostarczone GTV 2025 s. 160–233 i Blum 2027/2028 s. 194–195, 252–253, 296–297, 348 i 402–415; AXIS PRO P2O (wszystkie 5 wysokości) i MODERN BOX P2O (A/C) potwierdzone także w ofertach GTV: https://gtv.com.pl/produkt/uniwersalne-systemy-szuflad-gtv-axis-pro-2/ oraz https://gtv.com.pl/produkt/PB-D-P2O300A/ i https://gtv.com.pl/produkt/PB-D-P2O400C/. Blum TIP-ON BLUMOTION: https://www.blum.com/pl/pl/products/motion-technologies/tip-on-blumotion/overview/. P2O ukryte dla niepotwierdzonych kombinacji (m.in. GTV MODERN BOX PRO/SQUARE/METALBOX, Blum METABOX i wewnętrzne); nie oznacza to, że producent nie oferuje żadnego takiego rozwiązania. Skrzynki płytowe mają demonstracyjny wybór MODERN SLIDE PRO, prowadnic kulkowych GTV, TANDEM lub MOVENTO. Pełne warianty wewnętrzne, zlewozmywakowe, długości, udźwigi, mocowania i numery katalogowe wymagają dalszej pracy po odbiorze UI. Bez produkcyjnego resolvera okuć.

- GTV 2025 s. 139–147: prowadnice kulkowe boczne jako odrębny system skrzynki płytowej. Wybór: VERSALITE PLUS+ H45 (40 kg, domyk), H45 standard (35 kg), PRO H45 (50 kg), H53 (100 kg), VERSALITE PRO H45 (30 kg, P2O + domyk) oraz H45 P2O (25 kg, bez domyku). Dwie ostatnie tylko przy otwieraniu naciskiem; pozostałe przy uchwycie/chwycie. H45/H53 oznacza profil prowadnicy, nie wysokość skrzynki, która jest niezależnie edytowalna. Kafelki pokazują nominalny udźwig i typ zamykania, notatka zakres długości i wyjątki wysuwu. Dla wewnętrznych skrzynek z prowadnicą boczną rzeczywisty luz drzwi i montaż pozostają do weryfikacji.
- GTV 2025 s. 160–162: METALBOX H54/H86/H118/H150, 25 kg, częściowy wysuw. Zamykanie standardowe lub osobny spowalniacz AM-MBSOFT-P2 (długości 350–550 mm; przecięcie z dostępnością danego boku podawane w notatce). P2O niepotwierdzone. Reling RS-SZ (400/450/500 mm, biały) opisany w zaawansowanych, bez automatycznego doboru. Wybór domyku zapisywany w polu `metalSoft`; starsze projekty nie mają dopisywanego spowalniacza automatycznie. Ilustracje rozróżniają płytową skrzynkę z teleskopami bocznymi i metalowy bok z rolkami oraz pokazują opcjonalny domyk; nie są modelami CAD producenta. Podane udźwigi są katalogowe, a nie zweryfikowaną nośnością projektu.

- Blum 2027/2028 (strony PDF 448–465, 529–547): TANDEM na sprzęgło w wariancie F dla boków 17–19 mm (w prototypie 18 mm) i H dla boków 11–16 mm (16 mm). Pełny wysuw 560F/H (30 kg, nominalnie 250–600 mm), częściowy 550F/H (30 kg, 270–650 mm). Uchwyt/chwyt: BLUMOTION; nacisk: TIP-ON bez BLUMOTION. Starszy wariant `custom` migruje do pełnego wysuwu dla boku 18 mm. W ustawieniach zaawansowanych dostępne mocowanie na bolce: pełny wysuw 561F/H, częściowy 551F/H (30 kg, dla F 260–560 mm co 50 mm, dla H co 25 mm); przełącznik `tandemMount` domyślnie sprzęgło. Dla 551H TIP-ON katalog na s. PDF 538 ma sprzeczność najkrótszego NL 250 mm i kodu 551H2601T — w prototypie podano potwierdzone 285–560 mm i oznaczono najkrótszy wariant do weryfikacji. Warianty na bolce mają odrębny schemat mocowania i zapis w zestawieniu okuć.
- Blum 2027/2028 (strony PDF 423–425, 523–525, 530–531): MOVENTO pełny wysuw, mocowanie na sprzęgło, bok skrzynki 16 mm niezależnie od płyty korpusu. 760H 40 kg (250–600 mm, TIP-ON BLUMOTION od 270 mm), 766H 70 kg (450/500/520/550/580/600/650 mm), 766H 60 kg (700/750 mm). Dla uchwytu/chwytu BLUMOTION S; dla nacisku TIP-ON lub TIP-ON BLUMOTION. Podajemy zakresy długości nominalnych, nie wszystkie długości z przedziału istnieją. Grafiki pokazują prowadnice pod dnem, nie teleskopy boczne. Dla wewnętrznych szuflad bez P2O; wymiary, luz drzwi i mocowania pozostają do potwierdzenia.
- Blum 2027/2028 (strony PDF 350–365, 369): METABOX N/M/K/H (54/86/118/150 mm), B i D z relingiem, D z BOXSIDE (długości 400–550 mm), 25 kg, wysuw częściowy; opcjonalny BLUMOTION Z70.0320 (jeden do szerokości korpusu 900 mm); katalogowe dno 16 mm. Wewnętrzne wersje N/M/K/H; brak P2O w tym prototypie. Wybór osobnego BLUMOTION zapisany w istniejącym `metalSoft`. Rysunek BOXSIDE ma pełne wypełnienie nad metalowym bokiem. Brak produkcyjnego doboru wymiarów i akcesoriów.

### Kreator drzwiczek (UI First)
- To samo okno i sposób pracy co przy szufladach: kafelki aksonometryczne, kliknięcie frontu, przeciąganie pionowej granicy lub wpisanie szerokości, wybór sposobu otwierania i GTV/Blum na dole. 1–4 drzwiczek, klapa pojedyncza, HF dwupanelowy. Ustawienia zaawansowane ukryte. Zmiana liczby wyrównuje szerokości.
- Zakres: wybrane pole, zespół pól (przodek w podziale) lub korpus. `frontConfig.version=1` na węźle podziału, nie na każdej półce; stary `front` odczytywany bez migracji całego projektu. Zatwierdzenie grupy zastępuje fronty wewnętrzne z ostrzeżeniem, szuflady przechodzą w tryb za drzwiami. Podział pola zachowuje jeden front. Usunięcie frontu nie usuwa wyposażenia. Jedna operacja undo/redo.
- Rodziny demonstracyjne na podstawie katalogu GTV 2025 (zawiasy, podnośniki gazowe/mechaniczne, mechanizmy klap opuszczanych) i Blum 2027/2028 (AVENTOS HKi/HF top/HS top/HL top/HK top/HK-S/HK-XS, CLIP top, TIP-ON do drzwi). Niepotwierdzone połączenia P2O i osadzenia klap są wyłączone w UI; przesuwny to schemat bez systemu. Wymiary z jednego źródła, 18/3 mm, półnakładanie schematyczne, dodatkowy chwyt 15–60 mm. Brak doboru siły, numeru katalogowego, geometrii ruchu i rzeczywistych mocowań; dobór rodziny nie jest potwierdzeniem wykonalności.

Nie traktować szkiców, podglądów, przykładowych obliczeń ani pozycji katalogowych jako zweryfikowanej technologii meblowej. Nie ma jeszcze silnika produkcyjnego, pełnej walidacji geometrii ani kinematyki, pełnego tłumaczenia. Rozkrój wyłączono z bieżącego zakresu na decyzję właściciela; powrót wymaga osobnej decyzji.

## Odbiór UI (przed pracą nad silnikiem)
- [ ] Utworzyć pomieszczenie, zmienić wymiary, dodać drzwi/okno i umieścić mebel.
- [ ] Przejść do mebla i korpusu; użyć kafelków bez szukania w menu.
- [ ] Podzielić pole, dodać wyposażenie, przesunąć podział, zmienić wymiar i cofnąć operację.
- [ ] Dodać zestaw szuflad, wskazać pojedynczy front na rysunku, zmienić wysokość i otwieranie, sprawdzić szczeliny, przełączyć GTV/Blum i potwierdzić filtrowanie wariantów. Anulowanie nie zmienia projektu; zatwierdzenie można cofnąć jednym krokiem.
- [ ] Dodać drzwi na cały korpus z półkami, zmienić szerokość jednego frontu, wypróbować klapę i front łamany, sprawdzić filtrowanie rodzin i anulowanie.
- [ ] Zmienić widok i sprawdzić, czy pokazuje ten sam projekt.
- [ ] Zapisać i ponownie otworzyć projekt; sprawdzić przejrzystość komunikatów i danych próbnych.
- [ ] Właściciel akceptuje sposób obsługi i wygląd albo wskazuje poprawki.

Dalszy etap dopiero po akceptacji: jeden przekrój funkcjonalny od początku do końca (np. podstawowy korpus). Każde następne okucie osobno, z dokumentacją producenta, rzeczywistymi wymiarami i oceną właściciela.
