# Offene Portfolio-Features

Die Ergänzungen sollen als Arbeitsproben zeigen, welche Entscheidungen hinter den Projekten stecken. Neue Blöcke orientieren sich an der vorhandenen Typografie, den Abständen und den Bewegungsabläufen des Portfolios.

## Reihenfolge

1. [Behind the Build](#1-behind-the-build)
2. [Shrinkify mit Bildkompression im Browser](#2-shrinkify-mit-bildkompression-im-browser)
3. [Eine Designentscheidung zum Durchspielen](#3-eine-designentscheidung-zum-durchspielen)
4. [Verlinkbare Arbeitsproben für verschiedene Rollen](#4-verlinkbare-arbeitsproben-für-verschiedene-rollen)

## 1. Behind the Build

Ein aufklappbarer Eintrag am Ende von `/work` erklärt, wie der Browser das passende Cover auswählt und wie die Galerie ihre wiederholten Karten für die Scrollschleife nutzt.

### Umsetzung

- [ ] Den Eintrag unter einer eigenen Sprungmarke ergänzen. Ausgangsproblem, technische Entscheidung und beobachtetes Ergebnis in je einem kurzen Absatz beschreiben.
- [ ] Unter `Inspect a cover` eine bestehende Cover-Variante als Beispiel laden. Die Probe erst beim Öffnen initialisieren.
- [ ] Die dargestellte Breite in CSS-Pixeln, die ausgewählte Auflösung und das Format ausgeben. Die gewählte Datei über `currentSrc` zuordnen und die Auflösung aus den hinterlegten Bildvarianten lesen.
- [ ] Die historische Einsparung von rund 3,16 MB beim JPEG-Transfer mit Browserprofil, Messsituation und Einheit dokumentieren. Den Quelltext und die vollständige Messung verlinken. Für einen späteren Eintrag eignet sich die Messung der Rechtstexte von 44,25 auf 3,85 kB gzip. [Galerie](../src/components/sections/GallerySection/GallerySection.tsx) · [Bildgrößen](../src/components/common/getCoverImageSizes.ts) · [Performance-Messungen](08_TECHNISCHER_PERFORMANCE_REVIEW.md)

### Abnahme

- [ ] Die Überschrift beschreibt den Eintrag auch im eingeklappten Zustand. Die Sprungmarke und das Aufklappen per Tastatur funktionieren.
- [ ] Auflösung und Format stimmen beim Öffnen und nach einer Größenänderung mit der geladenen Datei überein. Im geschlossenen Zustand laufen keine zusätzlichen Bildmessungen oder Animationsframes.

## 2. Shrinkify mit Bildkompression im Browser

Eine Demo in der Shrinkify-Case-Study zeigt an demselben Bild, wie sich Qualität, Dateigröße und sichtbare Details bei lokaler Kompression verändern.

### Umsetzung

- [ ] Ein vorbereitetes Beispielbild und einen festen Bildausschnitt für den Vergleich auswählen.
- [ ] Zwei Qualitätsstufen und eine kleine Auswahl an Ausgabeformaten anbieten. Das Bild lokal im Browser umwandeln.
- [ ] Original und Ergebnis mit Dateigröße, Abmessungen und tatsächlich erzeugtem Format vergleichen. Das Ergebnisformat aus `Blob.type` ablesen und einen möglichen Rückfall des Browsers auf PNG korrekt anzeigen. [HTML-Standard zur Canvas-Kodierung](https://html.spec.whatwg.org/multipage/canvas.html#serializing-bitmaps-to-a-file)

Als späterer Ausbau kann die Demo ein eigenes Bild lokal verarbeiten. Dafür Dateigröße und Pixelzahl begrenzen.

### Abnahme

- [ ] Beide Vorschaubilder zeigen denselben Ausschnitt. Die Größenangaben entsprechen den tatsächlichen Dateien.
- [ ] Die Demo ist per Tastatur und auf schmalen Viewports bedienbar. Der Text beschreibt die lokale Umwandlung. Messwerte aus dem ursprünglichen Backend sind ein eigener, separat belegter Vergleich.

## 3. Eine Designentscheidung zum Durchspielen

Ein kleines Experiment in der Varia-Case-Study zeigt, wie die Position von Hotspot-Erklärungen die Nutzung beeinflusst.

### Umsetzung

- [ ] Das vorhandene Varia-Beispiel und eine Aufgabe verwenden, etwa die Trageschlaufe finden und ihre Funktion nachlesen.
- [ ] Für dieselbe Aufgabe einen Tooltip am Hotspot und die vorhandene Detailfläche anbieten. Einen eigens für die Case Study ergänzten Tooltip als Alternativentwurf kennzeichnen.
- [ ] Je einen Vorteil und eine Einschränkung der Varianten beschreiben und die tatsächliche Entscheidung belegen. Den Vergleich über eine Sprungmarke erreichbar machen.

### Abnahme

- [ ] Aufgabe, Bild und Information stimmen in beiden Varianten überein. Beide sind über Touch und Tastatur bedienbar.
- [ ] Die Case Study macht deutlich, welche Variante im Portfolio verwendet wird und warum.

## 4. Verlinkbare Arbeitsproben für verschiedene Rollen

Eine kurze Auswahl auf `/work` hilft, passende Arbeitsproben für Bewerbungen gezielt zu finden und zu teilen.

### Umsetzung

- [ ] Zwei kuratierte Listen für `Interaction design` und `Frontend engineering` anlegen. Jeweils zwei oder drei konkrete Sprunglinks auswählen.
- [ ] Für Interaction Design das Motion Lab und einen passenden Varia-Abschnitt aufnehmen. Für Frontend Engineering einen nachvollziehbaren Implementierungsausschnitt und eine belegte Performance-Verbesserung auswählen.
- [ ] Pro Link in einem Satz erklären, was Besucher dort ausprobieren oder nachvollziehen können. Die Ziele direkt in den Case Studies verankern.

### Abnahme

- [ ] Beide Auswahlen sind per Tastatur erreichbar. Die Sprunglinks öffnen in einer frischen Sitzung den richtigen Abschnitt.

## Erledigt

- [x] **Trittfrequenz als Bewegungsstudie.** `/freetime` verbindet Triathlon, Halbmarathon und Radrennen mit dem Cadence Lab unter `#cadence-lab`. Der Tastatur- und Touch-Regler steuert 50 bis 110 simulierte RPM, die Dauer pro Kurbelumdrehung und eine Kurve über drei Sekunden. Die Rotation ist pausierbar. Bei reduzierter Bewegung bleiben Werte und Kurve sichtbar. [Freetime-Seite](../src/pages/FreetimePage.tsx) · [Cadence Lab](../src/components/sections/Freetime/CadenceLab.tsx)

<details>
<summary>Bildnachweis für Freetime</summary>

Das Schwarzweißmotiv ist mit ImageGen erstellt. Die Seite liefert responsive AVIF-Varianten und einen JPEG-Fallback aus. [AVIF 640 px](../src/assets/images/freetime-cycling-w640.avif) · [AVIF 960 px](../src/assets/images/freetime-cycling-w960.avif) · [AVIF 1440 px](../src/assets/images/freetime-cycling-w1440.avif) · [JPEG 1280 px](../src/assets/images/freetime-cycling-w1280.jpg)

> Use case: photorealistic-natural. Original editorial photograph for the Freetime page of a minimalist interaction designer's portfolio about endurance sports. Wide 3:2 landscape composition, high contrast fine-grained black and white film photograph. A small group of two real-looking amateur road cyclists, seen from behind in plain dark racing kit and helmets, leaning naturally into a clean long curve on a quiet smooth asphalt road at early morning. Low trailing camera near road level, slight intentional motion blur on asphalt edges, spokes and passing roadside grass, riders still recognizable. One continuous white road-edge line gives the image a strong diagonal from the lower left into the curve. Open rolling terrain with a dark ridge and pale overcast sky, road dominant, decisive graphic composition. Keep both riders around the central 55 percent of the frame so a 4:3 crop also works. Deep charcoal shadows, softly luminous silver sky, true monochrome, no sepia, no added colors. Contemporary sports editorial and a quiet, impressionistic sense of speed. No faces turned toward camera, no text, brands, numbers, watermarks, vehicles, spectators, excessive digital effects, or identifiable real event.

</details>
