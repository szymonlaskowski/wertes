# Wertes: nowy sklep, wdrożenie i otwarte sprawy

Stan na podstawie maila z 23.11 (punkty 1-12).

## Zrobione w nowym sklepie

1. E-mail obok telefonu w nagłówku, Facebook i Instagram w stopce.
2. Cena brutto pierwsza i większa, netto pod nią. Naprawione „0 zł” przy produktach z wariantami (pokazuje „od X zł”).
3. Karta produktu: EAN (także wariantu), opakowanie i ilość w kartonie, data najbliższej dostawy, dokumenty do pobrania, podmiot odpowiedzialny (GPSR), tabela rozmiarów producenta, powiązane warianty kolorystyczne.
4. Niedostępny rozmiar da się wybrać i zobaczyć datę dostawy; blokujemy tylko dodanie do koszyka. Stan „Mało”, gdy WooCommerce zgłasza niski stan.
5. Rabaty ilościowe przy polu ilości, z zaznaczonym progiem dla wpisanej ilości.
6. Koszyk: ilość można wpisać ręcznie, sekcja „Może Ci się przydać”.
7. Kasa: logowanie dla stałego klienta bez utraty koszyka, osobny adres dostawy, wysyłka do krajów UE (DPD), płatność przy odbiorze.
8. Szukanie po kodzie produktu (SKU) albo EAN prowadzi prosto do produktu z wybranym wariantem.
9. Kategorie: drzewo kategorii, filtry kolor, płeć, przeznaczenie i cena od-do, zwijane grupy filtrów, lista doładowuje się przy przewijaniu, a powrót z produktu wraca w to samo miejsce. Te same filtry w wynikach szukania.
10. Strona główna: sekcje Promocje i Nowości, ostrzejsze zdjęcie w banerze (z oryginału 6912 px zamiast pomniejszonej kopii).
11. Na telefonie dymek pomocy i baner cookies nie zasłaniają przycisku „Dodaj do koszyka”.
12. Pełne zamówienie przetestowane na stagingu: koszyk, kasa, płatność PayU (sandbox), powrót na stronę potwierdzenia. Zamówienie testowe anulowane.

## Wymagania serwera dla frontu

- Node.js 20 lub nowszy (albo bun), proces stale działający (np. systemd lub pm2).
- nginx z certyfikatem SSL jako reverse proxy przed Next.js.
- Wspólna pamięć podręczna (Redis) dla stron i danych z WooCommerce, jeśli front nie stoi na Vercelu. Bez niej każdy restart czyści cache i pierwsze wejścia odpytują WordPressa.
- Zdjęcia są przeskalowywane przez front, więc potrzebne jest kilka GB miejsca na dysku na ich cache.

## Co trzeba po stronie WordPressa

- Zdjęcie limitu zapytań (ok. 2 na sekundę) dla adresu IP serwera frontu. Inaczej listy i filtry zwalniają przy ruchu.
- Przepuszczenie frontu przez JDM Shield. Na część zapytań z serwera frontu (teraz Vercel) hosting odpowiada stroną „Weryfikacja bezpieczeństwa” zamiast strony produktu, więc na karcie produktu znikają EAN, daty dostaw, rabaty ilościowe, dokumenty i tabele rozmiarów. Dotyczy stagingu teraz i produkcji po wdrożeniu.
- Nowa wersja wtyczki `wertes-headless-checkout` (szukanie po EAN, maile w nowym wyglądzie, zakładanie konta, potwierdzenie zamówienia z numerem zamówienia, limit 5 nieudanych logowań na 15 minut, link do nowego hasła najwyżej co 5 minut, EAN i dostawa wariantu także przy ponad 30 wariantach) czeka na wgranie na staging, przed kolejnym wdrożeniem sklepu na staging (staging zostaje przy domyślnym adresie wertes.vercel.app). Na produkcję wtyczka wchodzi dopiero przy przełączeniu domeny, razem z ustawieniem w `wp-config.php`: `define( 'WERTES_FRONTEND_URL', 'https://wertes.pl' );`. Wcześniej przekierowałaby klientów obecnego sklepu na strony, których jeszcze nie ma.
- Znakowanie odzieży: obsługuje je wtyczka `werbes-branding` (opcja, logo, dopłata, załącznik). Żeby działało w nowym koszyku, potrzebujemy jej kodu (edytor plików w panelu jest wyłączony, więc prosimy o paczkę .zip albo dostęp FTP/SSH).
- InPost Pay: wtyczka `inpost-pay` opiera się na sesji WooCommerce, a nowy koszyk działa bez niej. Potrzebne potwierdzenie od InPost, że headless jest wspierany, i klucze testowe.

## Dostępy, o które prosimy

- Google Tag Manager (żeby przenieść tagi do nowego frontu).
- Klucze testowe Przelewy24 i InPost Pay (konto sandbox zakłada się w panelu sprzedawcy). PayU na stagingu działa już na publicznym koncie testowym PayU.
- Uwaga: na stagingu Przelewy24 i InPost Pay są ustawione w trybie produkcyjnym z prawdziwymi kluczami, a Fakturownia jest podpięta do prawdziwego konta. Płatność tymi metodami na stagingu to prawdziwa płatność. Do czasu kluczy testowych warto je na stagingu wyłączyć.
- Odświeżenie stagingu z produkcji: na stagingu jest 10 577 produktów, w sklepie 12 373, brakuje m.in. JHK TSRA, więc nie da się przetestować wariantów kolor + rozmiar.

## Pytania do Wertes

1. Punkt 10 („tło przysłania rękawice”): prosimy o zrzut ekranu, którego miejsca dotyczy.
2. Łączenie rabatów: czy rabat ilościowy, promocja i kupon mogą się sumować, czy obowiązuje tylko najkorzystniejszy?
3. Rękawice NITRIX mają w WordPressie podpięte dokumenty innego produktu (RHOTPINK PU RW: deklaracja zgodności i karta produktu). Nowy sklep pokazuje to, co jest w WordPressie, więc trzeba to poprawić w panelu.
4. Baner na stronie głównej: czy wystarczy ostrzejsze zdjęcie, czy baner ma być niższy, żeby produkty było widać od razu?
5. Na stagingu 23 produkty mają cenę 0 zł i można je kupić za darmo (m.in. GRAPPE N, YELLOWBEE, B330NVR, TRONA WB). Na wertes.pl mają ceny, więc to pewnie stara kopia danych, ale prosimy sprawdzić, czy import nie zeruje cen.
