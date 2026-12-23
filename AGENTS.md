# Obowiązkowe zasady GPTMEBLE V2
Przeczytaj README.md i PRODUCT.md przed każdą pracą. PRODUCT.md jest jednym źródłem prawdy o produkcie, nie mnożymy rejestrów i planów.

Najważniejsza zasada właściciela (23.12.2026) — laik projektuje i składa meble prostymi narzędziami. Pokazuj tylko potrzebne informacje. W montażu podaj płytę, stronę, linię i liczbę mocowań. Dokładne punkty tylko tam, gdzie decydują o dopasowaniu. Zasady w PRODUCT.md.

1. Priorytet: prostota obsługi; UI First. Nie implementuj silnika produkcyjnego przed odbiorem UI.
2. Jedno małe zadanie na raz. Podaj zakres, kryterium odbioru, zmienione pliki i wynik testów. Nie poszerzaj zakresu bez decyzji właściciela.
3. Nie kopiuj masowo starego GPTMEBLE. Odzyskuj tylko potrzebny fragment po audycie, z podaniem źródła i ograniczeń; nie zmieniaj starego repozytorium.
4. Jeden model projektu, jedno UI. Kafelki kontekstowe po lewej, trzy poziomy edycji, zaawansowane ukryte. Domyślna płyta 18 mm i szczelina 3 mm.
5. Utrzymuj minimalną strukturę i zależności. Nie dodawaj backendu, logowania, galerii, alternatywnych silników, bibliotek lub dokumentów bez uzasadnienia i zgody.
6. Jedna stała gałąź main. Drobne, zlecone przez właściciela zmiany UI zapisuj bezpośrednio na main po sprawdzeniu kodu i testów. Dodatkowa gałąź i PR wyłącznie dla dużej lub ryzykownej zmiany po zgodzie właściciela; maksymalnie jedna aktywna gałąź robocza. Po zaakceptowanym scaleniu usuń wyłącznie zakończoną gałąź roboczą. Jedno zadanie = jeden logiczny commit (dla PR stosuj squash). Nie twórz gałęzi backup/archive, zbędnych tagów, kopii plików, równoległych wersji ani dodatkowych dokumentów. Przed rozpoczęciem sprawdź istniejące gałęzie i PR; nie mnoż ich. Nie wykonuj force push ani zmian widoczności. GitHub Pages automatycznie publikuje main zgodnie z decyzją właściciela.
7. Testuj rzeczywiste ścieżki użytkownika; nie dostosowuj testów tylko po to, aby przechodziły. Pokaż działający przykład. PASS testu nie oznacza odbioru funkcji; wyraźnie rozróżniaj zaprojektowano, zaimplementowano, sprawdzono, zaakceptowano.
8. Nie maskuj nieznanych danych; oznaczaj demonstracyjne obliczenia. Nie deklaruj poprawności produkcyjnej ani konkretnego doboru okuć bez dokumentacji i weryfikacji. Nie publikuj katalogów ani danych prywatnych.
9. Weryfikuj źródłowy stan i docelową gałąź przed zapisaniem zmian; po zmianie sprawdź diff i testy. Zapisuj decyzje w PRODUCT.md, bez dodatkowych równoległych źródeł prawdy.
