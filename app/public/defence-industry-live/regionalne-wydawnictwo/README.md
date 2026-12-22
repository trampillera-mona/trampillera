# Regionalne Wydawnictwo — rozszerzony prototyp platformy

## Hosting i izolacja
- Istniejący Render Static Site: `trampillera-defence-industry-live`
- Repozytorium: `trampillera-mona/trampillera`
- Branch: `feat/defence-industry-live-prototype`
- Publish root Render: `app/public/defence-industry-live`
- Katalog projektu: `regionalne-wydawnictwo/`
- Publiczny adres: `https://trampillera-defence-industry-live.onrender.com/regionalne-wydawnictwo/`

**Kontrakt izolacji:** wszystkie zmiany projektu pozostają w tym katalogu. Nie zmieniać nadrzędnej strony Defence Industry Live, ustawień Render, publish root ani katalogów sąsiednich. Nie tworzyć nowego serwisu.

## Tożsamość projektu\nRegionalne Wydawnictwo jest samodzielną polską marką wydawniczą i redakcyjną. TRAMPILLERA MEDIA występuje wyłącznie jako wykonawca techniczny, nie jako właściciel ani marka wydawnictwa.\n\n## Zakres obecnej wersji
- Wspólny nagłówek, stopka i menu dla 18 działów redakcyjnych.
- Każdy dział ma osobny adres logicznego widoku w formie `?section=<slug>`; pozycje menu otwierają widoki w nowych kartach.
- Wyszukiwarka obejmuje obecnie katalog działów i ich opisów. Wyszukiwanie pełnotekstowe artykułów wymaga indeksu publikacji.
- Motyw DAY/NIGHT, zapamiętywanie wyboru w localStorage, początkowy wybór z ustawień systemowych.
- Data i zegar korzystają z lokalnego czasu urządzenia; pogodę można przełączać między Warszawą, Krakowem, Gdańskiem, Wrocławiem, Poznaniem, Lublinem i Szczecinem.
- Pogoda bieżąca z Open-Meteo dla Warszawy.
- Kursy referencyjne z Frankfurter API.
- Leaflet + OpenStreetMap; granice 16 województw pobierane z GeoJSON WGS84 przygotowanego na podstawie Geoportalu (aktualizacja źródłowa 2025-08); znaczniki miast wojewódzkich.
- Warstwy wydarzeń i zabytków są jawnie nieaktywne do czasu podłączenia zweryfikowanych katalogów.
- Języki EN/UA/DE widoczne jako przyszłe wersje; aktywny interfejs w tej wersji pozostaje PL.
- Konto, płatności/prenumerata, newsletter, kanały LIVE, RSS/agency feeds, analityka i CMS nie są podłączone.

## Zasady publikacji i prawdziwości danych
- Nie generować fikcyjnych nagłówków, wydarzeń, kursów ani prognoz.
- Rozróżniać materiały własne, agencyjne, partnerskie, agregowane, analizy i komentarze.
- Pokazywać źródło i czas aktualizacji, kiedy dane są dostępne.
- Brak źródła oznaczać jawnie jako niepodłączony / niedostępny.
- Nie przedstawiać przycisków demonstracyjnych jako działającej autoryzacji, płatności ani wysyłki.

## Źródła usług zewnętrznych
- Mapy bazowe: OpenStreetMap.
- Granice administracyjne: [GeoJSON Polska — dane źródłowe Geoportal.gov.pl](https://github.com/waszkiewiczja/GeoJSON-Polska-Wojewodztwa-Powiaty-Gminy).
- Pogoda: [Open-Meteo](https://open-meteo.com/).
- Kursy referencyjne: [Frankfurter](https://www.frankfurter.app/).
- Godło RP: plik „Coat of arms of Poland-official.svg” z Wikimedia Commons; zachować godność i właściwe proporcje symbolu.

## Uwagi architektoniczne
Obecna implementacja to pojedynczy współdzielony front-end z logicznymi widokami opartymi o query string, a nie 18 oddzielnych plików HTML. Pozwala zachować jeden design system i unikać duplikowania nagłówka, stopki i logiki. Jeśli później będzie potrzebny osobny routing serwerowy lub niezależne pliki HTML dla SEO, należy dodać go w tym samym katalogu bez modyfikowania konfiguracji nadrzędnego serwisu.

## Status
**EXTENDED FRONT-END PROTOTYPE** — funkcje interfejsu i publiczne API są implementowane po stronie przeglądarki; redakcyjny CMS, uwierzytelnianie, workflow publikacji, newsletter delivery, subskrypcje, płatności, źródła agencyjne/RSS i trwałe archiwum pozostają niepodłączone.
