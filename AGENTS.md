# Obowiązkowe zasady GPTMEBLE V2
Przeczytaj README.md i PRODUCT.md przed każdą pracą. PRODUCT.md jest jednym źródłem prawdy o produkcie, nie mnożymy rejestrów i planów.

Najważniejsza zasada właściciela (23.12.2026) — laik projektuje i składa meble prostymi narzędziami. Pokazuj tylko potrzebne informacje. W montażu podaj płytę, stronę, linię i liczbę mocowań. Dokładne punkty tylko tam, gdzie decydują o dopasowaniu. Zasady w PRODUCT.md.

1. Priorytet: prostota obsługi; UI First. Nie implementuj silnika produkcyjnego przed odbiorem UI.
2. Jedno małe zadanie na raz. Podaj zakres, kryterium odbioru, zmienione pliki i wynik testów. Nie poszerzaj zakresu bez decyzji właściciela.
3. Nie kopiuj masowo starego GPTMEBLE. Odzyskuj tylko potrzebny fragment po audycie, z podaniem źródła i ograniczeń; nie zmieniaj starego repozytorium.
4. Jeden model projektu, jedno UI. Kafelki kontekstowe po lewej, trzy poziomy edycji, zaawansowane ukryte. Domyślna płyta 18 mm i szczelina 3 mm.
5. Utrzymuj minimalną strukturę i zależności. Nie dodawaj backendu, logowania, galerii, alternatywnych silników, bibliotek lub dokumentów bez uzasadnienia i zgody.
6. Dwie stałe gałęzie: main (stabilna, tylko przez zaakceptowany PR) i develop (integracja). Jeden Draft PR develop → main na etap. Zadanie na develop bezpośrednio tylko gdy właściciel zleca małą, izolowaną zmianę i nikt nie pracuje nad tymi plikami; inaczej krótka gałąź task/<id> z PR do develop. Nie otwieraj następnej gałęzi zadaniowej bez uzasadnienia. Nigdy force push, nie zmieniaj widoczności ani ochrony. Nie scalaj do main bez właściciela, aktualnych zielonych testów i odbioru. Po wydaniu nie usuwaj develop: zsynchronizuj main → develop normalnym merge i otwórz kolejny Draft PR dopiero gdy pojawi się różnica. Preferuj merge commit przy wydaniu (zachowuje wspólną historię).
7. Testuj rzeczywiste ścieżki użytkownika; nie dostosowuj testów tylko po to, aby przechodziły. Pokaż działający przykład. PASS testu nie oznacza odbioru funkcji; wyraźnie rozróżniaj zaprojektowano, zaimplementowano, sprawdzono, zaakceptowano.
8. Nie maskuj nieznanych danych; oznaczaj demonstracyjne obliczenia. Nie deklaruj poprawności produkcyjnej ani konkretnego doboru okuć bez dokumentacji i weryfikacji. Nie publikuj katalogów ani danych prywatnych.
9. Weryfikuj źródłowy stan i docelową gałąź przed zapisaniem zmian; po zmianie sprawdź diff i testy. Zapisuj decyzje w PRODUCT.md, bez dodatkowych równoległych źródeł prawdy.


## Praca hybrydowa
- Przeczytaj STATUS.md, TASKS.md i HANDOFF.md; PRODUCT.md pozostaje jedynym źródłem decyzji produktowych, pozostałe pliki służą wyłącznie koordynacji.
- Przed zmianą sprawdź HEAD develop, otwarte PR i wpis w HANDOFF.md. Zarezerwuj zadanie i zakres plików; jedna aktywna praca w danym pliku. Zapisuj nowy commit tylko na aktualnej podstawie, bez nadpisywania cudzych zmian.
- Instant: analizuj źródła, przygotuj dane JSON, testy i małe poprawki. Gdy nie masz narzędzi zapisu, oddaj plik/patch z SHA podstawy; użytkownik lub następny wykonawca go wprowadza. Nie zakładaj nieograniczonego zapisu ani darmowego uruchamiania narzędzi.
- Codex i Antigravity: trudniejsze zmiany, integracja, testy i przegląd. Te same zasady i HEAD; nie mieszaj wersji V1 z V2.
- Użyj `node scripts/check.cjs`. Rozszerzenia zgodne z app/extensions/README.md nie wymagają edycji silnika. Testy nie zastępują odbioru technicznego i wizualnego.
- Na koniec uaktualnij HANDOFF.md, STATUS.md i status zadania w TASKS.md. Podaj SHA kodu, pliki, testy, ograniczenia i następny krok. Nie deklaruj PASS bez dowodu.
