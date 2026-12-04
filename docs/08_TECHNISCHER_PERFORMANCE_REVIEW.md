# Technischer Performance-Review des Originaldesigns

30. November 2026 · Prüfstand `f8f4c33`

**Erster umgesetzter Schritt.** Der parallele JavaScript-Preload der Galerie-JPEGs ist entfernt. Er verursachte in Chromium 3,16 MB zusätzlichen Transfer zu den beiden AVIF-Dateien, die der Browser tatsächlich anzeigt.

**Gestaltungsvorgabe.** Der Originalstand ist die Referenz. Dazu gehören der Hero mit `200svh` auf Desktop und `150svh` bis 768 CSS-Pixel, die Reihenfolge und Abstände der Sektionen, die bestehenden Projektcover und Bildausschnitte, Dirtyline und Geist Mono sowie das Fahrrad-Intro mit seinem Timing. Auch Parallax, horizontale Galerie mit Drag und Trägheit, weiches Scrollen, Minimap auf Desktop und animierte Seitenwechsel sind Teil der Abnahme. Die Vorschläge betreffen Netzwerkanfragen, JavaScript und die Arbeit im Browser. [Hero-CSS](../src/pages/IndexPage.css#L11) · [Schriften](../src/index.css#L1)

## Messwerte am Originalstand

Gemessen wurde der lokale Produktionsbuild in Chromium mit frischem Browser-Kontext pro Route. Die Größen sind dezimale Byte-Einheiten aus den übertragenen Antwortkörpern bis zur ersten Netzwerkkruhe, ohne Scrollinteraktion. Die Hauptmessung setzt das Intro in der Session als bereits gespielt. Desktop lief bei 1440 × 900 CSS-Pixeln mit DPR 1, Mobil bei 390 × 844 mit DPR 3. Beide Profile forderten in dieser Stichprobe dieselben Bilddateien an.

| Direkteinstieg            |  Bilddaten | Was den Wert erklärt                                                                                |
| ------------------------- | ---------: | --------------------------------------------------------------------------------------------------- |
| Home                      |    6,67 MB | 1,80 MB Hero, 1,17 MB Galerie-AVIF, 3,16 MB Galerie-JPEG und 547 kB Portrait                        |
| Work                      |    2,97 MB | 1,17 MB Cover und 1,80 MB für das Motiv im weiter unten liegenden Footer                            |
| Shrinkify                 |    3,10 MB | 889 kB Cover, 409 kB Detailbilder und 1,80 MB für das auf dieser Route nicht verwendete Hero-Motiv  |
| Varia                     |    3,19 MB | 280 kB Cover, 1,11 MB Detailbilder und 1,80 MB für das auf dieser Route nicht verwendete Hero-Motiv |
| Info                      |    1,80 MB | Das Motiv des erst weiter unten sichtbaren Footers                                                  |
| Datenschutz und Impressum | je 1,80 MB | Der globale Abruf des Hero-Motivs                                                                   |

Alle Einstiege laden dieselbe JavaScript-Datei mit 524,19 kB minifiziert und 171,60 kB gzip. Dazu kommen 63,67 kB CSS beziehungsweise 11,15 kB gzip. Die Bilder verursachen auf Home den größten Teil der übertragenen Daten.

### Kontrollversuch für die doppelten JPEGs

Für den mobilen A/B-Vergleich mit 100 ms Latenz und 200 kB/s Download wurden je drei kalte Home-Aufrufe abwechselnd mit und ohne die beiden zusätzlichen JPEG-Transfers gemessen. Der Versuch lief im Browser gegen denselben Build. Die AVIF-Kandidaten und das Hero-JPEG blieben aktiv.

| Kennzahl                                      | Original | Zusätzliche JPEGs blockiert |
| --------------------------------------------- | -------: | --------------------------: |
| Übertragene Bilddaten                         |  6,67 MB |                     3,52 MB |
| Ende des Hero-Downloads, Median ab Navigation |  31,49 s |                     19,66 s |
| Largest Contentful Paint, Median              |   1,19 s |                      1,20 s |

Chromium erfasste beim Home-Aufruf den Navbar-Text als LCP-Element. Für diesen Versuch zeigen die übertragenen Bytes und das Downloadende des Hero-Motivs den Effekt genauer. Die Zeiten gelten für das künstlich gedrosselte Profil. Das Downloadende misst die vollständige Übertragung der Datei. [LCP und seine Teilzeiten](https://web.dev/articles/optimize-lcp)

Im Screenshot-Vergleich bei 1440 und 390 CSS-Pixeln waren der sichtbare Hero-Ausschnitt und der Galerie-Viewport nach Ende der Scroll-Animation pixelgleich. Verglichen wurde je CSS-Pixel. Beide Karten behielten dasselbe `currentSrc`. Der Browser-Versuch belegt den Effekt für die getestete AVIF-Auswahl. Bei der Umsetzung gehört die tatsächliche WebP- und JPEG-Auswahl separat in den Browser-Test.

Beim frischen Einstieg ohne gespeicherte Session wurden im Desktop-Versuch zusätzlich 66,81 kB für das Fahrrad-GIF geladen. Die Seite wurde nach 3,94 s enthüllt, der Loader war nach 5,35 s aus dem DOM. Der Großteil dieser Zeit folgt der fest programmierten Intro-Timeline. Weniger Netzwerkverkehr kann den Beginn des Intros und die Verfügbarkeit des Hintergrunds verbessern. Die Choreografie liefert weiterhin ihren vorgesehenen Ablauf. [Intro-Timeline](../src/components/overlay/InitialLoader/InitialLoader.tsx#L14)

## Vorschläge in Umsetzungsreihenfolge

| Reihenfolge | Technischer Eingriff                                        | Erwarteter Effekt oder gemessener Spielraum                                                |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1           | Überzähligen Galerie-Preload entfernen                      | 3,16 MB weniger bei der gemessenen AVIF-Auswahl auf Home                                   |
| 2           | Aufrufe des großen Fotos an die tatsächliche Nutzung binden | Bis zu 1,80 MB pro direktem Einstieg ohne sichtbares Motiv beim Start                      |
| 3           | Portrait in Sichtnähe laden                                 | 547 kB aus der ersten Ladephase auf Home verschiebbar                                      |
| 4           | Cursor und Work-Panel im Leerlauf ruhen lassen              | Pro aktiver Schleife rund 60 vermiedene Aufrufe pro Sekunde im 60-Hz-Versuch               |
| 5           | Ausgeblendete Minimap mobil nicht aufbauen                  | Weniger DOM-Arbeit, im Versuch keine Änderung der übertragenen Detailbilder                |
| 6           | Rechtstexte getrennt laden                                  | Rund 44 kB gzip weniger im Einstieg im isolierten Größenversuch                            |
| 7           | Bildgrößen je Kartentyp und JPEG-Kodierung optimieren        | 82 % weniger Cover-Daten auf Work im mobilen Chromium-Profil, rund 85 kB bei Hero und Portrait |

### 1 · Galerie-Bilder vom Browser auswählen lassen

`ResponsiveImage` liefert AVIF, WebP und JPEG über `picture` aus. Der entfernte JavaScript-Effekt erzeugte vorher parallel ein `new Image()` für jeden JPEG-Fallback. Der Patch entfernt diesen Effekt und seine URL-Liste. Die Galerie verwendet dieselben `picture`-Elemente mit `loading="eager"`, Bilddateien und `sizes`. Der Browser fordert den Fallback weiterhin an, wenn er ihn zur Anzeige auswählt. [Galerie-Bilder](../src/components/sections/GallerySection/GallerySection.tsx#L646) · [Picture-Komponente](../src/components/common/ResponsiveImage.tsx) · [Browser-Auswahl bei responsiven Bildern](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images)

### 2 · Das große Foto nur bei Bedarf früh laden

**Umgesetzt.** `App.tsx` priorisiert und dekodiert das Hero-Foto beim Einstieg auf Home. Der Home-Footer verwendet dieselbe Bild-URL. Work und Info laden einen bereits sichtbaren Footer direkt. Sobald gescrollt wird, beginnt der Download bis zu 1.200 CSS-Pixel vor dem Footer. Bei fehlendem `IntersectionObserver` lädt der Footer sofort. Bilddatei, Position und `background-size` bleiben identisch. [Home-Preload](../src/App.tsx#L118) · [Footer-Ladelogik](../src/components/layout/SiteFooter/SiteFooter.tsx#L6) · [Footer-Hintergrund](../src/components/layout/SiteFooter/SiteFooter.css#L17)

**Abnahme.** Gegenüber dem Build nach Punkt 1 sank der Bildtransfer beim kalten Direkteinstieg auf Work von 2,97 auf 1,17 MB und auf Info von 1,80 MB auf 0 B. Beide Projektseiten, Datenschutz, Impressum und Freetime sparten jeweils 1.799.990 Byte. Auf Home blieb der Bildtransfer bei 3,52 MB in Chromium. Die geladenen Footer auf Work und Info waren in Desktop- und Mobil-Screenshots pixelgleich. Der Vorlauf wurde in Chromium und WebKit vor Eintritt des Footers in den Viewport geprüft. Bei einem sofortigen Sprung ans Seitenende mit kaltem Cache hängt die sichtbare Ladezeit weiterhin von der Verbindung ab.

Browser-Zurück von Datenschutz zu Work führte im getesteten Ablauf in beiden Builds zum Seitenanfang. Die bestehende Scrollposition-Wiederherstellung ist damit ein eigener Befund. Build, Lint der geänderten Dateien, 15 Unit-Tests und 27 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen.

### 3 · Portrait mit gleichen Abmessungen später laden

**Umgesetzt.** Das Portrait erhält seine bisherige Bild-URL, sobald es bis auf eine beim Einstieg gemessene Viewport-Höhe an den sichtbaren Bereich herankommt. Mit `loading="lazy"` allein hatte Chromium die Datei im Vorversuch bereits beim Einstieg angefordert. Der `IntersectionObserver` legt den Vorlauf deshalb für dieses Bild fest. In Browsern ohne die API lädt es wie zuvor direkt. CSS reserviert dieselbe Box schon vor dem Abruf. [Portrait-Ladelogik](../src/components/sections/IndexExpertise/IndexExpertiseSection.tsx#L6) · [Portrait-CSS](../src/pages/IndexPage.css#L66) · [Browserabhängiger Vorlauf bei `loading="lazy"`](https://web.dev/articles/browser-level-image-lazy-loading)

**Abnahme.** Der kalte Home-Einstieg übertrug in Chromium und WebKit auf Desktop und Mobil jeweils 547.385 Byte weniger. In Chromium sank der anfängliche Bildtransfer von 3,52 auf 2,97 MB. Die Position und Größe waren vor und nach dem Laden gleich. Das geladene Portrait war in allen vier Vorher-nachher-Vergleichen pixelgleich. Beim schnellen Scrollen in der lokalen Vorschau war es beim Eintritt in den sichtbaren Bereich bereits geladen. Bei einem sofortigen Sprung und künstlich verzögerter Antwort erschien es, sobald der Download und die Dekodierung fertig waren. Build, Lint der geänderten Dateien, 15 Unit-Tests und 29 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen.

### 4 · Leerlaufarbeit beenden, während die Bewegung gleich bleibt

**Umgesetzt.** Der Cursor-Trail startet seine Frame-Schleife bei Mausbewegung. Der Nachlauf verwendet weiter den Faktor `0,2` pro Frame. Bei höchstens `0,1` CSS-Pixel Restweg setzt sich der Punkt auf die Zielposition und die Schleife endet. Beim Verlassen des Dokuments blendet der Punkt über die bestehende CSS-Transition aus und setzt beim Wiedereintritt direkt am Zeiger an. [Cursor-Trail](../src/components/overlay/CursorTrail/CursorTrail.tsx#L22)

Das Work-Panel bündelt Scrollen, Resize, Bildabrufe und Größenänderungen seiner Sektion in höchstens einem ausstehenden Frame. Die Auswahl der aktiven Karte, die Scrollrichtung, der Übergangsbereich und das Ausblenden hinter der letzten Karte verwenden dieselbe Berechnung. Navigationssperren stoppen wie zuvor die Aktualisierung. [Work-Panel](../src/components/sections/WorkGallery/useWorkProjectPanelState.ts#L149)

**Abnahme.** Gemessen wurden die ausgeführten `requestAnimationFrame`-Callbacks der App in jeweils zwei Sekunden ohne Eingabe. Gemessen wurde vor der ersten Mausbewegung und erneut mit eingeschwungenem, sichtbarem Cursor. Beide Phasen lieferten in der jeweiligen Stichprobe dieselben Werte. Die Referenz war der Build nach Schritt 3.

| Browser  | Home vorher → nachher | Work vorher → nachher |
| -------- | --------------------: | --------------------: |
| Chromium |               120 → 0 |               240 → 0 |
| WebKit   |               119 → 0 |               238 → 0 |

Die Work-Panel-Zustände waren an fünf Scrollpositionen gleich. Pro Browser waren vier Screenshots des Panels pixelgleich. Die Browser-Suite prüft zusätzlich den ersten Nachlauf-Frame, Ausblenden und Wiedereintritt des Cursors sowie Scrollrichtung, Fortschritt, Resize und Ausblenden des Work-Panels. Build, Lint der geänderten Dateien, 15 Unit-Tests und 33 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen.

### 5 · Minimap nur im bestehenden Desktop-Bereich aufbauen

**Umgesetzt.** Bis einschließlich 1.100 CSS-Pixel bleibt die Minimap aus dem DOM. Dadurch entfallen ihr Klon, ihr `ResizeObserver`, ihre Scroll- und Resize-Listener und die Frames für ihr Einblenden. Beim Wechsel über den bestehenden Breakpoint baut sie sich erneut auf. Auf breiteren Viewports verwendet sie die bisherigen Inhalte, die bisherige Geometrie und den bisherigen Scrollmarker. Beim Seitenwechsel bleibt sie Teil des ausgehenden Desktop-Snapshots. [Minimap-Hook](../src/components/sections/ProjectDetail/useProjectDetailMinimap.ts#L3) · [Breakpoint](../src/pages/ProjectDetailPage.css#L442)

**Abnahme.** Bei 390 CSS-Pixeln fiel der Minimap-DOM auf beiden Case Studies von je 70 auf 0 Elemente. Darunter waren fünf geklonte Bilder je Seite. Bei sechs Testscrolls sank die Zahl ihrer Geometriemessungen von sechs auf null. In Chromium wurde beim mobilen Direktaufruf dieselbe Menge Detailbilddaten übertragen. Auf Desktop waren drei Ansichten je Projekt und Browser pixelgleich. Der Marker hatte in allen Vergleichspunkten dieselbe Position und Größe. Browser-Tests prüfen die Grenze bei 1.100 und 1.101 CSS-Pixeln, den Wiederaufbau nach Resize und das Aktualisieren des Markers.

Build, 15 Unit-Tests und 35 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen. In der Suite wartet der bestehende Chromium-Info-Test vor dem Scrollen jetzt auf die sichtbare Zielseite und das Ende des Intros. Der Minimap-Hook und die Tests bestehen Lint. Für `ProjectDetailPage` meldet Lint dieselben drei Befunde wie vor dem Patch.

### 6 · Mit den Rechtstexten beim Aufteilen von JavaScript anfangen

**Umgesetzt.** Datenschutz und Impressum laden zusammen mit ihrem Stylesheet beim ersten Aufruf eines Rechtstextes. Beide Routen warten auf denselben Import. Dadurch bleibt die aktuelle Seite auch bei einem schnellen Wechsel des Ziels sichtbar, bis JavaScript und CSS bereitstehen. Dann startet der bestehende GSAP-Übergang. Browser-Zurück verwirft den ausstehenden Wechsel. [Ladelogik](../src/pages/legalPageLoaders.ts#L25) · [Seitenübergang](../src/components/overlay/PageTransition/PageTransition.tsx#L352) · [Asynchrone Chunks in Vite](https://vite.dev/guide/features.html#async-chunk-loading-optimization)

**Messung nach Schritt 6.** Gegenüber dem lokalen Produktionsbuild aus Schritt 5 sank das Einstiegsskript von 172,06 auf 128,56 kB gzip (43,50 kB bzw. 25,3 %). Das Einstiegs-CSS sank von 11,17 auf 10,60 kB gzip. Das damalige Rechtstexte-Paket mit Framer Motion umfasste 44,25 kB JavaScript und 0,93 kB CSS gzip.

**Abnahme.**

- [x] In Chromium und WebKit wurden auf Home, Work und Info keine Dateien des Rechtstexte-Pakets angefordert.
- [x] Die verglichenen sichtbaren Ausschnitte beider Rechtstexte waren auf Deutsch und Englisch pixelgleich zur Referenz. Der Vergleich lief bei 1.440 × 900 CSS-Pixeln in Chromium und WebKit.
- [x] Direktlinks, Sprachwechsel, Seitenwechsel bei verzögertem CSS, Browser-Zurück bei verzögertem JavaScript und Rückkehr zur Startseite bei einem Ladefehler wurden im Browser geprüft. Build, ESLint für die geänderten Dateien, 15 Unit-Tests und 43 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen. [Browser-Tests](../tests/e2e/cross-platform-chrome.spec.ts#L39)

**Nachtrag zum Sprachwechsel.** Beim Wechsel wird die gewählte Textfassung sofort eingesetzt und in 200 Millisekunden von 72 auf 100 Prozent Deckkraft eingeblendet. Bei reduzierter Bewegung erfolgt der Wechsel direkt bei voller Deckkraft. In Chromium und WebKit entfielen die zuvor gemessenen Frames mit nahezu unsichtbarem Text. Die getesteten Ansichten waren nach der Animation auf Deutsch und Englisch pixelgleich zur Referenz. Mit dem Wegfall von Framer Motion sank das JavaScript-Paket für beide Rechtstexte von 44,25 auf 3,85 kB gzip. [CSS-Animation](../src/pages/LegalPages.css#L154) · [Browser-Tests](../tests/e2e/cross-platform-chrome.spec.ts#L39)

### 7 · Auflösungen und Bildkodierung per Einzelvergleich bewerten

**Umgesetzt.** Für beide vorhandenen Cover gibt es kleinere Varianten aus den Archivquellen in AVIF, WebP und JPEG. Work und die Galerie geben die jeweils benötigte Bildbreite an. Die Berechnung verwendet bei `object-fit: cover` den größeren Wert aus Kartenbreite und Kartenhöhe mal Bildseitenverhältnis. In der Galerie kommt der bestehende Faktor 1,8 für den Parallaxeffekt hinzu. Der Browser wählt mit seiner Pixeldichte eine Variante. Die bisherigen großen Dateien stehen weiterhin zur Auswahl und werden für die Projekt-Heros verwendet. [Berechnung](../src/components/common/getCoverImageSizes.ts#L9) · [Work-Karten](../src/components/sections/WorkGallery/WorkProjectCard.tsx#L14) · [Galerie-Karten](../src/components/sections/GallerySection/GallerySection.tsx#L56) · [HTML-Standard zu `sizes`](https://html.spec.whatwg.org/multipage/images.html#sizes-attributes)

**Cover-Transfer.** Gemessen wurden nur die Cover-Dateien beim direkten Aufruf ohne Browsercache. Die Referenz war der lokale Produktionsbuild aus Schritt 6.

| Browser und Profil | Work vorher → nachher | Galerie vorher → nachher |
| ------------------ | --------------------: | -----------------------: |
| Chromium, 390 CSS-Pixel, DPR 3 | 1.169 → 211 kB | 1.169 → 376 kB |
| Chromium, 1.440 CSS-Pixel, DPR 1 | 1.169 → 85 kB | 1.169 → 182 kB |
| Chromium, 1.440 CSS-Pixel, DPR 2 | 1.169 → 211 kB | 1.169 → 530 kB |
| WebKit, 390 CSS-Pixel, DPR 3 | 4.325 → 1.007 kB | 4.325 → 1.900 kB |

WebKit forderte in beiden Builds zusätzlich JPEG-Dateien an. Die Messwerte schließen diese Downloads ein. Die 27 zusätzlichen Bildvarianten belegen zusammen 7,65 MB im Build. Ihre URLs und die Größenangaben erhöhen das komprimierte Einstiegsskript um rund 1,18 kB.

**Hero und Portrait.** `jpegtran -copy all -optimize` reduzierte das Hero-JPEG von 1.799.990 auf 1.754.398 Byte und das Portrait von 547.385 auf 507.716 Byte. Das spart zusammen 85.261 Byte. Dekodierte RGB-Pixel und Bildmaße stimmen für beide Dateien exakt mit der Referenz überein.

**Abnahme.**

- [x] Kartengrößen und Parallaxposition stimmten in Chromium und WebKit vor und nach horizontalem Scrollen überein. Die kleineren Cover hatten in den Vergleichen eine mittlere Abweichung von höchstens 1,37 je RGB-Kanal auf der Skala von 0 bis 255. Beide Browser wählten auch mit erzwungenem WebP- und JPEG-Fallback die passenden Kartengrößen.
- [x] Bei 1.920 CSS-Pixeln und DPR 3 wählten beide Browser in der Galerie die größten bisherigen Dateien. Die Projekt-Heros verwendeten in beiden Builds dieselben Dateien. Die Screenshots des Home-Heros am Seitenanfang und nach 0,6 Viewporthöhen Scrollweg sowie des Portraits waren bei 1.440 CSS-Pixeln in beiden Browsern pixelgleich.
- [x] Der vorhandene Optimierer erzeugt die Kartengrößen beim Erneuern eines Thumbnails. Ein absichtlich fehlgeschlagener Encode ließ die vorhandenen Varianten intakt. Bei erfolgreicher Wiederholung wurde der betroffene Slot aktualisiert. [Projekt-Optimierer](../scripts/optimize-project-images.mjs#L203)
- [x] Build, ESLint für die geänderten Dateien, 15 Unit-Tests und 45 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen. [Test der Bildauswahl](../tests/e2e/cross-platform-chrome.spec.ts#L317)

## Weitere technische Befunde

- **Projektdaten.** Ein ungültiges Projekt kann durch `input.filter(isProjectRecord)` still aus dem Katalog herausfallen. Die Prüfung validiert verschachtelte Felder nur oberflächlich. Eine Build-Prüfung mit Projekt-Slug und Feldpfad macht Autorenfehler sichtbar, bevor sich der veröffentlichte Katalog ändert. [Projekt-Datenmodell](../src/data/projects.ts#L227)
- **Reproduzierbare Tests.** Der Originalbuild und 15 Unit-Tests liefen beim Wiederherstellen durch. Die bestehende Chromium-/WebKit-Suite meldete 23 bestandene Browser-Tests und eine vorgesehene Auslassung unter WebKit. CI installiert mit `npm install`. Ein gezielter Wechsel auf `npm ci` würde dort das vorhandene Lockfile verbindlich nutzen. Der aktuelle Lint-Lauf meldet vier Fehler der Regel `react-hooks/set-state-in-effect` in Navbar und Projektseite sowie einen im historischen Export. Ein auf den aktiven Quellcode begrenzter Lint-Lauf macht die App-Befunde eindeutig. [CI-Workflow](../.github/workflows/chrome-cross-platform.yml) · [Lint-Konfiguration](../eslint.config.js)
- **Auslieferung auf dem CDN.** Die Messdaten hier stammen aus der lokalen Produktionsvorschau. Bei einer späteren Live-Messung die Cache-Header von HTML und versionierten Assets einzeln prüfen. Änderungen an Cache-Regeln sind erst sinnvoll, wenn die tatsächliche Auslieferung ein Problem zeigt. [Vercel-Konfiguration](../vercel.json)

## Themen für einen eigenen Auftrag

- **Kontakt.** Das bestehende Overlay schließt beim Absenden. Im Handler ist kein Versand implementiert. Ein tatsächlicher Versand oder eine Änderung der Kontaktoption ist eine Produktentscheidung. [Kontakt-Handler](../src/components/layout/SiteFooter/SiteFooter.tsx#L33)
- **Auffindbarkeit.** Die App hat einen gemeinsamen HTML-Titel und eine pauschale Vercel-Umschreibung. Individuelle Metadaten, Social-Vorschauen und Server-404 wären ein eigenes Paket. [HTML-Einstieg](../index.html) · [Vercel-Routing](../vercel.json#L41)
- **Bedienung.** Tastaturbedienung der Galerie und Fokusführung im Kontakt-Overlay verdienen eine separate Prüfung mit eigener Abnahme. Sie betreffen Interaktionen, die man bewusst erweitern kann. [Galerie-Markup](../src/components/sections/GallerySection/GallerySection.tsx#L623) · [Kontakt-Overlay](../src/components/layout/SiteFooter/SiteFooter.tsx#L13)

## Abnahme für den ersten Patch

- [x] Der Patch entfernt den JavaScript-Preload und seine URL-Liste.
- [x] In Chromium sank der Bildtransfer im kalten Produktionsbuild auf Desktop und Mobil von 6.671.974 auf 3.516.003 Byte. Dieselben AVIF-URLs werden angezeigt. Die gezielt erzwungene Auswahl von WebP und JPEG funktionierte in Chromium und WebKit.
- [x] Hero und Galerie waren in den Desktop- und Mobil-Screenshots pixelgleich. Drag, Trägheit, horizontales Wheel, Touch, Fahrrad-Intro und Seitenwechsel wurden geprüft. 15 Unit-Tests und 23 Browser-Tests bestanden. Der Chromium-spezifische Test war unter WebKit wie vorgesehen ausgelassen.

**WebKit-Befund.** In der getesteten WebKit-Version lud die Galerie auch nach dem Patch beide JPEGs zusätzlich zu AVIF beziehungsweise WebP. Der mobile Bildtransfer mit AVIF-Auswahl blieb dort bei 6,67 MB. Die Einsparung von 3,16 MB ist für Chromium bestätigt. WebKits verbleibende Abrufe sind ein eigener Befund an der Bildauswahl.

Jede weitere Maßnahme wird einzeln gegen den Originalstand gemessen. Für Bild- und Animationsarbeit bleiben dieselben Bildausschnitte, Zwischenzustände und Endpositionen die Abnahmereferenz.
