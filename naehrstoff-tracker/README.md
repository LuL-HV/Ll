# Nährstoff-Tracker

Ernährungstagebuch mit Barcode-Scanner, läuft als Claude-Artefakt.

- `index.html`, `app.js` (Oberfläche, Suche), `scan.js` (Barcode), `store.js` (Tagebuch-Speicher)
- `data/` ist nicht eingecheckt (ca. 180 MB). Skripte in einem Arbeitsordner mit `app/data/` und `off/` ausführen:
  - `daten/bls.py <BLS_4_0_Daten_2025_DE.xlsx> app/data/bls.json` (blsdb.de, CC BY 4.0, braucht openpyxl)
  - `daten/ch.py <Schweizer_Nahrwertdatenbank.xlsx> app/data/ch.json` (naehrwertdaten.ch, Quellenangabe nötig)
  - `daten/off.py` (Open Food Facts, ODbL) liest `off/h.tsv` (Kopfzeile des CSV-Exports) und `off/all.tsv`
    (Export ohne Kopfzeile, per `cut -f` auf die Spalten in `COLS` gekürzt) und schreibt:
    `q0..q99.json` Produkte nach Barcode modulo 100, `top.json` beliebteste 12.000, `w0..w55.json` Namensindex
- Die Reihenfolge der 29 Nährstoffe ist in `app.js`, `bls.py`, `ch.py` und `off.py` gleich und darf nur gemeinsam geändert werden.
- Zahl der q- und w-Dateien sowie die Wort-Zuordnung (`bucket`) müssen in `app.js` und `off.py` übereinstimmen.
- Fotos von Nährwerttabellen automatisch auszulesen wurde getestet und verworfen (7 von 96 brauchbar, davon 4 mit Abweichungen).
