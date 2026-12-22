# Regionalne Wydawnictwo — rozszerzony prototyp platformy

## Hosting i izolacja
- Istniejący Render Static Site: `trampillera-defence-industry-live`
- Repozytorium: `trampillera-mona/trampillera`
- Branch: `feat/defence-industry-live-prototype`
- Publish root Render: `app/public/defence-industry-live`
- Katalog projektu: `regionalne-wydawnictwo/`
- Publiczny adres: `https://trampillera-defence-industry-live.onrender.com/regionalne-wydawnictwo/`

**Kontrakt izolacji:** wszystkie zmiany projektu pozostają w tym katalogu. Nie zmieniać nadrzędnej strony Defence Industry Live, ustawień Render, publish root ani katalogów sąsiednich. Nie tworzyć nowego serwisu.

## Tożsamość projektu
Regionalne Wydawnictwo jest samodzielną polską marką wydawniczą i redakcyjną. TRAMPILLERA MEDIA występuje wyłącznie jako wykonawca techniczny, nie jako właściciel ani marka wydawnictwa.

## Zakres obecnej wersji
- Wspólny nagłówek, stopka i menu dla 18 działów redakcyjnych.
- Każdy dział ma osobny adres logicznego widoku w formie `?section=<slug>`; pozycje menu otwierają widoki w nowych kartach.
- Wyszukiwarka znajduje działy i ich opisy oraz przeszukuje maksymalnie 50 ostatnich publikacji pobranych z API. Nie jest to pełnotekstowy indeks całego archiwum.
- Motyw DAY/NIGHT, zapamiętywanie wyboru w localStorage, początkowy wybór z ustawień systemowych.
- Data i zegar są formatowane w strefie `Europe/Warsaw`; pogoda lokalna może być przełączana między dziewięcioma miastami: Warszawą, Krakowem, Gdańskiem, Wrocławiem, Poznaniem, Lublinem, Szczecinem, Rzeszowem i Białymstokiem.
- Pogoda bieżąca z Open-Meteo dla wybranego miasta; górny pasek używa jednego wielolokalizacyjnego zapytania dla dziewięciu miast.
- Kursy średnie EUR/PLN, USD/PLN i CHF/PLN są pobierane z publicznego API NBP (`api.nbp.pl`, tabela A). WIG20 nie ma podłączonego kanału notowań.
- Leaflet + kafelki CARTO (jasne/ciemne) oparte na OpenStreetMap; widoki Polski, Europy i Warszawy; selektor województw; znaczniki 16 miast wojewódzkich; granice pobierane z publicznego repozytorium GeoJSON WGS84. Pochodzenie geometrii wymaga niezależnej weryfikacji.
- Warstwy wiadomości regionalnych, wydarzeń, zabytków i turystyki zawierają wyłącznie przykładowe punkty `DEMO`; nie są to zweryfikowane rekordy ani źródła wydarzeń.
- Język PL jest jedynym w pełni aktywnym interfejsem w tej wersji. EN/UA/DE/ZH są widoczne jako „w przygotowaniu”, a nie jako gotowe tłumaczenia.
- Publiczny kanał newsroomu jest podłączony w trybie read-only do `https://trampillera.onrender.com/api/v1/news`; wyświetlane są wyłącznie rekordy `VERIFIED + PUBLISHED` ze źródłami `APPROVED + ENABLED`.
- Wyszukiwanie publikacji działa na ostatnich 50 materiałach pobranych z API; nie jest to serwerowe wyszukiwanie pełnotekstowe.
- API CORS dopuszcza dokładny origin `https://trampillera-defence-industry-live.onrender.com`; zapytania są wykonywane bez cookies i bez sesji administracyjnej.
- Backend API nie udostępnia publicznych operacji zapisu dla tego portalu. Konta czytelników, prenumeraty/płatności, wysyłka newslettera, LIVE-wideo, audio, CMS i działania redakcyjne nie są podłączone.

## Zakres strony głównej po aktualizacji
- Rozbudowana strona główna: serwis informacyjny, Polska i samorządy, serwis międzynarodowy, GIS, News Intelligence Hub, gospodarka i biznes, technologia i nauka, kultura, historia, społeczeństwo, multimedia, wydawnictwo i cyfrowe archiwum.
- Przykładowe tematy, daty, godziny i punkty GIS są oznaczone `DEMO`; opisy sekcji określają zakres redakcyjny, a nie potwierdzone wiadomości lub rekordy archiwalne.
- News Intelligence Hub opisuje grupowanie i porównywanie perspektyw; pokazany klaster transformacji energetycznej jest demonstracyjny, a nie zasilany feedem PAP/EURACTIV.
- Moduł kultury zawiera zdjęcia ilustracyjne. Nie są one dowodem odbycia się wydarzeń ani identyfikacją konkretnej wystawy.
- Katalog pokazuje przykładowe pozycje „Atlas Regionów Polski 2026”, „Dzieje Parlamentaryzmu”, „Kultura i Pamięć #18” i „Słowo Wolne 1980–89”; nie jest to potwierdzony katalog handlowy.
- W archiwum widoczne są filtry Dokument / Fotografia / Artykuł / Nagranie, ale wyszukiwanie nie działa bez podłączonego repozytorium rekordów.
- Główna lista publikacji nadal pochodzi wyłącznie z centralnego newsroomu i zachowuje bramki VERIFIED + PUBLISHED oraz APPROVED + ENABLED.
- Data i czas w górnym pasku są formatowane dla strefy Europe/Warsaw.

