# EP-QUAL-12 — Externe AI-verwerking en gegevensbescherming

Datum: 27 november 2026. Scope: de aanwezige frontendcode, dependencybestanden en gerichte Django-inspectie. Uitkomst: **scenario A — geen actieve externe AI-datastroom aangetoond; momenteel niet van toepassing**. Dit is een conclusie over de onderzochte repository, geen garantie over een afwijkende deployment of verkeer buiten deze code.

## Onderzoek en bevindingen

- `package.json`, `package-lock.json` en `backend-only/requirements.txt` bevatten geen herkenbare AI-SDK. Een zoekactie in `frontend/app`, `components`, `lib`, `src` en `backend-only/events` op `openai`, `anthropic`, `gemini`, `generative-ai`, `langchain`, `llm`, `chatgpt`, `huggingface`, `replicate`, `ollama`, `ai_client`, `ai_service`, `completion` en `embeddings` leverde geen AI-integratie op. De namen in `frontend/.env.local` zijn alleen op naam bekeken: `NEXT_PUBLIC_API_BASE_URL` en `NEXT_PUBLIC_USE_DUMMY_DATA`; waarden en credentials zijn niet gelezen. De aanwezige Next.js API-route `app/api/city-content/route.ts` geeft een GET-verzoek door aan de eigen Django city-content-API.
- De Inspiratiewizard (`app/inspiratie/`, `components/inspiration/InspirationChoiceFlow.tsx`) vraagt stad, gezelschap, moment en sfeer. Bij een locatieverzoek zet browsergeolocatie coördinaten lokaal om naar de dichtstbijzijnde ondersteunde stad via `lib/dummy/inspirationResults.ts`. De stad staat in de URL als `city`; de overige antwoorden blijven in componentstate. Voor ondersteunde steden haalt `getCityContentByCity` openbare evenementgegevens op via de bestaande city-content-API. `lib/inspiration/cityContentMapper.ts` gebruikt deze backendresultaten, of de lokale `inspirationResults` als fallback. Stad, gezelschap, moment en sfeer worden vervolgens in de frontend met vaste categorie- en tekstregels gefilterd; de zes eerste resultaten vormen de preview. De antwoorden en coördinaten worden in deze flow niet naar een AI-aanbieder verstuurd. De API ontvangt voor de wizard de gekozen stad, niet de andere antwoorden.
- Zoeken (`app/zoeken/`, `components/search/`, `lib/search/searchResults.ts`) leest de zoekterm uit de URL. Lokale inspiratie- en festivalgegevens worden doorzocht. `searchCityContent` stuurt de zoekterm en regelgebaseerde aliassen naar de eigen city-content-API voor kandidaatresultaten. `scoreFields` en `sortResults` bepalen de relevantie met vaste veldgewichten, beoordelingen en titelvolgorde; de filters in `lib/search/searchSelectors.ts` werken op de opgehaalde resultaten. In deze onderzochte zoekflow is geen opslag van zoekgeschiedenis of AI-zoekdienst aangetroffen. De zoekterm is wel onderdeel van de URL en het verzoek aan de eigen backend; uitspraken over infrastructuurlogs zijn op basis van deze code niet mogelijk.
- De Django-route `events/urls.py` koppelt `city-content/` aan `city_content_list`. `events/views.py` gebruikt `apply_city_content_filters` met Django `Q(...__icontains=...)` voor stad, trefwoorden en overige velden. Er is geen AI-aanroep voor aanbeveling, zoeken, contentgeneratie of feedback aangetroffen. `feedback_create` valideert het bericht en slaat dit via `FeedbackSerializer` op; het roept geen AI-dienst aan. De bekeken import- en nieuwsbriefroutines zijn aparte beheer- en mailfuncties, geen AI-gebruikersflow.
- Forminit, kaart- en afbeeldingsbronnen, Google-authenticatie en maildiensten zijn binnen deze taak niet als AI-verwerking geclassificeerd. Een externe dienst op zich bewijst geen AI-verwerking.

## Gegevensbescherming en besluiten

Er is geen overdracht van persoonsgegevens of gebruikersinvoer aan een externe AI-aanbieder aangetoond. Een AI-specifieke transparantie- of toestemmingsflow is daarom op basis van deze bevindingen niet van toepassing. De algemene privacyinformatie voor bestaande gegevensstromen, waaronder de afzonderlijk openstaande privacyverklaring, valt buiten deze audit. Bewaartermijnen, modeltraining en juridische grondslagen van externe AI-diensten zijn niet beoordeeld omdat geen dergelijke dienst is aangetroffen.

Er is geen product- of privacybesluit voor een bestaande AI-functie nodig. Als later een AI-integratie wordt ontworpen, is een afzonderlijke beoordeling nodig van de concrete gegevens, aanbieder, logging, gebruikersinformatie en eventuele toestemming vóór activering. Deze audit heeft geen applicatiecode, aanbevelingslogica, zoekranking, dependencies of privacyfunctionaliteit gewijzigd. Er was geen aantoonbare foutieve AI-claim die een kleine codecorrectie rechtvaardigde.

## Validatie

Uitgevoerd vanuit `frontend/`:

- `npx tsc --noEmit`: geslaagd.
- `npm test`: 39 tests geslaagd, 0 mislukt.
- `npm run build`: geblokkeerd door Windows-bestandstoegang tijdens het aanmaken van een `.next`-map: `Error: EPERM: operation not permitted, mkdir 'C:\Users\Marco\EventsPlanner\frontend\.next\server\app\inspiratie\[category]'`. Dit bewijst geen codefout. Er zijn geen buildbestanden verwijderd en geen processen beëindigd.
- `git diff --check`: geslaagd. Het nieuwe auditrapport is nog niet toegevoegd aan de Git-index en valt daarom niet onder deze diffcontrole. Een ander reeds aanwezig, ongetrackt auditbestand is niet gewijzigd.
