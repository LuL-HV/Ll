# Nährstoff-Tracker

Ernährungstagebuch mit Barcode-Scanner, läuft als Claude-Artefakt.

- `index.html`, `app.js` (Oberfläche, Suche), `scan.js` (Barcode), `store.js` (Tagebuch-Speicher)
- `data/` ist nicht eingecheckt (ca. 56 MB). Neu erzeugen:
  - `daten/bls.py <BLS_4_0_Daten_2025_DE.xlsx> data/bls.json` (Quelle: blsdb.de, CC BY 4.0, braucht openpyxl)
  - `daten/off.py` liest `off/h.tsv` (Kopfzeile) und `off/dach.tsv` (Zeilen aus dem CSV-Export von Open Food Facts,
    gefiltert auf DE/AT/CH-Tags oder -Barcodes, ODbL) und schreibt `app/data/p0..79.json` und `top.json`
- Die Reihenfolge der 29 Nährstoffe ist in `app.js`, `bls.py` und `off.py` gleich und darf nur gemeinsam geändert werden.
