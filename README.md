# Treningsdagbok for keepere

Demo uten database, laget live på Cupfinaleseminaret 11.12.2026 under
workshopen «KI i keepertreningen». Ønskene kom fra keepertrenerne i salen.

Appen er bare HTML, CSS og JavaScript. Keeperen er oppdiktet, og alt du fører
lagres bare i nettleserens `localStorage`. Ingenting sendes noe sted.

## Kom i gang

Åpne `index.html` i nettleseren, eller start en lokal server:

```sh
npm start   # http://localhost:4173
npm test    # tester for belastningsberegningen
```

## For utviklere

| Fil | Ansvar |
| --- | --- |
| `js/model.js` | Datamodell, eksempeldata, belastning (minutter × RPE), perioder |
| `js/app.js` | Faner, visninger og hendelser |
| `styles.css` | All stil |

Testene kjører med `node --test` og trenger ingen avhengigheter.
