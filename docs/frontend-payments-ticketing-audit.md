# EP-QUAL-14 — Betalingen, abonnementen en ticketverkoop

Datum: 27 november 2026. Uitkomst: **geen eigen betalingen of abonnementen; wel externe ticketverwijzingen** (scenario B voor de ticket-CTA's). De conclusie geldt voor de onderzochte repository, niet voor eventuele afwijkende deployments.

## Onderzocht

De homepage, `/ontdek`, ontdekdetails, `/inspiratie`, inspiratiedetails, festival- en jaarkalenderdetails, `/account`, footer/FAQ, frontend-API-clients en de Next.js API-route zijn gecontroleerd. Zoektermen waren onder meer `payment`, `checkout`, `billing`, `subscription`, `premium`, `purchase`, `ticket`, `reservation`, `stripe`, `mollie`, `adyen`, `paypal`, `betaling`, `afrekenen`, `abonnement`, `kaartjes`, `reserveren` en `boek nu`. Ook `package.json`, `package-lock.json`, `backend-only/requirements.txt`, relevante Django-modellen, serializers, routes en views zijn bekeken. Omgevingsvariabelen zijn uitsluitend op naam bekeken; geen waarden of credentials zijn gerapporteerd.

Er is geen betaalprovider-SDK, betaalroute, server action, checkout, betaalde accountfunctie of abonnement aangetroffen. `Premium` in festivalgegevens beschrijft ticketsoorten of voorzieningen van evenementen, geen betaald UitjesNL-account. Nieuwsbrief en favorieten bevatten geen betaalstap. De FAQ zegt expliciet dat aankopen en voorwaarden bij de externe aanbieder of organisator liggen.

## Ticket- en reserveringsstromen

- Ontdekdetails kiezen een bestaande `ticketUrl`, anders `reservationUrl`, anders `sourceUrl`, anders een Google-zoekopdracht. De city-content-API geeft de URL-velden door; de frontend verwerkt geen transactie. De knop opent een nieuw tabblad. De knoptekst volgt nu het type bestemming: tickets, reserveringsopties, website of actuele informatie zoeken. Een bronwebsite garandeert geen ticketverkoop of beschikbaarheid.
- Inspiratiedetails gebruiken een externe Google-zoekopdracht met de naam en locatie en tonen `Zoek actuele informatie`. De Inspiratiewizard zelf biedt geen betaalde aanbevelingen.
- Festivaldetails tonen lokale tickettiers met prijslabels uit `app/festivals/data.ts`. De tierkaarten openen een Google-zoekopdracht naar tickets; er is geen directe verkoper of eigen checkout. De zichtbare prijzen en concrete linkbestemmingen wachten op de echte datasets en horen bij EP-QUAL-05/06.
- Jaarkalenderdetails gebruiken `buildTicketSearchHref`, dus eveneens een Google-zoekopdracht. De twee knoppen die eerder `Bekijk tickets` zeiden, heten nu `Zoek tickets`. Dit voorkomt de suggestie van een bevestigde ticketpagina.
- Geen individuele evenementprijzen, beschikbaarheid of externe bestemmingen zijn gevalideerd. Er is geen externe crawler gebruikt.

## Claims, risico's en vervolg

Een externe zoekpagina is geen bewijs dat tickets beschikbaar zijn. De algemene claims `Reserveer op tijd` en `Nog plekken` in lokale ontdekgegevens en tickettiers met prijzen vereisen controle zodra echte bronnen beschikbaar zijn (EP-QUAL-05 en EP-QUAL-06). Deze taak verandert die data niet. De algemene externe bestemming wordt door het nieuwe tabblad en de aangepaste CTA-woorden beter herkenbaar; er is geen gedeelde externe-linkaanduiding toegevoegd. Voor een echte ticketverkoper of reserveringsdienst moeten de toekomstige datasets een betrouwbare bestemmings-URL bevatten. Zonder eigen betaalfunctie zijn prijs-, verlengings- en annuleringsinformatie voor een UitjesNL-aankoop momenteel niet van toepassing.

Twee kleine frontendcorrecties zijn uitgevoerd: de CTA op ontdekdetails volgt de werkelijk beschikbare URL en de jaarkalenderknoppen benoemen de ticketzoekopdracht. Er zijn geen betaalcontracten, backendbestanden, datasets, i18n-bestanden of dependencies gewijzigd.

## Validatie

Uitgevoerd vanuit `frontend/`:

- `npx tsc --noEmit`: geslaagd.
- `npm test`: 39 geslaagd, 0 mislukt.
- `npm run build`: geblokkeerd door `Error: EPERM: operation not permitted, mkdir 'C:\Users\Marco\EventsPlanner\frontend\.next\types\app\events\[id]'`. Dit is een Windows-bestandstoegangsfout tijdens het schrijven naar `.next`, geen bewezen codefout. Er zijn geen buildbestanden verwijderd en geen processen beëindigd.
- `git diff --check`: geslaagd. Git meldde alleen een LF/CRLF-waarschuwing. Het nieuwe, nog ongetrackte rapport valt niet onder `git diff --check`.
