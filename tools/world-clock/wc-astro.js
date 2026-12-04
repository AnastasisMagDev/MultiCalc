/* =====================================================================
   MODULE-13 · World Clock — wc-astro.js
   Feature 03 · Astronomical Time

   There is no single "astronomical time": there are several time scales,
   each tied to a different physical reference. For a chosen place and
   date this panel shows them side by side:

   LIVE (ticks every second)
     civil time of the zone · UTC · local MEAN solar time · APPARENT solar
     time (a sundial) · equation of time · sidereal time at Greenwich (GMST)
     and locally (LMST mean, LAST apparent) · Julian date

   THE DAY (for the chosen date)
     astronomical / nautical / civil dawn, sunrise, solar noon, sunset,
     dusk, solar midnight, length of day (and the change since yesterday),
     all drawn on a 24-hour band that shows day, the three twilights and night

   DIAGRAMS (live, from the same numbers)
     a dial with the stars' clock (sidereal) next to the Sun's, the Earth's
     tilt and the Sun's declination, a gnomon's shadow, and the equation
     of time over the whole year

   Maths lives in wc-solar.js (Sun) and wc-sidereal.js (sidereal time);
   this file only presents it. Times of events are accurate to about a
   minute: real sunrise also depends on weather and altitude (refraction).
   Offsets/DST of the zone come from the core, never from fixed offsets.
   ===================================================================== */
