# Portfolio-Features und Interaktionen

Stand 5. Dezember 2026. Dieser Plan beschreibt Ergänzungen für das bestehende Portfolio und einen gezielten Umbau der Stationen auf `/info`. Das Hero über zwei Viewporthöhen, die Galerie und die bisherigen Seitenübergänge sind die gestalterische Basis. Neue Blöcke verwenden die vorhandene Typografie, Farben und Abstände.

Für Bewerbungen sollten die Features eine konkrete Arbeitsprobe liefern. Eine Interaktion gehört dorthin, wo eine Case Study erklärt, welche Aufgabe dahintersteht und welche Entscheidung Ricardo getroffen hat. Die Vorschläge für sichtbare Bedienelemente sind auf Englisch formuliert, passend zu den bestehenden Projektseiten. [Befragung von UX-Einstellungsverantwortlichen](https://www.nngroup.com/articles/ux-design-portfolios/)

## Reihenfolge

| Priorität | Was zuerst fertig werden sollte | Woran man es erkennt |
| --- | --- | --- |
| 1 | Motion Lab für Semantic Motion bauen | Eine einzelne Aktion vermittelt drei Zustände und funktioniert auch mit der Tastatur. |
| 2 | Varia-Demo und Build-Einblick ergänzen | Jede Erweiterung vermittelt eine eigene Stärke und lässt sich direkt verlinken. |

Für das Motion Lab eine Vergleichsversion mit der heutigen Seite sichern.

## 1 · Motion Lab auf der Semantic-Motion-Projektseite

In der Case Study steht nach `[OVERVIEW]` ein kleiner Block namens `Try the interaction`. Er enthält genau eine Beispielaktion, etwa `Save`. Besucher wählen `Success` oder `Error` und lösen den Zustand aus. Bei Erfolg ändert sich die Beschriftung zu `Saved` mit Haken und kurzem Impuls. Bei Fehler bleibt der Button zur Wiederholung verfügbar. Ein kurzer Hinweis sagt, warum die Aktion fehlgeschlagen ist, etwa `Enter a project name first.` Eine eigene Option `Reduced motion` spielt dieselben Zustände mit Symbol und Text bei ruhiger Position ab. Die Demo respektiert die Systemeinstellung für reduzierte Bewegung in beiden Zuständen.

Die gleiche Komponente vermittelt Abschluss und Handlungsbedarf auf unterschiedliche Weise. Unter der Vorschau erklärt je ein kurzer Satz die Wahl der Bewegung. Ausgangspunkt sind die vorhandenen Mappings `button-feedback-success` und `button-feedback-error`. Timing und Begründung aus diesen Mappings prüfen, bevor eigene Werte veröffentlicht werden. Der vollständige Editor bietet weitere Komponenten. [Semantic Motion Framework](https://github.com/ricardotimmr/semantic-motion-framework) · [W3C zur reduzierten Bewegung](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)

**Umsetzung**

1. Einen kleinen Projektblock mit stabiler ID `motion-demo` unterhalb des Overview vorsehen. Der Block wird bei diesem Projekt über den Slug oder eine explizite Projektkonfiguration eingebunden. [Projektseite](../src/pages/ProjectDetailPage.tsx#L282) · [Narrativ](../src/components/sections/ProjectDetail/ProjectDetailNarrative.tsx#L14)
2. Zustände für Beispiel, Aktion und Wiedergabe getrennt halten. Erneute Klicks sollen den Versuch zuverlässig neu auslösen. Fokus bleibt beim benutzten Bedienelement. Statusmeldung und kurze Begründung bleiben außerhalb eines bewegten Grafikbereichs lesbar.
3. Beide Animationen für die kompakte Demo mit CSS oder Web Animations umsetzen. Später einen aufklappbaren `View code`-Abschnitt mit dem tatsächlich verwendeten Ausschnitt ergänzen. Der Einstieg in die Case Study lädt die Demo frühestens bei Annäherung an ihren Abschnitt oder bei direktem Aufruf ihrer Sprungmarke.
4. Den Demo-Bereich mit dem vorhandenen `data-text-reveal-exclude` von der allgemeinen Zeilenanimation des Seitenübergangs ausnehmen. Die Minimap sollte den Block als statische Vorschau behandeln, wenn der Block interaktive Elemente oder eigene IDs enthält. [Textanimation beim Seitenwechsel](../src/components/overlay/PageTransition/PageTransition.tsx#L181) · [Minimap-Klon](../src/components/sections/ProjectDetail/useProjectDetailMinimap.ts#L47)

**Abnahme**

- [ ] Beim Umschalten und wiederholten Abspielen erscheint der gewählte Zustand innerhalb derselben Demo.
- [ ] Erfolg und Fehler bleiben über Text und Symbol unterscheidbar. Mit aktivierter Systemeinstellung wirkt kein Bewegungsimpuls.
- [ ] Tab, Enter und Leertaste funktionieren. Der Status erscheint für assistive Technik genau einmal je Versuch.
- [ ] Der Block ist auf schmalen Viewports bedienbar und als direkter Link erreichbar.

## 3 · Interaktives Produktmodul für Varia

Unter dem Overview steht eine kleine Produktvorschau mit zwei oder drei beschrifteten Hotspots. Besucher können zwei vorbereitete Akzentfarben wählen und das Modul in schmaler oder breiter Darstellung ansehen. Beim Wechsel passen sich Bildausschnitt, Anordnung und Textfluss an. Ein Satz erklärt, welche Designentscheidung hier getestet wird. Zum Beispiel bleibt dieselbe Produktinformation in beiden Ansichten zugänglich, während die Position der Hotspots zum sichtbaren Bild passt.

Ein einzelnes freigegebenes Produktbild oder ein eigens erstelltes neutrales Beispiel verwenden. Der erste Hotspot erklärt einen konkreten Produktaspekt. Ein aktiver Hotspot bleibt auch nach dem Loslassen sichtbar. Auf Touch und per Tastatur ist dieselbe Information erreichbar. Die vorhandenen Hotspot-Entwürfe sind die Referenz für die Bedienung und Farbwahl. [Varia-Werkstatt](https://github.com/ricardotimmr/praxisprojekt-2025-varia/tree/main/src/components/werkstatt)

**Umsetzung**

1. Den ersten Stand auf `Hotspot Graphic`, zwei Farben und zwei Layouts begrenzen. Einen Button pro Hotspot mit eindeutigem Namen und sichtbarem Fokus verwenden. Die Auswahl der aktiven Markierung steuert einen beschrifteten Textbereich im normalen Dokumentfluss.
2. Bild und Hotspots auf eine gemeinsame Fläche beziehen. Die Punktkoordinaten als Anteil des tatsächlich dargestellten Bilds speichern. Falls der Bildausschnitt zwischen Layouts wechselt, je Ansicht passende Koordinaten definieren. Bei 320 CSS-Pixeln die verfügbare Breite der Seite als Obergrenze verwenden.
3. Farben aus einer kleinen Palette mit geprüftem Kontrast wählen und per CSS-Variable anwenden. Eine kurze optionale `View settings`-Ansicht kann später die drei verwendeten Konfigurationswerte zeigen. Das eigentliche Varia-Projekt bleibt über `Visit page` erreichbar.
4. Bild und Demo-Code separat laden. Dieselbe Behandlung für Seitenwechsel und Minimap wie im Motion Lab verwenden, damit die Vorschau zusammen mit dem übrigen Projekt stabil erscheint.

**Abnahme**

- [ ] Jeder Hotspot ist per Maus, Tastatur und Touch erreichbar und bleibt im Bildausschnitt an der richtigen Stelle.
- [ ] Farb- und Layoutwechsel erhalten den ausgewählten Hotspot. Die Textfläche funktioniert im hellen und dunklen Theme.
- [ ] Die schmale Ansicht passt auch bei 320 CSS-Pixeln und vergrößerter Schrift in den Viewport.

## 4 · Behind the Build

Eine aufklappbare Notiz am Ende von `/work` oder in `/info` zeigt einen Teil des Portfolios als Arbeitsprobe. Der erste Eintrag erklärt die Bildauswahl des Browsers, den Aufbau der Scrollschleife aus wiederholten Karten und die Messung der überzähligen Bildanforderung.

Über `Inspect a cover` können Besucher die tatsächlich geladene Bildvariante einer Beispielkarte ansehen. Die Funktion liest `currentSrc` und nennt Format und Pixelbreite der ausgewählten Datei. Die Dateibreite kommt aus den bekannten Bildvarianten, die CSS-Kartenbreite aus der Kartenbox. Historische Vorher-nachher-Werte im Text als Messungen mit Profil kennzeichnen. Ein erster Beleg sind die damals auf Home vermiedenen rund 3,16 MB zusätzlichen JPEG-Transfers im mobilen und im Desktop-Chromium-Versuch. Für einen zweiten Eintrag eignet sich der Wechsel der Rechtstexte mit 44,25 auf 3,85 kB gzip für deren JavaScript-Paket. [Messwerte und Browserprofile](08_TECHNISCHER_PERFORMANCE_REVIEW.md#L24) · [Messung zum Sprachwechsel](08_TECHNISCHER_PERFORMANCE_REVIEW.md#L105)

**Umsetzung**

1. Einen kurzen Eintrag mit einem repräsentativen Cover und zwei Textdetails bauen. Anschauungsmaterial aus einer tatsächlich vorhandenen Variante verwenden. Die Probe erst beim Öffnen laden.
2. Die Browserwerte getrennt labeln, etwa `Displayed width`, `Selected image width` und `Format`. Transferdaten, falls sie überhaupt gezeigt werden, getrennt als alte Messung oder Wert aus einem konkreten Request ausweisen. Ein Cache-Treffer ist bei einem Live-Aufruf ein eigener Zustand.
3. Den Verantwortungsbezug ergänzen. Pro Eintrag reichen Ausgangsproblem, Entscheidung und beobachtetes Ergebnis. Links zum zugehörigen Quelltext und zur längeren Messung bieten die Vertiefung. [Galerie-Loop](../src/components/sections/GallerySection/GallerySection.tsx#L69) · [Berechnung der Bildgrößen](../src/components/common/getCoverImageSizes.ts#L9)

**Abnahme**

- [ ] Der erste Eintrag ist auch eingeklappt als eigener Navigationspunkt verständlich.
- [ ] Beim Öffnen und Resize stimmen gewählte Bilddatei und Auflösung mit dem tatsächlichen Browserbild überein.
- [ ] Die Vorher-nachher-Zahl enthält Browser, Messsituation und Einheit. Der Closed-State löst keine zusätzliche Bildmessung oder Frame-Schleife aus.

## Info-Straße als lesbare Route

### Vor dem Umbau

Die bisherige Straße verband acht Stationen über kubische SVG-Kurven. Die Stationen waren mit festen Y-Abständen absolut platziert. Bis einschließlich 980 CSS-Pixeln setzte CSS die Marker auf eine linke Schiene und das SVG verwendete weiter die Desktop-Koordinaten. Die Fortschrittsmaske erfasste den gesamten Track einschließlich der Karten.

Bei einem lokalen Chromium-Direktaufruf auf `/info` mit reduzierter Bewegung war die komplette Strecke für die Vermessung sichtbar. Für jeden Punkt wurde der X-Abstand zur Pfadmitte auf derselben Bildschirmhöhe gemessen.

| Viewportbreite in CSS-Pixeln | Größter horizontaler Abstand | Kartenboxen außerhalb des horizontalen Viewports |
| ---: | ---: | ---: |
| 390 | 209,8 px | 8 von 8 |
| 680 | 436,1 px | 0 von 8 |
| 980 | 663,0 px | 0 von 8 |
| 981 | 1,5 px | 0 von 8 |
| 1.440 | 2,2 px | 0 von 8 |

### Umsetzung

Im Desktop- und Mobilvergleich fiel die Wahl auf die Route mit zwei Case-Study-Links. Die Links führen von Shrinkify und Varia direkt zu den zugehörigen Projekten. Desktop-Stationen wechseln zwischen links und rechts. Bis einschließlich 980 CSS-Pixeln verläuft eine leicht geschwungene Schiene links neben einer durchgehenden Textspalte. Individuelle Abzweiglängen geben der Straße unterschiedlich weite Bögen. Die acht Stationen stehen in einer geordneten HTML-Liste, deren Höhe aus den Texten und Abständen folgt. [Komponente](../src/pages/InfoMilestones.tsx) · [Layout](../src/pages/InfoMilestones.css)

- **Gemeinsame Geometrie.** SVG-Kurve und sichtbare Marker verwenden dieselben Layout-Anker. Die Kurve läuft zwischen den Ankern stets weiter nach unten. Beim Seitenwechsel animiert der Text-Reveal Überschriften und Absätze jeweils als Ganzes. Dadurch können die Texte nach einem Resize neu umbrechen und die Marker behalten beim Übergang ihre Position. Ein `ResizeObserver` und das Font-Event veranlassen bei Layoutänderungen eine neue Messung. [SVG-Pfadgeometrie](https://www.w3.org/TR/SVG2/paths.html) · [ResizeObserver](https://www.w3.org/TR/resize-observer/)
- **Scrollfortschritt.** Die Leselinie liegt bei 55 Prozent der Fensterhöhe. Die Straße blendet ober- und unterhalb davon aus. Die Stationen blenden je nach Abstand ein und aus. Ein rotes Auto in Draufsicht folgt der vorberechneten Kurve mit kurzem Nachlauf und dreht sich entlang der Fahrbahn. Beim Hochscrollen setzt es zurück. Tastaturfokus blendet die jeweilige Karte vollständig ein. Bei reduzierter Bewegung und im statischen Fallback erscheinen die komplette Strecke und alle Karten. [SVG-Pfadlänge](https://www.w3.org/TR/SVG2/paths.html#PathLengthAttribute)
- **Aufwand pro Scrollbewegung.** Der Verlauf der Straßenmaske behält seine Form und wird verschoben. Stationsstile werden bei geänderten Werten geschrieben. Während das Auto allein nachläuft, ändern sich nur seine Position, Drehung und bei Bedarf seine Deckkraft. [CSS-Maskenposition](https://www.w3.org/TR/css-masking-1/#the-mask-position)
- **Sprungmarken.** Ein Direktlink positioniert und fokussiert die Stationskarte unter der Navigation. Bei Rückkehr aus einer Case Study stellt die Scroll-Synchronisierung die vorherige Position wieder her. [Scroll-Synchronisierung](../src/components/navigation/SmoothScroll/SmoothScroll.tsx)

### Abnahme

- [x] Bei 320, 390, 680, 980, 981 und 1.440 CSS-Pixeln liegen alle acht Karten horizontal im sichtbaren Bereich. Jeder Marker sitzt innerhalb von zwei CSS-Pixeln auf dem Pfad.
- [x] 175 Prozent Schriftgröße und ein verlängerter Titel passen auch bei 320 CSS-Pixeln. Beim Resize zum Desktop und zurück behalten die Stationen Reihenfolge und Ausrichtung.
- [x] Hoch- und Runterscrollen aktualisiert die Straße. Direktlink zur letzten Station, Zurück/Vorwärts und Tastaturfokus wurden in Chromium und WebKit geprüft. [Browser-Tests](../tests/e2e/info-milestones.spec.ts)
- [x] Das Auto folgt der Kurve in beiden Scrollrichtungen und erreicht nach einer Scrollbewegung zunächst Zwischenpositionen. Die Straße erreicht an beiden Enden des sichtbaren Ausschnitts vollständige Transparenz. Die Stationskarten haben messbare Zwischenstufen beim Ein- und Ausblenden.
- [x] Bei 60 Scrollschritten zu je 12 CSS-Pixeln in Chromium bei 1.440 × 900 sank die Zahl der Zuweisungen an CSS-Variablen für Straße und Karten von 540 auf 336. Nach dem Einpendeln wurden in 500 ms keine weiteren Frames des Effekts ausgeführt.
- [x] Chromium und WebKit zeigen die Straße im hellen und dunklen Theme. Reduzierte Bewegung und der statische Fallback zeigen den vollständigen Pfad und alle acht Stationen.
- [x] Im Leerlauf wurde in Chromium und WebKit je eine Sekunde ohne weitere Frames der Straße gemessen.

## Weitere Ideen

### Shrinkify mit echter Bildkompression im Browser

Eine kleine interaktive Probe zeigt dasselbe vorbereitete Bild vor und nach einer lokalen Umwandlung. Eine Einstellung für Qualität und eine für Ausgabeformat reichen. Dateigröße, Abmessungen und ein vergrößerter Ausschnitt machen den Zielkonflikt zwischen Kompression und Details sichtbar. Eine eigene Beispielgrafik als Standardeingabe verwenden. Ein späteres lokales Nutzerbild kann auf Dateigröße und Pixelzahl begrenzt werden.

Für den ersten Stand ein Beispiel, zwei Qualitätsstufen, zwei Größenwerte und eine Lupe für die gleiche Bildstelle bauen. Das tatsächliche Format aus `Blob.type` und die Größe aus `Blob.size` nennen. Der Browser kann bei einem nicht unterstützten angeforderten Encoder auf PNG zurückfallen. Die Probe als lokale Demonstration des Prinzips kennzeichnen. Messwerte aus dem ursprünglichen Shrinkify-Backend lassen sich ergänzen, sobald sie getrennt erhoben sind. [HTML-Standard zur Canvas-Kodierung](https://html.spec.whatwg.org/multipage/canvas.html#serializing-bitmaps-to-a-file)

### Eine Designentscheidung zum Durchspielen

Pro Case Study eine echte Entscheidung als kleines interaktives Experiment auswählen. Bei Varia könnte das die Platzierung der Hotspot-Details sein, etwa ein Tooltip am Punkt und eine dauerhaft sichtbare Detailspalte. Besucher wechseln zwischen zwei belegten Varianten, probieren sie an derselben Aufgabe und lesen danach den tatsächlichen Grund für die Entscheidung. Wenn erst eine Variante gebaut wurde, die andere als heutigen Alternativentwurf labeln.

Der kleinste Stand verwendet zwei Zustände, eine Aufgabe und je einen Satz zu Vorteil und Nachteil. Zwei reale Materialien aus dem Projekt reichen als Ausgangspunkt. Für Bewerbungsgespräche erhält der Block eine Sprungmarke, unter der beide Zustände erreichbar sind.

### Verlinkbare Arbeitsproben für verschiedene Rollen

Eine kurze Auswahl auf Work lässt Besucher zwischen `Interaction design` und `Frontend engineering` wählen. Sie zeigt jeweils zwei oder drei kuratierte Sprunglinks in bestehende Case Studies. Für Interaction Design etwa das Motion Lab und eine Varia-Entscheidung. Für Frontend ein Implementierungsausschnitt und eine gemessene Performance-Änderung. Die Zuordnung hilft auch beim Verschicken einer gezielten Bewerbung, weil sich eine konkrete Arbeitsprobe direkt teilen lässt.

Für den Anfang reichen zwei statisch gepflegte Listen. Jeder Link enthält eine knappe Erklärung, was man dort ausprobiert oder nachvollzieht. Alle Projekte stehen weiterhin in der normalen Work-Liste. Die Sprungmarken aus den ersten Features bilden die Grundlage.

### Trittfrequenz als Bewegungsstudie

Ein persönliches Experiment auf `/freetime` verbindet das Fahrradmotiv des Portfolios mit einer Bewegungsstudie. Bei einer Änderung der Trittfrequenz ändert sich die Bewegung einer Linie oder eines kleinen Radmotivs sofort. Der Wert kann mit einem Regler zwischen beispielsweise 50 und 110 Umdrehungen pro Minute variieren. Ein sanfter Übergang zeigt den Zusammenhang zwischen Rhythmus und Bewegung auf dem Bildschirm. Eine reduzierte Ansicht stellt denselben Wert lesbar als Zahl und Kurve dar.

Ein erster Stand braucht einen Regler, eine Strecke, einen nachvollziehbaren Maßstab und einen kurzen Satz zum Experiment. Beispielwerte klar als simuliert labeln. `/freetime` ist derzeit leer und bietet dafür eine klar abgrenzbare Fläche. [Bestehende Freetime-Route](../src/pages/FreetimePage.tsx)

## Erledigt

- [x] **Cursor-Blob mit Trägheit.** Bei schnellen Mausbewegungen streckt sich der Punkt in Bewegungsrichtung. Im Stillstand wird er wieder zum 12-Pixel-Kreis. [Implementierung](../src/components/overlay/CursorTrail/CursorTrail.tsx)
- [x] **Info-Straße.** Acht responsive Stationen, asymmetrische Bögen, scrollabhängige Fades und ein kleines Auto in Draufsicht. [Umsetzung und Abnahme](#info-straße-als-lesbare-route)