## Zasady publikacji i prawdziwości danych
- Nie generować fikcyjnych nagłówków, wydarzeń, kursów ani prognoz.
- Rozróżniać materiały własne, agencyjne, partnerskie, agregowane, analizy i komentarze.
- Pokazywać źródło i czas aktualizacji, kiedy dane są dostępne.
- Brak źródła oznaczać jawnie jako niepodłączony / niedostępny.
- Nie przedstawiać przycisków demonstracyjnych jako działającej autoryzacji, płatności ani wysyłki.

## Źródła usług zewnętrznych
- Mapy bazowe: CARTO (jasny/ciemny) oparte na OpenStreetMap.
- Granice administracyjne: [publiczne repozytorium GeoJSON Polska](https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy); pochodzenie geometrii wymaga niezależnego potwierdzenia.
- Pogoda: [Open-Meteo](https://open-meteo.com/).
- Kursy referencyjne: [Narodowy Bank Polski — API](https://api.nbp.pl/).
- Godło RP: plik „Coat of arms of Poland-official.svg” z Wikimedia Commons; zachować godność i właściwe proporcje symbolu.

## Uwagi architektoniczne
Obecna implementacja to pojedynczy współdzielony front-end z logicznymi widokami opartymi o query string, a nie 18 oddzielnych plików HTML. Pozwala zachować jeden design system i unikać duplikowania nagłówka, stopki i logiki. Jeśli później będzie potrzebny osobny routing serwerowy lub niezależne pliki HTML dla SEO, należy dodać go w tym samym katalogu bez modyfikowania konfiguracji nadrzędnego serwisu.

## Status
**FRONT-END + VERIFIED NEWSROOM READ CONNECTION + OPEN-METEO + NBP + GIS** — publiczny portal pobiera zatwierdzone publikacje z centralnego API w trybie tylko do odczytu. CMS, workflow redakcyjny, uwierzytelnianie czytelników, newsletter delivery, subskrypcje, płatności, LIVE media i trwałe archiwum pozostają niepodłączone. API jest współdzielone z innymi deskami i nie ma jeszcze odrębnej taksonomii Polski; nie należy traktować każdego zwróconego materiału jako wiadomości krajowej.

## Warstwa wizualna — aktualizacja 2026-12-22
- Strona główna używa klasycznego układu prasowego: górny pasek narzędzi (NIGHT, język, newsletter, logowanie, subskrypcja), nagłówek wydawnictwa, wyszukiwarka i wielotematyczny ticker.
- Sekcja „Główne wiadomości dnia” zawiera duży materiał wiodący ze zdjęciem Pałacu Kultury i Nauki w Warszawie oraz cztery zapowiedzi w prawej kolumnie.
- Sekcja „Polska, Polityka i Samorządy” ma cztery kafelki w układzie 2×2: Parlament, Samorządy, Bezpieczeństwo i Sport.
- Przykładowe nagłówki, daty, godziny i zapowiedzi są oznaczone jako `DEMO`; nie są prawdziwymi publikacjami ani potwierdzonymi wydarzeniami.
- Fotografia Pałacu Kultury i Nauki: Hayden Soloviev, Wikimedia Commons, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [strona pliku i autorstwa](https://commons.wikimedia.org/wiki/File:Palace_of_Culture_and_Science_in_central_Warsaw,_Poland,_at_night.jpg). Wykorzystanie w kadrze strony nie stanowi dokumentacji wydarzenia.
- Dane pogodowe dla 9 miast pochodzą z Open-Meteo; lokalny widżet pokazuje temperaturę, odczuwalną, wilgotność, wiatr i czas pomiaru.
- Kursy EUR/PLN, USD/PLN i CHF/PLN są pobierane bezpośrednio z NBP; w przypadku błędu API prezentowany jest stan niedostępności bez wartości zastępczych.
- Mapa ma widoki Polski, Europy i Warszawy, przełączane warstwy GIS oraz jasny/ciemny podkład CARTO. Przykładowe punkty wiadomości, wydarzeń, zabytków i turystyki mają etykietę `DEMO`.
- Kultura ma trzy ilustracyjne kafle fotograficzne. Podcast o czasie 38:20 jest jedynie opisem planowanego odcinka — odtwarzacz audio nie jest podłączony.
- Archiwum ma kontrolki wyszukiwania i typu zasobu, lecz nie udaje, że wyszukuje w nieistniejącym jeszcze katalogu.
- WIG20, konta, płatności, prenumerata, wysyłka newslettera, LIVE i podcast audio pozostają niepodłączone.
- Główna lista publikacji nadal jest zasilana wyłącznie przez istniejące API newsroomu w trybie read-only.
- Selektor języka pokazuje PL jako jedyny aktywny język. EN, UA, DE i ZH są widoczne jako „w przygotowaniu”, a nie jako gotowe tłumaczenia.
- Zmiany ograniczone do plików strony i README w katalogu `regionalne-wydawnictwo`; konfiguracja Render i sąsiednie aplikacje nie zmieniano.
