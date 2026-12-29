# Wielki Teleturniej — wersja rozszerzona

## Baza pytań
Projekt zawiera **300 unikalnych pytań i zagadek**:
- 100 pytań z wiedzy ogólnej;
- 80 pytań muzycznych;
- 75 zagadek Escape Room;
- 45 pytań finałowych.

Kolejność pytań jest losowana, a w obrębie każdej konkurencji w jednej rozgrywce pytanie nie powtarza się. Pula jest znacznie większa od liczby pytań zadawanych podczas pojedynczej rundy.

## Rysowanie
- 100 różnych haseł do narysowania;
- wybór 8 kolorów;
- regulowana grubość linii;
- gumka, cofanie ostatniego ruchu i czyszczenie planszy;
- zapis prac i wspólna galeria po rundzie.

## Mapa Polski
Mapa jest renderowana lokalnie w przeglądarce jako grafika SVG. Nie wymaga Leaflet, zewnętrznych kafelków ani dostępu do serwera map, więc powinna wyświetlać się również przy ograniczonym dostępie do internetu. Nie pokazuje nazw miejscowości. Kliknięty punkt jest przeliczany na współrzędne geograficzne, a serwer oblicza odległość od celu na podstawie rzeczywistych współrzędnych celu.

## Uruchomienie
1. Zainstaluj Node.js.
2. W katalogu projektu uruchom `npm install`.
3. Uruchom `npm start`.
4. Otwórz adres serwera na telewizorze i telefonach w tej samej sieci lub przez publiczny adres hostingu.

## Uwaga
Mapa jest stylizowanym, lokalnym zarysem Polski do rozgrywki, a nie mapą nawigacyjną. Odległość do celu jest liczona geograficznie z rzeczywistych współrzędnych zapisanych w bazie miejscowości.


## Galeria rysunków na żywo i głosowanie

Podczas konkurencji rysowania prace pojawiają się na ekranie telewizora natychmiast po zapisaniu. Uczestnicy widzą galerię na swoich telefonach i mogą oddać jeden głos na pracę innej osoby (bez głosowania na siebie). Każdy głos daje autorowi pracy 25 dodatkowych punktów. Głosowanie pozostaje otwarte do końca czasu pytania.


## Anegdoty między rundami
Po każdej zakończonej konkurencji ekran wyników pokazuje krótką, humorystyczną anegdotę teleturniejową. Teksty są przygotowane lokalnie w aplikacji — nie wymagają internetu ani zewnętrznego API.
