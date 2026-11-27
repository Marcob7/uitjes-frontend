# Audit gebruikerscontent en moderatie

Datum: 27 november 2026  
Scope: frontendonderzoek; geen backendwijzigingen, nieuwe functies of Playwright.

## Conclusie

EventsPlanner heeft in de onderzochte gebruikersroutes geen mogelijkheid om zelf openbare content te publiceren of andere gebruikers te benaderen. Moderatie, een formele contentmeldactie en gebruikersblokkering zijn daarom **momenteel niet van toepassing**. Er is geen noodzakelijke moderatiefunctie aangetoond die ontbreekt. Applicatiecode is niet gewijzigd.

## Inventarisatie

| Onderdeel | Waargenomen content of invoer | Zichtbaarheid en oordeel |
| --- | --- | --- |
| Homepage | Redactionele uitjes en evenementen; geen publicatieformulier of aantoonbare openbare testimonialstroom. | Publieke redactionele content, geen bezoekersbijdrage. |
| `/ontdek` en `/ontdek/[slug]` | Uitjeskaarten en details met in sommige datasets rating, reviewaantal en optionele `reviews_href`. | Gegevens van `lib/api/cityContent.ts` of lokale voorbeelddata in `components/city-explore/data.ts` en `lib/dummy/inspirationResults.ts`; geen reviewtekst, auteur, plaatsingsactie of moderatiestatus in de frontend. Een eventuele reviewlink verwijst naar een opgegeven bron, niet naar een eigen reviewformulier. |
| `/inspiratie` en detailroutes | Samengestelde/redactionele inspiratie en uitjesgegevens. | Geen bezoekerspublicatie of reacties. |
| Festivalroutes en details | Festivalgegevens en doorklikacties. | Geen eigen reviews, opmerkingen of uploads gevonden. |
| `/saved` | Favorieten uit accountdata en lokaal opgeslagen plekken (`components/SavedFavoritesPage.tsx`). | Alleen in de eigen opgeslagen lijst; geen gedeelde lijst of publiek profiel. |
| `/feedback` | Bericht, optioneel e-mailadres en pagina-URL via `POST /api/feedback/`. | Privé-inzending voor beheer; geen openbare weergave. De pagina zegt dat feedback in Django Admin verschijnt. |
| `/contact` | Naam, e-mail, onderwerp en bericht via Forminit. | Privécontact met de beheerder; geschikt om onjuiste informatie te signaleren, geen formeel moderatiemeldproces. |
| `/account` | Naam/gebruikersnaam en e-mailadres van de ingelogde gebruiker. | Alleen eigen accountscherm; geen openbare profielroute of gebruikersrelatie. |

Zoektermen voor reviews, ratings, reacties, meldingen, blokkeren, moderatie, uploads en communityfuncties leverden geen bezoekersflow op die content publiceert. `feedback-test` is een afzonderlijke ontwikkelpagina die feedback kan verzenden, geen publieke contentfunctie. De FAQ verwijst voor fouten in informatie naar feedback of contact.

## Meldingen, blokkeren en beheer

Bezoekers kunnen fouten in evenementinformatie via `/contact` doorgeven. `/feedback` vraagt specifiek om verbetersuggesties voor mobiel en verstuurt die naar het bestaande feedbackendpoint. Beide zijn algemene privékanalen. Er is **nog geen formeel meldproces geïmplementeerd** met content-ID, reden, status of terugkoppeling; zonder openbare bezoekerscontent is dat geen aangetoond functioneel gemis. Er is geen blokkeeractie nodig: openbare profielen, chat, reacties, volgen en berichten tussen gebruikers zijn niet aangetroffen.

Het frontendcontract toont `POST /api/feedback/` en een respons met `id`. Het contactformulier post naar Forminit. Een moderatie- of reportendpoint wordt vanuit de onderzochte frontend niet aangeroepen. Omdat geen openbare gebruikerscontent is gevonden, zijn Django-modellen en endpoints buiten deze beperkte backendinspectie gebleven. Django Admin voor privéfeedback is geen bewijs van contentmoderatie.

## Privacy en veiligheid

- Het accountscherm toont het e-mailadres alleen binnen de ingelogde accountweergave. In de onderzochte publieke routes is geen e-mailadres van een bezoeker gevonden.
- Berichten uit contact en feedback worden nergens als openbare content gerenderd. Dynamische tekst in de onderzochte kaarten en accountweergave gaat via gewone React-tekstexpressies; er is geen HTML-rendering van bezoekersinzendingen gevonden.
- Feedback verstuurt ook de huidige pagina-URL en een optioneel e-mailadres. Queryparameters in die URL kunnen persoonlijke gegevens bevatten. Dit is een bestaand gegevensminimalisatiepunt voor een aparte product/privacybeslissing, geen moderatieprobleem.
- Contact gaat naar een externe formulierdienst. Verwerking en bewaartermijn daarvan zijn niet uit de frontend te bevestigen. De eerder vastgelegde ontbrekende privacyverklaring blijft relevant.

## Problemen, verbeteringen en productbeslissingen

Er is geen bewezen probleem dat een moderatiefunctie of codewijziging in deze taak rechtvaardigt. **Uitgevoerde frontendverbeteringen: 0.** Een zichtbare technische tekst op `/feedback` noemt Django Admin; dit is verwarrend voor bezoekers, maar valt onder een afzonderlijke copyverbetering en is hier niet aangepast vanwege de expliciete scenario-A-instructie om geen code te wijzigen.

Later te besluiten:

1. Of de huidige rating- en reviewaantallen in voorbeelddata en echte stadscontent actueel en correct geattribueerd zijn. Dit is een content/datasetvraag, geen eigen reviewsysteem.
2. Of een gestructureerde melding van onjuiste evenementinformatie gewenst is naast het bestaande contactformulier. Bepaal eerst proces en contract.
3. Als openbare reviews, profielen of uploads worden toegevoegd: leg eigenaarschap, publicatiestatus, meldcontract, beheerproces en privacyvoorwaarden vast vóór frontendimplementatie.
4. Beoordeel de pagina-URL in feedback en de ontbrekende privacyverklaring in de bestaande privacywerkstroom.

Zie ook `frontend-forms-reliability-audit.md` en `frontend-support-accessibility-audit.md` voor de eerdere controles van contact en feedback.

## Validatie

- `npx tsc --noEmit`: geslaagd.
- `npm test`: 39 tests geslaagd, 0 mislukt.
- `npm run build`: geslaagd; alleen bestaande Browserslist- en edge-runtimewaarschuwingen.
- `git diff --check`: geslaagd.
- Playwright niet uitgevoerd, volgens opdracht.
