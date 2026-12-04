/* =====================================================================
   MODULE-13 · World Clock — wc-geodata.js
   Geological time data. DATA ONLY: no DOM, no timers.

   UNITS   the International Chronostratigraphic Chart (ICS, ~2023/24)
           eons > eras > periods > Cenozoic epochs. Ages are the START of
           each unit in millions of years ago (Ma); `sd` is the published
           ± uncertainty in Ma where there is one. `def` tells how the
           boundary is defined:
             gssp      a physical "golden spike" in a rock section
             gssa      a round number fixed by convention (Precambrian)
             estimated no ratified GSSP yet (base of the Cretaceous)
             informal  not an official ICS unit (the Hadean)
           The 4540 Ma start of the Hadean is the age of the Earth used
           everywhere else in this module (4.54 ± 0.05 Ga).
   EVENTS  landmark events with an honest confidence label:
             firm      well dated and widely accepted
             estimate  dated, but the figure moves between studies
             debated   interpretation or date still argued over
           `t` is the best date in Ma; `from`/`to` give a range when the
           event is spread out or poorly constrained; `sd` is ± Ma.
   Everything is rounded to what the sources support. Percentages of
   species lost in mass extinctions are estimates and vary between studies.
   ===================================================================== */
(function(){
  "use strict";

  var EARTH_MA = 4540;           // Earth's age (4.54 ± 0.05 Ga)
  var EARTH_SD = 50;

  function U(id, rank, parent, start, end, sd, def, color, el, en, es){
    return { id:id, rank:rank, parent:parent, start:start, end:end, sd:sd, def:def, color:color, n:{ el:el, en:en, es:es } };
  }

  var UNITS = [
    /* eons */
    U('hadean','eon',null, 4540, 4000, 50, 'informal', '#AE027E', 'Αδαϊκός','Hadean','Hadeano'),
    U('archean','eon',null, 4000, 2500, 0, 'gssa', '#F0047F', 'Αρχαϊκός','Archean','Arcaico'),
    U('proterozoic','eon',null, 2500, 538.8, 0, 'gssa', '#F73563', 'Πρωτοζωικός','Proterozoic','Proterozoico'),
    U('phanerozoic','eon',null, 538.8, 0, 0.6, 'gssp', '#9AD9DD', 'Φανεροζωικός','Phanerozoic','Fanerozoico'),
    /* Archean eras */
    U('eoarchean','era','archean', 4000, 3600, 0, 'gssa', '#DA0369', 'Ηωαρχαϊκός','Eoarchean','Eoarcaico'),
    U('paleoarchean','era','archean', 3600, 3200, 0, 'gssa', '#F4448B', 'Παλαιοαρχαϊκός','Paleoarchean','Paleoarcaico'),
    U('mesoarchean','era','archean', 3200, 2800, 0, 'gssa', '#F768A1', 'Μεσοαρχαϊκός','Mesoarchean','Mesoarcaico'),
    U('neoarchean','era','archean', 2800, 2500, 0, 'gssa', '#FA8CB6', 'Νεοαρχαϊκός','Neoarchean','Neoarcaico'),
    /* Proterozoic eras */
    U('paleoproterozoic','era','proterozoic', 2500, 1600, 0, 'gssa', '#F74370', 'Παλαιοπρωτοζωικός','Paleoproterozoic','Paleoproterozoico'),
    U('mesoproterozoic','era','proterozoic', 1600, 1000, 0, 'gssa', '#FDB462', 'Μεσοπρωτοζωικός','Mesoproterozoic','Mesoproterozoico'),
    U('neoproterozoic','era','proterozoic', 1000, 538.8, 0.6, 'gssp', '#FEB342', 'Νεοπρωτοζωικός','Neoproterozoic','Neoproterozoico'),
    /* Neoproterozoic periods */
    U('tonian','period','neoproterozoic', 1000, 720, 0, 'gssa', '#FEBF4E', 'Τόνιο','Tonian','Tónico'),
    U('cryogenian','period','neoproterozoic', 720, 635, 0, 'gssa', '#FECC5C', 'Κρυογένιο','Cryogenian','Criogénico'),
    U('ediacaran','period','neoproterozoic', 635, 538.8, 0.6, 'gssp', '#FED96A', 'Εδιακάριο','Ediacaran','Ediacárico'),
    /* Phanerozoic eras */
    U('paleozoic','era','phanerozoic', 538.8, 251.902, 0.6, 'gssp', '#99C08D', 'Παλαιοζωικός','Paleozoic','Paleozoico'),
    U('mesozoic','era','phanerozoic', 251.902, 66, 0.024, 'gssp', '#67C5CA', 'Μεσοζωικός','Mesozoic','Mesozoico'),
    U('cenozoic','era','phanerozoic', 66, 0, 0, 'gssp', '#F2F91D', 'Καινοζωικός','Cenozoic','Cenozoico'),
    /* Paleozoic periods */
    U('cambrian','period','paleozoic', 538.8, 485.4, 0.6, 'gssp', '#7FA056', 'Κάμβριο','Cambrian','Cámbrico'),
    U('ordovician','period','paleozoic', 485.4, 443.8, 1.9, 'gssp', '#009270', 'Ορδοβίκιο','Ordovician','Ordovícico'),
    U('silurian','period','paleozoic', 443.8, 419.2, 1.5, 'gssp', '#B3E1B6', 'Σιλούριο','Silurian','Silúrico'),
    U('devonian','period','paleozoic', 419.2, 358.9, 3.2, 'gssp', '#CB8C37', 'Δεβόνιο','Devonian','Devónico'),
    U('carboniferous','period','paleozoic', 358.9, 298.9, 0.4, 'gssp', '#67A599', 'Ανθρακοφόρο','Carboniferous','Carbonífero'),
    U('permian','period','paleozoic', 298.9, 251.902, 0.15, 'gssp', '#F04028', 'Πέρμιο','Permian','Pérmico'),
    /* Mesozoic periods */
    U('triassic','period','mesozoic', 251.902, 201.4, 0.024, 'gssp', '#812B92', 'Τριασικό','Triassic','Triásico'),
    U('jurassic','period','mesozoic', 201.4, 143.1, 0.2, 'gssp', '#34B2C9', 'Ιουρασικό','Jurassic','Jurásico'),
    U('cretaceous','period','mesozoic', 143.1, 66, 0.6, 'estimated', '#7FC64E', 'Κρητιδικό','Cretaceous','Cretácico'),
    /* Cenozoic periods */
    U('paleogene','period','cenozoic', 66, 23.04, 0, 'gssp', '#FD9A52', 'Παλαιογενές','Paleogene','Paleógeno'),
    U('neogene','period','cenozoic', 23.04, 2.58, 0.05, 'gssp', '#FFE619', 'Νεογενές','Neogene','Neógeno'),
    U('quaternary','period','cenozoic', 2.58, 0, 0, 'gssp', '#F9F97F', 'Τεταρτογενές','Quaternary','Cuaternario'),
    /* Cenozoic epochs */
    U('paleocene','epoch','paleogene', 66, 56, 0, 'gssp', '#FDA75F', 'Παλαιόκαινο','Paleocene','Paleoceno'),
    U('eocene','epoch','paleogene', 56, 33.9, 0, 'gssp', '#FDB46C', 'Ηώκαινο','Eocene','Eoceno'),
    U('oligocene','epoch','paleogene', 33.9, 23.04, 0.1, 'gssp', '#FDC07A', 'Ολιγόκαινο','Oligocene','Oligoceno'),
    U('miocene','epoch','neogene', 23.04, 5.333, 0.05, 'gssp', '#FFFF00', 'Μειόκαινο','Miocene','Mioceno'),
    U('pliocene','epoch','neogene', 5.333, 2.58, 0, 'gssp', '#FFFF99', 'Πλειόκαινο','Pliocene','Plioceno'),
    U('pleistocene','epoch','quaternary', 2.58, 0.0117, 0, 'gssp', '#FFF2AE', 'Πλειστόκαινο','Pleistocene','Pleistoceno'),
    U('holocene','epoch','quaternary', 0.0117, 0, 0.0001, 'gssp', '#FEF2E0', 'Ολόκαινο','Holocene','Holoceno')
  ];

  var KIND_ORDER = ['earth', 'life', 'climate', 'extinction', 'human'];

  function E(id, kind, cert, t, sd, from, to, n, p){
    return { id:id, kind:kind, cert:cert, t:t, sd:sd, from:from, to:to, n:n, p:p };
  }
  function L3(el, en, es){ return { el:el, en:en, es:es }; }

  var EVENTS = [
    E('earth','earth','firm', 4540, 50, null, null,
      L3('Σχηματισμός της Γης','Formation of the Earth','Formación de la Tierra'),
      L3('Από ραδιοχρονολόγηση μετεωριτών και μοντέλα προσαύξησης: 4,54 ± 0,05 δισ. έτη.','From meteorite dating and accretion models: 4.54 ± 0.05 billion years.','Por datación de meteoritos y modelos de acreción: 4,54 ± 0,05 miles de millones de años.')),
    E('zircon','earth','firm', 4404, 8, null, null,
      L3('Παλαιότερο γνωστό ορυκτό','Oldest known mineral grain','Mineral más antiguo conocido'),
      L3('Κρύσταλλος ζιρκονίου από τους λόφους Jack Hills (Αυστραλία), χρονολόγηση U–Pb: 4,404 ± 0,008 δισ. έτη.','Zircon crystal from the Jack Hills (Australia), U–Pb dated: 4.404 ± 0.008 billion years.','Cristal de circón de Jack Hills (Australia), datado por U–Pb: 4,404 ± 0,008 miles de millones de años.')),
    E('acasta','earth','firm', 4030, 30, null, null,
      L3('Παλαιότερο γνωστό ακέραιο πέτρωμα','Oldest known intact rock','Roca intacta más antigua conocida'),
      L3('Γνεύσιος Acasta (Καναδάς), περίπου 4,0 δισ. έτη.','Acasta Gneiss (Canada), about 4.0 billion years.','Gneis de Acasta (Canadá), unos 4.000 millones de años.')),
    E('life','life','estimate', 3480, 20, null, null,
      L3('Παλαιότερα ευρέως αποδεκτά ίχνη ζωής','Oldest widely accepted traces of life','Huellas de vida más antiguas ampliamente aceptadas'),
      L3('Στρωματόλιθοι του Dresser (Pilbara). Ισχυρισμοί για ζωή έως 4,1 δισ. ετών αμφισβητούνται.','Stromatolites of the Dresser Formation (Pilbara). Claims of life up to 4.1 billion years ago are disputed.','Estromatolitos de la Formación Dresser (Pilbara). Las afirmaciones de vida de hasta 4.100 millones de años se discuten.')),
    E('goe','climate','firm', 2400, null, 2450, 2320,
      L3('Μεγάλο Γεγονός Οξείδωσης','Great Oxidation Event','Gran Evento de Oxidación'),
      L3('Το οξυγόνο των κυανοβακτηρίων συσσωρεύεται για πρώτη φορά στην ατμόσφαιρα.','Oxygen from cyanobacteria first accumulates in the atmosphere.','El oxígeno de las cianobacterias se acumula por primera vez en la atmósfera.')),
    E('eukaryote','life','debated', 1650, null, 2100, 1600,
      L3('Ευκαρυωτικά κύτταρα','Eukaryotic cells','Células eucariotas'),
      L3('Παλαιότερα ευρέως αποδεκτά απολιθώματα ~1,65 δισ. έτη· παλαιότερες αξιώσεις (έως ~2,1) συζητούνται.','Oldest widely accepted fossils ~1.65 billion years; older claims (up to ~2.1) are debated.','Fósiles más antiguos ampliamente aceptados ~1.650 millones de años; se discuten afirmaciones más antiguas (hasta ~2.100).')),
    E('snowball','climate','estimate', 677, null, 717, 635,
      L3('Παγετώνες Κρυογενίου («Γη-χιονόμπαλα»)','Cryogenian glaciations ("Snowball Earth")','Glaciaciones del Criogénico («Tierra bola de nieve»)'),
      L3('Sturtian (717–660 εκ. έτη) και Marinoan (650–635). Συζητείται πόσο πάγωσε η Γη.','Sturtian (717–660 Ma) and Marinoan (650–635 Ma). How far the ice reached is still debated.','Esturtiense (717–660 Ma) y Marinoense (650–635 Ma). Se discute hasta dónde llegó el hielo.')),
    E('ediacara','life','estimate', 574, null, 574, 539,
      L3('Βιόκοσμος Εδιακαρίου','Ediacaran biota','Biota de Ediacara'),
      L3('Οι πρώτοι μεγάλοι πολυκύτταροι οργανισμοί.','The first large multicellular organisms.','Los primeros organismos multicelulares grandes.')),
    E('cambrian','life','firm', 538.8, 0.6, 539, 515,
      L3('Έκρηξη του Καμβρίου','Cambrian explosion','Explosión cámbrica'),
      L3('Αρχή του Φανεροζωικού· γρήγορη εμφάνιση των περισσότερων ζωικών φύλων.','Start of the Phanerozoic; rapid appearance of most animal phyla.','Comienzo del Fanerozoico; aparición rápida de la mayoría de los filos animales.')),
    E('vertebrate','life','estimate', 518, null, 520, 515,
      L3('Τα πρώτα σπονδυλωτά','First vertebrates','Primeros vertebrados'),
      L3('Chengjiang (Κίνα): τα παλαιότερα βέβαια ψάρια χωρίς σιαγώνες.','Chengjiang (China): the oldest sure jawless fish.','Chengjiang (China): los peces sin mandíbula más antiguos seguros.')),
    E('landplants','life','estimate', 470, null, 480, 450,
      L3('Τα πρώτα φυτά της ξηράς','First land plants','Primeras plantas terrestres'),
      L3('Σπόρια από φυτά τύπου βρυόφυτων· οι εκτιμήσεις διαφέρουν.','Spores from moss-like plants; estimates vary.','Esporas de plantas tipo musgo; las estimaciones varían.')),
    E('ordovician','extinction','estimate', 443.8, 1.5, null, null,
      L3('Εξαφάνιση Ορδοβικίου–Σιλουρίου','Ordovician–Silurian extinction','Extinción del Ordovícico–Silúrico'),
      L3('≈ 85% των ειδών χάθηκαν· παγετώνας και πτώση της στάθμης της θάλασσας.','≈ 85% of species lost; glaciation and falling sea level.','≈ 85 % de las especies perdidas; glaciación y descenso del nivel del mar.')),
    E('forests','life','estimate', 385, null, 390, 380,
      L3('Τα πρώτα δάση','First forests','Primeros bosques'),
      L3('Gilboa (ΗΠΑ): δέντρα με ρίζες και ξύλο.','Gilboa (USA): trees with roots and wood.','Gilboa (EE. UU.): árboles con raíces y madera.')),
    E('devonian','extinction','estimate', 372, null, 375, 359,
      L3('Εξαφάνιση Ύστερου Δεβονίου','Late Devonian extinction','Extinción del Devónico tardío'),
      L3('≈ 75% των ειδών· σειρά γεγονότων, όχι ένα μόνο.','≈ 75% of species; a series of pulses, not a single event.','≈ 75 % de las especies; una serie de pulsos, no un solo evento.')),
    E('tetrapod','life','estimate', 365, null, 375, 360,
      L3('Τετράποδα στη ξηρά','Tetrapods on land','Tetrápodos en tierra'),
      L3('Ichthyostega και συγγενείς: τα πρώτα σπονδυλωτά που περπάτησαν στη στεριά.','Ichthyostega and relatives: the first vertebrates to walk on land.','Ichthyostega y parientes: los primeros vertebrados que caminaron en tierra.')),
    E('permian','extinction','firm', 251.902, 0.024, null, null,
      L3('Η «Μεγάλη Εξαφάνιση»','The "Great Dying"','La «Gran Mortandad»'),
      L3('Τέλος Περμίου: ≈ 80–95% των θαλάσσιων ειδών· συνδέεται με τον ηφαιστεισμό της Σιβηρίας.','End-Permian: ≈ 80–95% of marine species; linked to Siberian volcanism.','Fin del Pérmico: ≈ 80–95 % de las especies marinas; ligada al vulcanismo siberiano.')),
    E('dinosaurs','life','estimate', 233, null, 245, 230,
      L3('Οι πρώτοι δεινόσαυροι','First dinosaurs','Primeros dinosaurios'),
      L3('Ύστερο Τριασικό· οι παλαιότερες αξιώσεις είναι αμφιλεγόμενες.','Late Triassic; the oldest claims are contested.','Triásico tardío; las afirmaciones más antiguas son discutidas.')),
    E('mammals','life','estimate', 225, null, 225, 205,
      L3('Τα πρώτα θηλαστικόμορφα','First mammaliaforms','Primeros mamaliformes'),
      L3('Μικρά νυχτόβια ζώα· το όριο ανάμεσα σε «θηλαστικό» και πρόγονο είναι θολό.','Small nocturnal animals; the line between "mammal" and ancestor is blurry.','Pequeños animales nocturnos; la frontera entre «mamífero» y antepasado es difusa.')),
    E('triassic','extinction','estimate', 201.4, 0.2, null, null,
      L3('Εξαφάνιση Τριασικού–Ιουρασικού','End-Triassic extinction','Extinción del final del Triásico'),
      L3('≈ 75% των ειδών· συνδέεται με τον τεράστιο ηφαιστεισμό CAMP.','≈ 75% of species; linked to the huge CAMP volcanism.','≈ 75 % de las especies; ligada al enorme vulcanismo CAMP.')),
    E('archaeopteryx','life','estimate', 150, null, 151, 148,
      L3('Αρχαιοπτέρυξ','Archaeopteryx','Archaeopteryx'),
      L3('Ενδιάμεσο είδος ανάμεσα σε δεινόσαυρους και πουλιά (Ύστερο Ιουρασικό).','A link between dinosaurs and birds (Late Jurassic).','Un eslabón entre dinosaurios y aves (Jurásico tardío).')),
    E('flowers','life','estimate', 134, null, 140, 125,
      L3('Τα πρώτα ανθοφόρα φυτά','First flowering plants','Primeras plantas con flores'),
      L3('Η παλαιότερη βέβαιη γύρη ≈ 134 εκ. έτη· πιθανώς υπήρχαν νωρίτερα.','Earliest sure pollen ≈ 134 Ma; they may be older.','El polen seguro más antiguo ≈ 134 Ma; pueden ser más antiguas.')),
    E('kpg','extinction','firm', 66.04, 0.011, null, null,
      L3('Εξαφάνιση Κρητιδικού–Παλαιογενούς','Cretaceous–Paleogene extinction','Extinción del Cretácico–Paleógeno'),
      L3('Πρόσκρουση Chicxulub και ≈ 75% των ειδών χάθηκαν (εκτός πουλιών, οι δεινόσαυροι).','Chicxulub impact and ≈ 75% of species lost (non-avian dinosaurs among them).','Impacto de Chicxulub y ≈ 75 % de las especies perdidas (dinosaurios no avianos incluidos).')),
    E('petm','climate','firm', 55.9, 0.1, null, null,
      L3('Θερμικό μέγιστο Παλαιοκαίνου–Ηωκαίνου','Paleocene–Eocene Thermal Maximum','Máximo térmico del Paleoceno–Eoceno'),
      L3('Ταχεία υπερθέρμανση 5–8 °C από έκλυση άνθρακα· διήρκεσε ~170.000 έτη.','Rapid 5–8 °C warming from released carbon; lasted ~170,000 years.','Calentamiento rápido de 5–8 °C por carbono liberado; duró ~170.000 años.')),
    E('antarctic','climate','firm', 33.9, 0.1, null, null,
      L3('Παγοποίηση της Ανταρκτικής','Antarctic glaciation','Glaciación de la Antártida'),
      L3('Ηώκαινο–Ολιγόκαινο: δημιουργείται μόνιμος πάγος στην Ανταρκτική.','Eocene–Oligocene: permanent ice forms on Antarctica.','Eoceno–Oligoceno: se forma hielo permanente en la Antártida.')),
    E('hominin','human','debated', 7, null, 7.2, 6,
      L3('Πρώιμος ανθρωπίνης (hominin)','Earliest hominin','Primer homínido'),
      L3('Sahelanthropus (Τσαντ): η ερμηνεία του συζητείται.','Sahelanthropus (Chad): its interpretation is debated.','Sahelanthropus (Chad): su interpretación se discute.')),
    E('homo','human','estimate', 2.8, null, 2.8, 2.75,
      L3('Το γένος Homo','Genus Homo','El género Homo'),
      L3('Ledi-Geraru (Αιθιοπία): το παλαιότερο γνωστό απολίθωμα Homo, ≈ 2,8 εκ. έτη.','Ledi-Geraru (Ethiopia): the oldest known Homo fossil, ≈ 2.8 Ma.','Ledi-Geraru (Etiopía): el fósil de Homo más antiguo conocido, ≈ 2,8 Ma.')),
    E('quaternary','climate','firm', 2.58, 0, null, null,
      L3('Αρχή των εποχών των παγετώνων','Start of the ice-age cycles','Comienzo de las edades de hielo'),
      L3('Αρχή του Τεταρτογενούς: επαναλαμβανόμενοι παγετώνες στο βόρειο ημισφαίριο.','Start of the Quaternary: repeated Northern Hemisphere glaciations.','Comienzo del Cuaternario: glaciaciones repetidas en el hemisferio norte.')),
    E('sapiens','human','firm', 0.315, 0.034, null, null,
      L3('Παλαιότερος Homo sapiens','Oldest Homo sapiens','Homo sapiens más antiguo'),
      L3('Jebel Irhoud (Μαρόκο): 315 ± 34 χιλιάδες έτη.','Jebel Irhoud (Morocco): 315 ± 34 thousand years.','Jebel Irhoud (Marruecos): 315 ± 34 mil años.')),
    E('lgm','climate','firm', 0.0225, null, 0.0265, 0.019,
      L3('Μέγιστο της τελευταίας παγετώδους περιόδου','Last Glacial Maximum','Último Máximo Glacial'),
      L3('Οι πάγοι καλύπτουν μεγάλο μέρος της Β. Αμερικής και της Ευρώπης (26,5–19 χιλ. έτη).','Ice covers much of North America and Europe (26.5–19 thousand years ago).','El hielo cubre gran parte de Norteamérica y Europa (hace 26,5–19 mil años).')),
    E('holocene','climate','firm', 0.0117, 0.0001, null, null,
      L3('Αρχή του Ολοκαίνου','Start of the Holocene','Comienzo del Holoceno'),
      L3('Θερμό και σταθερό κλίμα· 11.700 έτη πριν από το 2000 (b2k). Το «Ανθρωπόκαινο» προτάθηκε αλλά δεν υιοθετήθηκε από την IUGS (2024).','Warm, stable climate; 11,700 years before 2000 (b2k). The "Anthropocene" was proposed but not adopted by the IUGS (2024).','Clima cálido y estable; 11.700 años antes de 2000 (b2k). El «Antropoceno» se propuso pero la IUGS no lo adoptó (2024).'))
  ];

  var byId = {}; UNITS.forEach(function(u){ byId[u.id] = u; });

  /* units that contain `age` (Ma), one per rank, deepest last */
  function unitsAt(age){
    var out = [];
    UNITS.forEach(function(u){ if (age <= u.start && age > u.end || (age === 0 && u.end === 0)) out.push(u); });
    var order = { eon: 0, era: 1, period: 2, epoch: 3 };
    out.sort(function(a, b){ return order[a.rank] - order[b.rank]; });
    return out;
  }

  window.WCGeoData = { EARTH_MA: EARTH_MA, EARTH_SD: EARTH_SD, UNITS: UNITS, EVENTS: EVENTS, KIND_ORDER: KIND_ORDER, byId: byId, unitsAt: unitsAt };
})();
