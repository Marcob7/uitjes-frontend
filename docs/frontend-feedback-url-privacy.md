# Feedback: URL en privacy

Voorheen stuurden `/feedback` en `/feedback-test` `window.location.href` als `page_url` mee. Daardoor konden queryparameters en fragmenten, waaronder e-mailadressen, tokens of zoektekst, in een feedbackrecord terechtkomen.

Beide formulieren sturen via `POST /api/feedback/` dezelfde veldnamen als voorheen. Het Django-model en de serializer gebruiken voor `page_url` een optioneel `URLField`; een relatief pad wordt daarom niet gebruikt. De feedbackview valideert en bewaart deze waarde, maar gebruikt haar verder niet voor de verwerking. Er is geen backendcode gewijzigd.

`getSafeFeedbackPageUrl` houdt nu alleen de origin van de geopende site en het pad over, bijvoorbeeld `https://eventsplanner.nl/nl/zoeken`. Querystring en fragment worden verwijderd. Een externe of ongeldige bronwaarde valt terug op `/feedback` op dezelfde origin. Ook paden met gecodeerde scheidingstekens voor een geneste URL vallen terug. De bestaande navigatie naar `/feedback` geeft geen `from`-parameter mee; het formulier leest die ook niet. De helper gebruikt alleen de actuele browserlocatie als bron en neemt geen origin uit een queryparameter over.

Gerichte tests dekken gewone en gelokaliseerde paden, querystrings, fragmenten, externe en ongeldige URL's en gecodeerde geneste waarden. De overige feedbackvelden en formulierafhandeling zijn gelijk gebleven.

Openstaand: het pad zelf kan betekenisvolle informatie bevatten als toekomstige routes persoonsgegevens in een pad opnemen. Deze gerichte wijziging vervangt de nog ontbrekende algemene privacyverklaring niet.
