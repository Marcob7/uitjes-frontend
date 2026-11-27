# EP-UX-02 — Events-navigatie

Events verwees naar `/event-details`, een rechtstreeks bereikbare voorbeeldpagina met vaste, deels verlopen evenementgegevens uit 2026. Die pagina blijft bestaan en bevat nog verouderde voorbeeldcontent; beoordeel haar afzonderlijk vóór publieke release. De navigatiewijziging lost die content niet op.

Events verwijst nu naar `/zoeken`: deze bestaande pagina biedt een zoekveld, suggesties, resultaten en filters. `/ontdek` biedt een stadsgerichte ontdekflow; `/events` toont alleen een zoekterm en is geen volwaardige lijst. Er is geen nieuwe dataset of detailroute toegevoegd.

Onderzocht zijn `app/zoeken/`, `app/ontdek/`, `app/events/`, `app/event-details/`, de centrale configuratie `lib/navigation/siteNavigation.ts`, `components/home/navBar.tsx` en `components/SiteFooter.tsx`. De footer heeft geen Events-link. De enige overige verwijzing in applicatiecode naar `/event-details` is de fallback voor een kalenderactie op die pagina zelf; bestaande detail- en kalenderfunctionaliteit blijft behouden. Bestaande tests zijn gecontroleerd; er is geen test die de oude primaire bestemming vereist.

Desktop en mobiel gebruiken dezelfde centrale items en `localePathname`. Desktop filtert Zoeken op item-id, zodat Events met dezelfde bestemming zichtbaar blijft. Op `/zoeken` is alleen Zoeken actief: bij gedeelde bestemmingen krijgt het eerste item de actieve status. De bestaande mobiele menuafhandeling voor openen, sluiten, routewissel, Escape, focus en responsive breakpoint blijft behouden. De kaarten in ‘Vandaag’ waren links naar `#binnenkort`, geen details; ze zijn nu niet-interactieve kaarten. De overige voorbeeldinhoud en data blijven intact.

Een actuele en betrouwbare evenementendataset, de toekomst van `/event-details` en eventuele echte detailbestemmingen voor de voorbeeldkaarten vragen later een dataset en/of productbesluit. Ook elders gebruikte vaste gegevens zijn niet aangepast.

## Validatie

- `npx tsc --noEmit`: geslaagd na afloop van de build. Een gelijktijdige eerdere run zag tijdelijk ontbrekende gegenereerde `.next/types` tijdens de build.
- `npm test`: 43 tests geslaagd, inclusief twee navigatieregressietests.
- `npm run build`: mislukt met `EPERM: operation not permitted, mkdir 'C:\Users\Marco\EventsPlanner\frontend\.next\types\app\inspiratie\[category]'`. Geen bestanden verwijderd of processen beëindigd.
- `git diff --check`: geslaagd; Git meldde bestaande LF/CRLF-waarschuwingen in andere bestanden.
- Geen Playwright uitgevoerd.
