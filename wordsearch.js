/**
 * Motor de Sopa de Letras en español:
 * 8 temáticas con 90 palabras cada una (720 palabras en total),
 * selección inteligente sin repetir palabras entre partidas consecutivas,
 * generación en cuadrícula 18x18 con cruces y validación en 8 direcciones.
 */

const WordSearchEngine = (() => {
  const GRID_SIZE = 18;
  const WORDS_PER_GAME = 30;

  // Frecuencia aproximada de letras en español para rellenar espacios vacíos
  const SPANISH_FILL_LETTERS =
    'AAAAAAAAAEEEEEEEEEEIIIIIOOOOOOOUUUSSSSRRRRNNNNLLLLDDDDCCCCTTTTMMMPPPBBGGVVHHFFYYQJZNÑ';

  const DIRECTIONS = [
    { dr: 0, dc: 1 },   // Horizontal →
    { dr: 0, dc: -1 },  // Horizontal ←
    { dr: 1, dc: 0 },   // Vertical ↓
    { dr: -1, dc: 0 },  // Vertical ↑
    { dr: 1, dc: 1 },   // Diagonal ↘
    { dr: 1, dc: -1 },  // Diagonal ↙
    { dr: -1, dc: 1 },  // Diagonal ↗
    { dr: -1, dc: -1 }, // Diagonal ↖
  ];

  const THEMES = {
    frutas_verduras: {
      id: 'frutas_verduras',
      label: 'Frutas y verduras',
      emoji: '🍎',
      words: [
        'Manzana', 'Plátano', 'Naranja', 'Frutilla', 'Sandía',
        'Melón', 'Durazno', 'Cereza', 'Ciruela', 'Mango',
        'Papaya', 'Piña', 'Kiwi', 'Uva', 'Pera',
        'Limón', 'Palta', 'Tomate', 'Lechuga', 'Zanahoria',
        'Cebolla', 'Pepino', 'Brócoli', 'Espinaca', 'Zapallo',
        'Berenjena', 'Pimiento', 'Rábano', 'Apio', 'Choclo',
        'Mandarina', 'Pomelo', 'Frambuesa', 'Arándano', 'Mora',
        'Guinda', 'Damasco', 'Higo', 'Granada', 'Maracuyá',
        'Chirimoya', 'Lúcuma', 'Tuna', 'Membrillo', 'Níspero',
        'Coco', 'Guayaba', 'Lima', 'Caqui', 'Nectarina',
        'Grosella', 'Dátil', 'Pasa', 'Almendro', 'Castaña',
        'Avellana', 'Pistacho', 'Nuez', 'Maní', 'Aceituna',
        'Papa', 'Camote', 'Acelga', 'Repollo', 'Coliflor',
        'Alcachofa', 'Espárrago', 'Betarraga', 'Nabo', 'Puerro',
        'Ajo', 'Jengibre', 'Perejil', 'Cilantro', 'Albahaca',
        'Rúcula', 'Berro', 'Endivia', 'Hinojo', 'Calabacín',
        'Poroto', 'Lenteja', 'Garbanzo', 'Arveja', 'Haba',
        'Champiñón', 'Seta', 'Trufa', 'Ají', 'Rabanito',
      ],
    },
    hobbies: {
      id: 'hobbies',
      label: 'Hobbies',
      emoji: '🎨',
      words: [
        'Pintura', 'Lectura', 'Fotografía', 'Jardinería', 'Cocina',
        'Tejido', 'Bordado', 'Ajedrez', 'Música', 'Baile',
        'Yoga', 'Natación', 'Senderismo', 'Ciclismo', 'Escritura',
        'Cerámica', 'Origami', 'Cine', 'Teatro', 'Viajes',
        'Acampar', 'Pesca', 'Patinaje', 'Dibujo', 'Canto',
        'Guitarra', 'Piano', 'Costura', 'Astronomía', 'Bricolaje',
        'Acuarela', 'Escultura', 'Caligrafía', 'Collage', 'Crochet',
        'Macramé', 'Alfarería', 'Repostería', 'Panadería', 'Coctelería',
        'Barismo', 'Poesía', 'Novela', 'Cómic', 'Manga',
        'Podcast', 'Batería', 'Violín', 'Ukelele', 'Flauta',
        'Karaoke', 'Pilates', 'Running', 'Escalada', 'Surf',
        'Kayak', 'Buceo', 'Esquí', 'Snowboard', 'Tenis',
        'Pádel', 'Voleibol', 'Fútbol', 'Básquetbol', 'Boxeo',
        'Esgrima', 'Arquero', 'Golf', 'Boliche', 'Billar',
        'Dardos', 'Dominó', 'Cartas', 'Póker', 'Puzzles',
        'Sudoku', 'Crucigrama', 'Trivia', 'Magia', 'Malabares',
        'Filatelia', 'Botánica', 'Huerto', 'Bonsái', 'Acuario',
        'Meditación', 'Taichí', 'Zumba', 'Salsa', 'Tango',
      ],
    },
    hogar: {
      id: 'hogar',
      label: 'Cosas del hogar',
      emoji: '🏠',
      words: [
        'Sillón', 'Lámpara', 'Alfombra', 'Cortina', 'Espejo',
        'Almohada', 'Frazada', 'Sábana', 'Colchón', 'Ropero',
        'Escritorio', 'Estante', 'Velador', 'Cuadro', 'Florero',
        'Toalla', 'Cepillo', 'Jabonera', 'Taza', 'Plato',
        'Cuchara', 'Tenedor', 'Cuchillo', 'Sartén', 'Olla',
        'Tetera', 'Licuadora', 'Tostadora', 'Microondas', 'Escoba',
        'Sofá', 'Mesa', 'Silla', 'Banqueta', 'Cómoda',
        'Cajonera', 'Vitrina', 'Librero', 'Perchero', 'Zapatero',
        'Cama', 'Litera', 'Cuna', 'Cojín', 'Edredón',
        'Mantel', 'Servilleta', 'Individual', 'Vaso', 'Copa',
        'Jarra', 'Termo', 'Botella', 'Fuente', 'Bandeja',
        'Colador', 'Rallador', 'Batidora', 'Cafetera', 'Hervidor',
        'Horno', 'Cocina', 'Nevera', 'Congelador', 'Lavadora',
        'Secadora', 'Plancha', 'Aspiradora', 'Trapeador', 'Balde',
        'Esponja', 'Detergente', 'Basurero', 'Recogedor', 'Plumero',
        'Reloj', 'Calendario', 'Vela', 'Candelabro', 'Macetero',
        'Persiana', 'Biombo', 'Puerta', 'Ventana', 'Timbre',
        'Llave', 'Candado', 'Enchufe', 'Ventilador', 'Estufa',
      ],
    },
    animales: {
      id: 'animales',
      label: 'Animales',
      emoji: '🐾',
      words: [
        'Perro', 'Gato', 'Conejo', 'Caballo', 'Elefante',
        'Jirafa', 'León', 'Tigre', 'Delfín', 'Ballena',
        'Pingüino', 'Tortuga', 'Mariposa', 'Colibrí', 'Búho',
        'Águila', 'Zorro', 'Lobo', 'Oso', 'Koala',
        'Canguro', 'Panda', 'Flamenco', 'Tucán', 'Pulpo',
        'Medusa', 'Ardilla', 'Erizo', 'Nutria', 'Ciervo',
        'Puma', 'Jaguar', 'Leopardo', 'Guepardo', 'Pantera',
        'Hiena', 'Chacal', 'Cebra', 'Hipopótamo', 'Rinoceronte',
        'Camello', 'Dromedario', 'Llama', 'Alpaca', 'Vicuña',
        'Guanaco', 'Cóndor', 'Halcón', 'Gaviota', 'Pelícano',
        'Cisne', 'Pato', 'Ganso', 'Loro', 'Cacatúa',
        'Canario', 'Gorrión', 'Paloma', 'Cuervo', 'Pavo',
        'Gallina', 'Gallo', 'Vaca', 'Toro', 'Oveja',
        'Cabra', 'Cerdo', 'Burro', 'Ratón', 'Hámster',
        'Castor', 'Mapache', 'Tejón', 'Hurón', 'Comadreja',
        'Mono', 'Gorila', 'Chimpancé', 'Orangután', 'Lémur',
        'Foca', 'Morsa', 'Tiburón', 'Mantarraya', 'Cangrejo',
        'Langosta', 'Camarón', 'Caballito', 'Estrella', 'Cocodrilo',
      ],
    },
    paises: {
      id: 'paises',
      label: 'Países y ciudades',
      emoji: '🌍',
      words: [
        'Chile', 'Argentina', 'Perú', 'Brasil', 'Colombia',
        'México', 'España', 'Francia', 'Italia', 'Japón',
        'Grecia', 'Egipto', 'Canadá', 'Australia', 'Portugal',
        'Suiza', 'Suecia', 'Noruega', 'Irlanda', 'Islandia',
        'Corea', 'Tailandia', 'Marruecos', 'Turquía', 'Croacia',
        'Austria', 'Holanda', 'Bélgica', 'Uruguay', 'Ecuador',
        'Bolivia', 'Paraguay', 'Venezuela', 'Panamá', 'Cuba',
        'Jamaica', 'Alemania', 'Polonia', 'Hungría', 'Rumania',
        'Bulgaria', 'Finlandia', 'Dinamarca', 'Escocia', 'Gales',
        'Rusia', 'Ucrania', 'India', 'China', 'Vietnam',
        'Indonesia', 'Filipinas', 'Malasia', 'Singapur', 'Nepal',
        'Kenia', 'Tanzania', 'Sudáfrica', 'Túnez', 'Jordania',
        'Santiago', 'Valparaíso', 'Buenosaires', 'Lima', 'Cusco',
        'Bogotá', 'Cartagena', 'Madrid', 'Barcelona', 'Sevilla',
        'París', 'Lyon', 'Roma', 'Venecia', 'Florencia',
        'Milán', 'Lisboa', 'Oporto', 'Londres', 'Dublín',
        'Berlín', 'Múnich', 'Viena', 'Praga', 'Atenas',
        'Estambul', 'Tokio', 'Kioto', 'Seúl', 'Sídney',
      ],
    },
    comidas: {
      id: 'comidas',
      label: 'Comidas y postres',
      emoji: '🍰',
      words: [
        'Pizza', 'Pasta', 'Lasaña', 'Empanada', 'Hamburguesa',
        'Ensalada', 'Sopa', 'Arroz', 'Tacos', 'Sushi',
        'Paella', 'Ravioles', 'Ñoquis', 'Tortilla', 'Panqueque',
        'Brownie', 'Helado', 'Flan', 'Tiramisú', 'Alfajor',
        'Galleta', 'Queque', 'Dona', 'Churros', 'Waffle',
        'Crepe', 'Mousse', 'Merengue', 'Chocolate', 'Ceviche',
        'Cazuela', 'Humita', 'Pastel', 'Charquicán', 'Carbonada',
        'Asado', 'Milanesa', 'Churrasco', 'Completo', 'Sándwich',
        'Burrito', 'Quesadilla', 'Nachos', 'Guacamole', 'Arepa',
        'Cachapa', 'Tamal', 'Ramen', 'Gyoza', 'Tempura',
        'Curry', 'Risotto', 'Focaccia', 'Calzone', 'Canelones',
        'Espagueti', 'Macarrones', 'Couscous', 'Falafel', 'Hummus',
        'Kebab', 'Croqueta', 'Gazpacho', 'Fabada', 'Guiso',
        'Estofado', 'Polenta', 'Puré', 'Omelette', 'Quiche',
        'Croissant', 'Brioche', 'Magdalena', 'Muffin', 'Cupcake',
        'Cheesecake', 'Pay', 'Tarta', 'Bizcocho', 'Berlín',
        'Sopaipilla', 'Calzón', 'Picarón', 'Mazamorra', 'Natilla',
        'Pudín', 'Gelatina', 'Sorbete', 'Paleta', 'Turrón',
      ],
    },
    naturaleza: {
      id: 'naturaleza',
      label: 'Naturaleza',
      emoji: '🌿',
      words: [
        'Montaña', 'Volcán', 'Cordillera', 'Valle', 'Colina',
        'Meseta', 'Desierto', 'Duna', 'Oasis', 'Selva',
        'Bosque', 'Pradera', 'Sabana', 'Tundra', 'Glaciar',
        'Iceberg', 'Océano', 'Mar', 'Playa', 'Costa',
        'Isla', 'Península', 'Bahía', 'Golfo', 'Acantilado',
        'Río', 'Arroyo', 'Cascada', 'Catarata', 'Lago',
        'Laguna', 'Pantano', 'Estero', 'Manantial', 'Cueva',
        'Gruta', 'Cañón', 'Cráter', 'Roca', 'Piedra',
        'Arena', 'Barro', 'Tierra', 'Musgo', 'Helecho',
        'Árbol', 'Pino', 'Roble', 'Sauce', 'Alerce',
        'Araucaria', 'Palmera', 'Cactus', 'Arbusto', 'Pasto',
        'Flor', 'Rosa', 'Tulipán', 'Girasol', 'Margarita',
        'Orquídea', 'Lirio', 'Jazmín', 'Lavanda', 'Clavel',
        'Amapola', 'Violeta', 'Dalia', 'Hortensia', 'Peonía',
        'Sol', 'Luna', 'Estrella', 'Nube', 'Lluvia',
        'Tormenta', 'Trueno', 'Relámpago', 'Viento', 'Brisa',
        'Huracán', 'Tornado', 'Nieve', 'Granizo', 'Escarcha',
        'Niebla', 'Rocío', 'Arcoíris', 'Aurora', 'Eclipse',
      ],
    },
    ropa: {
      id: 'ropa',
      label: 'Ropa y moda',
      emoji: '👗',
      words: [
        'Camisa', 'Camiseta', 'Polera', 'Blusa', 'Top',
        'Suéter', 'Chaleco', 'Cárdigan', 'Polerón', 'Chaqueta',
        'Abrigo', 'Parka', 'Gabardina', 'Blazer', 'Poncho',
        'Capa', 'Pantalón', 'Jeans', 'Short', 'Bermuda',
        'Calza', 'Buzo', 'Falda', 'Minifalda', 'Vestido',
        'Enterito', 'Overol', 'Traje', 'Esmoquin', 'Túnica',
        'Pijama', 'Bata', 'Camisón', 'Bikini', 'Bañador',
        'Calcetín', 'Media', 'Panty', 'Zapato', 'Zapatilla',
        'Bota', 'Botín', 'Sandalia', 'Chala', 'Ojota',
        'Mocasín', 'Tacón', 'Pantufla', 'Alpargata', 'Zueco',
        'Sombrero', 'Gorro', 'Gorra', 'Boina', 'Visera',
        'Bufanda', 'Pañuelo', 'Fular', 'Chal', 'Cuello',
        'Guante', 'Mitón', 'Cinturón', 'Tirante', 'Corbata',
        'Humita', 'Cartera', 'Bolso', 'Mochila', 'Riñonera',
        'Maleta', 'Billetera', 'Monedero', 'Lentes', 'Gafas',
        'Reloj', 'Pulsera', 'Collar', 'Aro', 'Anillo',
        'Broche', 'Prendedor', 'Cintillo', 'Traba', 'Colets',
        'Paraguas', 'Abanico', 'Botón', 'Cierre', 'Bolsillo',
      ],
    },
    deportes: {
      id: 'deportes',
      label: 'Deportes',
      emoji: '⚽',
      words: [
        'Fútbol', 'Tenis', 'Pádel', 'Voleibol', 'Básquetbol',
        'Natación', 'Atletismo', 'Ciclismo', 'Boxeo', 'Karate',
        'Judo', 'Taekwondo', 'Esgrima', 'Gimnasia', 'Halterofilia',
        'Golf', 'Rugby', 'Hockey', 'Béisbol', 'Sóftbol',
        'Críquet', 'Balonmano', 'Waterpolo', 'Remo', 'Canotaje',
        'Vela', 'Surf', 'Windsurf', 'Kitesurf', 'Buceo',
        'Esquí', 'Snowboard', 'Patinaje', 'Escalada', 'Alpinismo',
        'Triatlón', 'Maratón', 'Carrera', 'Salto', 'Jabalina',
        'Disco', 'Martillo', 'Bala', 'Equitación', 'Polo',
        'Ajedrez', 'Boliche', 'Billar', 'Dardos', 'Arquero',
        'Tiro', 'Bádminton', 'Squash', 'Frontón', 'Pelota',
        'Balón', 'Raqueta', 'Arco', 'Cancha', 'Estadio',
        'Pista', 'Piscina', 'Ring', 'Tatami', 'Red',
        'Gol', 'Punto', 'Set', 'Partido', 'Torneo',
        'Liga', 'Copa', 'Medalla', 'Trofeo', 'Podio',
        'Árbitro', 'Entrenador', 'Capitán', 'Arquera', 'Delantero',
        'Defensa', 'Volante', 'Suplente', 'Equipo', 'Rival',
        'Empate', 'Victoria', 'Derrota', 'Récord', 'Olimpiada',
      ],
    },
    musica_arte: {
      id: 'musica_arte',
      label: 'Música y arte',
      emoji: '🎵',
      words: [
        'Guitarra', 'Piano', 'Violín', 'Batería', 'Flauta',
        'Trompeta', 'Saxofón', 'Clarinete', 'Oboe', 'Fagot',
        'Arpa', 'Chelo', 'Contrabajo', 'Ukelele', 'Charango',
        'Acordeón', 'Armónica', 'Teclado', 'Órgano', 'Bongó',
        'Conga', 'Timbal', 'Tambor', 'Platillo', 'Triángulo',
        'Xilófono', 'Marimba', 'Pandereta', 'Castañuela', 'Zampoña',
        'Quena', 'Laúd', 'Mandolina', 'Banjo', 'Tuba',
        'Trombón', 'Corno', 'Melodía', 'Armonía', 'Ritmo',
        'Compás', 'Tempo', 'Acorde', 'Escala', 'Nota',
        'Corchea', 'Partitura', 'Pentagrama', 'Clave', 'Sinfonía',
        'Ópera', 'Balada', 'Bolero', 'Cumbia', 'Cueca',
        'Salsa', 'Tango', 'Jazz', 'Blues', 'Rock',
        'Pop', 'Reggae', 'Folclore', 'Coro', 'Orquesta',
        'Banda', 'Solista', 'Cantante', 'Director', 'Compositor',
        'Concierto', 'Recital', 'Festival', 'Escenario', 'Micrófono',
        'Pintura', 'Escultura', 'Dibujo', 'Grabado', 'Mural',
        'Retrato', 'Paisaje', 'Bodegón', 'Lienzo', 'Pincel',
        'Paleta', 'Óleo', 'Acrílico', 'Acuarela', 'Museo',
      ],
    },
    profesiones: {
      id: 'profesiones',
      label: 'Profesiones',
      emoji: '💼',
      words: [
        'Médico', 'Enfermera', 'Dentista', 'Psicólogo', 'Kinesiólogo',
        'Nutricionista', 'Matrona', 'Farmacéutico', 'Veterinario', 'Cirujano',
        'Pediatra', 'Oftalmólogo', 'Profesor', 'Maestro', 'Educadora',
        'Rector', 'Bibliotecario', 'Abogado', 'Juez', 'Notario',
        'Fiscal', 'Contador', 'Auditor', 'Economista', 'Administrador',
        'Secretaria', 'Recepcionista', 'Ingeniero', 'Arquitecto', 'Constructor',
        'Albañil', 'Carpintero', 'Gasfíter', 'Electricista', 'Soldador',
        'Mecánico', 'Pintor', 'Jardinero', 'Paisajista', 'Agrónomo',
        'Biólogo', 'Químico', 'Físico', 'Astrónomo', 'Geólogo',
        'Historiador', 'Sociólogo', 'Antropólogo', 'Periodista', 'Locutor',
        'Fotógrafo', 'Camarógrafo', 'Diseñador', 'Ilustrador', 'Publicista',
        'Programador', 'Analista', 'Técnico', 'Chef', 'Cocinero',
        'Pastelero', 'Panadero', 'Mesero', 'Barista', 'Sommelier',
        'Piloto', 'Azafata', 'Capitán', 'Marinero', 'Chofer',
        'Taxista', 'Cartero', 'Bombero', 'Policía', 'Carabinero',
        'Detective', 'Guardia', 'Actor', 'Actriz', 'Bailarín',
        'Músico', 'Escritor', 'Traductor', 'Peluquero', 'Barbero',
        'Sastre', 'Modista', 'Zapatero', 'Joyero', 'Relojero',
      ],
    },
    viajes: {
      id: 'viajes',
      label: 'Viajes y transporte',
      emoji: '✈️',
      words: [
        'Avión', 'Avioneta', 'Helicóptero', 'Globo', 'Cohete',
        'Barco', 'Crucero', 'Velero', 'Yate', 'Lancha',
        'Bote', 'Canoa', 'Ferry', 'Submarino', 'Tren',
        'Metro', 'Tranvía', 'Bus', 'Micro', 'Colectivo',
        'Taxi', 'Auto', 'Camioneta', 'Furgón', 'Camión',
        'Moto', 'Scooter', 'Bicicleta', 'Triciclo', 'Patineta',
        'Teleférico', 'Funicular', 'Ascensor', 'Carreta', 'Trineo',
        'Aeropuerto', 'Terminal', 'Estación', 'Puerto', 'Muelle',
        'Andén', 'Pista', 'Hangar', 'Aduana', 'Migración',
        'Pasaporte', 'Visa', 'Boleto', 'Pasaje', 'Reserva',
        'Itinerario', 'Escala', 'Vuelo', 'Embarque', 'Aterrizaje',
        'Despegue', 'Maleta', 'Valija', 'Mochila', 'Equipaje',
        'Mapa', 'Brújula', 'Guía', 'Turista', 'Viajero',
        'Hotel', 'Hostal', 'Cabaña', 'Camping', 'Carpa',
        'Resort', 'Albergue', 'Playa', 'Montaña', 'Mirador',
        'Sendero', 'Ruta', 'Carretera', 'Autopista', 'Puente',
        'Túnel', 'Peaje', 'Faro', 'Frontera', 'Souvenir',
        'Postal', 'Cámara', 'Aventura', 'Excursión', 'Vacaciones',
      ],
    },
    salud: {
      id: 'salud',
      label: 'Cuerpo y salud',
      emoji: '🩺',
      words: [
        'Cabeza', 'Cara', 'Frente', 'Ceja', 'Pestaña',
        'Ojo', 'Nariz', 'Boca', 'Labio', 'Lengua',
        'Diente', 'Muela', 'Mentón', 'Mejilla', 'Oreja',
        'Cuello', 'Garganta', 'Hombro', 'Brazo', 'Codo',
        'Muñeca', 'Mano', 'Palma', 'Dedo', 'Uña',
        'Pecho', 'Torso', 'Espalda', 'Columna', 'Cintura',
        'Cadera', 'Abdomen', 'Ombligo', 'Pierna', 'Muslo',
        'Rodilla', 'Pantorrilla', 'Tobillo', 'Pie', 'Talón',
        'Planta', 'Piel', 'Pelo', 'Hueso', 'Cráneo',
        'Costilla', 'Fémur', 'Músculo', 'Tendón', 'Nervio',
        'Cerebro', 'Corazón', 'Pulmón', 'Hígado', 'Riñón',
        'Estómago', 'Intestino', 'Páncreas', 'Bazo', 'Vena',
        'Arteria', 'Sangre', 'Pulso', 'Latido', 'Respiro',
        'Salud', 'Energía', 'Sueño', 'Descanso', 'Higiene',
        'Vacuna', 'Receta', 'Remedio', 'Pastilla', 'Jarabe',
        'Pomada', 'Venda', 'Curita', 'Gasa', 'Alcohol',
        'Termómetro', 'Jeringa', 'Suero', 'Vitamina', 'Calcio',
        'Hierro', 'Clínica', 'Hospital', 'Consulta', 'Examen',
      ],
    },
    ciencia: {
      id: 'ciencia',
      label: 'Espacio y ciencia',
      emoji: '🌌',
      words: [
        'Universo', 'Galaxia', 'Nebulosa', 'Estrella', 'Sol',
        'Planeta', 'Mercurio', 'Venus', 'Tierra', 'Marte',
        'Júpiter', 'Saturno', 'Urano', 'Neptuno', 'Plutón',
        'Luna', 'Satélite', 'Asteroide', 'Cometa', 'Meteoro',
        'Órbita', 'Gravedad', 'Eclipse', 'Equinoccio', 'Solsticio',
        'Cosmos', 'Constelación', 'Zodíaco', 'Supernova', 'Quásar',
        'Telescopio', 'Cohete', 'Sonda', 'Astronauta', 'Estación',
        'Átomo', 'Molécula', 'Protón', 'Neutrón', 'Electrón',
        'Núcleo', 'Célula', 'Gen', 'Genoma', 'Cromosoma',
        'Proteína', 'Enzima', 'Bacteria', 'Virus', 'Hongo',
        'Microscopio', 'Probeta', 'Matraz', 'Pipeta', 'Balanza',
        'Imán', 'Brújula', 'Prisma', 'Lente', 'Láser',
        'Luz', 'Sonido', 'Onda', 'Energía', 'Fuerza',
        'Masa', 'Volumen', 'Densidad', 'Presión', 'Calor',
        'Fusión', 'Fisión', 'Reacción', 'Elemento', 'Oxígeno',
        'Hidrógeno', 'Carbono', 'Nitrógeno', 'Helio', 'Oro',
        'Plata', 'Cobre', 'Hierro', 'Litio', 'Silicio',
        'Fórmula', 'Teoría', 'Hipótesis', 'Experimento', 'Laboratorio',
      ],
    },
  };

  /**
   * Normaliza una palabra para la cuadrícula: mayúsculas, sin tildes/diéresis,
   * conservando la Ñ como letra válida en español.
   */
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

  function tryPlaceAllWords(wordEntries, size) {
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const placements = [];

    // Ordenar de más larga a más corta (con aleatoriedad entre igual longitud)
    const sorted = [...wordEntries].sort((a, b) => {
      if (b.clean.length !== a.clean.length) return b.clean.length - a.clean.length;
      return Math.random() - 0.5;
    });

    for (const entry of sorted) {
      const word = entry.clean;
      const len = word.length;
      const candidates = [];

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          for (const dir of DIRECTIONS) {
            const endR = r + dir.dr * (len - 1);
            const endC = c + dir.dc * (len - 1);
            if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

            let valid = true;
            let overlaps = 0;

            for (let i = 0; i < len; i++) {
              const rr = r + dir.dr * i;
              const cc = c + dir.dc * i;
              const existing = grid[rr][cc];
              if (existing !== '' && existing !== word[i]) {
                valid = false;
                break;
              }
              if (existing === word[i]) {
                overlaps++;
              }
            }

            if (valid) {
              candidates.push({ r, c, dr: dir.dr, dc: dir.dc, overlaps });
            }
          }
        }
      }

      if (candidates.length === 0) {
        return null;
      }

      // Preferir ubicaciones con cruces de letras, manteniendo variedad aleatoria
      const overlapping = candidates.filter((cand) => cand.overlaps > 0);
      const pool =
        overlapping.length > 0 && Math.random() < 0.72
          ? overlapping
          : candidates;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      const cells = [];
      for (let i = 0; i < len; i++) {
        const rr = chosen.r + chosen.dr * i;
        const cc = chosen.c + chosen.dc * i;
        grid[rr][cc] = word[i];
        cells.push({ row: rr, col: cc });
      }

      placements.push({
        id: entry.clean,
        display: entry.display,
        clean: entry.clean,
        cells,
      });
    }

    // Rellenar celdas vacías con letras aleatorias en español
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === '') {
          const idx = Math.floor(Math.random() * SPANISH_FILL_LETTERS.length);
          grid[r][c] = SPANISH_FILL_LETTERS[idx];
        }
      }
    }

    // Ordenar lista final alfabéticamente para facilitar la lectura al jugar
    placements.sort((a, b) => a.display.localeCompare(b.display, 'es'));

    return { grid, placements };
  }

  /**
   * Elige 30 palabras priorizando aquellas que no estén en `excludeCleanIds`,
   * para que no se repitan palabras entre partidas consecutivas hasta agotar el banco.
   */
  function pickWords(themeWords, excludeCleanIds = []) {
    const excludedSet = new Set(excludeCleanIds);
    const allEntries = themeWords.map((display) => ({
      display,
      clean: normalizeWord(display),
    }));

    const fresh = shuffle(allEntries.filter((e) => !excludedSet.has(e.clean)));
    if (fresh.length >= WORDS_PER_GAME) {
      return {
        picked: fresh.slice(0, WORDS_PER_GAME),
        cycleReset: false,
      };
    }

    // Si quedan menos de 30 sin usar, usarlas todas y completar con el resto mezclado
    const used = shuffle(allEntries.filter((e) => excludedSet.has(e.clean)));
    const combined = [...fresh, ...used].slice(0, WORDS_PER_GAME);
    return {
      picked: combined,
      cycleReset: true,
    };
  }

  /**
   * Genera una sopa de letras de 30 palabras para la temática indicada.
   */
  function generatePuzzle(themeId = 'frutas_verduras', excludeCleanIds = []) {
    const theme = THEMES[themeId] || THEMES.frutas_verduras;
    const { picked: wordEntries, cycleReset } = pickWords(
      theme.words,
      excludeCleanIds
    );

    for (let attempt = 0; attempt < 40; attempt++) {
      const result = tryPlaceAllWords(wordEntries, GRID_SIZE);
      if (result) {
        return {
          themeId: theme.id,
          size: GRID_SIZE,
          grid: result.grid,
          words: result.placements,
          cycleReset,
        };
      }
    }

    // Respaldo con tablero ligeramente mayor si alguna combinación extrema fallara
    const fallback = tryPlaceAllWords(wordEntries, GRID_SIZE + 2);
    return {
      themeId: theme.id,
      size: GRID_SIZE + 2,
      grid: fallback.grid,
      words: fallback.placements,
      cycleReset,
    };
  }

  /**
   * Dado un punto inicial y final, calcula la línea recta más cercana
   * (horizontal, vertical o diagonal de 45°) y devuelve las celdas en orden.
   */
  function getLineCells(startRow, startCol, endRow, endCol, size) {
    const dr = endRow - startRow;
    const dc = endCol - startCol;

    if (dr === 0 && dc === 0) {
      return [{ row: startRow, col: startCol }];
    }

    // Ajustar al ángulo más cercano múltiplo de 45°
    const angle = Math.atan2(dr, dc);
    const octant = Math.round(angle / (Math.PI / 4));
    const dirMap = {
      0: { stepR: 0, stepC: 1 },
      1: { stepR: 1, stepC: 1 },
      2: { stepR: 1, stepC: 0 },
      3: { stepR: 1, stepC: -1 },
      4: { stepR: 0, stepC: -1 },
      '-4': { stepR: 0, stepC: -1 },
      '-3': { stepR: -1, stepC: -1 },
      '-2': { stepR: -1, stepC: 0 },
      '-1': { stepR: -1, stepC: 1 },
    };

    const { stepR, stepC } = dirMap[octant] || { stepR: 0, stepC: 1 };
    const steps = Math.max(Math.abs(dr), Math.abs(dc));

    const cells = [];
    for (let i = 0; i <= steps; i++) {
      const r = startRow + stepR * i;
      const c = startCol + stepC * i;
      if (r < 0 || r >= size || c < 0 || c >= size) break;
      cells.push({ row: r, col: c });
    }
    return cells;
  }

  return {
    GRID_SIZE,
    WORDS_PER_GAME,
    THEMES,
    normalizeWord,
    generatePuzzle,
    getLineCells,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = WordSearchEngine;
}
