# Osservatorio rischi AI

[English below](#ai-risk-observatory)

Raccolta di ricerche, rapporti e incidenti sui rischi dell'intelligenza artificiale, in italiano e in inglese.

**Sito:** https://nerotux-stack.github.io/osservatorio-rischi-ai/

Temi: mitigazione e controllo, comportamenti ingannevoli, incidenti, uso malevolo, etica e società, rischi delle tecniche di addestramento.

Ogni voce è riassunta dalla fonte originale e indica i propri limiti e la natura della fonte. Le sintesi e le traduzioni sono scritte da Claude, un modello di Anthropic: prima di citare un dato, apri la fonte. Criterio e limiti sono in [METHOD.md](METHOD.md).

La raccolta si aggiorna una volta a settimana, dopo un controllo degli sviluppi sulle voci già presenti.

## Dati

Una scheda JSON per voce in `data/entries/AAAA/MM/`. Le regole sono in [docs/CONTRIBUTING-ENTRIES.md](docs/CONTRIBUTING-ENTRIES.md). Il sito pubblica tutte le voci in un solo file: `entries.json`.

## Uso in locale

Serve Node 20 o successivo, senza altre dipendenze.

```
npm test
npm run validate
npm run build
```

Il sito viene scritto in `dist/`. Per vederlo serve un server locale, per esempio `python -m http.server --directory dist`.

## Errori

[Segnala un errore](https://github.com/neroTux-stack/osservatorio-rischi-ai/issues/new?template=correction.yml).

## Licenze

Codice: [MIT](LICENSE). Testi delle schede: [CC BY 4.0](LICENSE-CONTENT).

---

# AI Risk Observatory

A collection of research, reports and incidents on the risks of artificial intelligence, in Italian and English.

**Site:** https://nerotux-stack.github.io/osservatorio-rischi-ai/#lang=en

Themes: mitigation and control, deceptive behaviour, incidents, malicious use, ethics and society, risks of training techniques.

Each entry is summarised from the original source and states its own limits and the nature of the source. Summaries and translations are written by Claude, a model made by Anthropic: before quoting a figure, open the source. The inclusion rule and its limits are in [METHOD.md](METHOD.md).

The collection is updated once a week, after a check for developments on existing entries.

## Data

One JSON file per entry in `data/entries/YYYY/MM/`. The rules are in [docs/CONTRIBUTING-ENTRIES.md](docs/CONTRIBUTING-ENTRIES.md). The site publishes all entries in a single file: `entries.json`.

## Running it locally

You need Node 20 or later and nothing else. Run the three commands above: the site is written to `dist/`. To view it, use a local server, for example `python -m http.server --directory dist`.

## Errors

[Report an error](https://github.com/neroTux-stack/osservatorio-rischi-ai/issues/new?template=correction.yml).

## Licences

Code: [MIT](LICENSE). Entry texts: [CC BY 4.0](LICENSE-CONTENT).
