# Obowiązkowe zasady GPTMEBLE V2
Przeczytaj README.md i PRODUCT.md przed każdą pracą. PRODUCT.md jest jednym źródłem prawdy o produkcie, nie mnożymy rejestrów i planów.

1. Priorytet: prostota obsługi; UI First. Nie implementuj silnika produkcyjnego przed odbiorem UI.
2. Jedno małe zadanie na raz. Podaj zakres, kryterium odbioru, zmienione pliki i wynik testów. Nie poszerzaj zakresu bez decyzji właściciela.
3. Nie kopiuj masowo starego GPTMEBLE. Odzyskuj tylko potrzebny fragment po audycie, z podaniem źródła i ograniczeń; nie zmieniaj starego repozytorium.
4. Jeden model projektu, jedno UI. Kafelki kontekstowe po lewej, trzy poziomy edycji, zaawansowane ukryte. Domyślna płyta 18 mm i szczelina 3 mm.
5. Utrzymuj minimalną strukturę i zależności. Nie dodawaj backendu, logowania, galerii, alternatywnych silników, bibliotek lub dokumentów bez uzasadnienia i zgody.
6. Po imporcie bazowym: main to wersja odebrana, jedna krótka gałąź robocza i PR na zadanie. Bez automatycznego merge, publikacji, force push, kasowania refs i zmiany widoczności. Wymagana zgoda właściciela.
7. Testuj rzeczywiste ścieżki użytkownika; nie dostosowuj testów tylko po to, aby przechodziły. Pokaż działający przykład. PASS testu nie oznacza odbioru funkcji; wyraźnie rozróżniaj zaprojektowano, zaimplementowano, sprawdzono, zaakceptowano.
8. Nie maskuj nieznanych danych; oznaczaj demonstracyjne obliczenia. Nie deklaruj poprawności produkcyjnej ani konkretnego doboru okuć bez dokumentacji i weryfikacji. Nie publikuj katalogów ani danych prywatnych.
9. Weryfikuj źródłowy stan i docelową gałąź przed zapisaniem zmian; po zmianie sprawdź diff i testy. Zapisuj decyzje w PRODUCT.md, bez dodatkowych równoległych źródeł prawdy.
