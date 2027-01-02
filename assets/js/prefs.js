/* Our Atrocities: reader settings (language, text size, motion, contrast, globe quality).
   Loaded in <head> so the choices apply before the page draws.
   Settings are saved on this device (localStorage) until the reader presses Reset.
   Only the interface is translated: event and story text stays in English for now. */
(function () {
  'use strict';
  var KEY = 'oa-prefs';
  var DEFAULTS = { lang: 'en', text: 'normal', motion: 'auto', contrast: 'off', quality: 'auto' };
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { prefs = {}; }
  Object.keys(DEFAULTS).forEach(function (k) { if (prefs[k] == null) prefs[k] = DEFAULTS[k]; });
  // First visit with a Spanish browser and no saved choice: start in Spanish.
  try { if (!localStorage.getItem(KEY) && /^es\b/i.test(navigator.language || '')) prefs.lang = 'es'; } catch (e) {}

  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  function reducedMotion() { return prefs.motion === 'reduced' || (prefs.motion === 'auto' && mq('(prefers-reduced-motion: reduce)')); }
  function lite() {
    if (prefs.quality === 'lite') return true;
    if (prefs.quality === 'high') return false;
    var c = navigator.connection || {}, mem = navigator.deviceMemory;
    return !!c.saveData || /(^|-)2g$/.test(c.effectiveType || '') || (mem && mem <= 2) || (mq('(max-width: 700px)') && mem && mem <= 4);
  }
  function apply() {
    var h = document.documentElement;
    h.lang = prefs.lang;
    h.classList.toggle('oa-text-large', prefs.text === 'large');
    h.classList.toggle('oa-text-xl', prefs.text === 'xl');
    h.classList.toggle('oa-reduce-motion', reducedMotion());
    h.classList.toggle('oa-contrast', prefs.contrast === 'on');
    h.classList.toggle('oa-lite', lite());
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {} }
  apply();

  /* ---------- Spanish interface ---------- */
  var ES = {
    // The Control Center (scripts/build_control_center.py), so the Atlas opens in Spanish from the first picture.
    'Ask Theia, or name a page to open': 'Pregunta a Theia, o nombra una página', 'Belief & Power': 'Creencia y poder', 'Celestial Observatory': 'Observatorio celeste', 'Control Center': 'Centro de control', 'Eternal Flame': 'Llama eterna', 'Events by era': 'Hechos por época', 'Gaza timeline': 'Cronología de Gaza', 'Glossary': 'Glosario', 'Sanctuary': 'Santuario', 'Stolen Lives': 'Vidas robadas', 'Thematic collections': 'Colecciones temáticas', 'Virtual Museum': 'Museo Virtual',
    // Atlas frame (atlas.html).
    'History, documented through evidence.': 'Historia documentada mediante pruebas.', 'Evidence Vault': 'Bóveda de evidencias', 'Atlas of Humanity': 'Atlas de la Humanidad', 'Historical Web': 'Red histórica', 'Human Cost': 'El costo humano', 'More': 'Más', 'Power and Accountability': 'Poder y rendición de cuentas', 'Collections': 'Colecciones', 'Acts of Humanity · progress & repair': 'Actos de humanidad · progreso y reparación', 'Country histories': 'Historias por país', 'Transparency': 'Transparencia', 'Research sources': 'Fuentes', 'About our mission': 'Nuestra misión', 'Documented covert operations and cover-ups': 'Operaciones y encubrimientos documentados', 'History': 'Historia', 'Documented historical records': 'Registros históricos documentados', 'Acts of Humanity · progress, prevention and repair': 'Actos de humanidad · progreso, prevención y reparación', 'List': 'Lista', 'Preparing the atlas…': 'Preparando el atlas…', 'Coverage & verification': 'Cobertura y verificación', 'Loading the Atlas of Humanity': 'Cargando el Atlas de la Humanidad', 'Preparing the globe and its records.': 'Preparando el globo y sus registros.', 'Open the Evidence Vault instead': 'Abrir la Bóveda de evidencias',
    // Sentence-level evidence (assets/js/claim-evidence.js).
    'Sentence-level evidence': 'Pruebas frase por frase', 'Select a linked statement to read the passage in the source that supports it.': 'Selecciona una afirmación enlazada para leer el pasaje de la fuente que la respalda.',
    'statements linked to their sources': 'afirmaciones enlazadas a sus fuentes', 'partly supported': 'respaldada en parte', 'Evidence for this statement': 'Pruebas de esta afirmación',
    'Supported by the source': 'Respaldada por la fuente', 'Partly supported': 'Respaldada en parte', 'Not found in the source': 'No figura en la fuente',
    // Main claims with their own ratings (ratedHtml in assets/js/story.js).
    'The main claims, rated': 'Las afirmaciones principales, calificadas', 'Each main claim in this record has its own rating, with the passages it rests on. One claim can be weaker or stronger than the record as a whole.': 'Cada afirmación principal de este registro tiene su propia calificación, con los pasajes en que se apoya. Una afirmación puede ser más débil o más sólida que el registro en su conjunto.',
    'How claims are rated': 'Cómo se califican las afirmaciones', 'The main claims in this record have not been rated one by one yet. The rating at the top is for the record as a whole.': 'Las afirmaciones principales de este registro aún no se han calificado una por una. La calificación de arriba vale para el registro en su conjunto.',
    'main claims rated': 'afirmaciones principales calificadas', 'main claim rated': 'afirmación principal calificada', 'established': 'establecidas', 'well documented': 'bien documentadas', 'contested': 'disputadas', 'unproven': 'no probadas', 'disproven': 'refutadas',
    'Unproven': 'No probado', 'Disproven': 'Refutado', 'Why this rating': 'Por qué esta calificación', 'See the evidence': 'Ver las pruebas', 'passage': 'pasaje', 'passages': 'pasajes', 'What supports it': 'Lo que la respalda', 'What is offered for it': 'Lo que se ofrece a su favor', 'What goes against it': 'Lo que la contradice',
    'What it shows': 'Lo que muestra', 'Checked against the sources on': 'Cotejado con las fuentes el', 'Passages are copied word for word.': 'Los pasajes se copian palabra por palabra.', 'Link to this claim': 'Enlace a esta afirmación', 'Loading the ratings…': 'Cargando las calificaciones…', 'Open them on the record page': 'Ábrelas en la página del registro', 'The ratings could not be loaded here.': 'No se pudieron cargar aquí las calificaciones.',
    'What it shows': 'Qué muestra', 'Reliability': 'Fiabilidad', 'Read it in the source': 'Leerlo en la fuente', 'Archived copy': 'Copia archivada',
    'Copy link to this evidence': 'Copiar enlace a esta prueba', 'Link copied': 'Enlace copiado', 'How statements are checked': 'Cómo se comprueban las afirmaciones',
    'Close evidence': 'Cerrar pruebas', '(opens in a new tab)': '(se abre en una pestaña nueva)',
    'Shows the passage from the source that supports this statement.': 'Muestra el pasaje de la fuente que respalda esta afirmación.',
    // Record pages in the Evidence Vault (scripts/render_records.mjs, record.js).
    'Back to results': 'Volver a los resultados', 'Back to the Vault': 'Volver a la Bóveda', 'Back to the collection': 'Volver a la colección', 'Search the Evidence Vault…': 'Buscar en la Bóveda de evidencias…', 'Search the Evidence Vault': 'Buscar en la Bóveda de evidencias',
    'Verify this': 'Verificar esto', 'Verify this record': 'Verificar este registro', 'Each statement is shown with the source behind it, or a plain note where one is still missing. You don’t have to take our word for any of it.': 'Cada afirmación se muestra con su fuente, o con una nota clara donde todavía falta. No tiene que creer en nuestra palabra.',
    'This record is still under review. Treat it as a draft.': 'Este registro sigue en revisión. Trátelo como un borrador.', 'Source’s words shown': 'Se muestran las palabras de la fuente', 'Source read, no passage saved yet': 'Fuente leída, aún sin pasaje guardado', 'Source cited, not fully read yet': 'Fuente citada, aún no leída por completo', 'No source linked yet': 'Aún sin fuente vinculada', 'What these labels mean': 'Qué significan estas etiquetas', 'A direct quotation': 'Una cita directa',
    'No passage has been copied here yet. Open the source to compare it yourself.': 'Aún no se ha copiado ningún pasaje aquí. Abra la fuente para compararla.', 'No passage has been copied here yet, and this statement still needs checking.': 'Aún no se ha copiado ningún pasaje aquí, y esta afirmación todavía debe comprobarse.', 'No source is linked to this exact statement yet. The record’s source list may still cover it.': 'Aún no hay una fuente vinculada a esta afirmación. La lista de fuentes del registro puede cubrirla.', 'Open the source ↗': 'Abrir la fuente ↗', 'Archived copy ↗': 'Copia archivada ↗', 'How we check records': 'Cómo comprobamos los registros', 'We have not read this source yet.': 'Aún no hemos leído esta fuente.', 'We could not open this source ourselves, so we have not checked it.': 'No pudimos abrir esta fuente, así que no la hemos comprobado.',
    'See it on the Atlas': 'Verlo en el Atlas', 'See it on the Historical Web': 'Verlo en la Red histórica', 'Read the full record': 'Leer el registro completo', 'Full record page': 'Página completa del registro',
    'In this record': 'En este registro', 'Where to go next': 'Para seguir', 'Location': 'Ubicación', 'Legal record': 'Registro judicial', 'Source citations': 'Citas de fuentes', 'Primary records': 'Registros primarios', 'Archived links': 'Enlaces archivados',
    'Not separately classified': 'Sin clasificación aparte', 'See court record below': 'Ver los procesos judiciales más abajo', 'Key facts': 'Datos clave', 'Print': 'Imprimir', 'Skip to the record': 'Ir al registro', 'How this connects': 'Cómo se conecta',
    'Citation coverage in this record': 'Citas en este registro', 'Understand these classifications': 'Qué significan estas clasificaciones', 'What location precision means': 'Qué significa la precisión del lugar', 'Save to workspace': 'Guardar en mi espacio',
    'Our': 'Nuestras', 'Atrocities': 'Atrocidades',
    'Documented history, with the evidence attached.': 'Historia documentada, con las pruebas adjuntas.',
    'Ask Theia': 'Pregunta a Theia', 'sees the record': 've el registro',
    'Ask Theia about the documented record': 'Pregunta a Theia sobre el registro documentado',
    'Ask Theia, the search assistant': 'Pregunta a Theia, la asistente de búsqueda',
    'Ask Theia: massacres by the U.S. in the 1800s': 'Pregunta a Theia: masacres de EE. UU. en el siglo XIX',
    'Close Theia': 'Cerrar Theia',
    'Facts & Atrocities': 'Hechos y atrocidades', 'Secrets Exposed': 'Secretos revelados', 'Claims Observatory': 'Observatorio de afirmaciones', 'Acts of Humanity': 'Actos de humanidad', 'Now': 'Ahora',
    'Lessons': 'Lecciones', 'About': 'Acerca de', 'Filters': 'Filtros', 'Settings': 'Ajustes', 'View': 'Vista', 'Sections': 'Secciones',
    'Documented secret programs and cover-ups': 'Programas secretos y encubrimientos documentados',
    'Things the U.S. government did that helped people': 'Lo que el gobierno de EE. UU. hizo para ayudar a la gente',
    'Current events and cases in court': 'Actualidad y casos en los tribunales',
    'Close filters': 'Cerrar filtros', 'Search': 'Buscar', 'Name, place, unit…': 'Nombre, lugar, unidad…', 'Matching events': 'Eventos que coinciden',
    'Type of event': 'Tipo de evento', 'Years': 'Años', 'From': 'Desde', 'To': 'Hasta', 'Responsible party': 'Responsable', 'Done by': 'Hecho por',
    'Any': 'Cualquiera', 'Where it happened': 'Dónde ocurrió', 'Anywhere': 'Cualquier lugar', 'U.S. state': 'Estado de EE. UU.', 'U.S. relationship': 'Relación con EE. UU.', 'Perpetrated by the U.S.': 'Cometido por EE. UU.', 'U.S.-backed or complicit': 'Respaldado por EE. UU. o cómplice', 'U.S. witness, relief or response': 'EE. UU. testigo, ayuda o respuesta', 'Little or no U.S. role': 'Poco o ningún papel de EE. UU.', 'Related events': 'Eventos relacionados',
    'At least this many killed': 'Al menos esta cantidad de muertos', 'Color markers by': 'Colorear marcadores por',
    'Evidence strength': 'Solidez de las pruebas', 'Type': 'Tipo', 'Responsible party (color)': 'Responsable',
    'Reset': 'Restablecer', 'Copy link to this view': 'Copiar enlace a esta vista', 'Link copied': 'Enlace copiado',
    'Genocide': 'Genocidio', 'Massacre': 'Masacre', 'War crime': 'Crimen de guerra', 'Torture and detention abuse': 'Tortura y abuso en detención',
    // The five classification fields (assets/js/classification.js).
    'War or armed conflict': 'Guerra o conflicto armado', 'Military campaign or occupation': 'Campaña militar u ocupación', 'Attack or killing': 'Ataque o matanza', 'Campaign of mass violence': 'Campaña de violencia masiva',
    'Law, policy or system': 'Ley, política o sistema', 'Institution': 'Institución', 'Government program or operation': 'Programa u operación del gobierno', 'Disaster or famine': 'Desastre o hambruna',
    'Investigation or disclosure': 'Investigación o revelación', 'Protest or movement': 'Protesta o movimiento', 'Political event': 'Acontecimiento político', 'Company conduct': 'Conducta de una empresa',
    'Criminal case': 'Caso penal', 'Claim under examination': 'Afirmación en examen', 'Killing of civilians': 'Matanza de civiles', 'Killing or abuse of prisoners': 'Matanza o abuso de prisioneros',
    'Executions without fair trial': 'Ejecuciones sin juicio justo', 'Torture or abuse of detainees': 'Tortura o abuso de detenidos', 'Unjust detention': 'Detención injusta', 'Enforced disappearance': 'Desaparición forzada',
    'Hostage-taking': 'Toma de rehenes', 'Sexual violence': 'Violencia sexual', 'Forced removal': 'Expulsión forzada', 'Enslavement or forced labor': 'Esclavitud o trabajo forzado',
    'Starvation or denial of food and aid': 'Hambre o negación de alimentos y ayuda', 'Collective restriction of movement, goods or aid': 'Restricción colectiva de movimiento, bienes o ayuda', 'Experiments without consent': 'Experimentos sin consentimiento', 'Forced medical treatment': 'Tratamiento médico forzado',
    'Toxic or radioactive exposure': 'Exposición tóxica o radiactiva', 'Chemical or biological weapons': 'Armas químicas o biológicas', 'Persecution of a group': 'Persecución de un grupo', 'Suppression of protest, speech or press': 'Represión de la protesta, la expresión o la prensa',
    'Unlawful spying': 'Espionaje ilegal', 'Concealment or deception': 'Ocultamiento o engaño', 'Fraud, bribery, theft or obstruction': 'Fraude, soborno, robo u obstrucción', 'Dangerous neglect': 'Negligencia peligrosa',
    'Failure to protect or prevent': 'No proteger o no prevenir', 'Destruction or looting': 'Destrucción o saqueo', 'Taking of land or sovereignty': 'Apropiación de tierras o soberanía', 'Overthrow or undermining of a government': 'Derrocamiento o desestabilización de un gobierno',
    'Use of power beyond the law': 'Uso del poder más allá de la ley', 'Court conviction': 'Condena judicial', 'Court ruling': 'Fallo judicial', 'Official inquiry finding': 'Conclusión de una investigación oficial',
    'Charges or warrants, no verdict': 'Cargos u órdenes de arresto, sin veredicto', 'Case pending, no ruling': 'Caso pendiente, sin fallo', 'Conviction overturned': 'Condena anulada', 'Pardoned or amnestied': 'Indultado o amnistiado',
    'Case dismissed': 'Caso desestimado', 'No conviction or charges': 'Sin condena ni cargos', 'Settled': 'Acuerdo extrajudicial', 'Court made no finding': 'El tribunal no llegó a una conclusión',
    'War or military campaign': 'Guerra o campaña militar', 'Cover-up or deception': 'Encubrimiento o engaño', 'Industrial or health disaster': 'Desastre industrial o sanitario', 'Claim or allegation under examination': 'Afirmación o acusación en examen',
    'Subject type': 'Tipo de tema', 'Documented misconduct': 'Conducta indebida documentada', 'Alleged, not established': 'Alegado, no establecido', 'Historical interpretation': 'Interpretación histórica',
    'Legal status': 'Situación jurídica', 'Editorial status': 'Estado editorial', 'How this record is classified': 'Cómo se clasifica este registro', 'Five separate questions. An answer to one is never an answer to another. Words in quotation marks come from this record.': 'Cinco preguntas distintas. La respuesta a una nunca responde a otra. Las palabras entre comillas vienen de este registro.',
    'None listed for this subject.': 'No se indica ninguna para este tema.', 'None listed': 'Ninguna indicada', 'None established': 'Ninguna establecida', 'No historian’s characterization is listed here yet.': 'Aún no se indica aquí la caracterización de ningún historiador.',
    'No court finding recorded here': 'No consta aquí ningún fallo judicial', 'This does not mean that nobody was responsible.': 'Esto no significa que nadie fuera responsable.', 'See the words behind each label': 'Ver las palabras detrás de cada etiqueta',
    'Forced removal and internment': 'Desplazamiento forzado e internamiento', 'Enslavement and forced labor': 'Esclavitud y trabajo forzado',
    'Repression': 'Represión', 'Covert intervention': 'Intervención encubierta', 'Protest and resistance': 'Protesta y resistencia',
    'Covert program': 'Programa encubierto', 'Human experimentation': 'Experimentación con humanos', 'Conquest and occupation': 'Conquista y ocupación',
    'Justice and accountability': 'Justicia y rendición de cuentas', 'Science and security': 'Ciencia y seguridad', 'Rights and laws': 'Derechos y leyes', 'Welfare and opportunity': 'Bienestar y oportunidades',
    'Humanitarian aid': 'Ayuda humanitaria', 'Environment and health': 'Medio ambiente y salud', 'Redress and apology': 'Reparación y disculpa',
    'Established': 'Establecido', 'Well documented': 'Bien documentado', 'Contested': 'Disputado',
    'Unproven theory': 'Teoría no probada', 'Disproven theory': 'Teoría refutada', 'Confirmed': 'Confirmado', 'Unresolved': 'Sin resolver',
    'Partly true': 'Parcialmente cierto', 'False': 'Falso', 'Explained': 'Explicado', 'Misquoted': 'Cita falseada',
    'Timeline': 'Línea de tiempo', 'Earliest year': 'Año inicial', 'Latest year': 'Año final',
    // The Atlas: borders by year and kinds of place
    // Historical Reconstruction
    'Historical Reconstruction': 'Reconstrucción histórica',
    'How borders, empires and governments changed.': 'Cómo cambiaron las fronteras, los imperios y los gobiernos.',
    'Historical Reconstruction could not be loaded. Check your connection and try again.': 'No se pudo cargar la reconstrucción histórica. Comprueba tu conexión e inténtalo de nuevo.',
    'Color the map by': 'Colorear el mapa según',
    'Who ruled': 'Quién gobernaba',
    'How it was held': 'Cómo se controlaba',
    'Political system': 'Sistema político',
    'Play through time': 'Recorrer el tiempo',
    'Loading…': 'Cargando…',
    'today': 'hoy',
    'million': 'millones',
    'about': 'unos',
    'square miles': 'millas cuadradas',
    'and': 'y',
    'Closed autocracy': 'Autocracia cerrada',
    'No multiparty elections for the head of government or the parliament.': 'Sin elecciones multipartidistas para la jefatura del gobierno o el parlamento.',
    'Electoral autocracy': 'Autocracia electoral',
    'Elections were held, but they were not free and fair.': 'Hubo elecciones, pero no fueron libres ni justas.',
    'Electoral democracy': 'Democracia electoral',
    'Free and fair multiparty elections.': 'Elecciones multipartidistas libres y justas.',
    'Liberal democracy': 'Democracia liberal',
    'Free and fair elections, with courts, rights and a parliament that limit the government.': 'Elecciones libres y justas, con tribunales, derechos y un parlamento que limitan al gobierno.',
    'Ruled itself': 'Se gobernaba a sí mismo',
    'The source lists it as a state of its own.': 'La fuente lo registra como un Estado propio.',
    'Part of a larger power': 'Parte de una potencia mayor',
    'A colony, a territory, a mandate or a member of an empire.': 'Una colonia, un territorio, un mandato o un miembro de un imperio.',
    'Military occupation': 'Ocupación militar',
    'Held by military occupation, or annexed without general recognition.': 'Bajo ocupación militar, o anexionado sin reconocimiento general.',
    'In dispute': 'En disputa',
    'Control or status in dispute.': 'Control o estatus en disputa.',
    'Held by another power': 'En manos de otra potencia',
    'Part of an empire, or governed from outside. The ruling state’s own rating does not describe life here.': 'Parte de un imperio, o gobernado desde fuera. La calificación del Estado que gobernaba no describe la vida aquí.',
    'Not rated': 'Sin calificar',
    'The source gives no rating.': 'La fuente no da una calificación.',
    'Each ruling power has one color, so an empire and its colonies read as one. Striped land was occupied or in dispute.': 'Cada potencia tiene un color, así que un imperio y sus colonias se leen como uno. Las tierras rayadas estaban ocupadas o en disputa.',
    'The source does not mark occupied or disputed land before 1946. We mark only the cases we could check, so many are missing.': 'La fuente no señala tierras ocupadas o en disputa antes de 1946. Solo señalamos los casos que pudimos comprobar, así que faltan muchos.',
    'The ratings start in 1900.': 'Las calificaciones empiezan en 1900.',
    'Go to 1900': 'Ir a 1900',
    'The ratings could not be loaded. Check your connection and try again.': 'No se pudieron cargar las calificaciones. Comprueba tu conexión e inténtalo de nuevo.',
    'These are judgments by country experts, not facts on the ground. A democracy at home could rule colonies by force.': 'Son juicios de expertos en cada país, no hechos comprobados sobre el terreno. Una democracia en casa podía gobernar colonias por la fuerza.',
    'The last rated year is': 'El último año calificado es',
    'Matched to the names on these maps.': 'Relacionado con los nombres de estos mapas.',
    'Follow an empire or state': 'Seguir un imperio o Estado',
    'Everyone': 'Todos',
    'Well-known empires and states': 'Imperios y Estados conocidos',
    'Every name in the source': 'Todos los nombres de la fuente',
    'This list could not be loaded.': 'No se pudo cargar esta lista.',
    'Choose one to light up its land and see how it grew and shrank.': 'Elige uno para iluminar sus tierras y ver cómo crecieron y se redujeron.',
    'Land held over time': 'Tierras controladas a lo largo del tiempo',
    'Largest in': 'Máximo en',
    'no land recorded': 'sin tierras registradas',
    'First': 'Primero',
    'Largest': 'Máximo',
    'Last': 'Último',
    'Measured on these simplified maps, so the figures are approximate.': 'Medido en estos mapas simplificados, así que las cifras son aproximadas.',
    'Names counted here:': 'Nombres incluidos aquí:',
    'The history of one place': 'La historia de un lugar',
    'Choose any spot on the map to see every state recorded there since 500 BCE.': 'Elige cualquier punto del mapa para ver todos los Estados registrados allí desde el año 500 a. C.',
    'Reading older maps…': 'Leyendo mapas más antiguos…',
    'Some years could not be loaded.': 'No se pudieron cargar algunos años.',
    'entry in the source': 'entrada en la fuente',
    'entries in the source': 'entradas en la fuente',
    'Years are those of the source’s maps. A change may have come some years earlier or later.': 'Los años son los de los mapas de la fuente. Un cambio pudo ocurrir algunos años antes o después.',
    'Before 1946 the source does not say which land was held by military occupation.': 'Antes de 1946 la fuente no dice qué tierras estaban bajo ocupación militar.',
    'Records and sources here': 'Registros y fuentes de aquí',
    'How sure is this map?': '¿Qué certeza tiene este mapa?',
    'Compare with another year': 'Comparar con otro año',
    'Draw its borders on top, in blue': 'Dibujar encima sus fronteras, en azul',
    'Year': 'Año',
    'Also in the Atlas for this year': 'También en el Atlas para este año',
    'Only on the map of': 'Solo en el mapa de',
    'more': 'más',
    'none': 'ninguno',
    'Both maps show the same year.': 'Ambos mapas muestran el mismo año.',
    'These are the names of the ruling powers. A new name is not always a new state.': 'Son los nombres de las potencias gobernantes. Un nombre nuevo no siempre es un Estado nuevo.',
    'Lines that differ a little may only come from different maps.': 'Las líneas que difieren un poco pueden deberse solo a mapas distintos.',
    'Movements of people': 'Movimientos de población',
    'Archaeological sites': 'Yacimientos arqueológicos',
    'Museums and memorials': 'Museos y memoriales',
    'Show them on the map, year by year': 'Mostrarlos en el mapa, año por año',
    'Nothing in the layers falls in this year. That says how much we have added, not what happened.': 'Nada de las capas corresponde a este año. Eso indica cuánto hemos añadido, no lo que ocurrió.',
    'Show this site’s records from the year on the map': 'Mostrar los registros de este sitio del año del mapa',
    'Today’s outlines': 'Contornos actuales',
    'From 1946 the shapes are present-day outlines, grouped by who governed them on each date. Occupied and disputed land is striped, and its note names the sources.': 'Desde 1946 las formas son contornos actuales, agrupados según quién los gobernaba en cada fecha. Las tierras ocupadas y en disputa van rayadas, y su nota cita las fuentes.',
    'Rough': 'Aproximación burda',
    'The lines follow the source’s own maps of 1800 to 1945. Many were agreed by treaty, but the source gives no margin of error.': 'Las líneas siguen los mapas de la fuente de 1800 a 1945. Muchas se acordaron por tratado, pero la fuente no da un margen de error.',
    'Before 1800 most borders were zones, not lines. The lines are drawn soft because no one can say exactly where they ran.': 'Antes de 1800 la mayoría de las fronteras eran zonas, no líneas. Las líneas se dibujan difusas porque nadie puede decir exactamente por dónde pasaban.',
    'A sketch': 'Un esbozo',
    'Before 1500 the source draws a new map only every few decades. Read these shapes as areas of influence, not borders.': 'Antes de 1500 la fuente solo dibuja un mapa nuevo cada pocas décadas. Lee estas formas como zonas de influencia, no como fronteras.',
    'Its authors write that it “does not currently encode possible border uncertainty and territorial disputes”. It shows one version of the past.': 'Sus autores escriben que «actualmente no codifica la posible incertidumbre de las fronteras ni las disputas territoriales». Muestra una versión del pasado.',
    'The nearest maps in the source are': 'Los mapas más cercanos de la fuente son',
    'Everything on this map, as a list': 'Todo lo que hay en este mapa, en una lista',
    'Also held:': 'También controlaba:',
    'Reconstruction': 'Reconstrucción',
    'Borders by year': 'Fronteras por año',
    'Borders in': 'Fronteras en',
    'Show today’s': 'Mostrar las actuales',
    'Only records from this year': 'Solo registros de este año',
    'Year of the borders': 'Año de las fronteras',
    'Go back to the previous border change': 'Ir al cambio de fronteras anterior',
    'Previous border change': 'Cambio de fronteras anterior',
    'Go to the next border change': 'Ir al siguiente cambio de fronteras',
    'Next border change': 'Siguiente cambio de fronteras',
    'Type a year, such as 1914 or 200 BCE': 'Escribe un año, como 1914 o 200 a. C.',
    'This map shows who controlled the land, not who had a right to it.': 'Este mapa muestra quién controlaba la tierra, no quién tenía derecho a ella.',
    'It shows 1 January of the year you choose. Striped land was under military occupation or in dispute. Borders were often vague, and no map settles a dispute.': 'Muestra el 1 de enero del año que elijas. La tierra rayada estaba bajo ocupación militar o en disputa. Las fronteras solían ser imprecisas, y ningún mapa resuelve una disputa.',
    'Loading borders…': 'Cargando fronteras…',
    'Ruled or held by': 'Gobernado o controlado por',
    'Source': 'Fuente',
    'These borders could not be loaded. Check your connection and try again.': 'No se pudieron cargar estas fronteras. Comprueba tu conexión e inténtalo de nuevo.',
    'Held by military occupation, or annexed without general recognition': 'Bajo ocupación militar, o anexado sin reconocimiento general',
    'Control or status in dispute': 'Control o estatus en disputa',
    'No state is recorded here': 'Aquí no consta ningún Estado',
    'None yet.': 'Ninguno todavía.',
    'Today': 'Hoy',
    'The spot you chose is in': 'El punto que elegiste está en',
    'Records mapped inside these borders for': 'Registros situados dentro de estas fronteras en',
    'That does not mean nobody lived here. The border data records states, so many nations and peoples are missing from it.': 'Eso no significa que nadie viviera aquí. Los datos de fronteras registran Estados, así que faltan muchas naciones y pueblos.',
    'See the borders of': 'Ver las fronteras de',
    'Shape: what kind of place': 'Forma: qué tipo de lugar',
    'Color and symbol: what happened': 'Color y símbolo: qué ocurrió',
    'Line: how sure the spot is': 'Línea: qué tan seguro es el punto',
    'Fewer': 'Menos', 'Balanced': 'Equilibrado',
    'Exact spot': 'Punto exacto', 'Town or region': 'Localidad o región', 'Stands for a wider place': 'Representa un lugar más amplio', 'Approximate': 'Aproximado',
    // The Atlas: its ways in and the research panel
    'How to read the markers': 'Cómo leer los marcadores', 'Add a map layer of your own': 'Añade una capa propia al mapa', 'Loading the journeys…': 'Cargando los recorridos…',
    'North America': 'América del Norte', 'See all': 'Ver todo', 'Subject': 'Tema', 'Place': 'Lugar', 'Period': 'Período', 'Journeys': 'Recorridos', 'Research': 'Investigar', 'Explore the Atlas': 'Explorar el Atlas', 'Ways into the Atlas': 'Entradas al Atlas', 'More: share this view, about the Atlas': 'Más: compartir esta vista, acerca del Atlas', 'Choose a subject': 'Elige un tema', 'Atrocities, wars and repression in the documented record': 'Atrocidades, guerras y represión en los registros documentados', 'Covert operations and cover-ups': 'Operaciones encubiertas y ocultamientos', 'Claims checked against the evidence': 'Afirmaciones contrastadas con las pruebas', 'Justice, reform, rescue and repair': 'Justicia, reformas, rescate y reparación', 'Choose a place': 'Elige un lugar', 'You can also turn the Earth and choose a country on it.': 'También puedes girar la Tierra y elegir un país en ella.', 'Follow a guided journey': 'Sigue un recorrido guiado', 'Guided collections with questions, stop by stop': 'Colecciones guiadas con preguntas, parada a parada', 'One subject followed across the globe': 'Un tema seguido por todo el globo', 'Research the archive': 'Investigar el archivo', 'Research filters and records': 'Filtros de investigación y registros', 'Close research': 'Cerrar la investigación', 'Loading the filters…': 'Cargando los filtros…', 'Close the timeline': 'Cerrar la línea de tiempo', 'Skip to the list of records': 'Ir a la lista de registros', 'Present-day borders': 'Fronteras actuales', '3D marker icons': 'Iconos 3D', 'Slow rotation': 'Rotación lenta', 'Browse the records': 'Ver los registros',
    'Expeditions': 'Expediciones', 'Follow one subject across the globe, stop by stop': 'Seguir un tema por el globo, parada a parada', 'Share view': 'Compartir vista', 'Copy a link to this place, date range, record and map settings': 'Copiar un enlace a este lugar, intervalo de fechas, registro y ajustes del mapa',
    'Copy this link': 'Copia este enlace', 'Place names': 'Nombres de lugares',
    'One place': 'Un lugar',
    'A city, region or country': 'Una ciudad, región o país',
    'A law, policy or system': 'Una ley, política o sistema',
    'Several places or countries': 'Varios lugares o países',
    'Approximate or uncertain': 'Aproximado o incierto',
    'No single place': 'Sin un lugar único',
    'It happened at a place the sources name.': 'Ocurrió en un lugar que las fuentes nombran.',
    'It happened across an area. The marker is one point inside it.': 'Ocurrió en toda una zona. El marcador es un punto dentro de ella.',
    'It applied across a wide area. The marker stands for all of it, not for one spot.': 'Se aplicó en una zona amplia. El marcador la representa entera, no un solo punto.',
    'It happened in more than one place or country. The marker shows one of them.': 'Ocurrió en más de un lugar o país. El marcador muestra uno de ellos.',
    'The sources do not fix the exact spot. The marker is near it, and we do not say how near.': 'Las fuentes no fijan el punto exacto. El marcador está cerca, y no decimos cuánto.',
    'The subject has no place of its own. The marker stands at a place linked to it.': 'El tema no tiene un lugar propio. El marcador está en un lugar relacionado.',
    'The outline shows land held at the time.': 'El contorno muestra la tierra controlada en esa época.',
    'The outline uses present-day borders.': 'El contorno usa las fronteras actuales.',
    'From far away a group holds up to 10 records from one country. Closer in, it holds records from one state or area. Laws, worldwide events and subjects with no place of their own get one marker for each country.': 'Desde lejos, un grupo reúne hasta 10 registros de un país. Más de cerca, reúne los de un estado o zona. Las leyes, los sucesos mundiales y los temas sin lugar propio tienen un marcador por país.',
    'A solid line is an exact spot. A dashed line is a town or region, a dotted line stands for a wider place, and a dashed line with a halo is approximate. The map does not claim how close a marker is.': 'Una línea continua es un punto exacto. Una línea de rayas es una localidad o región, una de puntos representa un lugar más amplio y una de rayas con halo es aproximada. El mapa no afirma lo cerca que está un marcador.',
    'Laws, policies and systems. Each applied across a wide area, so the marker stands for all of it, not for one spot.': 'Leyes, políticas y sistemas. Cada uno se aplicó en una zona amplia, así que el marcador la representa entera, no un solo punto.',
    'Events in several places or countries. The marker shows one of them.': 'Sucesos en varios lugares o países. El marcador muestra uno de ellos.',
    'Subjects with no place of their own. The marker stands at a place linked to them.': 'Temas sin lugar propio. El marcador está en un lugar relacionado con ellos.',
    'Atlas layers': 'Capas del atlas',
    'Layers': 'Capas',
    'Map appearance': 'Aspecto del mapa',
    'Marker density': 'Densidad de marcadores',
    'Earth surface': 'Superficie de la Tierra',
    'Indicate geographic uncertainty': 'Indicar la incertidumbre geográfica',
    'Detailed': 'Detallada',
    'Grouped': 'Agrupada',
    'Photographic': 'Fotográfica',
    'Terrain': 'Relieve',
    'Close atlas layers': 'Cerrar las capas del atlas',
    'Your own boundary layer': 'Tu propia capa de fronteras',
    'Toggle present-day borders': 'Mostrar u ocultar las fronteras actuales',
    'Land left without a color was not empty. The source records states, so most Native nations and many other peoples are missing from it.': 'La tierra sin color no estaba vacía. La fuente registra Estados, así que faltan la mayoría de las naciones nativas y muchos otros pueblos.',
    'Across the Americas, Africa and Australia, land shown under an empire or a new state was often still lived on and governed by the peoples it was taken from.': 'En las Américas, África y Australia, la tierra que aparece bajo un imperio o un Estado nuevo a menudo seguía habitada y gobernada por los pueblos a los que se les quitó.',
    'Rival governments divided China in these years, and parts of it are left blank.': 'Gobiernos rivales dividían China en estos años, y partes de ella quedan en blanco.',
    'Land taken in the Second World War is drawn under the power that held it, not the country it belonged to.': 'La tierra tomada en la Segunda Guerra Mundial aparece bajo la potencia que la controlaba, no bajo el país al que pertenecía.',
    'Topics': 'Temas', 'Hide topics': 'Ocultar temas', 'Browse topics': 'Ver temas', 'Other': 'Otros',
    'Documented Atrocities': 'Atrocidades documentadas', 'Covert Programs & Theories': 'Programas encubiertos y teorías',
    'Choose a Topic to Dive Into': 'Elige un tema para profundizar',
    'Documented secret programs, and popular theories checked against the record.': 'Programas secretos documentados y teorías populares contrastadas con el registro.',
    'Featured Files': 'Archivos destacados', 'Documented Secret Programs': 'Programas secretos documentados', 'Human Experimentation': 'Experimentación con humanos',
    'Covert Interventions Abroad': 'Intervenciones encubiertas en el extranjero', 'Other Documented Cases': 'Otros casos documentados',
    'Unproven Theories': 'Teorías no probadas', 'Disproven Theories': 'Teorías refutadas',
    'What the Government Got Right': 'Lo que el gobierno hizo bien', 'Laws, aid and redress that helped people, with their limits shown too.': 'Leyes, ayuda y reparaciones que ayudaron a la gente, también con sus límites.',
    'Current Events and Cases in Court': 'Actualidad y casos en los tribunales', 'Ongoing events, with dated updates and where the courts stand.': 'Hechos en curso, con actualizaciones fechadas y el estado de los casos judiciales.',
    'Before the Courts': 'Ante los tribunales', 'Ongoing': 'En curso', 'Recent': 'Reciente', 'In court': 'En los tribunales',
    'Pick a Collection to Learn': 'Elige una colección para aprender',
    'Each collection is a guided path across the globe. Your progress stays on this device.': 'Cada colección es un recorrido guiado por el globo. Tu progreso se guarda en este dispositivo.',
    'Close lessons': 'Cerrar lecciones', 'Start': 'Empezar', 'Continue': 'Continuar', 'Restart': 'Reiniciar', 'Printable worksheet': 'Hoja de trabajo imprimible',
    'Interactive': 'Interactivo',
    'Read only': 'Solo lectura',
    'Find places on the globe, make first guesses and check what you remember.': 'Busca lugares en el globo, haz una primera suposición y comprueba lo que recuerdas.',
    'Move from stop to stop without questions.': 'Avanza de parada en parada sin preguntas.',
    'How do you want to go through it?': '¿Cómo quieres recorrerla?',
    'Begin →': 'Empezar →',
    'Find it on the globe': 'Búscalo en el globo',
    'Where did this happen? Turn the globe, then click or tap to drop a pin.': '¿Dónde ocurrió? Gira el globo y haz clic o toca para poner una marca.',
    'Show me where': 'Muéstrame dónde',
    'Your pin': 'Tu marca',
    'Here is where it happened': 'Aquí es donde ocurrió',
    'Read what happened →': 'Leer qué pasó →',
    'First guess': 'Primera suposición',
    'Skip the guess': 'Saltar la pregunta',
    'Before you read, take a guess. It is fine to be wrong.': 'Antes de leer, intenta adivinar. No pasa nada si fallas.',
    'Checkpoint': 'Repaso',
    'Checkpoint →': 'Repaso →',
    'Put them in order': 'Ponlos en orden',
    'Which began first? Drag the rows, or use the arrows. Earliest goes on top.': '¿Cuál empezó primero? Arrastra las filas o usa las flechas. El más antiguo va arriba.',
    'Check the order': 'Comprobar el orden',
    'Show the order': 'Mostrar el orden',
    'Who said it?': '¿Quién lo dijo?',
    'These words are in the record. Whose are they?': 'Estas palabras están en el registro. ¿De quién son?',
    'Check the record': 'Consulta el registro',
    'You want to see the evidence for yourself. Which of these is a primary record?': 'Quieres ver las pruebas por ti mismo. ¿Cuál de estos es un registro primario?',
    'In their own words': 'En sus propias palabras',
    'Looking back': 'Mirando atrás',
    'Lesson complete': 'Lección terminada',
    'See my results →': 'Ver mis resultados →',
    'Copy my results': 'Copiar mis resultados',
    'Back to lessons': 'Volver a las lecciones',
    'Copy link to this lesson': 'Copiar enlace a esta lección',
    'The map shows only this lesson.': 'El mapa muestra solo esta lección.',
    'The map shows your usual events as well.': 'El mapa muestra también tus eventos habituales.',
    'Show other events': 'Mostrar otros eventos',
    'Show only this lesson': 'Mostrar solo esta lección',
    'Guided tour': 'Recorrido guiado', 'Tour stops': 'Paradas del recorrido', '← Back': '← Atrás', 'Next →': 'Siguiente →', 'Finish': 'Terminar',
    'Read the full story': 'Leer la historia completa', 'Exit lesson': 'Salir de la lección', 'Close': 'Cerrar',
    'A map of what the records show': 'Un mapa de lo que muestran los registros',
    'Each marker is a documented atrocity, war crime, act of repression, or protest. Open one to read what happened, who was affected, what the records show, what those responsible said, and what is still disputed.':
      'Cada marcador es una atrocidad, crimen de guerra, acto de represión o protesta documentado. Abre uno para leer qué pasó, a quién afectó, qué muestran los registros, qué dijeron los responsables y qué sigue en disputa.',
    'Every claim links to its source. Primary records such as court files, government archives and official inquiries come first. Wikipedia is never cited.':
      'Cada afirmación enlaza a su fuente. Primero van los registros primarios, como expedientes judiciales, archivos gubernamentales e investigaciones oficiales. Nunca se cita Wikipedia.',
    'This is a pre-release. Every event is still being checked, and you can report errors from any event.':
      'Esta es una versión preliminar. Todos los eventos se siguen revisando y puedes informar de errores desde cualquier evento.',
    'Browse the lessons': 'Ver las lecciones', 'Explore on my own': 'Explorar por mi cuenta', 'Read the evidence standard': 'Leer el criterio de pruebas', 'Our mission': 'Nuestra misión', 'Support the research': 'Apoyar la investigación', 'Donate': 'Donar', 'Our mission is to make the documented record of what people have done to one another easy to find and impossible to quietly forget, and to honor those who exposed it.': 'Nuestra misión es que el registro documentado de lo que las personas se han hecho unas a otras sea fácil de encontrar e imposible de olvidar en silencio, y honrar a quienes lo sacaron a la luz.',
    'Methodology': 'Metodología', 'Teach This History': 'Enseñar esta historia', 'Research workspace': 'Espacio de investigación', 'About Our Mission': 'Nuestra misión', 'Main pages': 'Páginas principales', 'Menu': 'Menú', 'Our methodology': 'Nuestra metodología', 'Read our methodology': 'Leer nuestra metodología', 'Report a mistake': 'Informar de un error', 'Corrections': 'Correcciones', 'Suggest an event': 'Sugerir un evento', 'Share today\'s story': 'Compartir la historia de hoy', 'Story of the day': 'Historia del día',
    'Pre-release: entries marked draft are still being checked against their sources.': 'Versión preliminar: las entradas marcadas como borrador aún se están verificando con sus fuentes.',
    'This week in history': 'Esta semana en la historia', 'On this day': 'Tal día como hoy',
    'This account describes killing and abuse in factual detail.': 'Este relato describe asesinatos y abusos con detalle factual.',
    'This story describes violence and loss.': 'Esta historia describe violencia y pérdida.', 'Continue reading': 'Seguir leyendo',
    'Draft under review. Facts and quotes are still being checked against the sources below.': 'Borrador en revisión. Los hechos y las citas se siguen comprobando con las fuentes de abajo.',
    'What happened': 'Qué pasó', 'Who was affected': 'A quién afectó', 'Who benefited': 'Quién se benefició', 'What the records show': 'Qué muestran los registros',
    'What those responsible said': 'Qué dijeron los responsables', 'What officials said': 'Qué dijeron las autoridades', 'What is disputed': 'Qué está en disputa',
    'Limits and debates': 'Límites y debates', 'The claim': 'La afirmación', 'What the record supports': 'Lo que el registro respalda',
    'What the record does not support': 'Lo que el registro no respalda', 'Claim by claim': 'Afirmación por afirmación', 'What believers say': 'Lo que dicen quienes lo creen',
    'What the evidence shows': 'Lo que muestran las pruebas', 'How it came to light': 'Cómo salió a la luz', 'Key dates': 'Fechas clave',
    'Questions to consider': 'Preguntas para reflexionar', 'Personal stories': 'Historias personales', 'Read their story →': 'Leer su historia →',
    'Learn more': 'Saber más', 'Check your understanding': 'Comprueba lo que has entendido', 'Think about it': 'Piénsalo', 'Your thoughts': 'Tus ideas',
    'Write a sentence or two. Your notes stay on this device.': 'Escribe una o dos frases. Tus notas se guardan en este dispositivo.',
    'Check for yourself': 'Compruébalo tú mismo', 'Primary record': 'Registro primario', 'Investigation or scholarship': 'Investigación o estudio académico',
    'Journalism': 'Periodismo', 'Text-only page': 'Página solo texto', '▶ Play': '▶ Reproducir', '❚❚ Pause': '❚❚ Pausa', 'Before 1500': 'Antes de 1500', '2000–now': '2000–hoy', 'Step back in time': 'Retroceder en el tiempo', 'Step forward in time': 'Avanzar en el tiempo', 'Move through time': 'Recorrer el tiempo', 'Jump to an era': 'Ir a una época', 'View on the globe': 'Ver en el globo', 'Play': 'Reproducir', 'Pause': 'Pausa', 'All': 'Todo', '← Earlier': '← Anterior', 'Later →': 'Posterior →',
    'Share link': 'Compartir enlace', 'Search the globe…': 'Buscar en el globo…', 'Search the globe with Theia': 'Buscar en el globo con Theia', 'Clear': 'Borrar', 'Nothing on the globe': 'Nada en el globo', 'Clear the search from the globe': 'Borrar la búsqueda del globo', 'Change this search': 'Cambiar esta búsqueda',
    'Shape': 'Formato', 'Picture': 'Imagen', 'Photo': 'Foto', 'Globe': 'Globo', 'Link post': 'Enlace', 'Feed post': 'Publicación', 'Story': 'Historia', 'Copy image': 'Copiar imagen', 'Copy caption': 'Copiar texto', 'Copied': 'Copiado', 'Post the link to': 'Publicar el enlace en', 'Share card': 'Compartir tarjeta', 'Share this story': 'Compartir esta historia', 'Download image': 'Descargar imagen',
    'Copy link': 'Copiar enlace', 'Share': 'Compartir', 'Part of': 'Parte de', 'Go deeper': 'Profundizar', 'How they are remembered': 'Cómo se les recuerda',
    'Afterward': 'Después', 'More stories': 'Más historias', 'Sources': 'Fuentes', 'What this answered': 'A qué respondió esto',
    'Warning signs ignored': 'Señales de alerta ignoradas', 'What came of it': 'Qué pasó con la advertencia', 'How the system failed': 'Cómo falló el sistema',
    'How the world failed to stop it': 'Cómo el mundo no logró detenerlo', 'How it was carried out': 'Cómo se llevó a cabo', 'What they had': 'Qué tenían', 'What they did': 'Qué hicieron',
    'What they said, and what the records show': 'Qué dijeron y qué muestran los registros', 'They said': 'Dijeron', 'The records show': 'Los registros muestran',
    'What happened to those responsible': 'Qué pasó con los responsables', 'What changed afterward': 'Qué cambió después', 'What was never put right': 'Lo que nunca se reparó',
    'Protections today': 'Protecciones actuales', 'Convicted': 'Condenado', 'Fined': 'Multado', 'Paid': 'Pagó', 'Admitted wrong': 'Admitió su culpa', 'Mixed': 'Resultados mixtos',
    'Disciplined, not tried': 'Sancionado, sin juicio', 'Honors removed': 'Honores retirados', 'Paid, then case dropped': 'Pagó y se archivó el caso',
    'Moved to another post': 'Trasladado a otro puesto', 'Acquitted': 'Absuelto', 'Never charged': 'Nunca acusado', 'Promoted': 'Ascendido', 'No verdict': 'Sin veredicto',
    'Charges dismissed': 'Cargos desestimados', 'Verdict overturned': 'Veredicto anulado', 'Later honored': 'Honrado después', 'Pardoned': 'Indultado', 'Given immunity': 'Recibió inmunidad', 'Refused to pay': 'Se negó a pagar', 'Under sanctions': 'Bajo sanciones', 'Arrest warrant issued': 'Orden de arresto emitida', 'Ordered to pay': 'Condenado a pagar', 'Were paid instead': 'Recibieron pagos', 'Held, then released': 'Detenido y luego liberado', 'No charges yet': 'Sin cargos por ahora', 'Sentenced, but had fled': 'Condenado, pero había huido', 'Died before a ruling': 'Murió antes del fallo', 'Not punished': 'Sin castigo',
    'What was done about it': 'Qué se hizo al respecto', 'Updates': 'Actualizaciones', 'In the courts': 'En los tribunales', 'Courts': 'Tribunales',
    'Correct': 'Correcto', 'Not quite.': 'No exactamente.', 'Correct.': 'Correcto.', 'Nothing matches these filters.': 'Nada coincide con estos filtros.',
    'Globe showing event locations. Every event also has a text page, listed at events/index.html.': 'Globo con la ubicación de los eventos. Cada evento también tiene una página de texto, en events/index.html.',
    'Left-click: rotate, Mouse-wheel/middle-click: zoom, Right-click: pan': 'Clic izquierdo: girar, rueda: acercar, clic derecho: desplazar',
    'Skip to the list of events': 'Ir a la lista de eventos',
    'Built from primary records, investigations and scholarship. Each card is a marker on the globe.': 'Basado en registros primarios, investigaciones y estudios académicos. Cada tarjeta es un marcador en el globo.',
    'Personal story': 'Historia personal', 'Responsible': 'Responsable', 'Responsible:': 'Responsable:', 'Copy this link': 'Copia este enlace', '(with sources)': '(con fuentes)'
  };
  var ES_PATTERNS = [
    [/^Passage (\d+) of (\d+)$/, 'Pasaje $1 de $2'], [/^Source (\d+) in the list$/, 'Fuente $1 en la lista'], [/^Tier (\d) · Primary record$/, 'Nivel $1 · Registro primario'],
    [/^Checked against the source on (.+)\. Passages are copied word for word\.$/, 'Comprobado con la fuente el $1. Los pasajes se copian palabra por palabra.'],
    [/^Showing (\d[\d,]*) of (\d[\d,]*) events$/, 'Mostrando $1 de $2 eventos'],
    [/^(\d[\d,]*) of (\d[\d,]*) events$/, '$1 de $2 eventos'],
    [/^(\d+) incidents? inside$/, '$1 incidentes dentro'],
    [/^Filter: (.+)$/, function (m, s) { return 'Filtro: ' + (ES[s] || s); }],
    [/^(.*) · came to light (\d{4})$/, '$1 · salió a la luz en $2'],
    [/^(Ongoing|In court|Recent) · (.+)$/, function (m, s, d) { return ES[s] + ' · ' + d; }],
    [/^Evidence: (.+)$/, function (m, s) { return 'Pruebas: ' + (ES[s] || s); }],
    [/^Killed: (.+)$/, 'Muertos: $1'], [/^Helped: (.+)$/, 'Ayudados: $1'],
    [/^(\d+) stops · about (\d+) min$/, '$1 paradas · unos $2 min'],
    [/^Lesson · (\d+) stops$/, 'Lección · $1 paradas'],
    [/^(\d+)% complete$/, '$1 % completado'],
    [/^Last checked (.+)\.$/, 'Última revisión: $1.'],
    [/^Began: (.+)$/, 'Comenzó: $1'], [/^Ended: (.+)$/, 'Terminó: $1'],
    [/^The claim: (.+)$/, 'La afirmación: $1'],
    [/^Personal story · (.+)$/, 'Historia personal · $1'],
    [/^(.+) · click to open$/, '$1 · clic para abrir'],
    [/^Stop (\d+) of (\d+)$/, 'Parada $1 de $2'],
    [/^Responsible: (.+)$/, 'Responsable: $1']
  ];
  function tr(s) {
    if (!s) return s;
    var t = s.trim(); if (!t || t.length > 400) return s;
    var out = ES[t];
    if (out == null) {
      for (var i = 0; i < ES_PATTERNS.length; i++) { if (ES_PATTERNS[i][0].test(t)) { out = t.replace(ES_PATTERNS[i][0], ES_PATTERNS[i][1]); break; } }
    }
    // "Covert program · 1950 to 1973": translate the parts we know.
    if (out == null && t.indexOf(' · ') !== -1) {
      var parts = t.split(' · '), hit = false;
      parts = parts.map(function (x) { if (ES[x] != null) { hit = true; return ES[x]; } return x; });
      if (hit) out = parts.join(' · ');
    }
    // Classification labels in one line: "Court conviction; Settled", with or without "Alleged, not established:" in front.
    if (out == null) {
      var head = /^Alleged, not established: /.test(t) ? 'Alleged, not established' : '', labels = (head ? t.slice(head.length + 2) : t).split('; ');
      if ((head || labels.length > 1) && labels.every(function (x) { return ES[x] != null; })) out = (head ? ES[head] + ': ' : '') + labels.map(function (x) { return ES[x]; }).join('; ');
    }
    return out == null ? s : s.replace(t, out);
  }
  var SKIP = 'head,script,style,textarea,.static-story,.no-i18n';
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function translateTree(root) {
    if (!root || root.nodeType === 3) { if (root && root.parentElement && !root.parentElement.closest(SKIP)) { var v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (n.parentElement.closest(SKIP)) continue; var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    var els = [root].concat([].slice.call(root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')));
    els.forEach(function (el) { ATTRS.forEach(function (a) { var v = el.getAttribute(a); if (v) { var t2 = tr(v); if (t2 !== v) el.setAttribute(a, t2); } }); });
  }
  function startI18n() {
    if (prefs.lang !== 'es') return;
    // Runs from the head and follows the parser, so the page is never drawn in English first.
    if (document.body) translateTree(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'characterData') translateTree(m.target);
        else if (m.type === 'attributes') translateTree(m.target);
        else m.addedNodes.forEach(translateTree);
      });
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- Settings dialog ---------- */
  var L = {
    en: { title: 'Settings', lang: 'Language', text: 'Text size', motion: 'Motion', contrast: 'High contrast', quality: 'Globe quality',
      normal: 'Normal', large: 'Large', xl: 'Extra large', auto: 'Automatic', full: 'Full', reduced: 'Reduced', on: 'On', off: 'Off', high: 'High', lite: 'Lite (faster)',
      note: 'Saved on this device. The language is in the Control Center. Spanish translates the menus and labels; event write-ups are still in English.', reset: 'Reset to defaults', done: 'Done',
      reload: 'This change reloads the page.' },
    es: { title: 'Ajustes', lang: 'Idioma', text: 'Tamaño del texto', motion: 'Movimiento', contrast: 'Alto contraste', quality: 'Calidad del globo',
      normal: 'Normal', large: 'Grande', xl: 'Muy grande', auto: 'Automático', full: 'Completo', reduced: 'Reducido', on: 'Sí', off: 'No', high: 'Alta', lite: 'Ligera (más rápida)',
      note: 'Se guarda en este dispositivo. El idioma está en el Centro de control. La versión en español traduce los menús y etiquetas; los textos de los eventos siguen en inglés.', reset: 'Restablecer', done: 'Listo',
      reload: 'Este cambio recarga la página.' }
  };
  var GROUPS = [
    ['text', ['normal', 'large', 'xl']],
    ['motion', ['auto', 'full', 'reduced']],
    ['contrast', ['off', 'on']],
    ['quality', ['auto', 'high', 'lite'], true]
  ];
  function buildDialog() {
    var l = L[prefs.lang] || L.en;
    var d = document.createElement('div');
    d.id = 'settings'; d.className = 'about settings no-i18n'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'settings-title');
    var html = '<div class="about-card"><button type="button" class="icon close" id="settings-close" aria-label="' + l.done + '">&times;</button><h2 id="settings-title">' + l.title + '</h2>';
    GROUPS.forEach(function (g) {
      html += '<fieldset class="set-group"><legend>' + l[g[0]] + '</legend><div class="seg">';
      g[1].forEach(function (o) {
        var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : l[o];
        html += '<label><input type="radio" name="set-' + g[0] + '" value="' + val + '"' + (prefs[g[0]] === val ? ' checked' : '') + '><span>' + lab + '</span></label>';
      });
      html += '</div>' + (g[2] ? '<p class="set-hint">' + l.reload + '</p>' : '') + '</fieldset>';
    });
    html += '<p class="notes">' + l.note + '</p><div class="about-actions"><button type="button" class="primary" id="settings-done">' + l.done + '</button><button type="button" id="settings-reset">' + l.reset + '</button></div></div>';
    d.innerHTML = html;
    document.body.appendChild(d);
    var opener = null;
    var close = function () { d.hidden = true; if (opener) opener.focus(); };
    d.addEventListener('change', function (ev) {
      var k = ev.target.name.replace('set-', ''), v = ev.target.value, reload = k === 'quality';
      prefs[k] = v; save(); apply();
      document.dispatchEvent(new CustomEvent('oa-prefs', { detail: { key: k, value: v } }));
      if (reload) location.reload();
    });
    d.addEventListener('click', function (ev) { if (ev.target === d) close(); });
    d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } });
    document.getElementById('settings-close').addEventListener('click', close);
    document.getElementById('settings-done').addEventListener('click', close);
    document.getElementById('settings-reset').addEventListener('click', function () {
      var needReload = prefs.quality !== DEFAULTS.quality, fresh = Object.assign({}, DEFAULTS, { lang: prefs.lang }); // the menu holds the language, and the choices this window does not show
      ['blur', 'warn', 'remember'].forEach(function (k) { if (k in prefs) fresh[k] = prefs[k]; });
      try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch (e) {}
      if (needReload) { location.reload(); return; }
      prefs = fresh; apply();
      document.dispatchEvent(new CustomEvent('oa-prefs', { detail: { key: 'reset' } }));
      d.querySelectorAll('input').forEach(function (i) { i.checked = prefs[i.name.replace('set-', '')] === i.value; });
    });
    return { open: function (from) { opener = from || null; d.hidden = false; var c = d.querySelector('input:checked'); if (c) c.focus(); } };
  }
  function setupButton() {
    var dlg = buildDialog();
    var b = document.getElementById('open-settings');
    if (!b) return;
    b.addEventListener('click', function () { dlg.open(b); });
  }

  window.OAPrefs = {
    // The Control Center changes the same settings (control-custom.js).
    set: function (k, v) {
      prefs[k] = v; save(); apply(); var i = document.querySelector('#settings input[name="set-' + k + '"][value="' + v + '"]'); if (i) i.checked = true;
      document.dispatchEvent(new CustomEvent('oa-prefs', { detail: { key: k, value: v } }));
    },
    get: function (k) { return prefs[k]; },
    lang: function () { return prefs.lang; },
    t: function (s) { return prefs.lang === 'es' ? tr(s) : s; },
    lite: lite, reducedMotion: function () { return document.documentElement.classList.contains('oa-reduce-motion'); }
  };
  startI18n();
  var ready = setupButton;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  if (window.matchMedia) { try { window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', apply); } catch (e) {} }
})();
