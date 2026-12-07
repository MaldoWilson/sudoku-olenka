/**
 * Motor de Crucigramas en español:
 * 8 temáticas con pistas reales en español (~320 palabras con pista),
 * generador automático con cruces válidos (sin adyacencias inválidas),
 * numeración clásica y rotación sin repetir palabras.
 */

const CrosswordEngine = (() => {
  const TARGET_WORDS = 15;
  const MAX_GRID = 17;

  const THEMES = {
    comidas: {
      id: 'comidas',
      label: 'Frutas y comidas',
      emoji: '🍎',
      entries: [
        { word: 'MANZANA', clue: 'Fruta roja o verde muy común y crujiente' },
        { word: 'PLATANO', clue: 'Fruta amarilla alargada rica en potasio' },
        { word: 'NARANJA', clue: 'Cítrico dulce usado para hacer jugo' },
        { word: 'SANDIA', clue: 'Fruta grande de verano, verde por fuera y roja por dentro' },
        { word: 'MELON', clue: 'Fruta dulce y jugosa de pulpa clara o anaranjada' },
        { word: 'CEREZA', clue: 'Fruta pequeña, redonda y roja con cuesco' },
        { word: 'LIMON', clue: 'Cítrico amarillo muy ácido' },
        { word: 'PALTA', clue: 'Fruto verde cremoso usado en tostadas y ensaladas' },
        { word: 'TOMATE', clue: 'Fruto rojo básico en ensaladas y salsas' },
        { word: 'CEBOLLA', clue: 'Verdura de capas que hace llorar al cortarla' },
        { word: 'ZANAHORIA', clue: 'Raíz anaranjada y crujiente' },
        { word: 'LECHUGA', clue: 'Verdura de hojas verdes para ensaladas' },
        { word: 'BROCOLI', clue: 'Verdura verde con forma de arbolito' },
        { word: 'PEPINO', clue: 'Verdura alargada verde y muy refrescante' },
        { word: 'CHOCLO', clue: 'Mazorca de maíz tierno' },
        { word: 'PIZZA', clue: 'Masa horneada con salsa de tomate y queso' },
        { word: 'PASTA', clue: 'Alimento italiano hecho de harina, como fideos o ravioles' },
        { word: 'EMPANADA', clue: 'Masa rellena horneada o frita muy típica' },
        { word: 'ARROZ', clue: 'Cereal blanco de grano pequeño muy usado como acompañamiento' },
        { word: 'SOPA', clue: 'Plato líquido caliente que se come con cuchara' },
        { word: 'SUSHI', clue: 'Plato japonés con arroz y pescado envuelto en alga' },
        { word: 'TACOS', clue: 'Tortillas mexicanas dobladas con relleno' },
        { word: 'PAELLA', clue: 'Plato español tradicional de arroz con mariscos o carne' },
        { word: 'HELADO', clue: 'Postre frío y cremoso de distintos sabores' },
        { word: 'FLAN', clue: 'Postre suave de huevo y leche con caramelo' },
        { word: 'BROWNIE', clue: 'Bizcocho cuadrado y húmedo de chocolate' },
        { word: 'ALFAJOR', clue: 'Dulce de dos galletas unidas con manjar' },
        { word: 'GALLETA', clue: 'Masa dulce horneada y crujiente para la merienda' },
        { word: 'CHOCOLATE', clue: 'Dulce delicioso elaborado con cacao' },
        { word: 'MANGO', clue: 'Fruta tropical dulce de pulpa amarilla intensa' },
        { word: 'PIÑA', clue: 'Fruta tropical de cáscara rugosa y corona de hojas' },
        { word: 'KIWI', clue: 'Fruta pequeña de piel peluda y pulpa verde con semillitas' },
        { word: 'FRUTILLA', clue: 'Fruta roja aromática con pequeñas semillas por fuera' },
        { word: 'DURAZNO', clue: 'Fruta dulce de piel aterciopelada' },
        { word: 'PERA', clue: 'Fruta verde o amarilla más ancha en la base' },
        { word: 'QUESO', clue: 'Alimento lácteo que se derrite sobre el pan o la pizza' },
        { word: 'PANQUEQUE', clue: 'Masa fina cocida en sartén, ideal con manjar' },
        { word: 'CAZUELA', clue: 'Caldo tradicional con carne, papa, zapallo y choclo' },
        { word: 'ENSALADA', clue: 'Mezcla fresca de verduras crudas aliñadas' },
        { word: 'CHURROS', clue: 'Masa frita alargada espolvoreada con azúcar' },
      ],
    },
    animales: {
      id: 'animales',
      label: 'Animales',
      emoji: '🐾',
      entries: [
        { word: 'PERRO', clue: 'El mejor amigo fiel del ser humano' },
        { word: 'GATO', clue: 'Felino doméstico que ronronea' },
        { word: 'CONEJO', clue: 'Animal de orejas largas que salta' },
        { word: 'CABALLO', clue: 'Animal veloz usado para cabalgar' },
        { word: 'ELEFANTE', clue: 'Mamífero terrestre gigante con trompa' },
        { word: 'JIRAFA', clue: 'Animal africano de cuello muy largo' },
        { word: 'LEON', clue: 'Felino con melena llamado el rey de la selva' },
        { word: 'TIGRE', clue: 'Gran felino anaranjado con rayas negras' },
        { word: 'DELFIN', clue: 'Mamífero marino inteligente que salta sobre las olas' },
        { word: 'BALLENA', clue: 'El animal más grande que habita los océanos' },
        { word: 'PINGUINO', clue: 'Ave marina blanca y negra que no vuela pero nada' },
        { word: 'TORTUGA', clue: 'Reptil tranquilo que lleva caparazón' },
        { word: 'MARIPOSA', clue: 'Insecto de alas grandes y coloridas' },
        { word: 'COLIBRI', clue: 'Pájaro diminuto capaz de volar hacia atrás' },
        { word: 'BUHO', clue: 'Ave nocturna de ojos grandes y redondos' },
        { word: 'AGUILA', clue: 'Ave rapaz de gran vista y vuelo majestuoso' },
        { word: 'ZORRO', clue: 'Mamífero astuto de cola peluda' },
        { word: 'LOBO', clue: 'Cánido salvaje que aúlla a la luna' },
        { word: 'KOALA', clue: 'Marsupial australiano que come hojas de eucalipto' },
        { word: 'CANGURO', clue: 'Animal australiano que salta y lleva a su cría en una bolsa' },
        { word: 'PANDA', clue: 'Oso blanco y negro amante del bambú' },
        { word: 'FLAMENCO', clue: 'Ave rosada de patas largas y delgadas' },
        { word: 'TUCAN', clue: 'Ave tropical de pico enorme y colorido' },
        { word: 'PULPO', clue: 'Animal marino con ocho tentáculos' },
        { word: 'MEDUSA', clue: 'Criatura marina gelatinosa y casi transparente' },
        { word: 'ARDILLA', clue: 'Roedor ágil de cola esponjosa que trepa árboles' },
        { word: 'ERIZO', clue: 'Pequeño mamífero cubierto de púas' },
        { word: 'NUTRIA', clue: 'Mamífero juguetón que nada en ríos y mares' },
        { word: 'CIERVO', clue: 'Mamífero elegante del bosque con astas' },
        { word: 'CEBRA', clue: 'Animal africano blanco con rayas negras' },
        { word: 'CAMELLO', clue: 'Animal del desierto con jorobas' },
        { word: 'LLAMA', clue: 'Animal andino de cuello largo y lana suave' },
        { word: 'CONDOR', clue: 'Enorme ave carroñera de la cordillera de los Andes' },
        { word: 'LORO', clue: 'Ave colorida capaz de imitar palabras' },
        { word: 'CISNE', clue: 'Ave acuática blanca de cuello curvo y elegante' },
        { word: 'TIBURON', clue: 'Gran pez depredador de aleta dorsal triangular' },
        { word: 'FOCA', clue: 'Mamífero marino que aplaude con sus aletas' },
        { word: 'MAPACHE', clue: 'Animal nocturno con antifaz negro alrededor de los ojos' },
        { word: 'COCODRILO', clue: 'Gran reptil de ríos con mandíbulas muy fuertes' },
        { word: 'ABEJA', clue: 'Insecto trabajador que produce miel' },
      ],
    },
    hogar: {
      id: 'hogar',
      label: 'Cosas del hogar',
      emoji: '🏠',
      entries: [
        { word: 'SILLON', clue: 'Asiento cómodo y acolchado para descansar' },
        { word: 'LAMPARA', clue: 'Objeto que ilumina una habitación' },
        { word: 'ALFOMBRA', clue: 'Tejido decorativo que cubre el suelo' },
        { word: 'CORTINA', clue: 'Tela colgada en la ventana para filtrar la luz' },
        { word: 'ESPEJO', clue: 'Superficie de vidrio donde ves tu reflejo' },
        { word: 'ALMOHADA', clue: 'Cojín blando donde apoyas la cabeza al dormir' },
        { word: 'FRAZADA', clue: 'Manta abrigadora para la cama en invierno' },
        { word: 'SABANA', clue: 'Tela suave que cubre el colchón' },
        { word: 'COLCHON', clue: 'Pieza acolchada sobre la base de la cama' },
        { word: 'ROPERO', clue: 'Mueble grande para guardar la ropa' },
        { word: 'ESCRITORIO', clue: 'Mesa diseñada para estudiar o trabajar' },
        { word: 'ESTANTE', clue: 'Repisa para ordenar libros o adornos' },
        { word: 'VELADOR', clue: 'Mesita pequeña que va al lado de la cama' },
        { word: 'CUADRO', clue: 'Pintura o foto enmarcada colgada en la pared' },
        { word: 'FLORERO', clue: 'Recipiente para poner flores con agua' },
        { word: 'TOALLA', clue: 'Tela absorbente para secarse después de la ducha' },
        { word: 'CEPILLO', clue: 'Utensilio con cerdas para peinarse o limpiar' },
        { word: 'TAZA', clue: 'Recipiente con asa para tomar té o café' },
        { word: 'PLATO', clue: 'Vajilla plana o honda donde se sirve la comida' },
        { word: 'CUCHARA', clue: 'Cubierto cóncavo usado para tomar sopa o postre' },
        { word: 'TENEDOR', clue: 'Cubierto con puntas para pinchar alimentos' },
        { word: 'CUCHILLO', clue: 'Cubierto con filo para cortar alimentos' },
        { word: 'SARTEN', clue: 'Utensilio plano con mango para freír o saltear' },
        { word: 'OLLA', clue: 'Recipiente profundo para hervir o cocinar guisos' },
        { word: 'TETERA', clue: 'Recipiente para calentar agua o servir té' },
        { word: 'LICUADORA', clue: 'Electrodoméstico que tritura frutas para batidos' },
        { word: 'TOSTADORA', clue: 'Aparato eléctrico para dorar rebanadas de pan' },
        { word: 'ESCOBA', clue: 'Herramienta de mango largo para barrer el piso' },
        { word: 'SOFA', clue: 'Asiento largo para varias personas en el living' },
        { word: 'MESA', clue: 'Mueble con patas donde se come o se reúnen' },
        { word: 'SILLA', clue: 'Mueble con respaldo para sentarse' },
        { word: 'MANTEL', clue: 'Tela que cubre la mesa a la hora de comer' },
        { word: 'CAFETERA', clue: 'Aparato para preparar café caliente' },
        { word: 'HORNO', clue: 'Compartimento caliente para hornear pan o pasteles' },
        { word: 'NEVERA', clue: 'Electrodoméstico que mantiene fríos los alimentos' },
        { word: 'LAVADORA', clue: 'Máquina que limpia la ropa automáticamente' },
        { word: 'PLANCHA', clue: 'Aparato caliente que quita las arrugas de la ropa' },
        { word: 'RELOJ', clue: 'Objeto que marca las horas del día' },
        { word: 'VELA', clue: 'Cilindro de cera con mecha que da luz cálida' },
        { word: 'LLAVE', clue: 'Pieza metálica usada para abrir cerraduras' },
      ],
    },
    naturaleza: {
      id: 'naturaleza',
      label: 'Naturaleza',
      emoji: '🌿',
      entries: [
        { word: 'MONTAÑA', clue: 'Elevación natural muy alta de la tierra' },
        { word: 'VOLCAN', clue: 'Montaña con cráter que puede expulsar lava' },
        { word: 'VALLE', clue: 'Terreno llano situado entre montañas' },
        { word: 'DESIERTO', clue: 'Región muy seca y arenosa donde llueve poco' },
        { word: 'OASIS', clue: 'Lugar con agua y vegetación en medio del desierto' },
        { word: 'SELVA', clue: 'Bosque tropical muy denso y lluvioso' },
        { word: 'BOSQUE', clue: 'Terreno extenso poblado de muchos árboles' },
        { word: 'PRADERA', clue: 'Campo amplio cubierto de pasto verde' },
        { word: 'GLACIAR', clue: 'Gran masa de hielo que se desliza lentamente' },
        { word: 'OCEANO', clue: 'Masa gigante de agua salada entre continentes' },
        { word: 'PLAYA', clue: 'Orilla de arena junto al mar' },
        { word: 'ISLA', clue: 'Porción de tierra rodeada de agua por todas partes' },
        { word: 'BAHIA', clue: 'Entrada del mar en la costa' },
        { word: 'RIO', clue: 'Corriente continua de agua dulce que llega al mar' },
        { word: 'CASCADA', clue: 'Caída de agua desde una altura en un río' },
        { word: 'LAGO', clue: 'Gran depósito natural de agua dulce rodeado de tierra' },
        { word: 'CUEVA', clue: 'Cavidad natural subterránea o en una roca' },
        { word: 'ARENA', clue: 'Granos finos que cubren playas y desiertos' },
        { word: 'ARBOL', clue: 'Planta grande de tronco leñoso y ramas' },
        { word: 'PINO', clue: 'Árbol alto de hojas en forma de aguja y piñas' },
        { word: 'PALMERA', clue: 'Árbol tropical alto sin ramas con grandes hojas arriba' },
        { word: 'CACTUS', clue: 'Planta del desierto con espinas que guarda agua' },
        { word: 'ROSA', clue: 'Flor aromática muy popular con espinas en el tallo' },
        { word: 'TULIPAN', clue: 'Flor primaveral con forma de copa' },
        { word: 'GIRASOL', clue: 'Flor amarilla grande que gira buscando el sol' },
        { word: 'ORQUIDEA', clue: 'Flor exótica y delicada muy apreciada' },
        { word: 'LAVANDA', clue: 'Planta de flores moradas y aroma relajante' },
        { word: 'JAZMIN', clue: 'Flor blanca pequeña de perfume muy dulce' },
        { word: 'SOL', clue: 'Estrella que ilumina y calienta nuestro planeta' },
        { word: 'LUNA', clue: 'Satélite natural que brilla en el cielo nocturno' },
        { word: 'ESTRELLA', clue: 'Punto luminoso que titila en el cielo de noche' },
        { word: 'NUBE', clue: 'Masa blanca de vapor flotando en el cielo' },
        { word: 'LLUVIA', clue: 'Gotas de agua que caen desde las nubes' },
        { word: 'TRUENO', clue: 'Sonido fuerte que acompaña a los rayos en una tormenta' },
        { word: 'VIENTO', clue: 'Corriente de aire en movimiento' },
        { word: 'BRISA', clue: 'Viento suave y agradable' },
        { word: 'NIEVE', clue: 'Copos blancos y fríos que caen en invierno' },
        { word: 'NIEBLA', clue: 'Nube baja que reduce la visibilidad' },
        { word: 'ARCOIRIS', clue: 'Arco de siete colores que aparece tras la lluvia' },
        { word: 'ECLIPSE', clue: 'Fenómeno en que un astro oculta temporalmente a otro' },
      ],
    },
    geografia: {
      id: 'geografia',
      label: 'Geografía y viajes',
      emoji: '🌍',
      entries: [
        { word: 'CHILE', clue: 'País largo y angosto entre los Andes y el Pacífico' },
        { word: 'ARGENTINA', clue: 'País famoso por el tango, el mate y la Patagonia' },
        { word: 'PERU', clue: 'País sudamericano hogar de Machu Picchu' },
        { word: 'BRASIL', clue: 'País del carnaval, la samba y el Amazonas' },
        { word: 'COLOMBIA', clue: 'País sudamericano famoso por su café y esmeraldas' },
        { word: 'MEXICO', clue: 'País norteamericano cuna de los tacos y el mariachi' },
        { word: 'ESPAÑA', clue: 'País europeo del flamenco y la paella' },
        { word: 'FRANCIA', clue: 'País europeo donde está la Torre Eiffel' },
        { word: 'ITALIA', clue: 'País europeo con forma de bota' },
        { word: 'JAPON', clue: 'País asiático de los cerezos en flor y el sushi' },
        { word: 'GRECIA', clue: 'País europeo cuna de los Juegos Olímpicos' },
        { word: 'EGIPTO', clue: 'País africano famoso por sus pirámides y el río Nilo' },
        { word: 'CANADA', clue: 'País norteamericano cuya bandera tiene una hoja de arce' },
        { word: 'AUSTRALIA', clue: 'País-continente hogar de canguros y koalas' },
        { word: 'SUIZA', clue: 'País alpino famoso por sus relojes y chocolates' },
        { word: 'SANTIAGO', clue: 'Capital de Chile rodeada por la cordillera' },
        { word: 'PARIS', clue: 'Capital de Francia llamada la ciudad de la luz' },
        { word: 'ROMA', clue: 'Capital de Italia donde está el Coliseo' },
        { word: 'MADRID', clue: 'Capital de España' },
        { word: 'LONDRES', clue: 'Capital del Reino Unido con el famoso Big Ben' },
        { word: 'TOKIO', clue: 'Capital moderna y vibrante de Japón' },
        { word: 'LIMA', clue: 'Capital de Perú famosa por su gastronomía' },
        { word: 'AVION', clue: 'Vehículo con alas que transporta pasajeros por el aire' },
        { word: 'BARCO', clue: 'Embarcación grande que navega por el mar' },
        { word: 'CRUCERO', clue: 'Barco turístico de vacaciones con camarotes' },
        { word: 'TREN', clue: 'Transporte de vagones que circula sobre rieles' },
        { word: 'METRO', clue: 'Tren urbano subterráneo muy rápido' },
        { word: 'MALETA', clue: 'Equipaje con ruedas para guardar ropa al viajar' },
        { word: 'PASAPORTE', clue: 'Documento oficial necesario para viajar al extranjero' },
        { word: 'MAPA', clue: 'Dibujo geográfico que muestra caminos o países' },
        { word: 'BRUJULA', clue: 'Instrumento con aguja imantada que señala el norte' },
        { word: 'HOTEL', clue: 'Lugar donde se alojan los viajeros' },
        { word: 'TURISTA', clue: 'Persona que visita un lugar por placer' },
        { word: 'PUERTO', clue: 'Lugar en la costa donde atracan los barcos' },
        { word: 'FARO', clue: 'Torre luminosa en la costa que guía a los navegantes' },
        { word: 'PUENTE', clue: 'Construcción que cruza sobre un río o camino' },
        { word: 'TUNEL', clue: 'Paso subterráneo excavado en la tierra o montaña' },
        { word: 'BOLETO', clue: 'Ticket necesario para subir a un bus, tren o avión' },
        { word: 'POSTAL', clue: 'Tarjeta con foto de un lugar que se envía de recuerdo' },
        { word: 'CAMARA', clue: 'Dispositivo usado para sacar fotografías en un viaje' },
      ],
    },
    arte_musica: {
      id: 'arte_musica',
      label: 'Arte y música',
      emoji: '🎵',
      entries: [
        { word: 'GUITARRA', clue: 'Instrumento de seis cuerdas muy popular' },
        { word: 'PIANO', clue: 'Instrumento grande de teclas blancas y negras' },
        { word: 'VIOLIN', clue: 'Instrumento de cuerdas que se toca con arco' },
        { word: 'BATERIA', clue: 'Conjunto de tambores y platillos que marca el ritmo' },
        { word: 'FLAUTA', clue: 'Instrumento de viento alargado y dulce' },
        { word: 'TROMPETA', clue: 'Instrumento metálico de viento con sonido brillante' },
        { word: 'SAXOFON', clue: 'Instrumento dorado muy usado en el jazz' },
        { word: 'ARPA', clue: 'Instrumento triangular de muchas cuerdas verticales' },
        { word: 'UKELELE', clue: 'Pequeña guitarra hawaiana de cuatro cuerdas' },
        { word: 'ACORDEON', clue: 'Instrumento con fuelle y botones o teclas' },
        { word: 'TAMBOR', clue: 'Instrumento de percusión cilíndrico con parche' },
        { word: 'MELODIA', clue: 'Sucesión de notas musicales agradables al oído' },
        { word: 'RITMO', clue: 'Pulso o cadencia constante en la música' },
        { word: 'PARTITURA', clue: 'Hojas donde está escrita una obra musical' },
        { word: 'OPERA', clue: 'Obra teatral completamente cantada con orquesta' },
        { word: 'SALSA', clue: 'Género musical bailable de origen caribeño' },
        { word: 'TANGO', clue: 'Baile y música apasionada del Río de la Plata' },
        { word: 'JAZZ', clue: 'Estilo musical famoso por la improvisación' },
        { word: 'CORO', clue: 'Grupo de personas que cantan juntas en armonía' },
        { word: 'ORQUESTA', clue: 'Gran conjunto de músicos dirigidos con batuta' },
        { word: 'CONCIERTO', clue: 'Presentación musical en vivo frente al público' },
        { word: 'CANTANTE', clue: 'Artista que interpreta canciones con su voz' },
        { word: 'PINTURA', clue: 'Arte de crear imágenes usando pigmentos y color' },
        { word: 'ESCULTURA', clue: 'Arte de modelar o tallar figuras en volumen' },
        { word: 'DIBUJO', clue: 'Representación artística hecha con lápiz o tinta' },
        { word: 'ACUARELA', clue: 'Técnica de pintura suave diluida en agua' },
        { word: 'LIENZO', clue: 'Tela tensada sobre un bastidor donde pintan los artistas' },
        { word: 'PINCEL', clue: 'Herramienta de mango y cerdas para aplicar pintura' },
        { word: 'PALETA', clue: 'Tabla donde el pintor mezcla sus colores' },
        { word: 'MUSEO', clue: 'Edificio donde se exhiben obras de arte e historia' },
        { word: 'TEATRO', clue: 'Arte escénico con actores sobre un escenario' },
        { word: 'CINE', clue: 'El séptimo arte que proyecta películas' },
        { word: 'POESIA', clue: 'Género literario escrito en versos' },
        { word: 'NOVELA', clue: 'Obra literaria extensa que narra una historia' },
        { word: 'ORIGAMI', clue: 'Arte japonés de doblar papel para hacer figuras' },
        { word: 'CERAMICA', clue: 'Arte de fabricar objetos con arcilla horneada' },
        { word: 'TEJIDO', clue: 'Labor manual hecha con lana y palillos o crochet' },
        { word: 'BORDADO', clue: 'Decoración de telas hecha con aguja e hilos de colores' },
        { word: 'RETRATO', clue: 'Pintura o fotografía del rostro de una persona' },
        { word: 'MURAL', clue: 'Pintura artística de gran tamaño hecha en una pared' },
      ],
    },
    deportes: {
      id: 'deportes',
      label: 'Deportes y juegos',
      emoji: '⚽',
      entries: [
        { word: 'FUTBOL', clue: 'Deporte más popular del mundo jugado con los pies' },
        { word: 'TENIS', clue: 'Deporte de raqueta que se juega sobre una red' },
        { word: 'PADEL', clue: 'Deporte de paleta jugado en cancha cerrada con vidrios' },
        { word: 'VOLEIBOL', clue: 'Deporte donde se pasa el balón con las manos sobre una red' },
        { word: 'NATACION', clue: 'Deporte que se practica desplazándose en el agua' },
        { word: 'CICLISMO', clue: 'Deporte de carreras o paseos en bicicleta' },
        { word: 'BOXEO', clue: 'Deporte de combate en un ring usando guantes' },
        { word: 'KARATE', clue: 'Arte marcial japonés de golpes precisos' },
        { word: 'ESGRIMA', clue: 'Deporte de combate elegante con espada o florete' },
        { word: 'GIMNASIA', clue: 'Disciplina de acrobacias, flexibilidad y equilibrio' },
        { word: 'GOLF', clue: 'Deporte en que se emboca una pelotita en hoyos' },
        { word: 'RUGBY', clue: 'Deporte de equipo jugado con balón ovalado' },
        { word: 'HOCKEY', clue: 'Deporte jugado con bastón sobre césped o hielo' },
        { word: 'SURF', clue: 'Deporte acuático de deslizarse sobre olas con tabla' },
        { word: 'ESQUI', clue: 'Deporte invernal de descenso por la nieve' },
        { word: 'PATINAJE', clue: 'Deslizarse sobre ruedas o cuchillas en hielo' },
        { word: 'ESCALADA', clue: 'Deporte de subir paredes de roca o muros' },
        { word: 'MARATON', clue: 'Carrera de larga distancia de 42 kilómetros' },
        { word: 'AJEDREZ', clue: 'Juego de mesa estratégico con rey, reina y torres' },
        { word: 'DOMINO', clue: 'Juego de fichas rectangulares divididas con puntos' },
        { word: 'CARTAS', clue: 'Baraja usada para jugar póker, carioca o uno' },
        { word: 'SUDOKU', clue: 'Pasatiempo numérico en cuadrícula de 9 por 9' },
        { word: 'BILLAR', clue: 'Juego de mesa con tacos y bolas de colores' },
        { word: 'BOLICHE', clue: 'Juego de lanzar una bola pesada para derribar pinos' },
        { word: 'DARDOS', clue: 'Juego de puntería lanzando flechitas a una diana' },
        { word: 'RAQUETA', clue: 'Implemento con cuerdas usado en el tenis' },
        { word: 'BALON', clue: 'Esfera inflada usada en muchos deportes de equipo' },
        { word: 'ESTADIO', clue: 'Recinto gigante con gradas para partidos deportivos' },
        { word: 'CANCHA', clue: 'Terreno delimitado donde se juega un partido' },
        { word: 'PISCINA', clue: 'Estanque de agua donde se practica natación' },
        { word: 'ARBITRO', clue: 'Persona encargada de hacer cumplir las reglas del juego' },
        { word: 'EQUIPO', clue: 'Conjunto de jugadores que compiten unidos' },
        { word: 'MEDALLA', clue: 'Premio metálico de oro, plata o bronce en el podio' },
        { word: 'TROFEO', clue: 'Copa que recibe el campeón de un torneo' },
        { word: 'EMPATE', clue: 'Resultado igualado entre ambos rivales' },
        { word: 'VICTORIA', clue: 'Triunfo al ganar una competencia o partida' },
        { word: 'YOGA', clue: 'Práctica de posturas, respiración y calma' },
        { word: 'PILATES', clue: 'Método de ejercicio que fortalece el centro del cuerpo' },
        { word: 'REMO', clue: 'Deporte náutico de impulsar un bote con palas' },
        { word: 'TORNEO', clue: 'Competencia organizada entre varios equipos o jugadores' },
      ],
    },
    ciencia: {
      id: 'ciencia',
      label: 'Ciencia y cuerpo',
      emoji: '🌌',
      entries: [
        { word: 'UNIVERSO', clue: 'Conjunto de todo el espacio, galaxias y estrellas' },
        { word: 'GALAXIA', clue: 'Enorme agrupación de millones de estrellas, como la Vía Láctea' },
        { word: 'PLANETA', clue: 'Astro que gira alrededor de una estrella' },
        { word: 'TIERRA', clue: 'Nuestro planeta azul' },
        { word: 'MARTE', clue: 'El famoso planeta rojo vecino' },
        { word: 'SATURNO', clue: 'Planeta gigante conocido por sus anillos' },
        { word: 'COMETA', clue: 'Astro helado que muestra una brillante cola luminosa' },
        { word: 'ORBITA', clue: 'Trayectoria curva que sigue un planeta alrededor del sol' },
        { word: 'GRAVEDAD', clue: 'Fuerza natural que nos mantiene con los pies en la tierra' },
        { word: 'COHETE', clue: 'Vehículo espacial impulsado por potentes motores' },
        { word: 'TELESCOPIO', clue: 'Instrumento óptico para observar astros lejanos' },
        { word: 'ATOMO', clue: 'Unidad diminuta que compone toda la materia' },
        { word: 'CELULA', clue: 'Unidad básica de todos los seres vivos' },
        { word: 'OXIGENO', clue: 'Gas vital que respiramos del aire' },
        { word: 'CARBONO', clue: 'Elemento químico presente en todos los seres vivos' },
        { word: 'ORO', clue: 'Metal precioso de color amarillo brillante' },
        { word: 'PLATA', clue: 'Metal precioso blanco usado en joyería' },
        { word: 'IMAN', clue: 'Objeto capaz de atraer metales como el hierro' },
        { word: 'ENERGIA', clue: 'Capacidad de producir movimiento, luz o calor' },
        { word: 'SONIDO', clue: 'Onda que percibimos a través del oído' },
        { word: 'CEREBRO', clue: 'Órgano principal del sistema nervioso en la cabeza' },
        { word: 'CORAZON', clue: 'Órgano muscular que bombea la sangre al cuerpo' },
        { word: 'PULMON', clue: 'Órgano encargado de la respiración' },
        { word: 'ESTOMAGO', clue: 'Órgano donde comienza a digerirse la comida' },
        { word: 'SANGRE', clue: 'Líquido rojo que circula por venas y arterias' },
        { word: 'HUESO', clue: 'Pieza dura que forma parte del esqueleto' },
        { word: 'MUSCULO', clue: 'Tejido que permite mover el cuerpo' },
        { word: 'PIEL', clue: 'Órgano externo que protege todo nuestro cuerpo' },
        { word: 'DIENTE', clue: 'Pieza blanca en la boca usada para masticar' },
        { word: 'MANO', clue: 'Extremidad del brazo con cinco dedos' },
        { word: 'RODILLA', clue: 'Articulación que une el muslo con la pierna' },
        { word: 'HOMBRO', clue: 'Articulación donde se une el brazo con el torso' },
        { word: 'ESPALDA', clue: 'Parte posterior del tronco humano' },
        { word: 'OJO', clue: 'Órgano de la vista' },
        { word: 'NARIZ', clue: 'Órgano del rostro usado para oler y respirar' },
        { word: 'OREJA', clue: 'Parte externa del oído a los lados de la cabeza' },
        { word: 'VACUNA', clue: 'Preparado médico que protege contra enfermedades' },
        { word: 'VITAMINA', clue: 'Nutriente esencial presente en frutas y verduras' },
        { word: 'PULSO', clue: 'Latido rítmico que se siente en la muñeca' },
        { word: 'SALUD', clue: 'Estado de bienestar físico y mental' },
      ],
    },
    profesiones: {
      id: 'profesiones',
      label: 'Profesiones',
      emoji: '💼',
      entries: [
        { word: 'MEDICO', clue: 'Profesional que diagnostica y cura enfermedades' },
        { word: 'ENFERMERA', clue: 'Profesional que cuida y atiende a los pacientes' },
        { word: 'DENTISTA', clue: 'Especialista que cuida la salud de los dientes' },
        { word: 'PSICOLOGO', clue: 'Especialista que apoya la salud emocional y mental' },
        { word: 'CIRUJANO', clue: 'Médico especializado en realizar operaciones' },
        { word: 'PEDIATRA', clue: 'Médico dedicado a la salud de niños y bebés' },
        { word: 'PROFESOR', clue: 'Persona que enseña en colegios o universidades' },
        { word: 'ABOGADO', clue: 'Profesional que defiende derechos y conoce las leyes' },
        { word: 'JUEZ', clue: 'Autoridad que dicta sentencias en un tribunal' },
        { word: 'NOTARIO', clue: 'Ministro de fe que certifica documentos legales' },
        { word: 'CONTADOR', clue: 'Experto que lleva las cuentas y finanzas' },
        { word: 'INGENIERO', clue: 'Profesional que diseña soluciones técnicas y obras' },
        { word: 'ARQUITECTO', clue: 'Creador de planos y diseños de edificios y casas' },
        { word: 'ALBAÑIL', clue: 'Trabajador experto en construir muros y edificios' },
        { word: 'CARPINTERO', clue: 'Artesano que fabrica y repara muebles de madera' },
        { word: 'MECANICO', clue: 'Técnico encargado de reparar autos y motores' },
        { word: 'PINTOR', clue: 'Persona que pinta cuadros o paredes' },
        { word: 'JARDINERO', clue: 'Quien cuida plantas, flores y áreas verdes' },
        { word: 'BIOLOGO', clue: 'Científico que estudia los seres vivos' },
        { word: 'QUIMICO', clue: 'Científico que estudia sustancias y reacciones' },
        { word: 'GEOLOGO', clue: 'Experto que estudia rocas, suelos y volcanes' },
        { word: 'PERIODISTA', clue: 'Profesional que investiga y comunica noticias' },
        { word: 'LOCUTOR', clue: 'Persona que habla y conduce programas en la radio' },
        { word: 'FOTOGRAFO', clue: 'Artista que captura momentos con una cámara' },
        { word: 'DISEÑADOR', clue: 'Creativo que proyecta objetos, ropa o gráficos' },
        { word: 'CHEF', clue: 'Jefe de cocina creador de platos gastronómicos' },
        { word: 'PANADERO', clue: 'Quien amasa y hornea pan cada mañana' },
        { word: 'PASTELERO', clue: 'Especialista en preparar tortas y postres' },
        { word: 'MESERO', clue: 'Persona que atiende mesas en un restaurante' },
        { word: 'BARISTA', clue: 'Experto en preparar cafés especiales y espresso' },
        { word: 'PILOTO', clue: 'Persona capacitada para volar aviones' },
        { word: 'AZAFATA', clue: 'Tripulante que atiende a los pasajeros en un vuelo' },
        { word: 'MARINERO', clue: 'Persona que trabaja a bordo de un barco' },
        { word: 'CHOFER', clue: 'Persona que conduce un vehículo profesionalmente' },
        { word: 'CARTERO', clue: 'Quien reparte cartas y encomiendas a domicilio' },
        { word: 'BOMBERO', clue: 'Voluntario o profesional que apaga incendios' },
        { word: 'POLICIA', clue: 'Agente encargado del orden y la seguridad' },
        { word: 'ACTOR', clue: 'Artista que interpreta personajes en cine o teatro' },
        { word: 'PELUQUERO', clue: 'Profesional que corta y peina el cabello' },
        { word: 'SASTRE', clue: 'Artesano que confecciona y ajusta trajes a medida' },
      ],
    },
    ropa: {
      id: 'ropa',
      label: 'Ropa y moda',
      emoji: '👗',
      entries: [
        { word: 'CAMISA', clue: 'Prenda superior con cuello y botones' },
        { word: 'POLERA', clue: 'Prenda casual de algodón de manga corta o larga' },
        { word: 'BLUSA', clue: 'Prenda femenina ligera para la parte superior' },
        { word: 'SUETER', clue: 'Prenda tejida abrigadora para el frío' },
        { word: 'CHALECO', clue: 'Prenda abrigadora, a veces sin mangas' },
        { word: 'CHAQUETA', clue: 'Prenda exterior que se lleva sobre la polera' },
        { word: 'ABRIGO', clue: 'Prenda larga y gruesa para el invierno' },
        { word: 'PARKA', clue: 'Chaqueta acolchada muy abrigadora con gorro' },
        { word: 'PONCHO', clue: 'Manta con abertura central típica de Sudamérica' },
        { word: 'PANTALON', clue: 'Prenda que cubre cada pierna por separado' },
        { word: 'JEANS', clue: 'Pantalón resistente hecho de tela mezclilla' },
        { word: 'SHORT', clue: 'Pantalón corto ideal para el calor del verano' },
        { word: 'FALDA', clue: 'Prenda que cae desde la cintura hacia abajo' },
        { word: 'VESTIDO', clue: 'Prenda femenina de una sola pieza' },
        { word: 'TRAJE', clue: 'Conjunto formal de chaqueta y pantalón o falda' },
        { word: 'PIJAMA', clue: 'Ropa cómoda usada especialmente para dormir' },
        { word: 'BIKINI', clue: 'Traje de baño de dos piezas' },
        { word: 'CALCETIN', clue: 'Prenda que cubre el pie dentro del zapato' },
        { word: 'ZAPATO', clue: 'Calzado clásico que protege el pie' },
        { word: 'ZAPATILLA', clue: 'Calzado deportivo cómodo con suela flexible' },
        { word: 'BOTA', clue: 'Calzado alto que cubre el tobillo o la pantorrilla' },
        { word: 'SANDALIA', clue: 'Calzado abierto y fresco para el verano' },
        { word: 'TACON', clue: 'Elevación trasera en zapatos elegantes' },
        { word: 'PANTUFLA', clue: 'Calzado suave y cómodo para andar en casa' },
        { word: 'SOMBRERO', clue: 'Accesorio con ala que cubre la cabeza' },
        { word: 'GORRO', clue: 'Prenda tejida que abriga la cabeza en invierno' },
        { word: 'BOINA', clue: 'Gorra plana y redonda de estilo clásico' },
        { word: 'BUFANDA', clue: 'Tira larga de tela o lana que abriga el cuello' },
        { word: 'PAÑUELO', clue: 'Tela cuadrada ligera que se lleva al cuello o bolsillo' },
        { word: 'GUANTE', clue: 'Prenda que protege las manos y dedos del frío' },
        { word: 'CINTURON', clue: 'Correa con hebilla que ajusta el pantalón' },
        { word: 'CORBATA', clue: 'Tira elegante de tela que se anuda en el cuello' },
        { word: 'CARTERA', clue: 'Bolso femenino para llevar objetos personales' },
        { word: 'MOCHILA', clue: 'Bolso con dos tirantes que se lleva en la espalda' },
        { word: 'BILLETERA', clue: 'Estuche pequeño donde se guardan billetes y tarjetas' },
        { word: 'LENTES', clue: 'Accesorio con cristales para ver mejor o proteger del sol' },
        { word: 'PULSERA', clue: 'Adorno circular que se lleva en la muñeca' },
        { word: 'COLLAR', clue: 'Joya o adorno que rodea el cuello' },
        { word: 'ANILLO', clue: 'Aro pequeño que se usa en los dedos' },
        { word: 'PARAGUAS', clue: 'Accesorio plegable que protege de la lluvia' },
      ],
    },
    tecnologia: {
      id: 'tecnologia',
      label: 'Tecnología',
      emoji: '💻',
      entries: [
        { word: 'CELULAR', clue: 'Teléfono móvil inteligente que cabe en el bolsillo' },
        { word: 'TABLET', clue: 'Pantalla táctil portátil más grande que un celular' },
        { word: 'NOTEBOOK', clue: 'Computador portátil plegable' },
        { word: 'PANTALLA', clue: 'Superficie luminosa donde vemos imágenes y texto' },
        { word: 'TECLADO', clue: 'Dispositivo con teclas para escribir en un computador' },
        { word: 'MOUSE', clue: 'Dispositivo que mueve el cursor en la pantalla' },
        { word: 'CABLE', clue: 'Cordón conductor que transmite energía o datos' },
        { word: 'CARGADOR', clue: 'Accesorio que recarga la batería de un dispositivo' },
        { word: 'BATERIA', clue: 'Componente que almacena energía portátil' },
        { word: 'WIFI', clue: 'Tecnología inalámbrica para conectarse a internet' },
        { word: 'INTERNET', clue: 'Red mundial que conecta millones de dispositivos' },
        { word: 'CORREO', clue: 'Mensaje digital enviado por internet' },
        { word: 'NUBE', clue: 'Espacio en internet donde se guardan archivos y fotos' },
        { word: 'ARCHIVO', clue: 'Documento, foto o video guardado en un equipo' },
        { word: 'CARPETA', clue: 'Contenedor digital que agrupa varios archivos' },
        { word: 'CLAVE', clue: 'Código secreto que protege una cuenta' },
        { word: 'PERFIL', clue: 'Página personal de un usuario en una red social' },
        { word: 'ENLACE', clue: 'Texto o botón que te lleva a otra página web' },
        { word: 'VIDEO', clue: 'Grabación digital de imágenes en movimiento' },
        { word: 'AUDIO', clue: 'Archivo o señal de sonido digital' },
        { word: 'PARLANTE', clue: 'Dispositivo que reproduce música o sonido en voz alta' },
        { word: 'AUDIFONO', clue: 'Accesorio personal para escuchar música en los oídos' },
        { word: 'MICROFONO', clue: 'Dispositivo que capta la voz para llamadas o grabaciones' },
        { word: 'IMPRESORA', clue: 'Máquina que pasa documentos digitales al papel' },
        { word: 'ESCANER', clue: 'Aparato que digitaliza documentos físicos' },
        { word: 'ROBOT', clue: 'Máquina programable capaz de realizar tareas' },
        { word: 'DRON', clue: 'Vehículo aéreo pequeño controlado a distancia' },
        { word: 'SATELITE', clue: 'Equipo en órbita que transmite señales de GPS o TV' },
        { word: 'ANTENA', clue: 'Dispositivo metálico que capta o emite ondas' },
        { word: 'SENSOR', clue: 'Componente que detecta luz, movimiento o temperatura' },
        { word: 'CHIP', clue: 'Pequeño circuito electrónico cerebro de los dispositivos' },
        { word: 'MEMORIA', clue: 'Capacidad de un equipo para almacenar información' },
        { word: 'CODIGO', clue: 'Instrucciones escritas para crear programas o apps' },
        { word: 'CONSOLA', clue: 'Equipo dedicado a jugar videojuegos en la tele' },
        { word: 'CONTROL', clue: 'Mando inalámbrico para manejar la tele o videojuegos' },
        { word: 'SISTEMA', clue: 'Conjunto de programas que hacen funcionar un dispositivo' },
        { word: 'VENTANA', clue: 'Recuadro abierto en pantalla con una aplicación' },
        { word: 'ICONO', clue: 'Pequeña imagen que representa una app o botón' },
        { word: 'MENSAJE', clue: 'Texto corto enviado por chat' },
        { word: 'LLAMADA', clue: 'Comunicación por voz entre dos teléfonos' },
      ],
    },
    cine_fantasia: {
      id: 'cine_fantasia',
      label: 'Cine y fantasía',
      emoji: '🎬',
      entries: [
        { word: 'PELICULA', clue: 'Historia filmada que se proyecta en el cine' },
        { word: 'SERIE', clue: 'Historia televisiva dividida en varios capítulos' },
        { word: 'ESCENA', clue: 'Parte o momento concreto de una película' },
        { word: 'GUION', clue: 'Texto con los diálogos y acciones de una película' },
        { word: 'ESTRENO', clue: 'Primera exhibición pública de una película nueva' },
        { word: 'COMEDIA', clue: 'Género cinematográfico pensado para hacer reír' },
        { word: 'DRAMA', clue: 'Género emotivo centrado en conflictos humanos' },
        { word: 'TERROR', clue: 'Género de películas hechas para dar susto' },
        { word: 'ACCION', clue: 'Género lleno de persecuciones y adrenalina' },
        { word: 'ROMANCE', clue: 'Historia centrada en el amor entre sus protagonistas' },
        { word: 'AVENTURA', clue: 'Viaje emocionante lleno de desafíos y descubrimientos' },
        { word: 'HEROE', clue: 'Personaje valiente que protege a los demás' },
        { word: 'VILLANO', clue: 'Personaje malvado que se opone al protagonista' },
        { word: 'PRINCESA', clue: 'Hija de reyes en muchos cuentos clásicos' },
        { word: 'PRINCIPE', clue: 'Hijo del rey en historias y leyendas' },
        { word: 'REY', clue: 'Monarca que lleva corona y gobierna un reino' },
        { word: 'REINA', clue: 'Soberana que gobierna un reino' },
        { word: 'CASTILLO', clue: 'Fortaleza gigante con torres donde viven reyes' },
        { word: 'DRAGON', clue: 'Criatura mítica gigante con alas que escupe fuego' },
        { word: 'MAGIA', clue: 'Poder fantástico capaz de realizar hechizos' },
        { word: 'MAGO', clue: 'Personaje sabio que hace hechizos con varita' },
        { word: 'HADA', clue: 'Ser diminuto y luminoso con alas mágicas' },
        { word: 'DUENDE', clue: 'Criatura pequeña y traviesa de los bosques mágicos' },
        { word: 'SIRENA', clue: 'Ser mitológico marino con cola de pez' },
        { word: 'UNICORNIO', clue: 'Caballo blanco legendario con un cuerno en la frente' },
        { word: 'PIRATA', clue: 'Navegante aventurero que busca tesoros en el mar' },
        { word: 'TESORO', clue: 'Cofre lleno de monedas de oro y joyas escondidas' },
        { word: 'ESPADA', clue: 'Arma antigua de hoja larga usada por caballeros' },
        { word: 'ESCUDO', clue: 'Protección que llevaban los guerreros en el brazo' },
        { word: 'CORONA', clue: 'Aro de oro y gemas que llevan los reyes' },
        { word: 'HECHIZO', clue: 'Encantamiento mágico pronunciado por un mago' },
        { word: 'POCION', clue: 'Bebida mágica preparada en un caldero' },
        { word: 'PORTAL', clue: 'Puerta mágica que conecta dos mundos distintos' },
        { word: 'LEYENDA', clue: 'Relato antiguo transmitido de generación en generación' },
        { word: 'CUENTO', clue: 'Narración breve de ficción, a menudo con moraleja' },
        { word: 'FABULA', clue: 'Relato corto protagonizado por animales que hablan' },
        { word: 'PALOMITAS', clue: 'Maíz inflado clásico para comer viendo una película' },
        { word: 'BUTACA', clue: 'Asiento cómodo en una sala de cine o teatro' },
        { word: 'OSCAR', clue: 'Famosa estatuilla dorada que premia al cine' },
        { word: 'TRAMA', clue: 'Hilo principal de acontecimientos en una historia' },
      ],
    },
    cultura: {
      id: 'cultura',
      label: 'Cultura y escuela',
      emoji: '📚',
      entries: [
        { word: 'LIBRO', clue: 'Conjunto de páginas impresas y encuadernadas para leer' },
        { word: 'CUADERNO', clue: 'Libreta con hojas rayadas o cuadriculadas para escribir' },
        { word: 'LAPIZ', clue: 'Útil escolar con mina de grafito para escribir o dibujar' },
        { word: 'GOMA', clue: 'Útil escolar que sirve para borrar lo escrito con lápiz' },
        { word: 'REGLA', clue: 'Instrumento recto graduado para medir y trazar líneas' },
        { word: 'TIJERA', clue: 'Herramienta de dos hojas usada para cortar papel' },
        { word: 'ESTUCHE', clue: 'Bolso pequeño donde se guardan lápices y gomas' },
        { word: 'PIZARRA', clue: 'Tablero grande en la sala donde escribe el profesor' },
        { word: 'TIZA', clue: 'Barrita blanca usada para escribir en pizarras antiguas' },
        { word: 'PLUMON', clue: 'Marcador de tinta para escribir en pizarra blanca' },
        { word: 'AULA', clue: 'Sala de clases donde estudian los alumnos' },
        { word: 'COLEGIO', clue: 'Institución donde niños y jóvenes estudian' },
        { word: 'RECREO', clue: 'Pausa entre clases para descansar y jugar' },
        { word: 'TAREA', clue: 'Trabajo escolar que se hace en casa' },
        { word: 'EXAMEN', clue: 'Prueba para evaluar lo aprendido' },
        { word: 'NOTA', clue: 'Calificación numérica obtenida en una evaluación' },
        { word: 'DIPLOMA', clue: 'Certificado oficial que acredita un logro o título' },
        { word: 'HISTORIA', clue: 'Asignatura que estudia los hechos del pasado' },
        { word: 'IDIOMA', clue: 'Lengua que habla un país o comunidad' },
        { word: 'PALABRA', clue: 'Conjunto de letras con significado propio' },
        { word: 'FRASE', clue: 'Conjunto de palabras que expresan una idea' },
        { word: 'VERBO', clue: 'Palabra que indica una acción, como correr o amar' },
        { word: 'VOCAL', clue: 'Cada una de las cinco letras A, E, I, O, U' },
        { word: 'SILABA', clue: 'Cada golpe de voz en que se divide una palabra' },
        { word: 'ACENTO', clue: 'Mayor fuerza de voz en una sílaba' },
        { word: 'CUADRO', clue: 'Esquema o tabla que resume información' },
        { word: 'SUMA', clue: 'Operación matemática que añade cantidades' },
        { word: 'RESTA', clue: 'Operación matemática que quita una cantidad a otra' },
        { word: 'NUMERO', clue: 'Símbolo matemático que expresa una cantidad' },
        { word: 'CIRCULO', clue: 'Figura geométrica perfectamente redonda' },
        { word: 'ANGULO', clue: 'Abertura formada por dos líneas que se unen' },
        { word: 'ATLAS', clue: 'Libro lleno de mapas geográficos del mundo' },
        { word: 'GLOBO', clue: 'Esfera giratoria que representa el planeta Tierra' },
        { word: 'LECTURA', clue: 'Hábito enriquecedor de leer libros o textos' },
        { word: 'CAPITULO', clue: 'Cada sección numerada en que se divide un libro' },
        { word: 'AUTOR', clue: 'Persona que escribe una obra literaria' },
        { word: 'INDICE', clue: 'Lista ordenada de los temas al inicio o final de un libro' },
        { word: 'PORTADA', clue: 'Tapa frontal con el título de un libro' },
        { word: 'RIMA', clue: 'Coincidencia de sonidos al final de dos versos' },
        { word: 'SABER', clue: 'Conocimiento adquirido mediante el estudio y la experiencia' },
      ],
    },
    emociones: {
      id: 'emociones',
      label: 'Emociones y valores',
      emoji: '💖',
      entries: [
        { word: 'AMOR', clue: 'Sentimiento profundo de cariño y afecto hacia alguien' },
        { word: 'ALEGRIA', clue: 'Emoción luminosa que nos hace sonreír' },
        { word: 'CALMA', clue: 'Estado de tranquilidad y serenidad interior' },
        { word: 'PAZ', clue: 'Armonía y ausencia de conflictos' },
        { word: 'TERNURA', clue: 'Dulzura y delicadeza al tratar a alguien querido' },
        { word: 'CARIÑO', clue: 'Afecto cálido y cercano hacia otra persona' },
        { word: 'ABRAZO', clue: 'Gesto de rodear con los brazos para dar afecto' },
        { word: 'BESO', clue: 'Muestra de amor dada con los labios' },
        { word: 'SONRISA', clue: 'Expresión feliz que ilumina el rostro' },
        { word: 'RISA', clue: 'Sonido alegre que surge cuando algo nos divierte' },
        { word: 'AMISTAD', clue: 'Vínculo sincero de afecto entre amigos' },
        { word: 'RESPETO', clue: 'Consideración y valoración hacia los demás' },
        { word: 'BONDAD', clue: 'Cualidad de hacer el bien con el corazón' },
        { word: 'EMPATIA', clue: 'Capacidad de ponerse en el lugar del otro' },
        { word: 'GRATITUD', clue: 'Sentimiento de agradecimiento por lo recibido' },
        { word: 'LEALTAD', clue: 'Fidelidad y compromiso sincero con alguien' },
        { word: 'VERDAD', clue: 'Sinceridad y coincidencia con la realidad' },
        { word: 'JUSTICIA', clue: 'Valor de dar a cada persona lo que corresponde' },
        { word: 'LIBERTAD', clue: 'Derecho a elegir y actuar con autonomía' },
        { word: 'VALENTIA', clue: 'Fuerza de ánimo para enfrentar el miedo' },
        { word: 'CORAJE', clue: 'Determinación y valor frente a las dificultades' },
        { word: 'ESPERANZA', clue: 'Confianza en que vendrán cosas buenas' },
        { word: 'ILUSION', clue: 'Entusiasmo bonito por algo que se espera' },
        { word: 'SUEÑO', clue: 'Deseo grande o meta que anhelamos cumplir' },
        { word: 'ORGULLO', clue: 'Satisfacción sana por un logro propio o ajeno' },
        { word: 'ASOMBRO', clue: 'Sorpresa grande ante algo maravilloso' },
        { word: 'SORPRESA', clue: 'Emoción que provoca un acontecimiento inesperado' },
        { word: 'ENCANTO', clue: 'Atractivo especial que enamora o fascina' },
        { word: 'MAGIA', clue: 'Chispa especial que hace inolvidable un momento' },
        { word: 'DULZURA', clue: 'Suavidad y amabilidad en el trato' },
        { word: 'PACIENCIA', clue: 'Capacidad de esperar con serenidad sin desesperarse' },
        { word: 'HUMILDAD', clue: 'Sencillez al reconocer logros y errores' },
        { word: 'PERDON', clue: 'Acto generoso de soltar el rencor' },
        { word: 'CONFIANZA', clue: 'Seguridad y fe firme en otra persona' },
        { word: 'ARMONIA', clue: 'Equilibrio agradable entre personas o cosas' },
        { word: 'APOYO', clue: 'Ayuda y respaldo en momentos importantes' },
        { word: 'UNION', clue: 'Lazo que mantiene juntas a las personas' },
        { word: 'DETALLE', clue: 'Pequeño gesto atento que alegra el día' },
        { word: 'RECUERDO', clue: 'Memoria bonita que guardamos en el corazón' },
        { word: 'FELIZ', clue: 'Persona que siente dicha y plenitud' },
      ],
    },
  };

  function normalizeWord(word) {
    return word
      .trim()
      .toUpperCase()
      .replace(/[ÁÀÄÂ]/g, 'A')
      .replace(/[ÉÈËÊ]/g, 'E')
      .replace(/[ÍÌÏÎ]/g, 'I')
      .replace(/[ÓÒÖÔ]/g, 'O')
      .replace(/[ÚÙÜÛ]/g, 'U')
      .replace(/[^A-ZÑ]/g, '');
  }

  function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function canPlaceWord(board, word, row, col, dir, size) {
    const dr = dir === 'V' ? 1 : 0;
    const dc = dir === 'H' ? 1 : 0;
    const len = word.length;

    const endR = row + dr * (len - 1);
    const endC = col + dc * (len - 1);
    if (row < 0 || col < 0 || endR >= size || endC >= size) return null;

    // Celda anterior y posterior deben estar vacías
    const prevR = row - dr;
    const prevC = col - dc;
    if (prevR >= 0 && prevC >= 0 && board[prevR][prevC] !== null) return null;

    const nextR = endR + dr;
    const nextC = endC + dc;
    if (nextR < size && nextC < size && board[nextR][nextC] !== null) return null;

    let intersections = 0;

    for (let i = 0; i < len; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = board[r][c];

      if (existing !== null) {
        if (existing !== word[i]) return null;
        intersections++;
      } else {
        // Si la celda está vacía, no puede tocar letras paralelas a los lados
        if (dir === 'H') {
          if (r > 0 && board[r - 1][c] !== null) return null;
          if (r + 1 < size && board[r + 1][c] !== null) return null;
        } else {
          if (c > 0 && board[r][c - 1] !== null) return null;
          if (c + 1 < size && board[r][c + 1] !== null) return null;
        }
      }
    }

    return { row, col, dir, intersections };
  }

  function placeWordOnBoard(board, word, row, col, dir) {
    const dr = dir === 'V' ? 1 : 0;
    const dc = dir === 'H' ? 1 : 0;
    for (let i = 0; i < word.length; i++) {
      board[row + dr * i][col + dc * i] = word[i];
    }
  }

  function buildCandidateCrossword(pool, targetCount) {
    const size = MAX_GRID;
    const board = Array.from({ length: size }, () => Array(size).fill(null));
    const placed = [];

    // Elegir palabra inicial de largo medio/largo en el centro
    const first = pool[0];
    const startRow = Math.floor(size / 2);
    const startCol = Math.floor((size - first.clean.length) / 2);
    placeWordOnBoard(board, first.clean, startRow, startCol, 'H');
    placed.push({ ...first, row: startRow, col: startCol, dir: 'H' });

    const remaining = pool.slice(1);
    let progress = true;

    while (placed.length < targetCount && progress) {
      progress = false;

      for (let idx = 0; idx < remaining.length && placed.length < targetCount; idx++) {
        const entry = remaining[idx];
        const word = entry.clean;
        const candidates = [];

        // Buscar cruces con letras ya presentes en el tablero
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cellChar = board[r][c];
            if (cellChar === null) continue;

            for (let i = 0; i < word.length; i++) {
              if (word[i] !== cellChar) continue;

              // Intentar Horizontal
              const hCand = canPlaceWord(board, word, r, c - i, 'H', size);
              if (hCand && hCand.intersections >= 1) {
                candidates.push(hCand);
              }
              // Intentar Vertical
              const vCand = canPlaceWord(board, word, r - i, c, 'V', size);
              if (vCand && vCand.intersections >= 1) {
                candidates.push(vCand);
              }
            }
          }
        }

        if (candidates.length > 0) {
          // Preferir más cruces y equilibrio entre horizontales y verticales
          const hCount = placed.filter((p) => p.dir === 'H').length;
          const vCount = placed.length - hCount;
          const preferredDir = vCount <= hCount ? 'V' : 'H';

          candidates.sort((a, b) => {
            const scoreA =
              a.intersections * 3 + (a.dir === preferredDir ? 1.5 : 0) + Math.random();
            const scoreB =
              b.intersections * 3 + (b.dir === preferredDir ? 1.5 : 0) + Math.random();
            return scoreB - scoreA;
          });

          const chosen = candidates[0];
          placeWordOnBoard(board, word, chosen.row, chosen.col, chosen.dir);
          placed.push({ ...entry, row: chosen.row, col: chosen.col, dir: chosen.dir });
          remaining.splice(idx, 1);
          idx--;
          progress = true;
        }
      }
    }

    return { board, placed };
  }

  function finalizeCrossword(themeId, board, placed, cycleReset) {
    // Recortar el tablero al rectángulo mínimo usado
    let minR = MAX_GRID;
    let maxR = -1;
    let minC = MAX_GRID;
    let maxC = -1;

    for (let r = 0; r < MAX_GRID; r++) {
      for (let c = 0; c < MAX_GRID; c++) {
        if (board[r][c] !== null) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }

    const rows = maxR - minR + 1;
    const cols = maxC - minC + 1;
    const solution = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => board[minR + r][minC + c])
    );

    // Ajustar coordenadas de palabras y asignar numeración clásica (de arriba a abajo, izq a der)
    const adjusted = placed.map((p) => ({
      clean: p.clean,
      clue: p.clue,
      dir: p.dir,
      row: p.row - minR,
      col: p.col - minC,
    }));

    const startNumbers = new Map();
    let nextNum = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const startsHere = adjusted.some((w) => w.row === r && w.col === c);
        if (startsHere) {
          startNumbers.set(`${r},${c}`, nextNum++);
        }
      }
    }

    const words = adjusted.map((w) => {
      const number = startNumbers.get(`${w.row},${w.col}`);
      const dr = w.dir === 'V' ? 1 : 0;
      const dc = w.dir === 'H' ? 1 : 0;
      const cells = [];
      for (let i = 0; i < w.clean.length; i++) {
        cells.push({ row: w.row + dr * i, col: w.col + dc * i });
      }
      return {
        id: `${number}${w.dir}`,
        number,
        dir: w.dir,
        clean: w.clean,
        clue: w.clue,
        row: w.row,
        col: w.col,
        cells,
      };
    });

    words.sort((a, b) => a.number - b.number || (a.dir === 'H' ? -1 : 1));

    return {
      themeId,
      rows,
      cols,
      solution,
      words,
      cycleReset,
    };
  }

  /**
   * Genera un crucigrama conectado de ~12 palabras para la temática indicada,
   * priorizando palabras que no estén en `excludeCleanIds`.
   */
  function generatePuzzle(themeId = 'comidas', excludeCleanIds = []) {
    const theme = THEMES[themeId] || THEMES.comidas;
    const excludedSet = new Set(excludeCleanIds);

    const allEntries = theme.entries.map((e) => ({
      clean: normalizeWord(e.word),
      clue: e.clue,
    }));

    const fresh = allEntries.filter((e) => !excludedSet.has(e.clean));
    const used = allEntries.filter((e) => excludedSet.has(e.clean));
    const cycleReset = fresh.length < TARGET_WORDS;

    let best = null;

    for (let attempt = 0; attempt < 40; attempt++) {
      const orderedPool = [...shuffle(fresh), ...shuffle(used)];
      const candidate = buildCandidateCrossword(orderedPool, TARGET_WORDS);
      if (!best || candidate.placed.length > best.placed.length) {
        best = candidate;
      }
      if (best.placed.length >= TARGET_WORDS) break;
    }

    return finalizeCrossword(theme.id, best.board, best.placed, cycleReset);
  }

  return {
    THEMES,
    TARGET_WORDS,
    normalizeWord,
    generatePuzzle,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CrosswordEngine;
}
