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
| Korpus | Klikalne pola, półki, przegrody, drążki, szuflady i fronty | Weryfikowana geometria i konstrukcja |
| Fronty | Wybór rodzaju, schemat widoczności | Zwykłe, wpuszczane, półnakładane, klapy, łamane, przesuwne, uchwyty/TIP-ON; poprawny ruch i mocowania |
| Okucia | Przykładowe rodziny, bez rzeczywistego doboru | Weryfikowane modele i katalogi producentów, auto/ręczny dobór, BOM, wiercenia |
| 3D | Aksonometria Canvas, bez rzeczywistego silnika 3D | Spójny model 3D, ruch, przekroje, kolizje |
| Produkcja | Demonstracyjne formatki, montaż, wycena i CSV | Zweryfikowane wymiary, wiercenia, oklejanie, BOM, montaż, wycena, eksport |
| AI | Brak integracji | Udokumentowany, wersjonowany format parametryczny; import modeli/projektów generowanych przez GPT z opisu, rysunku lub wizualizacji, własne biblioteki i eksport |

Nie traktować szkiców, podglądów, przykładowych obliczeń ani pozycji katalogowych jako zweryfikowanej technologii meblowej. Nie ma jeszcze silnika produkcyjnego, pełnej walidacji geometrii ani kinematyki, pełnego tłumaczenia. Rozkrój wyłączono z bieżącego zakresu na decyzję właściciela; powrót wymaga osobnej decyzji.

## Odbiór UI (przed pracą nad silnikiem)
- [ ] Utworzyć pomieszczenie, zmienić wymiary, dodać drzwi/okno i umieścić mebel.
- [ ] Przejść do mebla i korpusu; użyć kafelków bez szukania w menu.
- [ ] Podzielić pole, dodać wyposażenie, przesunąć podział, zmienić wymiar i cofnąć operację.
- [ ] Zmienić widok i sprawdzić, czy pokazuje ten sam projekt.
- [ ] Zapisać i ponownie otworzyć projekt; sprawdzić przejrzystość komunikatów i danych próbnych.
- [ ] Właściciel akceptuje sposób obsługi i wygląd albo wskazuje poprawki.

Dalszy etap dopiero po akceptacji: jeden przekrój funkcjonalny od początku do końca (np. podstawowy korpus). Każde następne okucie osobno, z dokumentacją producenta, rzeczywistymi wymiarami i oceną właściciela.
