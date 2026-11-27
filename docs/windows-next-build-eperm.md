# Windows: Next.js-build faalt met EPERM

## Bevindingen (27 november 2026)

`npm run build` faalt tijdens `Creating an optimized production build ...` met:

`EPERM: operation not permitted, mkdir 'C:\Users\Marco\EventsPlanner\frontend\.next\static\chunks\app\festivals\lijst'`

Eerdere builds faalden op wisselende paden in `.next/server/app` en `.next/types/app`, waaronder mappen met `[slug]` of `[category]`. De fout bij `festivals/lijst` laat zien dat vierkante haken geen vereiste voorwaarde zijn.

De omgeving gebruikt Node.js 24.12.0, npm 11.7.0 en Next.js 14.2.35. `package.json` voert met `npm run build` rechtstreeks `next build` uit. `next.config.js` heeft geen `distDir`; de standaardmap is `.next`. `tsconfig.json` neemt gegenereerde `.next/types` op. `.gitignore` negeert `.next`. Er is geen gevonden script dat tijdens de build `.next` opruimt of wijzigt. Een tegelijk draaiende `next dev` zou dezelfde standaardmap gebruiken, maar bij deze controle was via `Get-Process node,npm` geen dergelijk proces zichtbaar. Procesdetails via CIM waren door toegangsbeperking niet beschikbaar.

`.next` bestond al. ACL's op `.next` en de betrokken submap geven de sandboxgebruikers wijzigingsrechten; er zijn geen afwijkende bestandsattributen of links gezien. Een gerichte PowerShell-mapaanmaak en een losse Node `fs.mkdirSync` in de betrokken bovenliggende map slaagden; de testmappen zijn direct weer verwijderd. Dit sluit een algemeen schrijfverbod op die map uit, maar bewijst geen afwezigheid van kortstondige locks of beveiligingsinterferentie tijdens de build.

Voor één diagnostische build is `distDir` tijdelijk op `.next-build-diagnostic` gezet. Ook die build faalde met `EPERM` bij `mkdir 'C:\Users\Marco\EventsPlanner\frontend\.next-build-diagnostic\server\app\jaarkalender\[daySlug]\[event]'`. `next.config.js` is direct hersteld. Alleen de door deze test aangemaakte diagnostische map is daarna verwijderd. De bestaande `.next`-map en actieve processen zijn niet aangeraakt.

## Conclusie en vervolg

De oorzaak is nog niet bewezen. Het probleem is reproduceerbaar tijdens Next.js-builds in zowel de bestaande als een nieuwe buildmap. De gegevens wijzen niet specifiek op verouderde `.next`-bestanden of vierkante haken. Er is daarom geen permanente configuratie- of applicatiecodewijziging gedaan.

Voor een volgende build: controleer eerst of `next dev`, `next build` of andere Node-processen dezelfde checkout gebruiken; laat actieve ontwikkelsessies ongemoeid. Voer daarna vanuit `frontend/` eenmaal `npm run build` uit en noteer het exacte `EPERM`-pad. Als het ook zonder concurrerend proces blijft optreden, onderzoek met de Windows-beheerder beveiligings- of file-locklogs rond dat tijdstip en de betrokken map. Schakel beveiliging niet uit en verwijder `.next` niet zolang niet vaststaat dat die map ongebruikt is.
