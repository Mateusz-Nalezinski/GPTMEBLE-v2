# Rozszerzenia JSON v1

Plik basic-cabinet.json to działający wzorzec. Kopiuj go, zmieniaj unikalne ID, nazwę, wymiary, podział i wnętrze. W aplikacji wybierz Otwórz i wskaż plik JSON; wczytuje się jako nowy projekt (zachowaj poprzedni plik). Zwyczajny projekt V2 działa jak wcześniej.

Kontrakt: format gptmeble.extension/v1, kind project-template, id, title, source, project (V2). Dokładny walidator znajduje się w ../extensions.js. Wersja 1 świadomie dopuszcza tylko prosty szablon: brak ścian wewnętrznych, otworów, konfiguracji AGD i niestandardowych okuć; puste pola, drążek, szuflady domyślne i podziały X/Y. Nie zawiera kodu, HTML ani nieznanych pól. Rozszerzeniu nie wolno nadpisywać plików aplikacji ani uruchamiać poleceń.
 
Przed zapisaniem: `node scripts/check.cjs` z głównego katalogu. Z walidacją pojedynczego pliku: `node scripts/validate-extension.cjs ścieżka.json`. Nie jest to walidacja wytrzymałości, formatek ani instrukcji producenta. Rozbudowa kontraktu o dane okuć wymaga osobnego adaptera w silniku i testów.