(function(){
  "use strict";

  var DICT = {
    el: {
      eyebrow:'ΑΣΤΡΟΝΟΜΙΚΟΣ ΧΡΟΝΟΣ · ΗΛΙΑΚΟΣ ΚΑΙ ΑΣΤΡΙΚΟΣ', title:'Αστρονομικός Χρόνος',
      intro:'Δεν υπάρχει ένας «αστρονομικός χρόνος»: υπάρχουν πολλές κλίμακες, καθεμία δεμένη με διαφορετικό φυσικό σημείο αναφοράς. Διάλεξε τόπο και ημέρα και δες την ίδια στιγμή μετρημένη με διαφορετικά ρολόγια.',
      place:'Τόπος', date:'Ημερομηνία', today:'Σήμερα', prev:'Προηγούμενη ημέρα', next:'Επόμενη ημέρα',
      no_coords:'Για αυτή τη ζώνη δεν υπάρχουν συντεταγμένες, άρα δεν μπορεί να υπολογιστεί ο Ήλιος. Διάλεξε μια πόλη.',
      live_t:'Τώρα σε αυτόν τον τόπο',
      c_civil:'Πολιτική ώρα ζώνης', s_civil:'το ρολόι του τοίχου: UTC + offset ζώνης',
      c_utc:'UTC', s_utc:'συντονισμένος παγκόσμιος χρόνος',
      c_lmt:'Τοπικός μέσος ηλιακός χρόνος', s_lmt:'UTC + γεωγραφικό μήκος / 15',
      c_ast:'Αληθής ηλιακός χρόνος', s_ast:'αυτό που δείχνει ένα ηλιακό ρολόι',
      c_eot:'Εξίσωση του χρόνου', s_eot:'αληθής μείον μέσος ηλιακός χρόνος',
      c_gmst:'Αστρικός χρόνος Greenwich (GMST)', s_gmst:'ωριαία γωνία του εαρινού σημείου στο Greenwich',
      c_lmst:'Τοπικός μέσος αστρικός χρόνος (LMST)', s_lmst:'GMST + γεωγραφικό μήκος',
      c_last:'Τοπικός αληθής αστρικός χρόνος (LAST)', s_last:'LMST + εξίσωση των ισημεριών',
      c_jd:'Ιουλιανή ημερομηνία (JD)', s_jd:'συνεχής αρίθμηση ημερών, βάσει UTC',
      c_mjd:'Τροποποιημένη Ιουλιανή (MJD)', s_mjd:'JD − 2 400 000,5',
      sun_t:'Ο Ήλιος τώρα', alt:'Ύψος', az:'Αζιμούθιο', decl:'Απόκλιση', shadow:'Σκιά γνώμονα', shadow_n:'καμία, ο Ήλιος είναι κάτω από τον ορίζοντα', shadow_x:'{r}× το ύψος του',
      day_t:'Η ημέρα', ev_astro_rise:'Αστρονομική αυγή (−18°)', ev_naut_rise:'Ναυτική αυγή (−12°)', ev_civil_rise:'Πολιτική αυγή (−6°)', ev_sunrise:'Ανατολή',
      ev_noon:'Ηλιακό μεσημέρι', ev_sunset:'Δύση', ev_civil_set:'Πολιτικό σούρουπο (−6°)', ev_naut_set:'Ναυτικό σούρουπο (−12°)', ev_astro_set:'Αστρονομικό σούρουπο (−18°)', ev_nadir:'Ηλιακό μεσονύχτι',
      b_day:'Ημέρα', b_civil:'Πολιτικό λυκόφως', b_naut:'Ναυτικό λυκόφως', b_astro:'Αστρονομικό λυκόφως', b_night:'Νύχτα',
      daylen:'Διάρκεια ημέρας', vs_prev:'{d} από χθες', noon_el:'Ύψος Ήλιου το μεσημέρι', eot_noon:'Εξίσωση χρόνου το μεσημέρι', minutes:'λ', seconds:'δ',
      polar_always:'Μεσονύχτιος ήλιος: ο Ήλιος δεν δύει αυτή την ημέρα.', polar_never:'Πολική νύχτα: ο Ήλιος δεν ανατέλλει αυτή την ημέρα.',
      tip_always:'Ο Ήλιος μένει πάνω από αυτό το όριο όλη την ημέρα.', tip_never:'Ο Ήλιος δεν φτάνει σε αυτό το όριο αυτή την ημέρα.',
      acc:'Οι ώρες προκύπτουν από τη θέση του Ήλιου και είναι ακριβείς περίπου στο λεπτό: η ατμοσφαιρική διάθλαση αλλάζει με τον καιρό και το υψόμετρο.',
      dial_t:'Το ρολόι των άστρων και το ρολόι του Ήλιου', dial_mer:'Ο μεσημβρινός μου (LMST)', dial_sun:'Ήλιος (ορθή αναφορά)', dial_ha:'Ωριαία γωνία Ήλιου',
      dial_p:'Η χρυσή βελόνα (Ήλιος) κινείται ~1° την ημέρα· η τυρκουάζ (ο μεσημβρινός σου) κάνει μία στροφή ως προς τα άστρα σε 23ω 56λ και χρειάζεται ~4 λεπτά ακόμη για να ξαναβρεί τον Ήλιο.',
      tilt_t:'Κλίση του άξονα και απόκλιση του Ήλιου', tilt_p:'Ο άξονας γέρνει σταθερά ~23,44°· το πόσο «δείχνει» προς τον Ήλιο αλλάζει με την εποχή και είναι η απόκλιση δ.', eps:'κλίση άξονα',
      gn_t:'Γνώμονας: η σκιά ως ρολόι', gn_p:'Η σκιά δείχνει αντίθετα από τον Ήλιο και το μήκος της είναι ύψος / tan(ύψος Ήλιου).',
      sd_t:'Ηλιακή και αστρική ημέρα', sd_solar:'Μέση ηλιακή ημέρα', sd_sid:'Μέση αστρική ημέρα', sd_diff:'Διαφορά', sd_rot:'Περιστροφή ανά ηλιακή ημέρα', sd_year:'Περιστροφές ως προς τα άστρα ανά έτος 365,2422 ημερών', sd_per:'1° περιστροφής = 4 λεπτά',
      eot_t:'Εξίσωση του χρόνου', eot_max:'μέγιστο', eot_min:'ελάχιστο', eot_hint:'Πάνω από το 0 ο Ήλιος «προηγείται» του μέσου ρολογιού.',
      info_t:'Πώς μετριέται ο χρόνος',
      i1_t:'Το δευτερόλεπτο SI', i1_p:'Σήμερα το δευτερόλεπτο ορίζεται από ατομικό ρολόι: είναι 9.192.631.770 περίοδοι της ακτινοβολίας της υπέρλεπτης μετάβασης του ατόμου καισίου-133. Είναι ορισμός της μονάδας, όχι μέτρηση της περιστροφής της Γης.',
      i2_t:'Αληθής ηλιακός χρόνος', i2_p:'Βασίζεται στην πραγματική θέση του Ήλιου: τοπικό μεσημέρι είναι όταν περνά από τον μεσημβρινό σου. Δεν είναι ομοιόμορφος, γιατί η τροχιά της Γης είναι έλλειψη και ο άξονάς της γέρνει περίπου 23,44° ως προς την κάθετο στο επίπεδο της τροχιάς.',
      i3_t:'Μέσος ηλιακός χρόνος και εξίσωση του χρόνου', i3_p:'Για να ξεφύγουν από αυτές τις διακυμάνσεις, οι αστρονόμοι χρησιμοποιούν έναν φανταστικό «μέσο Ήλιο» που κινείται ομοιόμορφα πάνω στον ουράνιο ισημερινό. Η διαφορά αληθούς μείον μέσου χρόνου λέγεται εξίσωση του χρόνου και φτάνει περίπου τα 16 λεπτά μέσα στο έτος.',
      i4_t:'Αστρικός χρόνος', i4_p:'Δεν βασίζεται στον Ήλιο αλλά στον προσανατολισμό της Γης ως προς τα άστρα (πιο σωστά, ως προς το εαρινό ισημερινό σημείο). Η μέση αστρική ημέρα διαρκεί 23ω 56λ 4,09δ και ένα άστρο περνά από τον μεσημβρινό σου περίπου 3 λεπτά και 56 δευτερόλεπτα νωρίτερα κάθε ηλιακή ημέρα. Τον χρησιμοποιούν τα τηλεσκόπια για να ξέρουν τι περνά από τον μεσημβρινό και πότε.',
      i5_t:'Γιατί η αστρική ημέρα είναι συντομότερη', i5_p:'Η Γη περιστρέφεται και ταυτόχρονα κινείται στην τροχιά της. Μετά από μία πλήρη περιστροφή ως προς τα άστρα (360°) χρειάζεται περίπου 1° ακόμη (≈ 4 λεπτά) για να ξαναβρεθεί ο Ήλιος στον ίδιο μεσημβρινό. Γι’ αυτό σε 365,24 ημέρες η Γη κάνει 366,24 περιστροφές ως προς τα άστρα. Δεν έχει σχέση με τα δίσεκτα έτη.',
      sim_t:'Στιγμή προσομοίωσης', play:'Αναπαραγωγή', pause:'Παύση', live_btn:'Ζωντανά', hours:'ω', elev_t:'Ύψος του Ήλιου μέσα στην ημέρα',
      elev_hint:'Σύρε πάνω στο διάγραμμα ή πάτησε ▶: η μέρα τρέχει στα ρολόγια και στα διαγράμματα.', hor:'ορίζοντας', total:'συνολική', c_obl:'κλίση άξονα', c_ecc:'έκκεντρη τροχιά', eot_axis:'λεπτά', ring:'× ύψος γνώμονα', speed:'ταχύτητα', scrub:'Στιγμή της ημέρας',
      eot_hover:'Σύρε πάνω στο διάγραμμα', ha:'ΩΓ', crosses:'μηδενισμός',
      n:'Β', ne:'ΒΑ', e:'Α', se:'ΝΑ', s:'Ν', sw:'ΝΔ', w:'Δ', nw:'ΒΔ'
    },
    en: {
      eyebrow:'ASTRONOMICAL TIME · SOLAR AND SIDEREAL', title:'Astronomical Time',
      intro:'There is no single "astronomical time": there are several time scales, each tied to a different physical reference. Pick a place and a day and see the same moment measured by different clocks.',
      place:'Place', date:'Date', today:'Today', prev:'Previous day', next:'Next day',
      no_coords:'This zone has no coordinates, so the Sun cannot be computed. Pick a city.',
      live_t:'Right now at this place',
      c_civil:'Civil time of the zone', s_civil:'the wall clock: UTC + zone offset',
      c_utc:'UTC', s_utc:'coordinated universal time',
      c_lmt:'Local mean solar time', s_lmt:'UTC + longitude / 15',
      c_ast:'Apparent solar time', s_ast:'what a sundial shows',
      c_eot:'Equation of time', s_eot:'apparent minus mean solar time',
      c_gmst:'Greenwich sidereal time (GMST)', s_gmst:'hour angle of the vernal equinox at Greenwich',
      c_lmst:'Local mean sidereal time (LMST)', s_lmst:'GMST + longitude',
      c_last:'Local apparent sidereal time (LAST)', s_last:'LMST + equation of the equinoxes',
      c_jd:'Julian date (JD)', s_jd:'continuous day count, UTC-based',
      c_mjd:'Modified Julian date (MJD)', s_mjd:'JD − 2,400,000.5',
      sun_t:'The Sun now', alt:'Altitude', az:'Azimuth', decl:'Declination', shadow:'Gnomon shadow', shadow_n:'none, the Sun is below the horizon', shadow_x:'{r}× its height',
      day_t:'The day', ev_astro_rise:'Astronomical dawn (−18°)', ev_naut_rise:'Nautical dawn (−12°)', ev_civil_rise:'Civil dawn (−6°)', ev_sunrise:'Sunrise',
      ev_noon:'Solar noon', ev_sunset:'Sunset', ev_civil_set:'Civil dusk (−6°)', ev_naut_set:'Nautical dusk (−12°)', ev_astro_set:'Astronomical dusk (−18°)', ev_nadir:'Solar midnight',
      b_day:'Day', b_civil:'Civil twilight', b_naut:'Nautical twilight', b_astro:'Astronomical twilight', b_night:'Night',
      daylen:'Length of day', vs_prev:'{d} vs yesterday', noon_el:'Sun height at noon', eot_noon:'Equation of time at noon', minutes:'m', seconds:'s',
      polar_always:'Midnight sun: the Sun does not set on this day.', polar_never:'Polar night: the Sun does not rise on this day.',
      tip_always:'The Sun stays above this limit all day.', tip_never:'The Sun does not reach this limit on this day.',
      acc:'Times come from the Sun\'s position and are accurate to about a minute: atmospheric refraction changes with weather and altitude.',
      dial_t:'The stars\' clock and the Sun\'s clock', dial_mer:'My meridian (LMST)', dial_sun:'Sun (right ascension)', dial_ha:'Sun\'s hour angle',
      dial_p:'The gold needle (Sun) moves about 1° a day; the teal one (your meridian) turns once relative to the stars in 23h 56m and needs about 4 more minutes to catch the Sun again.',
      tilt_t:'Axial tilt and the Sun\'s declination', tilt_p:'The axis is tilted a constant ~23.44°; how much it leans toward the Sun changes with the season, and that is the declination δ.', eps:'axial tilt',
      gn_t:'Gnomon: the shadow as a clock', gn_p:'The shadow points away from the Sun and its length is height / tan(Sun altitude).',
      sd_t:'Solar day and sidereal day', sd_solar:'Mean solar day', sd_sid:'Mean sidereal day', sd_diff:'Difference', sd_rot:'Rotation per solar day', sd_year:'Rotations relative to the stars per 365.2422-day year', sd_per:'1° of rotation = 4 minutes',
      eot_t:'Equation of time', eot_max:'maximum', eot_min:'minimum', eot_hint:'Above 0 the Sun runs ahead of the mean clock.',
      info_t:'How time is measured',
      i1_t:'The SI second', i1_p:'Today the second is defined by an atomic clock: 9,192,631,770 periods of the radiation of the hyperfine transition of the caesium-133 atom. It is a definition of the unit, not a measurement of the Earth\'s rotation.',
      i2_t:'Apparent solar time', i2_p:'Based on the real position of the Sun: local noon is when it crosses your meridian. It is not uniform, because the Earth\'s orbit is an ellipse and its axis is tilted about 23.44° from the perpendicular to the orbital plane.',
      i3_t:'Mean solar time and the equation of time', i3_p:'To avoid those variations astronomers use an imaginary "mean Sun" that moves uniformly along the celestial equator. The difference apparent minus mean time is the equation of time and reaches about 16 minutes during the year.',
      i4_t:'Sidereal time', i4_p:'It is not based on the Sun but on the Earth\'s orientation relative to the stars (more exactly, the vernal equinox). The mean sidereal day lasts 23h 56m 4.09s, and a star crosses your meridian about 3 minutes 56 seconds earlier each solar day. Telescopes use it to know what is on the meridian and when.',
      i5_t:'Why the sidereal day is shorter', i5_p:'The Earth spins and moves along its orbit at the same time. After one full turn relative to the stars (360°) it needs about 1° more (≈ 4 minutes) for the Sun to be on the same meridian again. That is why in 365.24 days the Earth turns 366.24 times relative to the stars. It has nothing to do with leap years.',
      sim_t:'Simulated moment', play:'Play', pause:'Pause', live_btn:'Live', hours:'h', elev_t:'Sun height through the day',
      elev_hint:'Drag over the chart or press ▶: the day runs through the clocks and the diagrams.', hor:'horizon', total:'total', c_obl:'axial tilt', c_ecc:'elliptical orbit', eot_axis:'minutes', ring:'× gnomon height', speed:'speed', scrub:'Time of day',
      eot_hover:'Drag over the chart', ha:'HA', crosses:'zero',
      n:'N', ne:'NE', e:'E', se:'SE', s:'S', sw:'SW', w:'W', nw:'NW'
    },
    es: {
      eyebrow:'TIEMPO ASTRONÓMICO · SOLAR Y SIDÉREO', title:'Tiempo astronómico',
      intro:'No existe un único «tiempo astronómico»: hay varias escalas de tiempo, cada una ligada a una referencia física distinta. Elige un lugar y un día y mira el mismo instante medido con relojes diferentes.',
      place:'Lugar', date:'Fecha', today:'Hoy', prev:'Día anterior', next:'Día siguiente',
      no_coords:'Esta zona no tiene coordenadas, así que no se puede calcular el Sol. Elige una ciudad.',
      live_t:'Ahora mismo en este lugar',
      c_civil:'Hora civil de la zona', s_civil:'el reloj de pared: UTC + desfase de la zona',
      c_utc:'UTC', s_utc:'tiempo universal coordinado',
      c_lmt:'Tiempo solar medio local', s_lmt:'UTC + longitud / 15',
      c_ast:'Tiempo solar aparente', s_ast:'lo que marca un reloj de sol',
      c_eot:'Ecuación del tiempo', s_eot:'tiempo solar aparente menos medio',
      c_gmst:'Tiempo sidéreo de Greenwich (GMST)', s_gmst:'ángulo horario del equinoccio de primavera en Greenwich',
      c_lmst:'Tiempo sidéreo medio local (LMST)', s_lmst:'GMST + longitud',
      c_last:'Tiempo sidéreo aparente local (LAST)', s_last:'LMST + ecuación de los equinoccios',
      c_jd:'Fecha juliana (JD)', s_jd:'cuenta continua de días, basada en UTC',
      c_mjd:'Fecha juliana modificada (MJD)', s_mjd:'JD − 2 400 000,5',
      sun_t:'El Sol ahora', alt:'Altura', az:'Acimut', decl:'Declinación', shadow:'Sombra del gnomon', shadow_n:'ninguna, el Sol está bajo el horizonte', shadow_x:'{r}× su altura',
      day_t:'El día', ev_astro_rise:'Amanecer astronómico (−18°)', ev_naut_rise:'Amanecer náutico (−12°)', ev_civil_rise:'Amanecer civil (−6°)', ev_sunrise:'Salida del Sol',
      ev_noon:'Mediodía solar', ev_sunset:'Puesta del Sol', ev_civil_set:'Anochecer civil (−6°)', ev_naut_set:'Anochecer náutico (−12°)', ev_astro_set:'Anochecer astronómico (−18°)', ev_nadir:'Medianoche solar',
      b_day:'Día', b_civil:'Crepúsculo civil', b_naut:'Crepúsculo náutico', b_astro:'Crepúsculo astronómico', b_night:'Noche',
      daylen:'Duración del día', vs_prev:'{d} respecto a ayer', noon_el:'Altura del Sol al mediodía', eot_noon:'Ecuación del tiempo al mediodía', minutes:'min', seconds:'s',
      polar_always:'Sol de medianoche: el Sol no se pone este día.', polar_never:'Noche polar: el Sol no sale este día.',
      tip_always:'El Sol se mantiene sobre este límite todo el día.', tip_never:'El Sol no llega a este límite este día.',
      acc:'Las horas salen de la posición del Sol y son exactas al minuto aproximadamente: la refracción atmosférica cambia con el tiempo y la altitud.',
      dial_t:'El reloj de las estrellas y el reloj del Sol', dial_mer:'Mi meridiano (LMST)', dial_sun:'Sol (ascensión recta)', dial_ha:'Ángulo horario del Sol',
      dial_p:'La aguja dorada (Sol) avanza ~1° al día; la turquesa (tu meridiano) da una vuelta respecto a las estrellas en 23h 56min y necesita ~4 minutos más para volver a encontrar al Sol.',
      tilt_t:'Inclinación del eje y declinación del Sol', tilt_p:'El eje está inclinado ~23,44° de forma constante; cuánto «apunta» hacia el Sol cambia con la estación y es la declinación δ.', eps:'inclinación del eje',
      gn_t:'Gnomon: la sombra como reloj', gn_p:'La sombra apunta al lado opuesto del Sol y su longitud es altura / tan(altura del Sol).',
      sd_t:'Día solar y día sidéreo', sd_solar:'Día solar medio', sd_sid:'Día sidéreo medio', sd_diff:'Diferencia', sd_rot:'Rotación por día solar', sd_year:'Rotaciones respecto a las estrellas por año de 365,2422 días', sd_per:'1° de rotación = 4 minutos',
      eot_t:'Ecuación del tiempo', eot_max:'máximo', eot_min:'mínimo', eot_hint:'Por encima de 0 el Sol va adelantado respecto al reloj medio.',
      info_t:'Cómo se mide el tiempo',
      i1_t:'El segundo SI', i1_p:'Hoy el segundo lo define un reloj atómico: 9.192.631.770 períodos de la radiación de la transición hiperfina del átomo de cesio-133. Es una definición de la unidad, no una medida de la rotación de la Tierra.',
      i2_t:'Tiempo solar aparente', i2_p:'Se basa en la posición real del Sol: el mediodía local es cuando cruza tu meridiano. No es uniforme, porque la órbita de la Tierra es una elipse y su eje está inclinado unos 23,44° respecto a la perpendicular al plano orbital.',
      i3_t:'Tiempo solar medio y ecuación del tiempo', i3_p:'Para evitar esas variaciones, los astrónomos usan un «Sol medio» imaginario que se mueve uniformemente por el ecuador celeste. La diferencia aparente menos medio es la ecuación del tiempo y llega a unos 16 minutos durante el año.',
      i4_t:'Tiempo sidéreo', i4_p:'No se basa en el Sol sino en la orientación de la Tierra respecto a las estrellas (más exactamente, al equinoccio de primavera). El día sidéreo medio dura 23h 56min 4,09s y una estrella cruza tu meridiano unos 3 minutos y 56 segundos antes cada día solar. Los telescopios lo usan para saber qué pasa por el meridiano y cuándo.',
      i5_t:'Por qué el día sidéreo es más corto', i5_p:'La Tierra gira y a la vez avanza en su órbita. Tras una vuelta completa respecto a las estrellas (360°) necesita casi 1° más (≈ 4 minutos) para que el Sol vuelva al mismo meridiano. Por eso en 365,24 días la Tierra da 366,24 vueltas respecto a las estrellas. No tiene relación con los años bisiestos.',
      sim_t:'Momento simulado', play:'Reproducir', pause:'Pausa', live_btn:'En vivo', hours:'h', elev_t:'Altura del Sol durante el día',
      elev_hint:'Arrastra sobre el gráfico o pulsa ▶: el día corre por los relojes y los diagramas.', hor:'horizonte', total:'total', c_obl:'inclinación del eje', c_ecc:'órbita elíptica', eot_axis:'minutos', ring:'× altura del gnomon', speed:'velocidad', scrub:'Hora del día',
      eot_hover:'Arrastra sobre el gráfico', ha:'AH', crosses:'cero',
      n:'N', ne:'NE', e:'E', se:'SE', s:'S', sw:'SO', w:'O', nw:'NO'
    }
  };

  var MIN_Y = 1970, MAX_Y = 2100;
  var WINDS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

  var core, catalog, panel, L = function(k){ return k; }, S = null, Z = null;
  var picker, dateIn, refs = {}, state = { cityId: null, date: '', touched: false, day: null, win: null, simMs: null, playing: false, speed: 1, eg: null, eot: null };
  var SPEEDS = [900000, 3600000, 10800000];   // simulated ms per real second: 15 min/s, 1 h/s, 3 h/s
  var raf = null, lastTs = 0;
  var fmtCache = {}, lastMs = Date.now();

  function el(tag, cls){ var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function txt(tag, cls, t){ var e = el(tag, cls); e.textContent = t; return e; }
  function pad(n, l){ return core.pad(n, l || 2); }
  function num(x, d){
    var s = x.toFixed(d);
    return core.lang() === 'en' ? s : s.replace('.', ',');
  }
  function sgn(x){ return x < 0 ? '\u2212' : '+'; }

  function hms(hours, decimals){
    var s = ((hours % 24) + 24) % 24 * 3600, h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    var secStr = decimals ? sec.toFixed(decimals).padStart(decimals + 3, '0') : pad(Math.floor(sec));
    return pad(h) + ':' + pad(m) + ':' + secStr;
  }
  function eotStr(min){
    var a = Math.abs(min), m = Math.floor(a), s = Math.round((a - m) * 60);
    if (s === 60){ m++; s = 0; }
    return sgn(min) + pad(m) + ':' + pad(s);
  }
  function durStr(ms){
    var t = Math.round(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return h + ':' + pad(m) + ':' + pad(s);
  }
  function compass(az){ return L(WINDS[Math.round(((az % 360) + 360) % 360 / 45) % 8]); }

  function city(){ return catalog.find(state.cityId); }
  function ymd(str){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || ''); return m ? { y: +m[1], mo: +m[2], d: +m[3] } : null; }
  function dayIndex(ms, off){ return Math.floor((ms + off * 1000) / 86400000); }

  function localMidnight(zone, y, mo, d){
    var base = Date.UTC(y, mo - 1, d);
    var t = base - (core.offsetSec(zone, base) || 0) * 1000;
    return base - (core.offsetSec(zone, t) || 0) * 1000;
  }
  function todayStr(ms){
    var c = city(), off = (c && core.offsetSec(c.zone, ms)) || 0, d = new Date(ms + off * 1000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function shiftDate(str, n){
    var p = ymd(str), d = new Date(Date.UTC(p.y, p.mo - 1, p.d + n));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  /* ---------- computation for the chosen place + date ---------- */
  function compute(){
    var c = city(), p = ymd(state.date);
    state.win = null; state.day = null; state.prevDay = null;
    if (!c || !p || c.lat === null || c.lon === null) return;
    var s = localMidnight(c.zone, p.y, p.mo, p.d), n = ymd(shiftDate(state.date, 1)), e = localMidnight(c.zone, n.y, n.mo, n.d);
    var pv = ymd(shiftDate(state.date, -1)), ps = localMidnight(c.zone, pv.y, pv.mo, pv.d);
    state.win = { start: s, end: e };
    state.day = S.day(s, e, c.lat, c.lon);
    state.prevDay = S.day(ps, s, c.lat, c.lon);
  }

  /* ---------- builders ---------- */
  var SVG_PREV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 5 8 12 15 19"/></svg>';
  var SVG_NEXT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 5 16 12 9 19"/></svg>';
  var SVG_CARET = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

  var LIVE_ROWS = ['civil', 'utc', 'lmt', 'ast', 'eot', 'gmst', 'lmst', 'last', 'jd', 'mjd'];
  var EVENT_ROWS = [
    ['astro', 'rise', 'ev_astro_rise', 'night'], ['naut', 'rise', 'ev_naut_rise', 'astro'], ['civil', 'rise', 'ev_civil_rise', 'naut'], ['sun', 'rise', 'ev_sunrise', 'civil'],
    ['noon', null, 'ev_noon', 'day'],
    ['sun', 'set', 'ev_sunset', 'civil'], ['civil', 'set', 'ev_civil_set', 'naut'], ['naut', 'set', 'ev_naut_set', 'astro'], ['astro', 'set', 'ev_astro_set', 'night'],
    ['nadir', null, 'ev_nadir', 'night']
  ];

  function build(){
    panel.innerHTML = '';
    refs = {};
    var eb = el('div', 'wc-eyebrow'); eb.appendChild(el('span', 'wc-dot')); eb.appendChild(txt('span', '', L('eyebrow')));
    var title = txt('h2', 'section-title', L('title')); title.id = 'wc-ast-title';
    panel.setAttribute('aria-labelledby', 'wc-ast-title');
    panel.appendChild(eb); panel.appendChild(title);
    panel.appendChild(txt('p', 'wc-ast-intro', L('intro')));

    /* controls */
    var ctl = el('div', 'wc-ast-controls');
    var pl = el('div', 'wc-ast-place'); pl.appendChild(txt('span', 'wc-ast-lbl', L('place')));
    var pm = el('div'); pl.appendChild(pm);
    var dl = el('div', 'wc-ast-datebox'); dl.appendChild(txt('span', 'wc-ast-lbl', L('date')));
    var row = el('div', 'wc-ast-daterow');
    var bp = el('button', 'wc-fav-ib'); bp.type = 'button'; bp.innerHTML = SVG_PREV; bp.setAttribute('aria-label', L('prev')); bp.title = L('prev');
    var bn = el('button', 'wc-fav-ib'); bn.type = 'button'; bn.innerHTML = SVG_NEXT; bn.setAttribute('aria-label', L('next')); bn.title = L('next');
    dateIn = el('input'); dateIn.type = 'date'; dateIn.min = MIN_Y + '-01-01'; dateIn.max = MAX_Y + '-12-31'; dateIn.value = state.date;
    var bt = el('button', 'wc-btn wc-btn-ghost'); bt.type = 'button'; bt.textContent = L('today');
    row.appendChild(bp); row.appendChild(dateIn); row.appendChild(bn); row.appendChild(bt);
    dl.appendChild(row);
    ctl.appendChild(pl); ctl.appendChild(dl);
    panel.appendChild(ctl);

    refs.msg = el('div', 'wc-conv-msg'); refs.msg.style.display = 'none'; refs.msg.textContent = L('no_coords');
    panel.appendChild(refs.msg);

    refs.body = el('div', 'wc-ast-body');
    panel.appendChild(refs.body);

    /* live clocks card */
    var live = el('div', 'wc-ast-card');
    refs.liveTitle = txt('h3', 'wc-ast-h', L('live_t')); live.appendChild(refs.liveTitle);
    refs.live = {};
    LIVE_ROWS.forEach(function(k){
      var r = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l');
      lb.appendChild(txt('b', '', L('c_' + k))); lb.appendChild(txt('span', '', L('s_' + k)));
      var v = el('div', 'wc-ast-clock-v');
      if (k === 'civil'){ refs.civilT = el('span'); v.appendChild(refs.civilT); v.appendChild(refs.offChip = el('span', 'wc-chip wc-chip-off')); }
      r.appendChild(lb); r.appendChild(v); live.appendChild(r);
      refs.live[k] = v;
    });

    /* sun now card */
    var sun = el('div', 'wc-ast-card');
    sun.appendChild(txt('h3', 'wc-ast-h', L('sun_t')));
    refs.sun = {};
    ['alt', 'az', 'decl', 'shadow'].forEach(function(k){
      var r = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', L(k)));
      var v = el('div', 'wc-ast-clock-v'); r.appendChild(lb); r.appendChild(v); sun.appendChild(r); refs.sun[k] = v;
    });

    var topGrid = el('div', 'wc-ast-grid'); topGrid.appendChild(live); topGrid.appendChild(sun);
    refs.body.appendChild(topGrid);

    /* day card */
    var dayc = el('div', 'wc-ast-card wc-ast-daycard');
    refs.dayTitle = txt('h3', 'wc-ast-h', L('day_t'));
    dayc.appendChild(refs.dayTitle);
    refs.polar = el('div', 'wc-conv-amb'); refs.polar.style.display = 'none'; dayc.appendChild(refs.polar);

    /* sun-height chart + time-lapse controls */
    refs.elevTitle = txt('h3', 'wc-ast-h', L('elev_t')); dayc.appendChild(refs.elevTitle);
    refs.elev = el('div', 'wc-ast-chartbox'); dayc.appendChild(refs.elev);
    var sim = el('div', 'wc-ast-sim');
    refs.playBtn = el('button', 'wc-btn wc-btn-ghost wc-ast-play'); refs.playBtn.type = 'button';
    refs.speedBtn = el('button', 'wc-btn wc-btn-ghost'); refs.speedBtn.type = 'button';
    refs.liveBtn = el('button', 'wc-btn wc-btn-ghost'); refs.liveBtn.type = 'button'; refs.liveBtn.textContent = L('live_btn');
    refs.scrub = el('input', 'wc-rad-slider'); refs.scrub.type = 'range'; refs.scrub.min = '0'; refs.scrub.max = '1440'; refs.scrub.step = '1'; refs.scrub.value = '0'; refs.scrub.setAttribute('aria-label', L('scrub'));
    sim.appendChild(refs.playBtn); sim.appendChild(refs.speedBtn); sim.appendChild(refs.liveBtn);
    dayc.appendChild(sim); dayc.appendChild(refs.scrub);
    refs.elevRead = el('div', 'wc-ast-readout'); dayc.appendChild(refs.elevRead);
    dayc.appendChild(txt('p', 'wc-ast-cap', L('elev_hint')));
    refs.playBtn.addEventListener('click', function(){ if (state.playing) pause(); else play(); });
    refs.speedBtn.addEventListener('click', function(){ state.speed = (state.speed + 1) % SPEEDS.length; syncSim(); });
    refs.liveBtn.addEventListener('click', goLive);
    refs.scrub.addEventListener('input', function(){ if (state.win) setSim(state.win.start + (parseFloat(refs.scrub.value) || 0) * 60000); });
    if (window.WCChart) window.WCChart.bindPointer(refs.elev, EG.W, function(x){
      if (!state.win) return;
      var f = window.WCChart.clamp((x - EG.l) / (EG.W - EG.l - EG.r), 0, 1);
      setSim(state.win.start + f * (state.win.end - state.win.start));
    });
    syncSim();
    refs.band = el('div', 'wc-ast-band'); refs.bandTicks = el('div', 'wc-ast-ticks');
    refs.nowMark = el('i', 'wc-ast-now'); refs.noonMark = el('i', 'wc-ast-noonmark');
    var bw = el('div', 'wc-ast-bandwrap'); bw.appendChild(refs.band); bw.appendChild(refs.noonMark); bw.appendChild(refs.nowMark);
    dayc.appendChild(bw); dayc.appendChild(refs.bandTicks);
    var leg = el('div', 'wc-ast-legend');
    ['day', 'civil', 'naut', 'astro', 'night'].forEach(function(k){
      var i = el('span', 'wc-ast-leg'); i.appendChild(el('i', 'wc-band wc-band-' + k)); i.appendChild(txt('span', '', L('b_' + k))); leg.appendChild(i);
    });
    dayc.appendChild(leg);
    refs.events = el('div', 'wc-ast-events'); refs.evRows = {};
    EVENT_ROWS.forEach(function(r){
      var row = el('div', 'wc-ast-ev'), dot = el('i', 'wc-band wc-band-' + r[3]);
      var lb = txt('span', 'wc-ast-ev-l', L(r[2])), v = el('span', 'wc-ast-ev-v');
      row.appendChild(dot); row.appendChild(lb); row.appendChild(v); refs.events.appendChild(row);
      refs.evRows[r[2]] = v;
    });
    dayc.appendChild(refs.events);
    refs.stats = el('div', 'wc-ast-stats');
    dayc.appendChild(refs.stats);
    dayc.appendChild(txt('p', 'wc-conv-foot', L('acc')));
    refs.body.appendChild(dayc);

    /* diagrams */
    var dg = el('div', 'wc-ast-grid wc-ast-diagrams');
    refs.dial = diagramCard('dial_t', 'dial_p', dialSVG());
    refs.tilt = diagramCard('tilt_t', 'tilt_p', tiltSVG());
    refs.gn = diagramCard('gn_t', 'gn_p', gnomonSVG());
    dg.appendChild(refs.dial.card); dg.appendChild(refs.tilt.card); dg.appendChild(refs.gn.card);
    refs.body.appendChild(dg);

    /* sidereal vs solar day card */
    var sd = el('div', 'wc-ast-card');
    sd.appendChild(txt('h3', 'wc-ast-h', L('sd_t')));
    var Zs = window.WCSidereal;
    var rows = [
      ['sd_solar', '24:00:00.000'],
      ['sd_sid', hms(Zs.SIDEREAL_DAY_S / 3600, 3)],
      ['sd_diff', '00:03:55.910  (\u2248 3 ' + L('minutes') + ' 56 ' + L('seconds') + ')'],
      ['sd_rot', num(360 * Zs.RATIO, 4) + '\u00b0'],
      ['sd_year', num(365.2422 * Zs.RATIO, 2)],
      ['sd_per', '360\u00b0 / 24 h = 15\u00b0/h']
    ];
    rows.forEach(function(r){
      var row = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', L(r[0])));
      var v = el('div', 'wc-ast-clock-v'); v.textContent = r[1]; row.appendChild(lb); row.appendChild(v); sd.appendChild(row);
    });
    refs.body.appendChild(sd);

    /* equation of time chart */
    refs.eotCard = el('div', 'wc-ast-card');
    refs.eotCard.appendChild(txt('h3', 'wc-ast-h', L('eot_t')));
    refs.eotChart = el('div', 'wc-ast-eotchart wc-ast-chartbox'); refs.eotCard.appendChild(refs.eotChart);
    refs.eotRead = txt('div', 'wc-ast-readout', ''); refs.eotCard.appendChild(refs.eotRead);
    if (window.WCChart) window.WCChart.bindPointer(refs.eotChart, EW.W, function(x){
      if (!state.eot) return; showEot(Math.round((x - EW.l) / (EW.W - EW.l - EW.r) * (state.eot.days - 1)), true);
    }, function(){ if (state.eot) showEot(state.eot.sel, false); });
    refs.eotNote = txt('p', 'wc-conv-foot', ''); refs.eotCard.appendChild(refs.eotNote);
    refs.body.appendChild(refs.eotCard);

    /* explanations */
    var info = el('div', 'wc-ast-card wc-ast-info');
    info.appendChild(txt('h3', 'wc-ast-h', L('info_t')));
    ['i1', 'i2', 'i3', 'i4', 'i5'].forEach(function(k){
      var it = el('div', 'wc-ast-acc');
      var b = el('button', 'wc-ast-acc-b'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
      b.appendChild(txt('span', '', L(k + '_t'))); var cv = el('span', 'wc-ast-acc-c'); cv.innerHTML = SVG_CARET; b.appendChild(cv);
      var bd = el('div', 'wc-ast-acc-p'), inner = el('div'); inner.appendChild(txt('p', '', L(k + '_p'))); bd.appendChild(inner);
      b.addEventListener('click', function(){
        var on = !it.classList.contains('open'); it.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      it.appendChild(b); it.appendChild(bd); info.appendChild(it);
    });
    refs.body.appendChild(info);

    /* wiring */
    picker = window.WCPicker.create({
      core: core, catalog: catalog, mount: pm, mode: 'select', includeLocal: true, selectedId: state.cityId,
      onSelect: function(c){ state.cityId = c.id; if (!state.touched) state.date = todayStr(lastMs); dateIn.value = state.date; refresh(true); }
    });
    function setDate(v){ state.date = v; dateIn.value = v; state.touched = (v !== todayStr(lastMs)); refresh(true); }
    dateIn.addEventListener('input', function(){ if (ymd(dateIn.value) && ymd(dateIn.value).y >= MIN_Y && ymd(dateIn.value).y <= MAX_Y) setDate(dateIn.value); });
    dateIn.addEventListener('change', function(){ if (ymd(dateIn.value) && ymd(dateIn.value).y >= MIN_Y && ymd(dateIn.value).y <= MAX_Y) setDate(dateIn.value); });
    bp.addEventListener('click', function(){ var v = shiftDate(state.date, -1); if (ymd(v).y >= MIN_Y) setDate(v); });
    bn.addEventListener('click', function(){ var v = shiftDate(state.date, 1); if (ymd(v).y <= MAX_Y) setDate(v); });
    bt.addEventListener('click', function(){ state.touched = false; setDate(todayStr(lastMs)); state.touched = false; });
  }

  /* ---------- SVG diagrams ---------- */
  function diagramCard(tk, pk, svgStr){
    var card = el('div', 'wc-ast-card wc-ast-dcard');
    card.appendChild(txt('h3', 'wc-ast-h', L(tk)));
    var box = el('div', 'wc-ast-svgbox'); box.innerHTML = svgStr;
    var cap = txt('p', 'wc-ast-cap', L(pk)), ro = el('div', 'wc-ast-readout');
    card.appendChild(box); card.appendChild(cap); card.appendChild(ro);
    return { card: card, box: box, readout: ro };
  }
  function q(box, cls){ return box.querySelector ? box.querySelector('.' + cls) : null; }

  function dialSVG(){
    var s = '<svg viewBox="0 0 240 240" class="wc-ast-svg" role="img" aria-hidden="true"><circle cx="120" cy="120" r="98" class="wc-ast-ring"/>';
    for (var h = 0; h < 24; h++){
      var a = h * 15 * Math.PI / 180, big = h % 3 === 0, r1 = big ? 86 : 91;
      s += '<line x1="' + (120 + 98 * Math.sin(a)).toFixed(2) + '" y1="' + (120 - 98 * Math.cos(a)).toFixed(2) + '" x2="' + (120 + r1 * Math.sin(a)).toFixed(2) + '" y2="' + (120 - r1 * Math.cos(a)).toFixed(2) + '" class="wc-ast-tick"/>';
      if (big) s += '<text x="' + (120 + 75 * Math.sin(a)).toFixed(2) + '" y="' + (123 - 75 * Math.cos(a)).toFixed(2) + '" class="wc-ast-tk" text-anchor="middle">' + h + 'h</text>';
    }
    s += '<path class="wc-ast-ha" d=""/>';
    s += '<circle cx="120" cy="120" r="46" class="wc-ast-earth"/><text x="120" y="124" text-anchor="middle" class="wc-ast-tk">\u2191 N</text>';
    s += '<g class="wc-ast-hand-sun" transform="rotate(0 120 120)"><line x1="120" y1="120" x2="120" y2="30" class="wc-ast-l-sun"/><circle cx="120" cy="27" r="8" class="wc-ast-d-sun"/></g>';
    s += '<g class="wc-ast-hand-mer" transform="rotate(0 120 120)"><line x1="120" y1="120" x2="120" y2="22" class="wc-ast-l-mer"/><polygon points="120,10 113,26 127,26" class="wc-ast-d-mer"/></g>';
    return s + '</svg>';
  }
  function tiltSVG(){
    return '<svg viewBox="0 0 260 200" class="wc-ast-svg" role="img" aria-hidden="true">' +
      '<defs><clipPath id="wcAstClip"><circle cx="140" cy="100" r="56"/></clipPath></defs>' +
      '<g class="wc-ast-rays"><line x1="6" y1="60" x2="50" y2="60"/><line x1="6" y1="100" x2="50" y2="100"/><line x1="6" y1="140" x2="50" y2="140"/></g>' +
      '<circle cx="140" cy="100" r="56" class="wc-ast-night"/><rect x="84" y="44" width="56" height="112" clip-path="url(#wcAstClip)" class="wc-ast-lit"/>' +
      '<line x1="140" y1="30" x2="140" y2="170" class="wc-ast-ref"/>' +
      '<g class="wc-ast-tilt" transform="rotate(0 140 100)"><line x1="140" y1="22" x2="140" y2="178" class="wc-ast-axis"/><line x1="82" y1="100" x2="198" y2="100" class="wc-ast-eq"/><text x="140" y="16" text-anchor="middle" class="wc-ast-tk">N</text><text x="140" y="194" text-anchor="middle" class="wc-ast-tk">S</text></g>' +
      '<circle cx="84" cy="100" r="5" class="wc-ast-d-sun"/><text x="214" y="104" class="wc-ast-tk wc-ast-tilt-t"></text></svg>';
  }
  function gnomonSVG(){
    var s = '<svg viewBox="0 0 240 240" class="wc-ast-svg" role="img" aria-hidden="true"><circle cx="120" cy="120" r="100" class="wc-ast-ring"/><line x1="120" y1="20" x2="120" y2="220" class="wc-ast-ref"/><line x1="20" y1="120" x2="220" y2="120" class="wc-ast-ref"/>';
    s += '<circle cx="120" cy="120" r="40" class="wc-ast-ringthin"/><circle cx="120" cy="120" r="80" class="wc-ast-ringthin"/><text x="163" y="117" class="wc-ast-tk">1\u00d7</text><text x="203" y="117" class="wc-ast-tk">2\u00d7</text>';
    s += '<text x="120" y="14" text-anchor="middle" class="wc-ast-tk wc-ast-cn"></text><text x="232" y="124" text-anchor="middle" class="wc-ast-tk wc-ast-ce"></text><text x="120" y="238" text-anchor="middle" class="wc-ast-tk wc-ast-cs"></text><text x="8" y="124" text-anchor="middle" class="wc-ast-tk wc-ast-cw"></text>';
    s += '<line x1="120" y1="120" x2="120" y2="120" class="wc-ast-shadow"/><circle cx="120" cy="120" r="5" class="wc-ast-d-gn"/><circle cx="120" cy="30" r="7" class="wc-ast-d-sun wc-ast-gsun"/></svg>';
    return s;
  }

  /* ---------- rendering of the chosen day ---------- */
  function evText(ms, zone){
    var off = core.offsetSec(zone, ms), f = new Date(ms + off * 1000);
    var sel = ymd(state.date), selIdx = Math.floor(Date.UTC(sel.y, sel.mo - 1, sel.d) / 86400000);
    var dd = dayIndex(ms, off) - selIdx;
    return pad(f.getUTCHours()) + ':' + pad(f.getUTCMinutes()) + (dd ? ' (' + (dd > 0 ? '+' : '\u2212') + Math.abs(dd) + ')' : '');
  }

  function renderDay(){
    var c = city(), has = !!(state.day && c);
    refs.msg.style.display = has ? 'none' : '';
    refs.dayTitle.textContent = L('day_t') + (state.date ? ' \u00b7 ' + state.date : '');
    if (!has){
      renderElev();
      refs.band.innerHTML = ''; refs.bandTicks.innerHTML = '';
      Object.keys(refs.evRows).forEach(function(k){ refs.evRows[k].textContent = '\u2014'; refs.evRows[k].title = ''; });
      refs.stats.innerHTML = ''; refs.polar.style.display = 'none';
      return;
    }
    var d = state.day, w = state.win, span = w.end - w.start;

    refs.band.innerHTML = '';
    d.bands.forEach(function(b){
      var seg = el('i', 'wc-band wc-band-' + b.cls); seg.style.width = (((b.to - b.from) / span) * 100).toFixed(3) + '%';
      seg.title = L('b_' + b.cls); refs.band.appendChild(seg);
    });
    refs.bandTicks.innerHTML = '';
    for (var i = 0; i <= 4; i++){
      var t = w.start + span * i / 4, off = core.offsetSec(c.zone, t) || 0, f = new Date(t + off * 1000);
      var tk = txt('span', '', pad(f.getUTCHours()) + ':' + pad(f.getUTCMinutes())); tk.style.left = (i * 25) + '%'; refs.bandTicks.appendChild(tk);
    }
    var np = ((d.noon - w.start) / span) * 100; refs.noonMark.style.left = np.toFixed(2) + '%'; refs.noonMark.style.display = (np >= 0 && np <= 100) ? '' : 'none';

    var ev = d.events;
    var set = function(key, ms, state_, tipKey){
      var v = refs.evRows[key]; v.className = 'wc-ast-ev-v';
      if (ms !== null && ms !== undefined){ v.textContent = evText(ms, c.zone); v.title = ''; }
      else { v.textContent = '\u2014'; v.title = state_ === 'always' ? L('tip_always') : state_ === 'never' ? L('tip_never') : ''; }
    };
    EVENT_ROWS.forEach(function(r){
      if (r[0] === 'noon'){ refs.evRows[r[2]].textContent = evText(d.noon, c.zone); refs.evRows[r[2]].title = ''; }
      else if (r[0] === 'nadir'){ refs.evRows[r[2]].textContent = evText(d.nadir, c.zone); refs.evRows[r[2]].title = ''; }
      else set(r[2], ev[r[0]][r[1]], ev[r[0]].state);
    });

    var sunState = ev.sun.state;
    refs.polar.style.display = (sunState === 'always' || sunState === 'never') ? '' : 'none';
    refs.polar.textContent = sunState === 'always' ? L('polar_always') : sunState === 'never' ? L('polar_never') : '';

    // statistics
    renderElev();
    refs.stats.innerHTML = '';
    var pairs = [];
    var dl = durStr(d.aboveMs);
    var dSec = Math.round((d.aboveMs - state.prevDay.aboveMs) / 1000), ad = Math.abs(dSec);
    var delta = sgn(dSec) + (ad >= 60 ? Math.floor(ad / 60) + L('minutes') + ' ' + pad(ad % 60) + L('seconds') : ad + L('seconds'));
    pairs.push([L('daylen'), dl + '  \u00b7  ' + L('vs_prev').replace('{d}', delta)]);
    pairs.push([L('noon_el'), num(d.noonElev, 1) + '\u00b0']);
    pairs.push([L('eot_noon'), eotStr(S.position(d.noon, c.lat, c.lon).eqt) + ' ' + '(mm:ss)']);
    pairs.forEach(function(p){
      var row = el('div', 'wc-ast-clock'), lb = el('div', 'wc-ast-clock-l'); lb.appendChild(txt('b', '', p[0]));
      var v = el('div', 'wc-ast-clock-v'); v.textContent = p[1]; row.appendChild(lb); row.appendChild(v); refs.stats.appendChild(row);
    });
  }

  /* equation of time over the year of the selected date:
     total curve and its two causes, zero crossings, extremes, hover read-out */
  var EW = { W: 360, H: 214, l: 36, r: 10, t: 16, b: 32 };
  function renderEot(){
    var p = ymd(state.date); if (!p || !refs.eotChart) return;
    var y = p.y, days = (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400000, tot = [], obl = [], ecc = [], dec = [], mx = -99, mn = 99, imx = 0, imn = 0, i;
    for (i = 0; i < days; i++){
      var q_ = S.eotParts(Date.UTC(y, 0, 1 + i, 12)); tot.push(q_.total); obl.push(q_.obl); ecc.push(q_.ecc); dec.push(q_.decl);
      if (q_.total > mx){ mx = q_.total; imx = i; } if (q_.total < mn){ mn = q_.total; imn = i; }
    }
    var pw = EW.W - EW.l - EW.r, ph = EW.H - EW.t - EW.b;
    var px = function(k){ return EW.l + pw * k / (days - 1); }, py = function(e){ return EW.t + (20 - e) / 40 * ph; };
    var lg = core.lang() === 'en' ? 'en-GB' : core.lang(), df = null, mf = null;
    try { df = new Intl.DateTimeFormat(lg, { day: 'numeric', month: 'short', timeZone: 'UTC' }); mf = new Intl.DateTimeFormat(lg, { month: 'narrow', timeZone: 'UTC' }); } catch(e2){}
    var dstr = function(k){ var d = new Date(Date.UTC(y, 0, 1 + k)); return df ? df.format(d) : String(k + 1); };
    var s = '<svg viewBox="0 0 ' + EW.W + ' ' + EW.H + '" class="wc-ast-svg wc-ast-eotsvg" role="img" aria-hidden="true">';
    [-20, -15, -10, -5, 0, 5, 10, 15, 20].forEach(function(v){
      s += '<line x1="' + EW.l + '" y1="' + py(v).toFixed(1) + '" x2="' + (EW.W - EW.r) + '" y2="' + py(v).toFixed(1) + '" class="' + (v === 0 ? 'wc-ast-zero' : 'wc-ast-grid') + '"/>';
      if (v % 10 === 0 || v === 5 || v === -5 || v === 15 || v === -15) s += '<text x="' + (EW.l - 4) + '" y="' + (py(v) + 3).toFixed(1) + '" text-anchor="end" class="wc-ast-tk">' + (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v) + '</text>';
    });
    s += '<text x="8" y="' + (EW.t + ph / 2) + '" text-anchor="middle" transform="rotate(-90 8 ' + (EW.t + ph / 2) + ')" class="wc-ast-tk">' + L('eot_axis') + '</text>';
    for (var m = 0; m < 12; m++){
      var di = Math.round((Date.UTC(y, m, 1) - Date.UTC(y, 0, 1)) / 86400000);
      s += '<line x1="' + px(di).toFixed(1) + '" y1="' + EW.t + '" x2="' + px(di).toFixed(1) + '" y2="' + (EW.H - EW.b) + '" class="wc-ast-grid"/>';
      s += '<text x="' + (px(di) + pw / 24).toFixed(1) + '" y="' + (EW.H - EW.b + 12) + '" text-anchor="middle" class="wc-ast-tk">' + (mf ? mf.format(new Date(Date.UTC(y, m, 15))) : (m + 1)) + '</text>';
    }
    var line = function(arr){ return arr.map(function(e, k){ return (k ? 'L' : 'M') + px(k).toFixed(1) + ' ' + py(e).toFixed(1); }).join(''); };
    s += '<path d="' + line(obl) + '" class="wc-ast-c-obl"/><path d="' + line(ecc) + '" class="wc-ast-c-ecc"/><path d="' + line(tot) + '" class="wc-ast-curve"/>';
    /* zero crossings: the four days when the sundial and the clock agree */
    var side = 0;
    for (i = 1; i < days; i++){ if ((tot[i - 1] < 0) !== (tot[i] < 0)){ var fz = (i - 1) + tot[i - 1] / (tot[i - 1] - tot[i]); s += '<circle cx="' + px(fz).toFixed(1) + '" cy="' + py(0).toFixed(1) + '" r="2.8" class="wc-ast-d-now"/><text x="' + px(fz).toFixed(1) + '" y="' + (py(0) + (side++ % 2 ? 13 : -6)).toFixed(1) + '" text-anchor="middle" class="wc-ast-tk">' + dstr(Math.round(fz)) + '</text>'; } }
    s += '<circle cx="' + px(imx).toFixed(1) + '" cy="' + py(mx).toFixed(1) + '" r="3.5" class="wc-ast-d-sun"/><text x="' + px(imx).toFixed(1) + '" y="' + (py(mx) - 6).toFixed(1) + '" text-anchor="middle" class="wc-ast-tk wc-ast-tk-b">' + eotStr(mx) + '</text>';
    s += '<circle cx="' + px(imn).toFixed(1) + '" cy="' + py(mn).toFixed(1) + '" r="3.5" class="wc-ast-d-mer"/><text x="' + px(imn).toFixed(1) + '" y="' + (py(mn) + 13).toFixed(1) + '" text-anchor="middle" class="wc-ast-tk wc-ast-tk-b">' + eotStr(mn) + '</text>';
    s += '<g class="wc-ast-eot-legend"><line x1="' + (EW.l + 6) + '" y1="9" x2="' + (EW.l + 20) + '" y2="9" class="wc-ast-curve"/><text x="' + (EW.l + 24) + '" y="12" class="wc-ast-tk">' + L('total') + '</text>' +
         '<line x1="' + (EW.l + 78) + '" y1="9" x2="' + (EW.l + 92) + '" y2="9" class="wc-ast-c-obl"/><text x="' + (EW.l + 96) + '" y="12" class="wc-ast-tk">' + L('c_obl') + '</text>' +
         '<line x1="' + (EW.l + 188) + '" y1="9" x2="' + (EW.l + 202) + '" y2="9" class="wc-ast-c-ecc"/><text x="' + (EW.l + 206) + '" y="12" class="wc-ast-tk">' + L('c_ecc') + '</text></g>';
    var sel = Math.max(0, Math.min(days - 1, Math.round((Date.UTC(p.y, p.mo - 1, p.d) - Date.UTC(y, 0, 1)) / 86400000)));
    s += '<line class="wc-ast-selline" x1="' + px(sel).toFixed(1) + '" y1="' + EW.t + '" x2="' + px(sel).toFixed(1) + '" y2="' + (EW.H - EW.b) + '"/>';
    s += '<line class="wc-ast-eot-cross" x1="0" y1="' + EW.t + '" x2="0" y2="' + (EW.H - EW.b) + '" style="display:none"/><circle class="wc-ast-eot-dot" cx="0" cy="0" r="4" style="display:none"/>';
    var td = ymd(todayStr(lastMs));
    if (td && td.y === y){ var ti = Math.round((Date.UTC(td.y, td.mo - 1, td.d) - Date.UTC(y, 0, 1)) / 86400000); s += '<circle class="wc-ast-live-dot" cx="' + px(ti).toFixed(1) + '" cy="' + py(tot[ti]).toFixed(1) + '" r="4.5"/>'; }
    s += '</svg>';
    refs.eotChart.innerHTML = s;
    refs.eotCross = q(refs.eotChart, 'wc-ast-eot-cross'); refs.eotDot = q(refs.eotChart, 'wc-ast-eot-dot');
    state.eot = { y: y, days: days, tot: tot, obl: obl, ecc: ecc, dec: dec, px: px, py: py, sel: sel, dstr: dstr, max: mx, min: mn, dmax: imx, dmin: imn };
    state.eotStats = { max: mx, min: mn, dmax: imx, dmin: imn, year: y };
    refs.eotNote.textContent = y + ' \u00b7 ' + L('eot_max') + ' ' + eotStr(mx) + ' (' + dstr(imx) + ') \u00b7 ' + L('eot_min') + ' ' + eotStr(mn) + ' (' + dstr(imn) + ') \u00b7 ' + L('eot_hint');
    showEot(sel, false);
  }
  function showEot(k, hover){
    var E = state.eot; if (!E) return;
    k = Math.max(0, Math.min(E.days - 1, k));
    var t = E.tot[k], dd = E.dec[k];
    refs.eotRead.textContent = E.dstr(k) + ' \u00b7 ' + eotStr(t) + ' (' + L('c_obl') + ' ' + eotStr(E.obl[k]) + ' \u00b7 ' + L('c_ecc') + ' ' + eotStr(E.ecc[k]) + ') \u00b7 \u03b4 ' + (dd >= 0 ? '+' : '\u2212') + num(Math.abs(dd), 1) + '\u00b0';
    if (refs.eotCross && refs.eotCross.setAttribute){
      var x = E.px(k).toFixed(1);
      refs.eotCross.setAttribute('x1', x); refs.eotCross.setAttribute('x2', x); refs.eotCross.style.display = hover ? '' : 'none';
      refs.eotDot.setAttribute('cx', x); refs.eotDot.setAttribute('cy', E.py(t).toFixed(1)); refs.eotDot.style.display = hover ? '' : 'none';
    }
  }

  /* ---------- live values (every second) ---------- */
  function liveValues(ms){
    var c = city(); if (!c) return null;
    var off = core.offsetSec(c.zone, ms), out = { off: off };
    var utcH = (((ms % 86400000) + 86400000) % 86400000) / 3600000;
    out.civilH = off === null ? null : ((((ms + off * 1000) % 86400000) + 86400000) % 86400000) / 3600000;
    out.utcH = utcH;
    out.jd = Z.jd(ms); out.mjd = out.jd - 2400000.5;
    out.gmstH = Z.gmstDeg(ms) / 15;
    if (c.lat !== null && c.lon !== null){
      var p = S.position(ms, c.lat, c.lon);
      out.pos = p;
      out.lmtH = utcH + c.lon / 15;
      out.astH = out.lmtH + p.eqt / 60;
      out.eot = p.eqt;
      out.lmstH = Z.lmstDeg(ms, c.lon) / 15;
      out.lastH = Z.lastDeg(ms, c.lon) / 15;
    }
    return out;
  }


  /* ---------- simulated time: scrub or play the chosen day ---------- */
  function displayMs(){ return state.simMs !== null ? state.simMs : lastMs; }
  function clampSim(t){ return Math.max(state.win.start, Math.min(state.win.end - 1000, t)); }
  function setSim(t){ if (!state.win) return; state.simMs = clampSim(t); state.playing = false; syncSim(); updateLive(); }
  function goLive(){ state.simMs = null; state.playing = false; syncSim(); updateLive(); }
  function play(){
    if (!state.win) return;
    if (state.simMs === null) state.simMs = (lastMs >= state.win.start && lastMs < state.win.end) ? lastMs : state.win.start;
    state.playing = true; lastTs = 0; syncSim();
    if (!raf) raf = requestAnimationFrame(playFrame);
  }
  function pause(){ state.playing = false; syncSim(); }
  function playFrame(ts){
    raf = null;
    if (!state.playing || !state.win) return;
    if (core.isActive && !core.isActive()){ state.playing = false; syncSim(); return; }   // never animate a hidden screen
    if (lastTs){
      state.simMs += Math.min(100, ts - lastTs) * SPEEDS[state.speed] / 1000;
      if (state.simMs >= state.win.end) state.simMs = state.win.start;
    }
    lastTs = ts; updateLive(); syncScrub();
    raf = requestAnimationFrame(playFrame);
  }
  function syncScrub(){ if (refs.scrub && state.win && state.simMs !== null) refs.scrub.value = String(Math.round((state.simMs - state.win.start) / 60000)); }
  function syncSim(){
    if (!refs.playBtn) return;
    refs.playBtn.textContent = (state.playing ? '\u23f8 ' + L('pause') : '\u25b6 ' + L('play'));
    refs.speedBtn.textContent = L('speed') + ': ' + ['15 ' + L('minutes'), '1 ' + L('hours'), '3 ' + L('hours')][state.speed] + '/' + L('seconds');
    refs.liveBtn.disabled = state.simMs === null;
    syncScrub();
  }

  /* ---------- the Sun-height chart ---------- */
  var EG = { W: 360, H: 200, l: 34, r: 10, t: 12, b: 30 };
  function localHourTicks(zone, start, end){
    var out = [];
    for (var k = 0; k <= 26; k++){
      var t = start + k * 3600000; if (t > end) break;
      var off = core.offsetSec(zone, t) || 0, d = new Date(t + off * 1000);
      if (d.getUTCMinutes() === 0 && d.getUTCHours() % 3 === 0) out.push([t, pad(d.getUTCHours()) + ':00']);
    }
    return out.length >= 3 ? out : [[start, '0'], [start + (end - start) / 2, '\u00bd'], [end, '1']];
  }
  function renderElev(){
    var c = city(), w = state.win, d = state.day;
    if (!refs.elev) return;
    if (!c || !w || !d){ refs.elev.innerHTML = ''; state.eg = null; return; }
    var span = w.end - w.start, n = Math.max(24, Math.round(span / 600000)), pts = [], minE = 999, maxE = -999, i;
    for (i = 0; i <= n; i++){ var t = w.start + span * i / n, e = S.position(t, c.lat, c.lon).elev; pts.push([t, e]); if (e < minE) minE = e; if (e > maxE) maxE = e; }
    var yMin = Math.min(-20, Math.floor((minE - 2) / 10) * 10), yMax = Math.max(20, Math.ceil((maxE + 2) / 10) * 10);
    var pw = EG.W - EG.l - EG.r, ph = EG.H - EG.t - EG.b;
    var X = function(t){ return EG.l + (t - w.start) / span * pw; }, Y = function(e){ return EG.t + (yMax - e) / (yMax - yMin) * ph; };
    state.eg = { yMin: yMin, yMax: yMax, pts: pts.length };
    var s = '<svg viewBox="0 0 ' + EG.W + ' ' + EG.H + '" class="wc-ast-svg wc-ast-elevsvg" role="img" aria-hidden="true">';
    var zones = [[S.HORIZON, yMax, 'day'], [S.CIVIL, S.HORIZON, 'civil'], [S.NAUTICAL, S.CIVIL, 'naut'], [S.ASTRONOMICAL, S.NAUTICAL, 'astro'], [yMin, S.ASTRONOMICAL, 'night']];
    zones.forEach(function(z){ var y0 = Y(Math.min(yMax, z[1])), y1 = Y(Math.max(yMin, z[0])); if (y1 > y0) s += '<rect x="' + EG.l + '" y="' + y0.toFixed(1) + '" width="' + pw + '" height="' + (y1 - y0).toFixed(1) + '" class="wc-eb wc-eb-' + z[2] + '"/>'; });
    var yt = window.WCChart ? window.WCChart.niceTicks(yMin, yMax, 6) : [yMin, 0, yMax];
    yt.forEach(function(v){ s += '<line x1="' + EG.l + '" y1="' + Y(v).toFixed(1) + '" x2="' + (EG.W - EG.r) + '" y2="' + Y(v).toFixed(1) + '" class="' + (v === 0 ? 'wc-ast-zero' : 'wc-ast-grid') + '"/><text x="' + (EG.l - 4) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end" class="wc-ast-tk">' + v + '\u00b0</text>'; });
    [S.CIVIL, S.NAUTICAL, S.ASTRONOMICAL].forEach(function(v){ if (v > yMin) s += '<line x1="' + EG.l + '" y1="' + Y(v).toFixed(1) + '" x2="' + (EG.W - EG.r) + '" y2="' + Y(v).toFixed(1) + '" class="wc-ast-thr"/><text x="' + (EG.W - EG.r - 2) + '" y="' + (Y(v) - 2).toFixed(1) + '" text-anchor="end" class="wc-ast-tk">' + v + '\u00b0</text>'; });
    s += '<text x="' + (EG.l + 3) + '" y="' + (Y(0) - 3).toFixed(1) + '" class="wc-ast-tk">' + L('hor') + '</text>';
    localHourTicks(c.zone, w.start, w.end).forEach(function(tk){ s += '<line x1="' + X(tk[0]).toFixed(1) + '" y1="' + EG.t + '" x2="' + X(tk[0]).toFixed(1) + '" y2="' + (EG.H - EG.b) + '" class="wc-ast-grid"/><text x="' + X(tk[0]).toFixed(1) + '" y="' + (EG.H - 14) + '" text-anchor="middle" class="wc-ast-tk">' + tk[1] + '</text>'; });
    var yb = Y(S.HORIZON), path = pts.map(function(p, j){ return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('');
    s += '<defs><clipPath id="wcAstDayClip"><rect x="' + EG.l + '" y="' + EG.t + '" width="' + pw + '" height="' + (yb - EG.t).toFixed(1) + '"/></clipPath></defs>';
    s += '<path d="' + path + 'L' + X(w.end).toFixed(1) + ' ' + yb.toFixed(1) + 'L' + X(w.start).toFixed(1) + ' ' + yb.toFixed(1) + 'Z" class="wc-ast-area" clip-path="url(#wcAstDayClip)"/>';
    s += '<path d="' + path + '" class="wc-ast-curve"/>';
    var nx = X(d.noon).toFixed(1), ny = Y(d.noonElev).toFixed(1);
    s += '<line x1="' + nx + '" y1="' + ny + '" x2="' + nx + '" y2="' + (EG.H - EG.b) + '" class="wc-ast-noonline"/><circle cx="' + nx + '" cy="' + ny + '" r="3.5" class="wc-ast-d-sun"/>';
    s += '<text x="' + EG.l + '" y="' + (EG.H - 2) + '" class="wc-ast-tk">' + (c.zone || '') + '</text>';
    s += '<line class="wc-ast-simline" x1="0" y1="' + EG.t + '" x2="0" y2="' + (EG.H - EG.b) + '" style="display:none"/><circle class="wc-ast-simdot" cx="0" cy="0" r="5" style="display:none"/><circle class="wc-ast-live-dot" cx="0" cy="0" r="4.5" style="display:none"/></svg>';
    refs.elev.innerHTML = s;
    refs.simLine = q(refs.elev, 'wc-ast-simline'); refs.simDot = q(refs.elev, 'wc-ast-simdot'); refs.liveDot = q(refs.elev, 'wc-ast-live-dot');
    if (refs.scrub) refs.scrub.max = String(Math.round(span / 60000));
  }
  function placeElevMarkers(ms, elev, liveMs, liveElev){
    var w = state.win, st = state.eg; if (!w || !st) return;
    var span = w.end - w.start, pw = EG.W - EG.l - EG.r, ph = EG.H - EG.t - EG.b;
    var X = function(t){ return EG.l + (t - w.start) / span * pw; }, Y = function(e){ return EG.t + (st.yMax - e) / (st.yMax - st.yMin) * ph; };
    var sim = state.simMs !== null;
    if (refs.simLine && refs.simLine.setAttribute){
      var x = X(ms).toFixed(1);
      refs.simLine.setAttribute('x1', x); refs.simLine.setAttribute('x2', x); refs.simLine.style.display = sim ? '' : 'none';
      refs.simDot.setAttribute('cx', x); refs.simDot.setAttribute('cy', Y(elev).toFixed(1)); refs.simDot.style.display = sim ? '' : 'none';
    }
    if (refs.liveDot && refs.liveDot.setAttribute){
      var inside = liveMs >= w.start && liveMs < w.end;
      refs.liveDot.setAttribute('cx', X(liveMs).toFixed(1)); refs.liveDot.setAttribute('cy', Y(liveElev).toFixed(1)); refs.liveDot.style.display = inside ? '' : 'none';
    }
  }

  function updateLive(tickMs){
    if (tickMs !== undefined) lastMs = tickMs;
    var ms = displayMs();
    var c = city(); if (!c || !refs.live) return;
    var v = liveValues(ms), R = refs.live;
    refs.civilT.textContent = v.civilH === null ? '\u2014' : hms(v.civilH);
    refs.offChip.textContent = v.off === null ? '' : core.fmtOffset(v.off);
    refs.liveTitle.textContent = state.simMs !== null ? L('sim_t') + (v.civilH === null ? '' : ' \u00b7 ' + hms(v.civilH).slice(0, 5)) : L('live_t');
    refs.liveTitle.className = 'wc-ast-h' + (state.simMs !== null ? ' is-sim' : '');
    R.utc.textContent = hms(v.utcH);
    R.jd.textContent = num(v.jd, 5); R.mjd.textContent = num(v.mjd, 5);
    R.gmst.textContent = hms(v.gmstH);
    var has = v.pos !== undefined;
    if (has){
      R.lmt.textContent = hms(v.lmtH); R.ast.textContent = hms(v.astH); R.eot.textContent = eotStr(v.eot) + ' mm:ss';
      R.lmst.textContent = hms(v.lmstH); R.last.textContent = hms(v.lastH);
      var p = v.pos;
      refs.sun.alt.textContent = (p.elev >= 0 ? '+' : '\u2212') + num(Math.abs(p.elev), 2) + '\u00b0';
      refs.sun.az.textContent = num(p.azim, 1) + '\u00b0 ' + compass(p.azim);
      refs.sun.decl.textContent = (p.decl >= 0 ? '+' : '\u2212') + num(Math.abs(p.decl), 3) + '\u00b0';
      var ratio = p.elev > 0.5 ? 1 / Math.tan(p.elev * Math.PI / 180) : null;
      refs.sun.shadow.textContent = ratio === null ? L('shadow_n') : L('shadow_x').replace('{r}', ratio > 99 ? '>99' : num(ratio, 2));
      updateDiagrams(ms, v);
      if (state.win){
        var pc = ((ms - state.win.start) / (state.win.end - state.win.start)) * 100;
        refs.nowMark.style.display = (pc >= 0 && pc <= 100) ? '' : 'none'; refs.nowMark.style.left = pc.toFixed(3) + '%';
        var lv = state.simMs !== null ? S.position(lastMs, c.lat, c.lon) : p;
        placeElevMarkers(ms, p.elev, lastMs, lv.elev);
        var ph = S.phase(ms, c.lat, c.lon), cls = ph.name === 'dawn' || ph.name === 'dusk' ? 'civil' : ph.name === 'day' ? 'day' : S.classOf(p.elev);
        var off = v.off || 0, hh = hms(v.civilH === null ? 0 : v.civilH).slice(0, 5);
        refs.elevRead.textContent = hh + ' \u00b7 ' + L('alt') + ' ' + (p.elev >= 0 ? '+' : '\u2212') + num(Math.abs(p.elev), 1) + '\u00b0 \u00b7 ' + L('az') + ' ' + num(p.azim, 0) + '\u00b0 ' + compass(p.azim) + ' \u00b7 ' + L('b_' + cls);
      }
    } else {
      ['lmt', 'ast', 'eot', 'lmst', 'last'].forEach(function(k){ R[k].textContent = '\u2014'; });
      ['alt', 'az', 'decl', 'shadow'].forEach(function(k){ refs.sun[k].textContent = '\u2014'; });
      if (refs.elevRead) refs.elevRead.textContent = '';
    }
  }

  function arcPath(a0, a1, r){
    var pt = function(a){ var t = a * Math.PI / 180; return [(120 + r * Math.sin(t)).toFixed(2), (120 - r * Math.cos(t)).toFixed(2)]; };
    var s = pt(a0), e = pt(a1);
    return 'M120 120 L' + s[0] + ' ' + s[1] + ' A' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + e[0] + ' ' + e[1] + ' Z';
  }
  function setAttr(e, k, v){ if (e && e.setAttribute) e.setAttribute(k, v); }

  function updateDiagrams(ms, v){
    var p = v.pos, mer = q(refs.dial.box, 'wc-ast-hand-mer'), sun = q(refs.dial.box, 'wc-ast-hand-sun');
    setAttr(mer, 'transform', 'rotate(' + (v.lmstH * 15).toFixed(3) + ' 120 120)');
    setAttr(sun, 'transform', 'rotate(' + p.ra.toFixed(3) + ' 120 120)');
    var ha = (((v.lastH * 15 - p.ra) % 360) + 540) % 360 - 180;
    var a0 = ha >= 0 ? p.ra : p.ra + ha, a1 = ha >= 0 ? p.ra + ha : p.ra;     // shaded sector = the Sun's hour angle
    setAttr(q(refs.dial.box, 'wc-ast-ha'), 'd', Math.abs(ha) < 0.05 ? '' : arcPath(a0, a1, 58));
    refs.dial.readout.textContent = L('dial_mer') + ' ' + hms(v.lmstH) + '  \u00b7  ' + L('dial_sun') + ' ' + hms(p.ra / 15) + '  \u00b7  ' + L('dial_ha') + ' ' + (ha >= 0 ? '+' : '\u2212') + num(Math.abs(ha), 2) + '\u00b0';

    setAttr(q(refs.tilt.box, 'wc-ast-tilt'), 'transform', 'rotate(' + (-p.decl).toFixed(3) + ' 140 100)'); // north pole leans toward the Sun (left) when δ > 0
    var tt = q(refs.tilt.box, 'wc-ast-tilt-t'); if (tt) tt.textContent = '';
    refs.tilt.readout.textContent = 'δ = ' + (p.decl >= 0 ? '+' : '\u2212') + num(Math.abs(p.decl), 2) + '\u00b0  \u00b7  ' + L('eps') + ' ' + num(p.eps, 2) + '\u00b0';

    var sh = q(refs.gn.box, 'wc-ast-shadow'), gs = q(refs.gn.box, 'wc-ast-gsun');
    ['n', 'e', 's', 'w'].forEach(function(k){ var t = q(refs.gn.box, 'wc-ast-c' + k); if (t) t.textContent = L(k); });
    var az = p.azim * Math.PI / 180;
    setAttr(gs, 'cx', (120 + 100 * Math.sin(az)).toFixed(2)); setAttr(gs, 'cy', (120 - 100 * Math.cos(az)).toFixed(2));
    gs && gs.setAttribute && gs.setAttribute('opacity', p.elev > 0 ? '1' : '0.25');
    if (p.elev > 0.5){
      var r = Math.min(92, 40 / Math.tan(p.elev * Math.PI / 180)), sa = az + Math.PI;
      setAttr(sh, 'x2', (120 + r * Math.sin(sa)).toFixed(2)); setAttr(sh, 'y2', (120 - r * Math.cos(sa)).toFixed(2));
    } else { setAttr(sh, 'x2', '120'); setAttr(sh, 'y2', '120'); }
    refs.gn.readout.textContent = L('alt') + ' ' + (p.elev >= 0 ? '+' : '\u2212') + num(Math.abs(p.elev), 1) + '\u00b0  \u00b7  ' + L('az') + ' ' + num(p.azim, 1) + '\u00b0 ' + compass(p.azim);
  }

  /* ---------- lifecycle ---------- */
  function refresh(recompute){
    if (recompute){ compute(); state.simMs = null; state.playing = false; syncSim(); }
    renderDay();
    renderEot();
    updateLive(lastMs);
  }

  function init(coreApi, panelEl){
    core = coreApi; panel = panelEl; S = window.WCSolar; Z = window.WCSidereal;
    catalog = core.catalog || window.WCCities.build(core); core.catalog = catalog;
    L = function(k){ var d = DICT[core.lang()] || DICT.en; return d[k] === undefined ? k : d[k]; };
    panel.className = (panel.className + ' wc-ast').trim();
    var start = (catalog.local && catalog.local.lat !== null) ? catalog.local : catalog.find('athens');
    state.cityId = start.id; lastMs = core.nowMs(); state.date = todayStr(lastMs);
    build(); refresh(true);
    core.onSecond(function(ms){
      lastMs = ms;
      if (!state.touched){ var t = todayStr(ms); if (t !== state.date){ state.date = t; dateIn.value = t; refresh(true); return; } }
      updateLive(ms);
    });
    core.onLang(function(){ build(); refresh(true); });
    panel.hidden = false;
  }

  window.WCAstro = { init: init, _state: state, _live: function(ms){ return liveValues(ms); }, _refresh: refresh };
})();
