# E2E-testen

De frontend heeft Playwright-tests voor de homepagezoekopdracht en beide keuzeprocessen. Start ze vanuit `frontend`:

```powershell
npm install
npx playwright install chromium
npm run test:e2e
```

Playwright start een geïsoleerde fixture-API op `localhost:3199` en de Next.js-ontwikkelserver op `localhost:3103`, en ruimt beide na de test op. De API levert uitsluitend testrecords; Amsterdam is leeg en Amersfoort simuleert een fout. `reuseExistingServer` staat uit. Normaal gebruikt Playwright zijn geïnstalleerde Chromium; met `PLAYWRIGHT_CHROMIUM_EXECUTABLE` kan een bestaande compatibele browser worden gekozen.

Bij een fout schrijft Playwright screenshots en traces naar `test-results/` en
het HTML-rapport naar `playwright-report/`. Beide mappen staan in `.gitignore`.
Open na een mislukte run het rapport met:

```powershell
npx playwright show-report
```

De keuzeproces-tests doorlopen stadkeuze, antwoorden, preview, resultaten, filters, detail, stadwissel, lege en foutrespons en demo. Ze bewijzen niet de toestand van de publieke backend of de definitieve handmatige acceptatie.

Deze lokale Playwright-browser draait naast de testserver. Dit is onafhankelijk
van de geïsoleerde Codex-browser, die niet automatisch toegang heeft tot een
server op de lokale loopbackinterface.

In een sandbox kan loopbacktoegang geblokkeerd zijn; voer de tests dan uit in een normale lokale PowerShell-sessie. Gebruik `localhost` zoals in de configuratie: een afwijkende hostnaam kan lokale rewrites beïnvloeden.
