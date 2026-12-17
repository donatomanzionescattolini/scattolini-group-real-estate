import {mediaUrl} from '../config/media';
import {LocaleString, Project} from './types';
import {resolveProjectMedia} from './media';

type ProjectSeed =
    Omit<Project, 'description' | 'amenities' | 'features' | 'image' | 'thumbnail' | 'gallery' | 'factsheetPdf' | 'floorplansPdf' | 'videoUrl' | 'floors' | 'units' | 'completionYear' | 'address'>
    & Partial<Pick<Project, 'description' | 'amenities' | 'features' | 'image' | 'thumbnail' | 'gallery' | 'factsheetPdf' | 'floorplansPdf' | 'videoUrl' | 'floors' | 'units' | 'completionYear' | 'address'>>;

const beachAreas = new Set([
    'miami-beach',
    'sunny-isles',
    'hollywood',
    'pompano-beach',
    'dania-beach',
    'bay-harbor',
    'north-bay-village',
    'west-palm-beach',
    'palm-beach',
    'ft-lauderdale',
]);

const amenityProfiles: Record<Project['type'], string[]> = {
    luxury: ['Infinity pool', 'Concierge', 'Fitness center', 'Spa', 'Valet parking', 'Residents lounge'],
    residential: ['Pool deck', 'Fitness studio', 'Co-working lounge', 'Children\'s playroom', 'Pet spa', '24-hour lobby'],
    resort: ['Resort pool', 'Clubhouse', 'Private cabanas', 'Fitness pavilion', 'Outdoor dining', 'Rental management'],
    branded: ['Signature concierge', 'Wellness spa', 'Private dining room', 'Valet parking', 'Sky lounge', 'Hospitality services'],
};

const urbanAmenityExtras = ['Wine lounge', 'Screening room', 'Business center', 'Private event suite', 'Rooftop terrace'];
const coastalAmenityExtras = ['Beach club', 'Sunrise yoga lawn', 'Private marina', 'Ocean-view lounge', 'Water sports concierge'];
const wellnessAmenityExtras = ['Cold plunge circuit', 'Meditation studio', 'Recovery suite', 'Nutrition lounge'];

const featureProfiles: Record<Project['type'], string[]> = {
    luxury: ['Floor-to-ceiling windows', 'Italian kitchen cabinetry', 'Quartz waterfall island', 'Spa-style primary bath', 'Smart home system'],
    residential: ['Open-plan interiors', 'Porcelain flooring', 'Integrated appliances', 'Custom wardrobes', 'Expansive terraces'],
    resort: ['Short-term rental flexibility', 'Designer furnishing packages', 'Indoor-outdoor living', 'Hospitality-managed arrivals', 'Family-ready layouts'],
    branded: ['Private elevator access', '10-ft ceilings', 'Architectural chef kitchens', 'Curated branded interiors', 'Seamless home automation'],
};

const completionMap: Record<Project['status'], string[]> = {
    'pre-construction': ['2027', '2028', '2029'],
    'under-construction': ['2026', '2027', '2028'],
    completed: ['Now'],
};

/** Spanish translations for every amenity/feature term used in the pools above. */
const esTerms: Record<string, string> = {
    // Amenities
    'Infinity pool': 'Piscina infinita',
    'Concierge': 'Conserjería',
    'Fitness center': 'Gimnasio',
    'Spa': 'Spa',
    'Valet parking': 'Valet parking',
    'Residents lounge': 'Salón de residentes',
    'Pool deck': 'Terraza de piscina',
    'Fitness studio': 'Estudio de fitness',
    'Co-working lounge': 'Salón de coworking',
    'Children\'s playroom': 'Sala de juegos infantil',
    'Pet spa': 'Spa para mascotas',
    '24-hour lobby': 'Lobby 24 horas',
    'Resort pool': 'Piscina tipo resort',
    'Clubhouse': 'Casa club',
    'Private cabanas': 'Cabañas privadas',
    'Fitness pavilion': 'Pabellón de fitness',
    'Outdoor dining': 'Comedor al aire libre',
    'Rental management': 'Gestión de alquileres',
    'Signature concierge': 'Conserjería exclusiva',
    'Wellness spa': 'Spa de bienestar',
    'Private dining room': 'Comedor privado',
    'Sky lounge': 'Sky lounge',
    'Hospitality services': 'Servicios de hospitalidad',
    'Wine lounge': 'Salón de vinos',
    'Screening room': 'Sala de cine',
    'Business center': 'Centro de negocios',
    'Private event suite': 'Suite privada para eventos',
    'Rooftop terrace': 'Terraza en la azotea',
    'Beach club': 'Club de playa',
    'Sunrise yoga lawn': 'Jardín de yoga al amanecer',
    'Private marina': 'Marina privada',
    'Ocean-view lounge': 'Salón con vista al mar',
    'Water sports concierge': 'Conserjería de deportes acuáticos',
    'Cold plunge circuit': 'Circuito de inmersión fría',
    'Meditation studio': 'Estudio de meditación',
    'Recovery suite': 'Suite de recuperación',
    'Nutrition lounge': 'Salón de nutrición',
    // Features
    'Floor-to-ceiling windows': 'Ventanales de piso a techo',
    'Italian kitchen cabinetry': 'Gabinetes de cocina italianos',
    'Quartz waterfall island': 'Isla de cuarzo tipo cascada',
    'Spa-style primary bath': 'Baño principal estilo spa',
    'Smart home system': 'Sistema de hogar inteligente',
    'Open-plan interiors': 'Interiores de planta abierta',
    'Porcelain flooring': 'Pisos de porcelana',
    'Integrated appliances': 'Electrodomésticos integrados',
    'Custom wardrobes': 'Clósets a medida',
    'Expansive terraces': 'Amplias terrazas',
    'Short-term rental flexibility': 'Flexibilidad de alquiler a corto plazo',
    'Designer furnishing packages': 'Paquetes de mobiliario de diseñador',
    'Indoor-outdoor living': 'Vida interior-exterior',
    'Hospitality-managed arrivals': 'Llegadas gestionadas por hospitalidad',
    'Family-ready layouts': 'Distribuciones ideales para familias',
    'Private elevator access': 'Acceso por ascensor privado',
    '10-ft ceilings': 'Techos de 10 pies',
    'Architectural chef kitchens': 'Cocinas de chef arquitectónicas',
    'Curated branded interiors': 'Interiores de marca curados',
    'Seamless home automation': 'Automatización del hogar sin fisuras',
    'Deep terraces': 'Terrazas profundas',
    'Summer kitchen options': 'Opciones de cocina de verano',
    'Panoramic water views': 'Vistas panorámicas al agua',
    'Double-height lobby arrival': 'Llegada a lobby de doble altura',
    'Home office niche': 'Rincón de oficina en casa',
    'Private storage options': 'Opciones de almacenamiento privado',
};

const typeCopy: Record<Project['type'], LocaleString> = {
    luxury: {
        en: 'Architecture-forward homes, resort-inspired amenities, and an owner-focused service program make it especially attractive for buyers seeking everyday luxury with lasting value.',
        es: 'Su arquitectura de vanguardia, sus amenidades inspiradas en resorts y un programa de servicio enfocado en el propietario lo hacen especialmente atractivo para compradores que buscan el lujo cotidiano con un valor duradero.',
    },
    residential: {
        en: 'Thoughtful layouts, approachable luxury, and amenity spaces designed for daily living give the project wide appeal for both primary residents and investors.',
        es: 'Sus distribuciones bien pensadas, su lujo accesible y sus espacios de amenidades diseñados para la vida diaria le dan un amplio atractivo tanto para residentes principales como para inversores.',
    },
    resort: {
        en: 'Vacation-minded programming, flexible ownership appeal, and a hospitality-led arrival experience position it as a compelling lifestyle and investment play.',
        es: 'Su programación pensada para las vacaciones, su atractivo de propiedad flexible y una experiencia de llegada liderada por la hospitalidad lo posicionan como una convincente apuesta de estilo de vida e inversión.',
    },
    branded: {
        en: 'A globally recognized brand, elevated service culture, and instantly legible design language create a collectible address with international cachet.',
        es: 'Una marca reconocida a nivel mundial, una cultura de servicio elevada y un lenguaje de diseño instantáneamente legible crean una dirección coleccionable con prestigio internacional.',
    },
};

const statusCopy: Record<Project['status'], LocaleString> = {
    'pre-construction': {
        en: 'For early buyers, the current release offers the chance to secure pricing ahead of completion while the surrounding market continues to appreciate.',
        es: 'Para los compradores tempranos, el lanzamiento actual ofrece la oportunidad de asegurar precios antes de la finalización mientras el mercado circundante continúa revalorizándose.',
    },
    'under-construction': {
        en: 'With construction already advancing, purchasers benefit from visible momentum, clearer delivery timelines, and growing confidence in the address.',
        es: 'Con la construcción ya avanzando, los compradores se benefician de un impulso visible, plazos de entrega más claros y una confianza creciente en la dirección.',
    },
    completed: {
        en: 'As a completed offering, it delivers immediate enjoyment, turnkey convenience, and proven presence in one of South Florida\'s most desirable markets.',
        es: 'Como una oferta terminada, brinda disfrute inmediato, comodidad llave en mano y una presencia probada en uno de los mercados más deseados del Sur de Florida.',
    },
};

const projectSeeds: ProjectSeed[] = [
    {
        id: 'baccarat',
        name: 'Baccarat Residences',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {en: 'French artistry on the Miami River', es: 'Arte francés sobre el Miami River'},
        address: '444 Brickell Avenue, Miami, FL 33131',
        priceFrom: '$2.4M',
        type: 'branded',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'domus-brickell-center',
        name: 'Domus Brickell Center',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Flexible urban residences steps from the center of it all',
            es: 'Residencias urbanas flexibles a pasos del centro de todo'
        },
        priceFrom: '$780K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'domus',
        name: 'Domus',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Short-stay ready luxury with a cosmopolitan rhythm',
            es: 'Lujo listo para estancias cortas con ritmo cosmopolita'
        },
        priceFrom: '$720K',
        type: 'residential',
        status: 'completed'
    },
    {
        id: '1428-brickell',
        name: '1428 Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Solar-powered skyline living for a new era',
            es: 'Vida en el horizonte con energía solar para una nueva era'
        },
        address: '1428 Brickell Avenue, Miami, FL 33131',
        priceFrom: '$2.1M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'lofty',
        name: 'Lofty Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Design-forward residences created for ownership and flexibility',
            es: 'Residencias de diseño creadas para la propiedad y la flexibilidad'
        },
        priceFrom: '$860K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'ora',
        name: 'ORA by Casa Tua',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Italian hospitality meets Brickell sophistication',
            es: 'La hospitalidad italiana se une a la sofisticación de Brickell'
        },
        priceFrom: '$1.2M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'cipriani',
        name: 'Cipriani Residences Miami',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Legendary service with a waterfront address',
            es: 'Servicio legendario con una dirección frente al agua'
        },
        priceFrom: '$1.8M',
        type: 'branded',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'mercedes-benz-places-miami',
        name: 'Mercedes-Benz Places Miami',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Mobility, design, and elevated city living united',
            es: 'Movilidad, diseño y vida urbana elevada en una sola dirección'
        },
        priceFrom: '$1.1M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: '2200-brickell',
        name: '2200 Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Boutique Brickell living with leafy residential calm',
            es: 'Vida boutique en Brickell con la calma residencial del verdor'
        },
        priceFrom: '$930K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: '888-brickell-dolce-and-gabbana-residences',
        name: '888 Brickell by Dolce & Gabbana',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Italian fashion house glamour in the sky',
            es: 'El glamour de la casa de moda italiana en el cielo'
        },
        priceFrom: '$2.6M',
        type: 'branded',
        status: 'pre-construction',
        featured: true
    },
    {
        id: 'viceroy-brickell',
        name: 'Viceroy Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Hospitality-infused residences overlooking the bay',
            es: 'Residencias impregnadas de hospitalidad con vista a la bahía'
        },
        description: {
            en: 'Viceroy Brickell – The Residences brings Viceroy Hospitality branded living to a 45-story tower at the heart of Brickell. Fully finished studios to three-bedroom lockout residences may be rented up to 12 times a year (30-day minimum), with furniture packages and leaseback options available. Owners enjoy beach club access at the Grand Bay Club, a marina with drop-off and pickup, and valet or assigned parking. Under construction with delivery expected Q1 2026.',
            es: 'Viceroy Brickell – The Residences trae la vida con la marca Viceroy Hospitality a una torre de 45 pisos en el corazón de Brickell. Residencias totalmente terminadas, desde estudios hasta tres habitaciones con lockout, pueden alquilarse hasta 12 veces al año (mínimo 30 días), con paquetes de mobiliario y opciones de leaseback disponibles. Los propietarios disfrutan de acceso al club de playa Grand Bay Club, una marina con entrega y recogida, y valet o estacionamiento asignado. En construcción con entrega estimada para el primer trimestre de 2026.',
        },
        address: '77 SE 5th Street, Miami, FL 33131',
        floors: 45,
        completionYear: '2026',
        priceFrom: '$1.3M',
        type: 'branded',
        status: 'under-construction',
        amenities: [
            {
                en: 'Viceroy signature concierge and hospitality services',
                es: 'Conserjería exclusiva y servicios de hospitalidad Viceroy'
            },
            {en: 'Beach club access (Grand Bay Club)', es: 'Acceso al club de playa (Grand Bay Club)'},
            {en: 'Marina with drop-off and pickup', es: 'Marina con entrega y recogida'},
            {en: 'Wellness spa', es: 'Spa de bienestar'},
            {en: 'Sky lounge', es: 'Sky lounge'},
            {en: 'Valet or assigned parking', es: 'Valet o estacionamiento asignado'},
            {en: 'Private dining room', es: 'Comedor privado'},
        ],
        features: [
            {
                en: 'Studios to three-bedroom lockout residences',
                es: 'Estudios a residencias de tres habitaciones con lockout'
            },
            {en: 'Fully finished interiors', es: 'Interiores totalmente terminados'},
            {en: 'Furniture packages available', es: 'Paquetes de mobiliario disponibles'},
            {
                en: 'Flexible rentals: 12 times a year, 30-day minimum',
                es: 'Alquileres flexibles: 12 veces al año, mínimo 30 días'
            },
            {en: 'Leaseback program available', es: 'Programa de leaseback disponible'},
            {en: 'No condo-hotel restrictions', es: 'Sin restricciones de condo-hotel'},
            {en: 'HOA approx. $1.60 per sq ft', es: 'HOA aprox. $1.60 por pie cuadrado'},
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/viceroy-brickell/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/viceroy-brickell/pdfs/planos.pdf'),
    },
    {
        id: 'st-regis-brickell',
        name: 'St. Regis Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'A celebrated service legacy arrives on Brickell Avenue',
            es: 'Un célebre legado de servicio llega a Brickell Avenue'
        },
        priceFrom: '$4.2M',
        type: 'branded',
        status: 'under-construction'
    },
    {
        id: 'parkside',
        name: 'Parkside',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Family-oriented luxury near Brickell\'s green edge',
            es: 'Lujo orientado a la familia junto al borde verde de Brickell'
        },
        priceFrom: '$890K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'house-of-wellness-brickell',
        name: 'House of Wellness Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Holistic living curated around recovery and ritual',
            es: 'Vida holística curada en torno a la recuperación y el ritual'
        },
        priceFrom: '$1.4M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: '619-brickell',
        name: '619 Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Nobu-branded waterfront living at 619 Brickell Avenue',
            es: 'Vida frente al agua con sello Nobu en 619 Brickell Avenue'
        },
        address: '619 Brickell Avenue, Miami, FL 33131',
        type: 'branded',
        status: 'pre-construction',
        image: '/images/projects/619-brickell/01-hero.jpg',
        thumbnail: '/images/projects/619-brickell/thumbnail.webp',
        gallery: [
            '/images/projects/619-brickell/01-hero.jpg',
            '/images/projects/619-brickell/02-building.jpg',
            '/images/projects/619-brickell/03-boardwalk.jpg',
            '/images/projects/619-brickell/04-pool-deck.jpg',
            '/images/projects/619-brickell/05-lobby.jpg',
            '/images/projects/619-brickell/06-nobu-cafe.jpg',
            '/images/projects/619-brickell/07-owners-lounge.jpg',
            '/images/projects/619-brickell/08-fitness.jpg',
            '/images/projects/619-brickell/09-living-room.jpg',
            '/images/projects/619-brickell/10-kitchen.jpg',
            '/images/projects/619-brickell/11-primary-bedroom.jpg',
            '/images/projects/619-brickell/12-terrace.jpg',
        ],
        floorplansPdf: '/images/projects/619-brickell/planos.pdf',
    },
    {
        id: 'ella',
        name: 'Ella Miami Beach',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'A boutique beach retreat with vintage glamour',
            es: 'Un refugio boutique de playa con glamour vintage'
        },
        priceFrom: '$790K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'five-park',
        name: 'Five Park',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'A sculptural landmark reimagining South Beach luxury',
            es: 'Un hito escultórico que reimagina el lujo de South Beach'
        },
        address: '501 West Avenue, Miami Beach, FL 33139',
        priceFrom: '$1.7M',
        type: 'luxury',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'nexo',
        name: 'Nexo Residences',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {en: 'Modern ownership with smart flexibility', es: 'Propiedad moderna con flexibilidad inteligente'},
        priceFrom: '$690K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'one-park',
        name: 'One Park Tower',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {en: 'Grand-scale living moments from the shoreline', es: 'Vida a gran escala a momentos de la costa'},
        priceFrom: '$1.35M',
        type: 'luxury',
        status: 'pre-construction',
        featured: true
    },
    {
        id: '72-park',
        name: '72 Park',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'Flexible ownership for a new generation of buyers',
            es: 'Propiedad flexible para una nueva generación de compradores'
        },
        priceFrom: '$850K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'palma',
        name: 'Palma Miami Beach',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'Quiet waterfront elegance in North Beach',
            es: 'Elegancia tranquila frente al agua en North Beach'
        },
        priceFrom: '$1.05M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'the-william',
        name: 'The William',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'Intimate designer residences in a boutique format',
            es: 'Residencias de diseñador íntimas en formato boutique'
        },
        priceFrom: '$2.2M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: '72-carlyle',
        name: '72 Carlyle',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {
            en: 'A polished address balancing beach access and calm',
            es: 'Una dirección pulida que equilibra el acceso a la playa y la calma'
        },
        priceFrom: '$980K',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'aria-reserve',
        name: 'Aria Reserve',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Twin waterfront towers with uninterrupted bay horizons',
            es: 'Torres gemelas frente al agua con horizontes ininterrumpidos de la bahía'
        },
        priceFrom: '$1.6M',
        type: 'luxury',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'missoni-baia',
        name: 'Missoni Baia',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Fashion-led design and a private bayfront club',
            es: 'Diseño liderado por la moda y un club privado frente a la bahía'
        },
        priceFrom: '$1.5M',
        type: 'branded',
        status: 'completed'
    },
    {
        id: 'edition-residences',
        name: 'Edition Residences Miami',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Refined waterfront living from an iconic hospitality brand',
            es: 'Refinada vida frente al agua de una icónica marca de hospitalidad'
        },
        priceFrom: '$2.7M',
        type: 'branded',
        status: 'under-construction'
    },
    {
        id: 'the-villa',
        name: 'The Villa',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Bayfront privacy with contemporary architectural clarity',
            es: 'Privacidad frente a la bahía con claridad arquitectónica contemporánea'
        },
        priceFrom: '$1.25M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'vida',
        name: 'Vida Residences',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Well-composed residences for elevated daily living',
            es: 'Residencias bien compuestas para una vida diaria elevada'
        },
        priceFrom: '$920K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'elle-residences',
        name: 'Elle Residences',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Editorial glamour with a fashion-forward spirit',
            es: 'Glamour editorial con un espíritu vanguardista de la moda'
        },
        priceFrom: '$1.1M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'edge-house-residences',
        name: 'Edge House Residences',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Flexible luxury ownership for urban tastemakers',
            es: 'Propiedad de lujo flexible para creadores de tendencias urbanos'
        },
        priceFrom: '$890K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'cove-residences',
        name: 'The Cove Residences',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'A waterfront collection rising on Biscayne Bay',
            es: 'Una colección frente al agua que se eleva sobre la Bahía de Biscayne'
        },
        address: '496 NE 29th Street, Miami, FL 33137',
        type: 'luxury',
        status: 'pre-construction',
        image: '/images/projects/cove-residences/01-hero-day.jpg',
        thumbnail: '/images/projects/cove-residences/thumbnail.webp',
        gallery: [
            '/images/projects/cove-residences/01-hero-day.jpg',
            '/images/projects/cove-residences/02-twilight.jpg',
            '/images/projects/cove-residences/03-pool-aerial.jpg',
            '/images/projects/cove-residences/04-pool.jpg',
            '/images/projects/cove-residences/05-lobby.jpg',
            '/images/projects/cove-residences/06-living.jpg',
        ],
        factsheetPdf: '/images/projects/cove-residences/hoja.pdf',
        floorplansPdf: '/images/projects/cove-residences/planos.pdf',
    },
    {
        id: 'aston-martin',
        name: 'Aston Martin Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'Automotive-inspired design at the edge of Biscayne Bay',
            es: 'Diseño inspirado en el automovilismo al borde de la Bahía de Biscayne'
        },
        address: '300 Biscayne Boulevard Way, Miami, FL 33131',
        priceFrom: '$2.8M',
        type: 'branded',
        status: 'completed'
    },
    {
        id: 'casa-bella',
        name: 'Casa Bella Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'Italian refinement overlooking the city and bay',
            es: 'Refinamiento italiano con vista a la ciudad y la bahía'
        },
        priceFrom: '$1.45M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'the-elser',
        name: 'The Elser Hotel & Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'A hospitality-led address in the heart of the action',
            es: 'Una dirección liderada por la hospitalidad en el corazón de la acción'
        },
        priceFrom: '$820K',
        type: 'branded',
        status: 'completed'
    },
    {
        id: 'w11',
        name: 'W11',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'A design-driven lifestyle tower at Miami Worldcenter',
            es: 'Una torre de estilo de vida impulsada por el diseño en Miami Worldcenter'
        },
        priceFrom: '$940K',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'waldorf-astoria',
        name: 'Waldorf Astoria Hotel & Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'A stacked-glass icon with world-class hospitality',
            es: 'Un ícono de cristal apilado con hospitalidad de clase mundial'
        },
        priceFrom: '$1.9M',
        type: 'branded',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'jem',
        name: 'JEM Private Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'Private ownership elevated by cultural connectivity',
            es: 'Propiedad privada elevada por la conectividad cultural'
        },
        priceFrom: '$970K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'vista-harbor',
        name: 'Vista Harbor',
        areaId: 'miami-river',
        areaName: 'Miami River',
        tagline: {
            en: 'Boutique riverfront living with cinematic skyline views',
            es: 'Vida boutique frente al río con vistas cinematográficas del horizonte'
        },
        priceFrom: '$875K',
        type: 'luxury',
        status: 'pre-construction',
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (1).jpg'),
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (7).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (8).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (9).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (10).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (11).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (12).png'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/image-gallery/image (13).png'),
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/vista-harbor/pdfs/planos.pdf'),
    },
    {
        id: 'la-baia',
        name: 'La Baia North',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Boutique waterfront living with island intimacy',
            es: 'Vida boutique frente al agua con intimidad insular'
        },
        priceFrom: '$1.2M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'la-maré',
        name: 'La Maré',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Contemporary calm beside calm waters and marinas',
            es: 'Calma contemporánea junto a aguas tranquilas y marinas'
        },
        priceFrom: '$1.45M',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'origin',
        name: 'Origin Residences',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'A clean-lined address for modern island living',
            es: 'Una dirección de líneas limpias para la vida insular moderna'
        },
        priceFrom: '$980K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'the-well',
        name: 'The Well Bay Harbor',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Wellness-centric ownership in a serene enclave',
            es: 'Propiedad centrada en el bienestar en un sereno enclave'
        },
        address: '1177 96th Street, Bay Harbor Islands, FL 33154',
        priceFrom: '$1.55M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'alma-mila',
        name: 'Alma & Mila',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Sister boutique condominiums by Kobi Karp in Bay Harbor Islands',
            es: 'Condominios boutique hermanos de Kobi Karp en Bay Harbor Islands'
        },
        description: {
            en: 'Alma & Mila are two boutique condominiums with nine full-floor residences each, designed by Kobi Karp in the quiet enclave of Bay Harbor Islands and finished to a high standard of European craftsmanship. Alma (1160 101st Street) offers nine 3- to 5-bedroom residences from 2,503 to 4,443 interior sq ft; Mila (1125 97th Street) offers nine 2- to 4-bedroom residences from 2,117 to 3,919 sq ft. Every residence features private elevator arrival, wraparound terraces of up to 1,300 sq ft, two assigned parking spaces, and an in-residence wellness program including an AMP training machine and access to rooftop reset pods.',
            es: 'Alma & Mila son dos condominios boutique con nueve residencias de piso completo cada uno, diseñados por Kobi Karp en el tranquilo enclave de Bay Harbor Islands y terminados con un alto estándar de artesanía europea. Alma (1160 101st Street) ofrece nueve residencias de 3 a 5 habitaciones de 2,503 a 4,443 pies cuadrados interiores; Mila (1125 97th Street) ofrece nueve residencias de 2 a 4 habitaciones de 2,117 a 3,919 pies cuadrados. Cada residencia cuenta con llegada por ascensor privado, terrazas envolventes de hasta 1,300 pies cuadrados, dos estacionamientos asignados y un programa de bienestar en la residencia que incluye una máquina de entrenamiento AMP y acceso a reset pods en la azotea.',
        },
        address: '1160 101st Street & 1125 97th Street, Bay Harbor Islands, FL 33154',
        floors: 7,
        units: {en: '18 residences (9 per building)', es: '18 residencias (9 por edificio)'},
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {
                en: 'Rooftop pool with sun shelf, cabanas and daybeds',
                es: 'Piscina en la azotea con banco solar, cabañas y camas de día'
            },
            {
                en: 'Summer kitchen with BBQ and al fresco dining',
                es: 'Cocina de verano con BBQ y comedor al aire libre'
            },
            {
                en: 'Rooftop wellness and recovery area with reset pods',
                es: 'Área de bienestar y recuperación en la azotea con reset pods'
            },
            {en: 'In-residence AMP training machine', es: 'Máquina de entrenamiento AMP en la residencia'},
            {
                en: 'Secure access-controlled lobby with virtual doorman',
                es: 'Lobby seguro con acceso controlado y portero virtual'
            },
            {
                en: 'Smart vehicle-recognition garage access',
                es: 'Acceso al garaje con reconocimiento inteligente de vehículos'
            },
        ],
        features: [
            {en: 'Private elevator arrival to every residence', es: 'Llegada por ascensor privado a cada residencia'},
            {
                en: 'Full-floor residences with east and west exposures',
                es: 'Residencias de piso completo con exposiciones este y oeste'
            },
            {
                en: 'Wraparound private terraces up to 1,300 sq ft',
                es: 'Terrazas privadas envolventes de hasta 1,300 pies cuadrados'
            },
            {
                en: 'Custom Snaidero Italian cabinetry and Miele appliances',
                es: 'Gabinetes italianos Snaidero a medida y electrodomésticos Miele'
            },
            {en: 'Taj Mahal natural stone countertops', es: 'Encimeras de piedra natural Taj Mahal'},
            {
                en: 'Two assigned parking spaces and private storage per residence',
                es: 'Dos estacionamientos asignados y bodega privada por residencia'
            },
            {
                en: '10-foot ceilings and floor-to-ceiling impact glass',
                es: 'Techos de 10 pies y ventanales de impacto de piso a techo'
            },
        ],
    },
    {
        id: 'vita',
        name: 'Vita Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Ultra-private bayfront residences for the discerning few',
            es: 'Residencias ultraprivadas frente a la bahía para unos pocos exigentes'
        },
        priceFrom: '$5.8M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'the-well-coconut-grove',
        name: 'The Well Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Holistic design rooted in grove tranquility',
            es: 'Diseño holístico arraigado en la tranquilidad del Grove'
        },
        priceFrom: '$1.9M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'the-avenue',
        name: 'The Avenue',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {
            en: 'Mediterranean sophistication with boutique scale',
            es: 'Sofisticación mediterránea a escala boutique'
        },
        priceFrom: '$1.35M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'cora-merrick-park',
        name: 'Cora at Merrick Park',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {
            en: 'Walkable luxury beside one of Miami\'s premier retail destinations',
            es: 'Lujo peatonal junto a uno de los principales destinos comerciales de Miami'
        },
        priceFrom: '$990K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'cassia',
        name: 'Cassia Coral Gables',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {
            en: 'Classic elegance reinterpreted for modern ownership',
            es: 'Elegancia clásica reinterpretada para la propiedad moderna'
        },
        priceFrom: '$1.1M',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'bentley-residences',
        name: 'Bentley Residences',
        areaId: 'sunny-isles',
        areaName: 'Sunny Isles Beach',
        tagline: {
            en: 'Oceanfront grandeur with signature in-residence car lifts',
            es: 'Grandiosidad frente al mar con icónicos ascensores de autos en la residencia'
        },
        priceFrom: '$5.5M',
        type: 'branded',
        status: 'under-construction',
        featured: true
    },
    {
        id: 'st-regis',
        name: 'St. Regis Sunny Isles',
        areaId: 'sunny-isles',
        areaName: 'Sunny Isles Beach',
        tagline: {
            en: 'Tailored service and Atlantic-facing elegance',
            es: 'Servicio a medida y elegancia frente al Atlántico'
        },
        priceFrom: '$4.8M',
        type: 'branded',
        status: 'under-construction'
    },
    {
        id: 'the-mansions-at-acqualina',
        name: 'The Mansions at Acqualina',
        areaId: 'sunny-isles',
        areaName: 'Sunny Isles Beach',
        tagline: {
            en: 'A fully realized oceanfront classic for legacy ownership',
            es: 'Un clásico frente al mar plenamente realizado para una propiedad de legado'
        },
        address: '17749 Collins Avenue, Sunny Isles Beach, FL 33160',
        priceFrom: '$6.9M',
        type: 'branded',
        status: 'completed'
    },
    {
        id: 'salerno-estates',
        name: 'Salerno Estates',
        areaId: 'homestead',
        areaName: 'Homestead',
        tagline: {
            en: 'Spacious family homes with a polished suburban feel',
            es: 'Amplias casas familiares con un pulido ambiente suburbano'
        },
        priceFrom: '$590K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'sedona-estates',
        name: 'Sedona Estates',
        areaId: 'homestead',
        areaName: 'Homestead',
        tagline: {en: 'Modern residences with room to grow', es: 'Residencias modernas con espacio para crecer'},
        priceFrom: '$545K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'silverland-estates',
        name: 'Silverland Estates',
        areaId: 'homestead',
        areaName: 'Homestead',
        tagline: {
            en: 'New-construction comfort rooted in community',
            es: 'Confort de nueva construcción arraigado en la comunidad'
        },
        priceFrom: '$520K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'terra-sol',
        name: 'Terra Sol',
        areaId: 'homestead',
        areaName: 'Homestead',
        tagline: {
            en: 'Sunlit homes designed for everyday ease',
            es: 'Casas llenas de luz diseñadas para la comodidad diaria'
        },
        priceFrom: '$610K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'on-grandville',
        name: 'On Grandville',
        areaId: 'homestead',
        areaName: 'Homestead',
        tagline: {
            en: 'Contemporary residences with strong long-term value',
            es: 'Residencias contemporáneas con sólido valor a largo plazo'
        },
        priceFrom: '$560K',
        type: 'residential',
        status: 'completed'
    },
    {
        id: 'centris',
        name: 'Centris Pinecrest',
        areaId: 'pinecrest',
        areaName: 'Pinecrest',
        tagline: {
            en: 'Estate-style living in one of Miami\'s most prized enclaves',
            es: 'Vida estilo finca en uno de los enclaves más preciados de Miami'
        },
        priceFrom: '$2.9M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'pine-rockland-estates',
        name: 'Pine Rockland Estates',
        areaId: 'pinecrest',
        areaName: 'Pinecrest',
        tagline: {
            en: 'Large-format residences framed by lush landscaping',
            es: 'Residencias de gran formato enmarcadas por una frondosa vegetación'
        },
        priceFrom: '$3.4M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'pine-park-villas',
        name: 'Pine Park Villas',
        areaId: 'pinecrest',
        areaName: 'Pinecrest',
        tagline: {
            en: 'Boutique luxury townhomes with a private feel',
            es: 'Townhomes de lujo boutique con un ambiente privado'
        },
        priceFrom: '$1.75M',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'icon-beach-residences',
        name: 'Icon Beach Residences',
        areaId: 'hollywood',
        areaName: 'Hollywood',
        tagline: {
            en: 'Coastal refinement moments from the Broadwalk',
            es: 'Refinamiento costero a momentos del Broadwalk'
        },
        priceFrom: '$1.1M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'seven-park-residences',
        name: 'Seven Park Residences',
        areaId: 'hollywood',
        areaName: 'Hollywood',
        tagline: {
            en: 'A sleek residential address with resort energy',
            es: 'Una elegante dirección residencial con energía de resort'
        },
        priceFrom: '$860K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'gaia-residences',
        name: 'Gaia Residences Hollywood',
        areaId: 'hollywood',
        areaName: 'Hollywood',
        tagline: {
            en: 'Contemporary homes inspired by sea breezes and light',
            es: 'Casas contemporáneas inspiradas en las brisas marinas y la luz'
        },
        priceFrom: '$790K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'midtown-park-residences',
        name: 'Midtown Park Residences',
        areaId: 'midtown-miami',
        areaName: 'Midtown Miami',
        tagline: {
            en: 'A mixed-use address at the center of Miami\'s design circuit',
            es: 'Una dirección de uso mixto en el centro del circuito de diseño de Miami'
        },
        priceFrom: '$980K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'the-standard-residences',
        name: 'The Standard Residences Midtown',
        areaId: 'midtown-miami',
        areaName: 'Midtown Miami',
        tagline: {
            en: 'Playful hospitality and curated urban wellness',
            es: 'Hospitalidad desenfadada y bienestar urbano curado'
        },
        priceFrom: '$1.05M',
        type: 'branded',
        status: 'under-construction'
    },
    {
        id: 'jean-georges-miami-tropic-residences',
        name: 'Jean-Georges Miami Tropic Residences',
        areaId: 'midtown-miami',
        areaName: 'Midtown Miami',
        tagline: {
            en: 'Culinary prestige and tropical modernism in Midtown',
            es: 'Prestigio culinario y modernismo tropical en Midtown'
        },
        priceFrom: '$1.25M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'alba',
        name: 'Alba Florida City',
        areaId: 'florida-city',
        areaName: 'Florida City',
        tagline: {
            en: 'Freshly designed homes at the gateway to the Keys',
            es: 'Casas de diseño fresco en la puerta de entrada a los Cayos'
        },
        priceFrom: '$420K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'oasis',
        name: 'Oasis Florida City',
        areaId: 'florida-city',
        areaName: 'Florida City',
        tagline: {
            en: 'A new neighborhood built around comfort and access',
            es: 'Un nuevo vecindario construido en torno a la comodidad y el acceso'
        },
        priceFrom: '$435K',
        type: 'residential',
        status: 'pre-construction'
    },
    {
        id: 'parc-villas',
        name: 'Parc Villas',
        areaId: 'florida-city',
        areaName: 'Florida City',
        tagline: {
            en: 'Low-maintenance contemporary homes with outdoor appeal',
            es: 'Casas contemporáneas de bajo mantenimiento con atractivo exterior'
        },
        priceFrom: '$399K',
        type: 'residential',
        status: 'completed'
    },
    {
        id: 'park-square',
        name: 'Park Square',
        areaId: 'florida-city',
        areaName: 'Florida City',
        tagline: {
            en: 'Well-priced residences with strong growth potential',
            es: 'Residencias a buen precio con sólido potencial de crecimiento'
        },
        priceFrom: '$410K',
        type: 'residential',
        status: 'under-construction'
    },
    {
        id: 'nomad-residences',
        name: 'Nomad Residences Wynwood',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {
            en: 'A flexible ownership concept rooted in culture and design',
            es: 'Un concepto de propiedad flexible arraigado en la cultura y el diseño'
        },
        priceFrom: '$760K',
        type: 'branded',
        status: 'under-construction'
    },
    {
        id: 'woma-wynwood',
        name: 'WOMA Wynwood',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {
            en: 'Colorful creative living in the heart of Wynwood Norte',
            es: 'Vida creativa y colorida en el corazón de Wynwood Norte'
        },
        description: {
            en: 'WOMA Wynwood is a seven-story mixed-use development in the emerging Wynwood Norte district, designed by MVRDV with Kobi Karp as architect of record. The project brings 163 residences together with work, retail, and community spaces, creating live/work environments shaped by art, textiles, and vibrant color. The building is designed around a central plaza and a neighborhood-focused lifestyle, pairing contemporary residential living with creative offices and storefronts.',
            es: 'WOMA Wynwood es un desarrollo mixto de siete pisos en el emergente distrito de Wynwood Norte, diseñado por MVRDV con Kobi Karp como arquitecto de registro. El proyecto reúne 163 residencias con espacios de trabajo, retail y vida comunitaria, creando entornos de vivir/trabajar inspirados en el arte, los textiles y el color vibrante. El edificio se diseña alrededor de una plaza central y un estilo de vida centrado en el vecindario, combinando vivienda contemporánea con oficinas creativas y locales comerciales.'
        },
        address: '3223 NW 5th Avenue, Miami, FL 33127',
        floors: 7,
        units: {
            en: '163 residences + work and retail spaces',
            es: '163 residencias + espacios de trabajo y retail'
        },
        completionYear: '2029',
        priceFrom: '$380K',
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {en: 'Mixed-use live/work environment with offices and retail', es: 'Entorno mixto de vivir/trabajar con oficinas y retail'},
            {en: 'Central plaza and pedestrian-friendly public spaces', es: 'Plaza central y espacios públicos peatonales'},
            {en: 'Wellness and rooftop leisure amenities', es: 'Amenidades de bienestar y ocio en azotea'},
            {en: 'Creative community spaces designed for art and culture', es: 'Espacios comunitarios creados para arte y cultura'},
            {en: 'Lush greenery and contemporary urban landscaping', es: 'Jardinería urbana contemporánea y vegetación exuberante'},
            {en: 'Close access to Wynwood dining, galleries and nightlife', es: 'Acceso cercano a gastronomía, galerías y vida nocturna de Wynwood'},
        ],
        features: [
            {en: 'Micro studios to three-bedroom homes', es: 'Desde micro studios hasta hogares de tres habitaciones'},
            {en: 'Duplex ateliers for living and working under one roof', es: 'Ateliers dúplex para vivir y trabajar bajo un mismo techo'},
            {en: 'Textile-inspired architecture and colorful design language', es: 'Arquitectura inspirada en textiles y lenguaje cromático vibrante'},
            {en: 'Contemporary residences blended with creative offices', es: 'Residencias contemporáneas combinadas con oficinas creativas'},
            {en: 'Mixed-use building serving the neighborhood as a cultural hub', es: 'Edificio de uso mixto que sirve como centro cultural del vecindario'},
            {en: 'Located in Wynwood Norte, one of Miami’s most dynamic creative districts', es: 'Ubicado en Wynwood Norte, uno de los distritos creativos más dinámicos de Miami'},
        ],
    },
    {
        id: 'shoma-bay',
        name: 'Shoma Bay',
        areaId: 'north-bay-village',
        areaName: 'North Bay Village',
        tagline: {
            en: 'A reimagined island address with panoramic bay views',
            es: 'Una dirección insular reimaginada con vistas panorámicas a la bahía'
        },
        priceFrom: '$840K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'tula-residences',
        name: 'Tula Residences North Bay',
        areaId: 'north-bay-village',
        areaName: 'North Bay Village',
        tagline: {
            en: 'Boutique waterfront residences with an intimate scale',
            es: 'Residencias boutique frente al agua con una escala íntima'
        },
        priceFrom: '$790K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'w-pompano-beach',
        name: 'W Pompano Beach Residences',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'Lifestyle-driven beachfront ownership with W flair',
            es: 'Propiedad frente a la playa impulsada por el estilo de vida con el sello W'
        },
        priceFrom: '$1.45M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'envy-residence',
        name: 'Envy Residences Pompano',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'Completed marina-side residences with flexible one-month rentals',
            es: 'Residencias terminadas junto a la marina con rentas flexibles desde un mes'
        },
        description: {
            en: 'Envy Residences Pompano Beach is a completed waterfront community designed around real day-to-day livability and immediate ownership use. The project blends contemporary interiors, marina access, and a full resort-style amenity experience in a less congested coastal setting with convenient links to Fort Lauderdale, I-95, and Miami.',
            es: 'Envy Residences Pompano Beach es una comunidad frente al agua ya terminada, pensada para una vida diaria funcional y uso inmediato por parte del propietario. El proyecto combina interiores contemporaneos, acceso a marina privada y una experiencia completa de amenidades tipo resort en una zona costera menos congestionada y con conectividad conveniente a Fort Lauderdale, I-95 y Miami.',
        },
        units: {
            en: 'Studios to 3-bedroom residences',
            es: 'Residencias desde estudios hasta 3 habitaciones',
        },
        completionYear: 'Now',
        priceFrom: '$276K',
        type: 'luxury',
        status: 'completed',
        amenities: [
            {en: 'Resort-style pool deck with jacuzzi and cabana zones', es: 'Deck de piscina estilo resort con jacuzzi y zonas de cabanas'},
            {en: 'Private marina with slips for boats up to 35 feet', es: 'Marina privada con slips para embarcaciones de hasta 35 pies'},
            {en: 'Two-level wellness center with strength, yoga, and cardio areas', es: 'Centro wellness de dos niveles con areas de fuerza, yoga y cardio'},
            {en: 'Outdoor social amenities including mini golf, giant chess, and ping pong', es: 'Amenidades sociales al aire libre como mini golf, ajedrez gigante y ping pong'},
            {en: 'Open-air cinema terrace and resident gathering spaces', es: 'Terraza de cine al aire libre y espacios de reunion para residentes'},
            {en: 'Pet spa and dog park with obstacle course', es: 'Pet spa y parque para perros con circuito de obstaculos'},
        ],
        features: [
            {en: 'Completed, fully operational building with immediate move-in availability', es: 'Edificio terminado y totalmente operativo con disponibilidad inmediata'},
            {en: 'Impact-resistant UV-protected windows and select floor-to-ceiling glazing', es: 'Ventanas de impacto con proteccion UV y, en unidades selectas, vidrio de piso a techo'},
            {en: 'Contemporary kitchens with wood cabinetry, Corian countertops, and Samsung Energy Star appliances', es: 'Cocinas contemporaneas con gabinetes de madera, topes Corian y electrodomesticos Samsung Energy Star'},
            {en: 'Master baths with marble tile and frameless shower enclosures', es: 'Banos principales con revestimiento en marmol y duchas con cerramientos sin marco'},
            {en: 'ButterflyMX smartphone guest access, secure package lockers, and EV charging stations', es: 'Acceso de invitados por smartphone con ButterflyMX, lockers seguros para paquetes y estaciones de carga EV'},
            {en: 'Flexible rental policy from one month with fully funded reserves', es: 'Politica de renta flexible desde un mes con reservas totalmente financiadas'},
        ],
    },
    {
        id: 'kempinski-residences',
        name: 'Kempinski Residences Design District',
        areaId: 'miami-design-district',
        areaName: 'Miami Design District',
        tagline: {
            en: 'European hospitality and couture-adjacent living',
            es: 'Hospitalidad europea y una vida cercana a la alta costura'
        },
        priceFrom: '$1.8M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: '14-river-district',
        name: '14 River District',
        areaId: 'miami-river',
        areaName: 'Miami River',
        tagline: {
            en: 'A modern riverfront district created for connected urban life',
            es: 'Un moderno distrito frente al río creado para una vida urbana conectada'
        },
        priceFrom: '$780K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'faena-residences-miami-river',
        name: 'Faena Residences Miami River',
        areaId: 'miami-river',
        areaName: 'Miami River',
        tagline: {
            en: 'A visionary branded community overlooking the river bend',
            es: 'Una visionaria comunidad de marca con vista al recodo del río'
        },
        priceFrom: '$1.95M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'botanic-residences',
        name: 'Botanic Residences',
        areaId: 'miami-river',
        areaName: 'Miami River',
        tagline: {
            en: 'Nature-inspired boutique living with no rental restrictions',
            es: 'Vida boutique inspirada en la naturaleza sin restricciones de renta'
        },
        description: {
            en: 'Botanic Residences is a boutique eight-story condominium in West Brickell, steps from the Miami River, delivering a limited collection of 51 fully furnished residences. Developed by Forth Development in partnership with MICL and designed by CLA+D Architecture, the building pairs nature-inspired interiors of natural tones and organic materials with a fully flexible ownership model — owners may rent daily, monthly, seasonally or long-term with no restrictions. Minutes from Brickell, Downtown and the Health District, construction has topped off with delivery expected in 2026.',
            es: 'Botanic Residences es un condominio boutique de ocho pisos en West Brickell, a pasos del Miami River, que ofrece una colección limitada de 51 residencias totalmente amuebladas. Desarrollado por Forth Development en alianza con MICL y diseñado por CLA+D Architecture, el edificio combina interiores inspirados en la naturaleza con tonos naturales y materiales orgánicos con un modelo de propiedad totalmente flexible: los propietarios pueden rentar por día, mes, temporada o largo plazo sin restricciones. A minutos de Brickell, el Downtown y el Health District, la construcción ya alcanzó su altura máxima con entrega estimada en 2026.',
        },
        address: '758 NW 2nd Street, Miami, FL 33128',
        floors: 8,
        units: {en: '51 fully furnished residences', es: '51 residencias totalmente amuebladas'},
        completionYear: '2026',
        priceFrom: '$450K',
        type: 'residential',
        status: 'under-construction',
        amenities: [
            {en: 'Resort-style pool deck', es: 'Terraza de piscina estilo resort'},
            {en: 'State-of-the-art indoor fitness center', es: 'Gimnasio interior de última generación'},
            {en: 'Co-working space and library', es: 'Espacio de co-working y biblioteca'},
            {en: 'Private meeting spaces', es: 'Salas de reuniones privadas'},
            {
                en: 'No rental restrictions — daily, seasonal or long-term',
                es: 'Sin restricciones de renta: diaria, por temporada o largo plazo'
            },
            {en: 'One year of HOA paid by developer', es: 'Un año de HOA pagado por el desarrollador'},
        ],
        features: [
            {
                en: 'Fully furnished and finished 1- to 3-bedroom residences',
                es: 'Residencias de 1 a 3 habitaciones totalmente amuebladas y terminadas'
            },
            {
                en: 'Gourmet kitchens with custom cabinetry and stainless steel appliances',
                es: 'Cocinas gourmet con gabinetes a medida y electrodomésticos de acero inoxidable'
            },
            {en: 'Washer and dryer in every unit', es: 'Lavadora y secadora en cada unidad'},
            {
                en: 'Smart keyless entry and contemporary lighting package',
                es: 'Entrada inteligente sin llave y paquete de iluminación contemporáneo'
            },
            {
                en: 'Open floorplans with natural tones and organic materials',
                es: 'Plantas abiertas con tonos naturales y materiales orgánicos'
            },
            {
                en: 'Designed by CLA+D Architecture for Forth Development & MICL',
                es: 'Diseñado por CLA+D Architecture para Forth Development y MICL'
            },
        ],
        image: '/images/projects/botanic-residences/01-hero.jpg',
        thumbnail: '/images/projects/botanic-residences/thumbnail.jpg',
        gallery: [
            '/images/projects/botanic-residences/01-hero.jpg',
            '/images/projects/botanic-residences/02-exterior-2.jpg',
            '/images/projects/botanic-residences/03-exterior-3.jpg',
            '/images/projects/botanic-residences/04-pool.jpg',
            '/images/projects/botanic-residences/05-pool-2.jpg',
            '/images/projects/botanic-residences/06-hall.jpg',
            '/images/projects/botanic-residences/07-elevator-foyer.jpg',
            '/images/projects/botanic-residences/08-gym.jpg',
            '/images/projects/botanic-residences/09-shared-office.jpg',
            '/images/projects/botanic-residences/10-office.jpg',
            '/images/projects/botanic-residences/11-living.jpg',
            '/images/projects/botanic-residences/12-kitchen-living.jpg',
            '/images/projects/botanic-residences/13-kitchen.jpg',
            '/images/projects/botanic-residences/14-bedroom.jpg',
            '/images/projects/botanic-residences/15-bathroom.jpg',
            '/images/projects/botanic-residences/16-view.jpg',
        ],
        factsheetPdf: '/images/projects/botanic-residences/hoja.pdf',
        videoUrl: '/images/projects/botanic-residences/video.mp4',
        floorplansPdf: '/images/projects/botanic-residences/planos.pdf',
    },
    {
        id: 'plazelle',
        name: 'Plazelle Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Sixteen boutique residences on the quiet townhome side of the Grove',
            es: 'Dieciséis residencias boutique en el lado tranquilo de townhomes del Grove'
        },
        description: {
            en: 'Plazelle Coconut Grove is a boutique collection of sixteen one- and two-bedroom residences at 3069 Plaza Street, on the quiet townhome side of the Grove and one block from Coral Gables. A coral stone facade with a living green wall lobby, thoughtfully selected finishes and intimate shared spaces bring together the calm of a home and the ease of a building. CocoWalk, Miracle Mile and the Shops at Merrick Park are close by, with the Douglas Road Metrorail and The Underline one block away. Owners can live in the residence, use it as a Miami pied-a-terre or lease it, with short- and long-term options subject to condominium rules.',
            es: 'Plazelle Coconut Grove es una colección boutique de dieciséis residencias de una y dos habitaciones en 3069 Plaza Street, en el lado tranquilo de townhomes del Grove y a una cuadra de Coral Gables. Una fachada de piedra coralina con un lobby de muro verde vivo, acabados cuidadosamente seleccionados y espacios compartidos íntimos combinan la calma de un hogar con la comodidad de un edificio. CocoWalk, Miracle Mile y The Shops at Merrick Park quedan cerca, con el Metrorail de Douglas Road y The Underline a una cuadra. Los propietarios pueden vivir en la residencia, usarla como pied-a-terre en Miami o rentarla, con opciones de corto y largo plazo sujetas a las reglas del condominio.',
        },
        address: '3069 Plaza Street, Miami, FL 33133',
        units: {
            en: '16 residences: four 1-bedroom and twelve 2-bedroom',
            es: '16 residencias: cuatro de 1 habitación y doce de 2 habitaciones'
        },
        type: 'residential',
        status: 'pre-construction',
        amenities: [
            {
                en: 'Rooftop terrace with heated plunge pool and jets',
                es: 'Terraza en la azotea con piscina de inmersión climatizada y jets'
            },
            {
                en: 'Sun loungers, outdoor grills and shaded seating',
                es: 'Camastros, parrillas al aire libre y áreas sombreadas'
            },
            {
                en: 'Fitness room with cardio, strength and trainer-on-demand displays',
                es: 'Gimnasio con cardio, fuerza y pantallas de entrenador a demanda'
            },
            {
                en: 'Secure package storage, private mailboxes and bicycle racks',
                es: 'Almacenamiento seguro de paquetes, buzones privados y bicicleteros'
            },
            {en: 'Covered parking and elevator access to every floor', es: 'Estacionamiento techado y ascensor a todos los pisos'},
        ],
        features: [
            {
                en: 'Coral stone facade and lobby with a living green wall',
                es: 'Fachada de piedra coralina y lobby con muro verde vivo'
            },
            {
                en: 'Ceilings over nine feet and floor-to-ceiling impact windows',
                es: 'Techos de más de nueve pies y ventanas de impacto de piso a techo'
            },
            {
                en: 'Italian cabinetry, Fisher & Paykel refrigerator and dishwasher, LG cooktop and wall oven',
                es: 'Gabinetes italianos, refrigerador y lavaplatos Fisher & Paykel, cooktop y horno LG'
            },
            {en: 'In-residence washer and dryer', es: 'Lavadora y secadora dentro de la residencia'},
            {
                en: 'Private balconies in two-bedroom residences',
                es: 'Balcones privados en las residencias de 2 habitaciones'
            },
            {
                en: 'Developed by SSA Group, architecture by Atelier305, rental management by Homeclub',
                es: 'Desarrollado por SSA Group, arquitectura de Atelier305, administración de rentas por Homeclub'
            },
        ],
        image: '/images/projects/plazelle/01-hero-golden-hour.jpg',
        thumbnail: '/images/projects/plazelle/thumbnail.jpg',
        gallery: [
            '/images/projects/plazelle/01-hero-golden-hour.jpg',
            '/images/projects/plazelle/02-night-coral-stone.jpg',
            '/images/projects/plazelle/03-rooftop-day.jpg',
            '/images/projects/plazelle/04-rooftop-low.jpg',
            '/images/projects/plazelle/05-lobby.jpg',
            '/images/projects/plazelle/06-lobby-2.jpg',
            '/images/projects/plazelle/07-gym.jpg',
            '/images/projects/plazelle/08-corridor.jpg',
            '/images/projects/plazelle/09-unit-a-living.jpg',
            '/images/projects/plazelle/10-unit-a-kitchen.jpg',
            '/images/projects/plazelle/11-unit-a-bedroom.jpg',
            '/images/projects/plazelle/12-unit-a-bath.jpg',
            '/images/projects/plazelle/13-unit-b.jpg',
            '/images/projects/plazelle/14-unit-c.jpg',
            '/images/projects/plazelle/15-unit-d.jpg',
        ],
        factsheetPdf: '/images/projects/plazelle/hoja.pdf',
        floorplansPdf: '/images/projects/plazelle/planos.pdf',
    },
    {
        id: '21-hollywood',
        name: '21 Hollywood',
        areaId: 'hollywood',
        areaName: 'Hollywood',
        tagline: {
            en: 'Resort-style residences minutes from Hollywood Beach and Downtown Hollywood',
            es: 'Residencias estilo resort a minutos de Hollywood Beach y Downtown Hollywood'
        },
        description: {
            en: '21 Hollywood brings elevated living to the heart of Hollywood, Florida, at 2100 N Federal Highway. Studio, 1-, 2- and 3-bedroom floor plans sit minutes from Downtown Hollywood, Hollywood Beach, Fort Lauderdale-Hollywood International Airport and premier shopping, dining and entertainment. Each residence features contemporary finishes, designer kitchens with quartz countertops, Bosch appliances, an in-unit washer and dryer, floor-to-ceiling windows and private balconies, with an 85-ft resort-style pool, rooftop pickleball court, spa and cold plunge, movie theater and resident shuttle service.',
            es: '21 Hollywood trae una vida elevada al corazón de Hollywood, Florida, en 2100 N Federal Highway. Distribuciones de estudio, 1, 2 y 3 habitaciones a minutos de Downtown Hollywood, Hollywood Beach, el Aeropuerto Internacional Fort Lauderdale-Hollywood y las mejores zonas de compras, gastronomía y entretenimiento. Cada residencia cuenta con acabados contemporáneos, cocinas de diseño con cubiertas de cuarzo, electrodomésticos Bosch, lavadora y secadora en la unidad, ventanas de piso a techo y balcones privados, con una piscina estilo resort de 85 pies, cancha de pickleball en la azotea, spa y cold plunge, cine y servicio de transporte para residentes.',
        },
        address: '2100 N Federal Highway, Hollywood, FL 33020',
        units: {
            en: 'Studio, 1-, 2- and 3-bedroom residences',
            es: 'Residencias de estudio, 1, 2 y 3 habitaciones'
        },
        type: 'resort',
        status: 'completed',
        amenities: [
            {en: '85-ft resort-style pool', es: 'Piscina estilo resort de 85 pies'},
            {en: 'Sun deck with private cabanas', es: 'Solárium con cabanas privadas'},
            {en: 'Outdoor grilling and entertainment area', es: 'Área de parrillas y entretenimiento al aire libre'},
            {en: 'Spa and cold plunge', es: 'Spa y cold plunge'},
            {en: 'Rooftop pickleball court', es: 'Cancha de pickleball en la azotea'},
            {en: 'State-of-the-art fitness center, yoga and Pilates room', es: 'Gimnasio de última generación y sala de yoga y Pilates'},
            {en: 'Movie theater and podcast room', es: 'Cine y sala de podcast'},
            {en: 'Co-working lounge and conference room', es: 'Salón de co-working y sala de conferencias'},
            {en: 'Pet bark park and children\'s playground', es: 'Parque para mascotas y área de juegos infantil'},
            {en: 'Exclusive resident shuttle transportation', es: 'Transporte exclusivo para residentes'},
        ],
        features: [
            {en: 'Designer kitchens with quartz countertops and Bosch appliances', es: 'Cocinas de diseño con cubiertas de cuarzo y electrodomésticos Bosch'},
            {en: 'In-unit washer and dryer', es: 'Lavadora y secadora en la unidad'},
            {en: 'Floor-to-ceiling windows and private balconies', es: 'Ventanas de piso a techo y balcones privados'},
            {en: 'On-site storage lockers and bicycle room with repair station', es: 'Bodegas en el sitio y cuarto de bicicletas con estación de reparación'},
        ],
        image: '/images/projects/21-hollywood/01-entrance.jpg',
        thumbnail: '/images/projects/21-hollywood/thumbnail.jpg',
        gallery: [
            '/images/projects/21-hollywood/01-entrance.jpg',
            '/images/projects/21-hollywood/02-building-day.jpg',
            '/images/projects/21-hollywood/03-courtyard.jpg',
            '/images/projects/21-hollywood/04-building-dusk.jpg',
            '/images/projects/21-hollywood/05-pool-deck.jpg',
            '/images/projects/21-hollywood/06-pool-aerial.jpg',
            '/images/projects/21-hollywood/07-aerial.jpg',
            '/images/projects/21-hollywood/08-cabanas.jpg',
            '/images/projects/21-hollywood/09-pool.jpg',
            '/images/projects/21-hollywood/10-lobby.jpg',
            '/images/projects/21-hollywood/11-fitness.jpg',
            '/images/projects/21-hollywood/12-coworking.jpg',
            '/images/projects/21-hollywood/13-lounge.jpg',
            '/images/projects/21-hollywood/14-theater.jpg',
            '/images/projects/21-hollywood/15-kitchen.jpg',
            '/images/projects/21-hollywood/16-living-room.jpg',
            '/images/projects/21-hollywood/17-bedroom.jpg',
            '/images/projects/21-hollywood/18-terrace-view.jpg',
        ],
        factsheetPdf: '/images/projects/21-hollywood/hoja.pdf',
    },
    {
        id: 'alba-palm-beach',
        name: 'Alba Palm Beach',
        areaId: 'west-palm-beach',
        areaName: 'West Palm Beach',
        tagline: {
            en: 'An elegant waterfront address for Palm Beach lifestyles',
            es: 'Una elegante dirección frente al agua para los estilos de vida de Palm Beach'
        },
        priceFrom: '$2.2M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'banyan-tree-residences-wpb',
        name: 'Banyan Tree Residences West Palm Beach',
        areaId: 'west-palm-beach',
        areaName: 'West Palm Beach',
        tagline: {
            en: 'Wellness-driven branded living in the heart of downtown West Palm Beach',
            es: 'Vida de marca centrada en el bienestar en el corazón del downtown de West Palm Beach'
        },
        description: {
            en: "Banyan Tree Residences West Palm Beach blends a holistic wellness philosophy, world-class architecture by OMA, and refined Yabu Pushelberg interiors with the prestige of a globally recognized luxury hospitality brand. The 26-story dual-form landmark tower offers just 88 private corner residences of one to four bedrooms with wraparound terraces, panoramic views and direct elevator entry, plus an exclusive penthouse collection. Developed by Mast Capital and Curated JCZM Development, residents enjoy a full wellness and spa floor, resort-caliber amenities and Sanctuary Club access to more than 100 Banyan Group properties worldwide.",
            es: 'Banyan Tree Residences West Palm Beach combina una filosofía holística de bienestar, arquitectura de clase mundial de OMA e interiores refinados de Yabu Pushelberg con el prestigio de una marca de hospitalidad de lujo reconocida mundialmente. La emblemática torre de forma dual de 26 pisos ofrece solo 88 residencias privadas de esquina de una a cuatro habitaciones con terrazas envolventes, vistas panorámicas y entrada directa por ascensor, además de una exclusiva colección de penthouses. Desarrollado por Mast Capital y Curated JCZM Development, los residentes disfrutan de un piso completo de bienestar y spa, amenidades de nivel resort y acceso al Sanctuary Club en más de 100 propiedades de Banyan Group en todo el mundo.',
        },
        address: '400 Hibiscus Street, West Palm Beach, FL 33401',
        floors: 26,
        units: {en: '88 private residences', es: '88 residencias privadas'},
        priceFrom: '$1.8M',
        type: 'branded',
        status: 'pre-construction',
        amenities: [
            {
                en: 'Full floor dedicated to wellness and spa with reflection and meditation garden',
                es: 'Piso completo dedicado al bienestar y spa con jardín de reflexión y meditación'
            },
            {en: 'Indoor and outdoor fitness pavilion', es: 'Pabellón de fitness interior y exterior'},
            {
                en: 'Hammam, sauna, cold plunge, cryotherapy and meditation dome',
                es: 'Hammam, sauna, inmersión en frío, crioterapia y domo de meditación'
            },
            {
                en: 'Fully-serviced signature pool with cabanas and juice bar',
                es: 'Piscina insignia con servicio completo, cabañas y bar de jugos'
            },
            {
                en: 'Rooftop amenity deck, open-air cinema and speakeasy',
                es: 'Terraza de amenidades en la azotea, cine al aire libre y speakeasy'
            },
            {
                en: 'Golf simulator, putting green, children\'s discovery garden and pet retreat',
                es: 'Simulador de golf, putting green, jardín de descubrimiento infantil y retiro para mascotas'
            },
            {
                en: 'Dedicated 24-hour host with Banyan Tree-trained residential staff',
                es: 'Anfitrión dedicado 24 horas con personal residencial entrenado por Banyan Tree'
            },
            {
                en: 'Sanctuary Club access to 100+ Banyan Group resorts worldwide',
                es: 'Acceso al Sanctuary Club en más de 100 resorts de Banyan Group en el mundo'
            },
        ],
        features: [
            {
                en: 'One- to four-bedroom corner residences with wraparound terraces',
                es: 'Residencias de esquina de una a cuatro habitaciones con terrazas envolventes'
            },
            {
                en: 'Direct elevator entry in most residences',
                es: 'Entrada directa por ascensor en la mayoría de las residencias'
            },
            {
                en: '10\' ceilings with floor-to-ceiling impact-resistant glass',
                es: 'Techos de 10 pies con ventanales de impacto de piso a techo'
            },
            {
                en: 'Yabu Pushelberg-designed kitchens with Sub-Zero and Wolf appliances',
                es: 'Cocinas diseñadas por Yabu Pushelberg con electrodomésticos Sub-Zero y Wolf'
            },
            {
                en: 'Spa-inspired primary baths with freestanding tubs and signature rain showers',
                es: 'Baños principales inspirados en spa con tinas independientes y duchas de lluvia insignia'
            },
            {
                en: 'Prewired for motorized shades and smart home technology',
                es: 'Precableado para persianas motorizadas y tecnología de hogar inteligente'
            },
            {
                en: 'Architecture by OMA, landscaping by Enea Landscape Architecture',
                es: 'Arquitectura de OMA, paisajismo de Enea Landscape Architecture'
            },
        ],
    },
    {
        id: 'the-berkeley',
        name: 'The Berkeley',
        areaId: 'palm-beach',
        areaName: 'Palm Beach',
        tagline: {
            en: 'A new waterfront address overlooking Clear Lake',
            es: 'Una nueva dirección frente al agua con vista a Clear Lake'
        },
        description: {
            en: "The Berkeley is a new waterfront address in the Palm Beaches, rising along the tranquil shores of Clear Lake just moments from downtown West Palm Beach. Each day begins with a sunrise over the Atlantic and ends with unobstructed sunsets over the lake, framed by expansive estate-level private terraces — among the largest in the city. Offering two- to five-bedroom luxury residences priced from $2 million to over $10 million, The Berkeley continues the distinguished legacy of The Bristol, both envisioned and brought to life by renowned developer Al Adelson. Three levels of resort-style amenities — including a rooftop pool and sky lounge with Atlantic and lake views, a seventh-floor family pool with private cabanas, a wellness center and spa, and a fitness studio overlooking Clear Lake — elevate every aspect of daily life.",
            es: 'The Berkeley es una nueva dirección frente al agua en los Palm Beaches, que se eleva a lo largo de las tranquilas orillas de Clear Lake, a solo minutos del downtown de West Palm Beach. Cada día comienza con un amanecer sobre el Atlántico y termina con atardeceres sin obstáculos sobre el lago, enmarcados por amplias terrazas privadas de nivel estate, de las más grandes de la ciudad. Con residencias de lujo de dos a cinco habitaciones desde $2 millones hasta más de $10 millones, The Berkeley continúa el distinguido legado de The Bristol, ambos concebidos y realizados por el renombrado desarrollador Al Adelson. Tres niveles de amenidades estilo resort —incluida una piscina en la azotea con sky lounge y vistas al Atlántico y al lago, una piscina familiar en el séptimo piso con cabañas privadas, un centro de bienestar y spa, y un estudio de fitness con vista a Clear Lake— elevan cada aspecto de la vida diaria.',
        },
        address: '550 S. Australian Ave, West Palm Beach, FL 33401',
        units: {en: '2- to 5-bedroom residences', es: 'Residencias de 2 a 5 habitaciones'},
        priceFrom: '$2M',
        type: 'luxury',
        status: 'pre-construction',
        featured: true,
        amenities: [
            {
                en: 'Rooftop pool and sky lounge with Atlantic and lake views',
                es: 'Piscina en la azotea y sky lounge con vistas al Atlántico y al lago'
            },
            {
                en: '7th-floor family pool with private cabanas and splash pad',
                es: 'Piscina familiar en el piso 7 con cabañas privadas y splash pad'
            },
            {
                en: 'State-of-the-art fitness center overlooking Clear Lake',
                es: 'Gimnasio de última generación con vista a Clear Lake'
            },
            {
                en: 'Wellness center and spa with treatment rooms and his & hers saunas',
                es: 'Centro de bienestar y spa con salas de tratamiento y saunas para él y ella'
            },
            {en: 'Private dining room with chef\'s kitchen', es: 'Comedor privado con cocina de chef'},
            {
                en: 'Golf simulator with lounges and outdoor theatre / event lawn',
                es: 'Simulador de golf con salones y cine al aire libre / jardín de eventos'
            },
            {
                en: 'Concierge, valet, social lounge and co-working spaces',
                es: 'Conserjería, valet, salón social y espacios de coworking'
            },
            {en: 'Covered dog run and grooming space', es: 'Área cubierta para perros y espacio de grooming'},
        ],
        features: [
            {
                en: 'Flow-through layouts with east and west terraces for al fresco dining',
                es: 'Distribuciones pasantes con terrazas al este y al oeste para comer al aire libre'
            },
            {
                en: 'The largest balconies in West Palm Beach with unobstructed water views',
                es: 'Los balcones más grandes de West Palm Beach con vistas al agua sin obstáculos'
            },
            {
                en: '9–10 foot ceilings with floor-to-ceiling windows',
                es: 'Techos de 9 a 10 pies con ventanales de piso a techo'
            },
            {
                en: 'European white oak wood floors and Snaidero Italian cabinetry',
                es: 'Pisos de roble blanco europeo y gabinetes italianos Snaidero'
            },
            {
                en: 'Sub-Zero & Wolf appliances and Waterworks fixtures',
                es: 'Electrodomésticos Sub-Zero y Wolf y grifería Waterworks'
            },
            {
                en: 'Private elevator vestibule with butler\'s pantry',
                es: 'Vestíbulo de ascensor privado con antecocina de mayordomo'
            },
            {
                en: 'Versatile flex room: office, library, wellness studio or guest suite',
                es: 'Sala flexible versátil: oficina, biblioteca, estudio de bienestar o suite de huéspedes'
            },
            {
                en: 'Smart building technology for security, lighting, internet and valet',
                es: 'Tecnología de edificio inteligente para seguridad, iluminación, internet y valet'
            },
        ],
    },
    {
        id: 'estates-by-turnberry',
        name: 'Estates by Turnberry',
        areaId: 'davie',
        areaName: 'Davie',
        tagline: {
            en: "Gated estate living inspired by Davie's equestrian heritage",
            es: 'Vida de estate en comunidad cerrada inspirada en la herencia ecuestre de Davie'
        },
        description: {
            en: "Estates by Turnberry is an exclusive gated community of 151 luxury single-family homes on sprawling, lush homesites in Davie, brought to life by two community-rooted developers: CC Homes, one of the nation's top luxury homebuilders, and Turnberry, one of the world's most celebrated placemakers. Inspired by the town's equestrian roots and designed for modern living, the community offers one- and two-story home designs with flexible floor plans, generous indoor-outdoor living, and opportunities to personalize finishes, kitchens, baths, guest suites and more. Located on SW 154th Avenue just east of Weston, life at the Estates feels peaceful yet effortlessly connected — moments from premier shopping, fine dining, and South Florida's most coveted destinations. Land development kicked off with a ceremonial groundbreaking in March 2026.",
            es: 'Estates by Turnberry es una exclusiva comunidad cerrada de 151 casas unifamiliares de lujo en amplios y frondosos lotes en Davie, creada por dos desarrolladores arraigados en la comunidad: CC Homes, uno de los principales constructores de casas de lujo del país, y Turnberry, uno de los placemakers más celebrados del mundo. Inspirada en las raíces ecuestres del pueblo y diseñada para la vida moderna, la comunidad ofrece diseños de casas de una y dos plantas con planos flexibles, generosa vida interior-exterior y oportunidades de personalizar acabados, cocinas, baños, suites de huéspedes y más. Ubicada en SW 154th Avenue justo al este de Weston, la vida en los Estates se siente tranquila pero conectada sin esfuerzo, a minutos de las mejores tiendas, alta gastronomía y los destinos más codiciados del Sur de Florida. El desarrollo del terreno comenzó con una ceremonia de colocación de la primera piedra en marzo de 2026.',
        },
        address: 'SW 154th Avenue south of SW 14th Street, Davie, FL',
        units: {en: '151 single-family homes', es: '151 casas unifamiliares'},
        priceFrom: '$1.7M',
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {en: 'Gated entrance with gatehouse', es: 'Entrada cerrada con caseta de vigilancia'},
            {en: 'Modern clubhouse with resort-style pool', es: 'Casa club moderna con piscina estilo resort'},
            {en: 'Fitness center and lounge rooms', es: 'Gimnasio y salones lounge'},
            {en: 'Pickleball courts', es: 'Canchas de pickleball'},
            {en: 'Scenic gazebos and lush walking paths', es: 'Gazebos escénicos y frondosos senderos peatonales'},
            {en: 'Nearby horse trails', es: 'Senderos ecuestres cercanos'},
        ],
        features: [
            {
                en: 'One- and two-story home designs with flexible floor plans',
                es: 'Diseños de casas de una y dos plantas con planos flexibles'
            },
            {en: 'Sprawling, lush homesites', es: 'Lotes amplios y frondosos'},
            {en: 'Generous indoor-outdoor living', es: 'Generosa vida interior-exterior'},
            {en: 'Personalizable finishes, kitchens and baths', es: 'Acabados, cocinas y baños personalizables'},
            {en: 'Optional guest suites', es: 'Suites de huéspedes opcionales'},
            {en: 'By CC Homes and Turnberry', es: 'De CC Homes y Turnberry'},
        ],
    },
    {
        id: 'vineyards',
        name: 'Vineyards',
        areaId: 'davie',
        areaName: 'Davie',
        tagline: {
            en: 'New single-family homes and townhomes by D.R. Horton in the heart of Davie',
            es: 'Nuevas casas unifamiliares y townhomes de D.R. Horton en el corazón de Davie'
        },
        description: {
            en: "Vineyards is a vibrant and welcoming new community by D.R. Horton nestled in the heart of Davie, offering a blend of spacious single-family homes and thoughtfully designed townhomes from the builder's Emerald Series. Townhomes range from approximately 1,738 to 1,929 square feet with 3 to 4 bedrooms, flex rooms, 2.5 to 3 bathrooms, and a 1-car garage, while single-family homes span 1,739 to 3,059 square feet with 4 to 5 bedrooms, 2 to 4 bathrooms, and a spacious 2-car garage. Located at 7250 Griffin Road with quick access to Fort Lauderdale, the community fosters a true neighborhood atmosphere with a charming tot lot and beautifully landscaped green spaces — the perfect balance of comfort, convenience, and community spirit.",
            es: 'Vineyards es una nueva comunidad vibrante y acogedora de D.R. Horton en el corazón de Davie, que ofrece una mezcla de amplias casas unifamiliares y townhomes cuidadosamente diseñados de la Serie Emerald del constructor. Los townhomes van de aproximadamente 1,738 a 1,929 pies cuadrados con 3 a 4 habitaciones, cuartos flex, 2.5 a 3 baños y garaje para 1 auto, mientras que las casas unifamiliares abarcan de 1,739 a 3,059 pies cuadrados con 4 a 5 habitaciones, 2 a 4 baños y un amplio garaje para 2 autos. Ubicada en 7250 Griffin Road con rápido acceso a Fort Lauderdale, la comunidad fomenta un verdadero ambiente de vecindario con un encantador parque infantil y hermosas áreas verdes ajardinadas: el equilibrio perfecto entre confort, conveniencia y espíritu comunitario.',
        },
        address: '7250 Griffin Road, Davie, FL 33314',
        floors: 2,
        units: {en: 'Single-family homes & townhomes', es: 'Casas unifamiliares y townhomes'},
        completionYear: 'Now',
        priceFrom: '$715K',
        type: 'residential',
        status: 'under-construction',
        amenities: [
            {en: 'Charming tot lot playground', es: 'Encantador parque infantil'},
            {en: 'Beautifully landscaped green spaces', es: 'Hermosas áreas verdes ajardinadas'},
            {
                en: 'Neighborhood atmosphere designed for connection',
                es: 'Ambiente de vecindario diseñado para la conexión'
            },
            {
                en: 'On-site sales center open seven days a week',
                es: 'Centro de ventas en sitio abierto los siete días de la semana'
            },
            {
                en: 'Quick access to Griffin Road and Fort Lauderdale',
                es: 'Rápido acceso a Griffin Road y Fort Lauderdale'
            },
        ],
        features: [
            {
                en: 'Townhomes of 1,738–1,929 sq ft with 3–4 bedrooms and flex rooms',
                es: 'Townhomes de 1,738–1,929 pies cuadrados con 3–4 habitaciones y cuartos flex'
            },
            {
                en: 'Single-family homes of 1,739–3,059 sq ft with 4–5 bedrooms',
                es: 'Casas unifamiliares de 1,739–3,059 pies cuadrados con 4–5 habitaciones'
            },
            {
                en: '1-car garages in townhomes, 2-car garages in single-family homes',
                es: 'Garaje para 1 auto en townhomes y para 2 autos en casas unifamiliares'
            },
            {
                en: 'One- and two-story floor plans, including Merrit, Robie and Ponte Vedra',
                es: 'Planos de una y dos plantas, incluyendo Merrit, Robie y Ponte Vedra'
            },
            {en: "From D.R. Horton's Emerald Series", es: 'De la Serie Emerald de D.R. Horton'},
            {
                en: "By D.R. Horton, America's largest homebuilder",
                es: 'De D.R. Horton, el constructor de viviendas más grande de Estados Unidos'
            },
        ],
    },
    {
        id: 'andare-residences',
        name: 'Andare Residences',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {en: 'Designed by Pininfarina for Las Olas', es: 'Diseñado por Pininfarina para Las Olas'},
        priceFrom: '$1.4M',
        type: 'luxury',
        status: 'under-construction',
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: ''
    },
    {
        id: 'ritz-carlton-estero-bay-residences',
        name: 'Ritz-Carlton Residences, Estero Bay',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {en: 'Branded coastal living on Estero Bay', es: 'Vida costera de marca sobre Estero Bay'},
        priceFrom: '$2.2M',
        type: 'branded',
        status: 'pre-construction',
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: ''
    },
    {
        id: 'bungalow-east',
        name: 'Bungalow East',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Boutique beachfront residences with a house-like feel',
            es: 'Residencias boutique frente a la playa con sensación de casa'
        },
        priceFrom: '$1.8M',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (7).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (8).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (9).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (10).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (11).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (12).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (13).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/image-gallery/image (14).jpg'),
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/bungalow-east/pdfs/planos.pdf'),
        videoUrl: ''
    },
    {
        id: 'sixth-and-rio',
        name: 'Sixth & Rio',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Waterfront park-side living at the river bend',
            es: 'Vida frente al agua junto al parque en el recodo del río'
        },
        priceFrom: '$950K',
        type: 'luxury',
        status: 'pre-construction',
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: ''
    },
    {
        id: 'viceroy-fort-lauderdale',
        name: 'Viceroy Residences Fort Lauderdale',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Hospitality-infused high-rise living by the beach',
            es: 'Vida en torre con hospitalidad integrada junto a la playa'
        },
        priceFrom: '$1.3M',
        type: 'branded',
        status: 'pre-construction',
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: ''
    },
    {
        id: 'selene-fort-lauderdale',
        name: 'Selene Oceanfront Residences',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Fort Lauderdale Beach\'s newest and tallest oceanfront towers',
            es: 'Las torres frente al mar más nuevas y altas de Fort Lauderdale Beach'
        },
        description: {
            en: 'Selene Oceanfront Residences is a twin-tower landmark on Fort Lauderdale Beach, rising 26 stories with two- and three-bedroom residences and a limited collection of penthouses designed to the highest standards of quality and craftsmanship. Expansive glass captures panoramic ocean, Intracoastal and skyline views, while residents enjoy an elevated oceanfront pool deck, fitness center and a curated amenity collection. Completed and move-in ready, with final developer residences now available.',
            es: 'Selene Oceanfront Residences es un hito de torres gemelas en Fort Lauderdale Beach, que se eleva 26 pisos con residencias de dos y tres habitaciones y una colección limitada de penthouses diseñados con los más altos estándares de calidad y artesanía. Amplios ventanales capturan vistas panorámicas del océano, el Intracoastal y el skyline, mientras los residentes disfrutan de una terraza de piscina elevada frente al mar, gimnasio y una colección curada de amenidades. Terminado y listo para mudarse, con las últimas residencias del desarrollador ahora disponibles.',
        },
        address: '3000 Alhambra Street, Fort Lauderdale, FL 33304',
        floors: 26,
        completionYear: 'Now',
        priceFrom: '$2M',
        type: 'luxury',
        status: 'completed',
        amenities: [
            {en: 'Elevated oceanfront pool deck', es: 'Terraza de piscina elevada frente al mar'},
            {en: 'State-of-the-art fitness center', es: 'Gimnasio de última generación'},
            {en: 'Resident lounges and club rooms', es: 'Salones y salas de club para residentes'},
            {en: 'Concierge services', es: 'Servicios de conserjería'},
            {en: 'Direct beach access', es: 'Acceso directo a la playa'},
            {en: 'Valet parking', es: 'Valet parking'},
        ],
        features: [
            {
                en: 'Two- and three-bedroom residences plus penthouses',
                es: 'Residencias de dos y tres habitaciones más penthouses'
            },
            {
                en: 'Panoramic ocean, Intracoastal and skyline views',
                es: 'Vistas panorámicas del océano, el Intracoastal y el skyline'
            },
            {en: 'Floor-to-ceiling impact glass', es: 'Ventanales de impacto de piso a techo'},
            {en: 'Chef\'s kitchens with islands and pantries', es: 'Cocinas de chef con islas y despensas'},
            {en: 'Spa-style primary baths', es: 'Baños principales estilo spa'},
            {en: 'Move-in ready, never lived in', es: 'Listas para mudarse, nunca habitadas'},
        ],
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: '',
    },
    {
        id: 'ombelle',
        name: 'Ombelle',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Modern waterfront living in Fort Lauderdale',
            es: 'Vida moderna frente al agua en Fort Lauderdale'
        },
        priceFrom: '$800K',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (7).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (8).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (9).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (10).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (11).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (12).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (13).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (14).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (15).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (16).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (17).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (18).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (19).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (20).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (21).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (22).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (23).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (24).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (25).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (26).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/image-gallery/image (27).jpg'),
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/ombelle/pdfs/planos.pdf'),
        videoUrl: ''
    },
    {
        id: '3000-waterside',
        name: '3000 Waterside',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Sophisticated residences with panoramic water views',
            es: 'Residencias sofisticadas con vistas panorámicas al agua'
        },
        priceFrom: '$1.0M',
        type: 'luxury',
        status: 'pre-construction',
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/3000-waterside/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/3000-waterside/pdfs/planos.pdf'),
        videoUrl: ''
    },
    {
        id: 'windsor-cay-resort',
        name: 'Windsor Cay Resort',
        areaId: 'orlando',
        areaName: 'Orlando',
        tagline: {
            en: 'A vacation-home resort designed for leisure and flexibility',
            es: 'Un resort de casas de vacaciones diseñado para el ocio y la flexibilidad'
        },
        priceFrom: '$690K',
        type: 'resort',
        status: 'under-construction'
    },
    {
        id: 'doppio',
        name: 'Doppio Orlando',
        areaId: 'orlando',
        areaName: 'Orlando',
        tagline: {
            en: 'A dual-lifestyle resort concept near Orlando\'s major attractions',
            es: 'Un concepto de resort de doble estilo de vida cerca de las principales atracciones de Orlando'
        },
        priceFrom: '$630K',
        type: 'resort',
        status: 'pre-construction'
    },
    {
        id: 'dania-project',
        name: 'Dania Beach Residences',
        areaId: 'dania-beach',
        areaName: 'Dania Beach',
        tagline: {
            en: 'Modern coastal living near marina, airport, and beach',
            es: 'Vida costera moderna cerca de la marina, el aeropuerto y la playa'
        },
        priceFrom: '$720K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'anantara',
        name: 'Anantara Residences Miami',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {
            en: 'Thai-inspired wellness living rising 650 feet above Biscayne Bay',
            es: 'Vida de bienestar de inspiración tailandesa que se eleva 650 pies sobre la Bahía de Biscayne'
        },
        priceFrom: '$1.8M',
        type: 'branded',
        status: 'pre-construction',
        featured: true,
        image: '/images/projects/anantara/01-hero.jpg',
        thumbnail: '/images/projects/anantara/thumbnail.webp',
        gallery: [
            '/images/projects/anantara/01-hero.jpg',
            '/images/projects/anantara/02-exterior.jpg',
            '/images/projects/anantara/03-dropoff.jpg',
            '/images/projects/anantara/04-pool.jpg',
            '/images/projects/anantara/05-amenity-deck.jpg',
            '/images/projects/anantara/06-lobby.jpg',
            '/images/projects/anantara/07-garden-night.jpg',
            '/images/projects/anantara/08-motor-court.jpg',
        ],
    },
    {
        id: 'nobe-parc-residences',
        name: 'NoBe Parc',
        areaId: 'north-beach',
        areaName: 'North Beach',
        tagline: {
            en: 'Wellness-led North Beach living, furnished and free of rental restrictions',
            es: 'Vida en North Beach centrada en el bienestar, amueblada y sin restricciones de renta'
        },
        description: {
            en: 'NoBe Parc brings a wellness-oriented residential address to North Beach, on 72nd and Abbott Avenue a few blocks from the sand. The 14-story building holds 232 residences, from studios to 3 Bed + Den layouts, each delivered furnished by Crate & Barrel and paired with beach club access. There are no rental restrictions, so owners are free to use the residence themselves, rent it short-term, or do both. Robert Finvarb Companies is developing the project with architecture by Arquitectonica; pricing starts in the $580s and the deposit structure runs 20% at contract, 10% at groundbreaking in Q1 2027, 10% at top-off in Q3 2028, and the 60% balance at closing in Q2 2029.',
            es: 'NoBe Parc trae a North Beach una dirección residencial enfocada en el bienestar, en la 72 y Abbott Avenue, a pocas cuadras de la arena. El edificio de 14 pisos alberga 232 residencias, desde estudios hasta distribuciones de 3 habitaciones más den, todas entregadas amuebladas por Crate & Barrel y con acceso a club de playa. No hay restricciones de renta, de modo que el propietario puede habitar la residencia, rentarla a corto plazo o ambas cosas. Robert Finvarb Companies desarrolla el proyecto con arquitectura de Arquitectonica; los precios comienzan desde los $580 mil y la estructura de depósitos es de 20% al contrato, 10% al inicio de obra en el primer trimestre de 2027, 10% al top-off en el tercer trimestre de 2028 y el 60% restante al cierre en el segundo trimestre de 2029.',
        },
        address: '7140 Abbott Avenue, Miami Beach, FL 33141',
        floors: 14,
        units: {
            en: '232 residences, studios to 3 Bed + Den',
            es: '232 residencias, de estudios a 3 habitaciones + den'
        },
        completionYear: '2029',
        priceFrom: '$580K',
        type: 'resort',
        status: 'pre-construction',
        featured: true,
        amenities: [
            {en: 'Private beach club access', es: 'Acceso a club de playa privado'},
            {
                en: 'Resort-style pool deck with cabanas and sun terrace',
                es: 'Terraza de piscina estilo resort con cabanas y solárium'
            },
            {
                en: 'Wellness floor with sauna, steam room and cold plunge',
                es: 'Piso de bienestar con sauna, baño de vapor e inmersión fría'
            },
            {en: 'Fitness center and rooftop yoga deck', es: 'Gimnasio y terraza de yoga en la azotea'},
            {
                en: 'Rooftop sunset lounge and social lawn',
                es: 'Sunset lounge y jardín social en la azotea'
            },
            {en: 'Club room and co-working lounge', es: 'Club room y salón de co-working'},
            {
                en: 'No rental restrictions — short-term rentals permitted',
                es: 'Sin restricciones de renta: se permiten rentas de corto plazo'
            },
        ],
        features: [
            {
                en: 'Delivered fully furnished by Crate & Barrel',
                es: 'Entregadas totalmente amuebladas por Crate & Barrel'
            },
            {
                en: 'Studios through 3 Bed + Den layouts, each with a private terrace',
                es: 'Distribuciones de estudio a 3 habitaciones + den, cada una con terraza privada'
            },
            {en: 'Architecture by Arquitectonica', es: 'Arquitectura de Arquitectonica'},
            {
                en: 'Developed by Robert Finvarb Companies',
                es: 'Desarrollado por Robert Finvarb Companies'
            },
            {
                en: 'Walkable to the beach, the boardwalk and Ocean Terrace Park',
                es: 'A poca distancia caminando de la playa, el boardwalk y Ocean Terrace Park'
            },
            {
                en: 'Deposit structure: 20% contract, 10% groundbreaking, 10% top-off, 60% closing',
                es: 'Estructura de depósitos: 20% contrato, 10% inicio de obra, 10% top-off, 60% cierre'
            },
        ],
        image: '/images/projects/nobe-parc/01-aerial.jpg',
        thumbnail: '/images/projects/nobe-parc/thumbnail.webp',
        gallery: [
            '/images/projects/nobe-parc/01-aerial.jpg',
            '/images/projects/nobe-parc/02-ocean-terraces.jpg',
            '/images/projects/nobe-parc/03-entrance.jpg',
            '/images/projects/nobe-parc/04-pool-deck.jpg',
            '/images/projects/nobe-parc/05-social-lawn.jpg',
            '/images/projects/nobe-parc/06-club-room.jpg',
            '/images/projects/nobe-parc/07-street-view.jpg',
            '/images/projects/nobe-parc/08-north-beach-location.jpg',
        ],
    },
    {
        id: 'palm-tree-residences',
        name: 'Palm Tree Residences Miami',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'Fully furnished, hospitality-driven living in Downtown Miami\'s entertainment corridor',
            es: 'Vida totalmente amueblada con servicios de hospitalidad en el corredor de entretenimiento de Downtown Miami'
        },
        description: {
            en: 'Palm Tree Residences Miami rises 37 stories at 31 NW 10th Street in the heart of Downtown Miami\'s entertainment corridor. The tower holds 483 residences — Junior Suites, Junior Suites + Den, 1 Bed + Den, 2 and 3 Bedrooms, plus 8 penthouses — each delivered completely finished and furnished, with no rental restrictions. Prices start in the $500,000s for studios and reach $1.8 million for three-bedroom residences, with an HOA of $1.79 per square foot. Hospitality-inspired services include a beach club, two complimentary vehicles for residents, concierge, front desk, a full security team, pool attendants with towel and water service, a spa and gym, valet and bellman service, and newspaper delivery. Delivery is expected in Q1 2030.',
            es: 'Palm Tree Residences Miami se eleva 37 pisos en 31 NW 10th Street, en el corazón del corredor de entretenimiento de Downtown Miami. La torre cuenta con 483 residencias — Junior Suites, Junior Suites + Den, 1 dormitorio + Den, 2 y 3 dormitorios, además de 8 penthouses — todas entregadas completamente terminadas y amuebladas, sin restricciones de alquiler. Los precios comienzan en los $500,000 para estudios y llegan hasta $1.8 millones para los de tres habitaciones, con un HOA de $1.79 por pie cuadrado. Los servicios inspirados en hospitalidad incluyen club de playa, 2 vehículos de cortesía para residentes, concierge, recepción, equipo completo de seguridad, asistentes de piscina con servicio de toallas y agua, spa y gimnasio, servicio de valet y botones, y entrega de periódicos. Entrega estimada en el primer trimestre de 2030.',
        },
        address: '31 NW 10th Street, Miami, FL 33136',
        floors: 37,
        units: {
            en: '483 residences, Junior Suites to 3 Bedrooms plus 8 penthouses',
            es: '483 residencias, de Junior Suites a 3 dormitorios más 8 penthouses'
        },
        completionYear: '2030',
        priceFrom: '$500K',
        type: 'resort',
        status: 'pre-construction',
        featured: true,
        amenities: [
            {en: 'Beach club', es: 'Club de playa'},
            {en: '2 complimentary vehicles for residents', es: '2 vehículos de cortesía para residentes'},
            {en: 'Concierge and front desk', es: 'Concierge y recepción'},
            {en: 'Full security team', es: 'Equipo completo de seguridad'},
            {
                en: 'Pool attendants with towel and water service',
                es: 'Asistentes de piscina con servicio de toallas y agua'
            },
            {en: 'Spa and gym with towel and water service', es: 'Spa y gimnasio con servicio de toallas y agua'},
            {en: 'Rooftop pool deck and padel court', es: 'Terraza de piscina en la azotea y cancha de pádel'},
            {en: 'Valet and bellman service', es: 'Servicio de valet y botones'},
            {en: 'Newspaper delivery service', es: 'Servicio de entrega de periódicos'},
            {
                en: 'No rental restrictions',
                es: 'Sin restricciones de alquiler'
            },
        ],
        features: [
            {
                en: 'Delivered completely finished and furnished',
                es: 'Entregadas completamente terminadas y amuebladas'
            },
            {
                en: 'Junior Suites (avg. 501 sq ft), Junior Suites + Den (626), 1 Bed + Den (605), 2 Bed (857), 3 Bed (1,209) and Penthouses (1,390)',
                es: 'Junior Suites (prom. 501 pies²), Junior Suites + Den (626), 1 dormitorio + Den (605), 2 dormitorios (857), 3 dormitorios (1,209) y Penthouses (1,390)'
            },
            {en: 'HOA of $1.79 per square foot', es: 'HOA de $1.79 por pie cuadrado'},
            {
                en: 'Deposit structure: 10% at contract, 10% at 6 months, 10% at groundbreaking (April 2027), 10% at groundbreaking anniversary',
                es: 'Estructura de depósitos: 10% al contrato, 10% a los 6 meses, 10% al inicio de obra (abril 2027), 10% al aniversario del inicio de obra'
            },
            {en: 'Estimated delivery Q1 2030', es: 'Entrega estimada en el primer trimestre de 2030'},
        ],
        image: '/images/projects/palm-tree-residences/01-hero.jpg',
        thumbnail: '/images/projects/palm-tree-residences/thumbnail.jpg',
        gallery: [
            '/images/projects/palm-tree-residences/01-hero.jpg',
            '/images/projects/palm-tree-residences/02-rooftop-pool-deck.jpg',
            '/images/projects/palm-tree-residences/03-ground-level-venue.jpg',
            '/images/projects/palm-tree-residences/04-lobby.jpg',
            '/images/projects/palm-tree-residences/05-reception.jpg',
            '/images/projects/palm-tree-residences/06-gym.jpg',
            '/images/projects/palm-tree-residences/07-padel-court.jpg',
            '/images/projects/palm-tree-residences/08-office.jpg',
            '/images/projects/palm-tree-residences/09-living-room.jpg',
            '/images/projects/palm-tree-residences/10-kitchen.jpg',
            '/images/projects/palm-tree-residences/11-primary-bedroom.jpg',
            '/images/projects/palm-tree-residences/12-primary-bathroom.jpg',
        ],
        factsheetPdf: '/images/projects/palm-tree-residences/hoja.pdf',
        videoUrl: '/images/projects/palm-tree-residences/video.mp4',
        floorplansPdf: '/images/projects/palm-tree-residences/planos.pdf',
    },
    {
        id: 'one-twenty-signature',
        name: 'One Twenty Signature',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Your home and your office, one block from Brickell City Centre',
            es: 'Tu hogar y tu oficina, a una cuadra de Brickell City Centre'
        },
        description: {
            en: 'One Twenty Signature Brickell by PMG rises 40 stories at 120 SW 8th Street, one block from Brickell City Centre. The tower pairs 459 fully finished and furnished residences with 459 separately deeded office suites — two deeded properties for the price of one — plus 50,000 sq ft of amenities, a flexible daily, weekly, or monthly rental program, and access to a beach club at the Marriott with transportation included. Already under construction with estimated delivery in June 2028.',
            es: 'One Twenty Signature Brickell de PMG se eleva 40 pisos en 120 SW 8th Street, a una cuadra de Brickell City Centre. La torre combina 459 residencias totalmente terminadas y amuebladas con 459 oficinas con escritura independiente — dos propiedades con escritura por el precio de una — además de 50,000 pies cuadrados de amenidades, un programa flexible de alquiler diario, semanal o mensual, y acceso a un club de playa en el Marriott con transporte incluido. Ya en construcción con entrega estimada en junio de 2028.',
        },
        address: '120 SW 8th Street, Miami, FL 33130',
        floors: 40,
        units: {en: '459 residences + 459 office suites', es: '459 residencias + 459 oficinas'},
        completionYear: '2028',
        priceFrom: '$700K',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {en: '50,000 sq ft of amenities', es: '50,000 pies cuadrados de amenidades'},
            {
                en: 'Beach club access at Marriott with transportation',
                es: 'Acceso a club de playa en el Marriott con transporte'
            },
            {en: 'Residents club and lounge', es: 'Club y salón de residentes'},
            {en: 'State-of-the-art gym', es: 'Gimnasio de última generación'},
            {en: 'Valet parking', es: 'Valet parking'},
            {en: 'Office conference rooms and lounges', es: 'Salas de conferencias y salones de oficina'},
        ],
        features: [
            {
                en: 'Fully finished and furnished by COTOFANA Design',
                es: 'Totalmente terminadas y amuebladas por COTOFANA Design'
            },
            {
                en: 'Private deeded office included with each residence',
                es: 'Oficina privada con escritura incluida con cada residencia'
            },
            {
                en: 'Flexible rental program: daily, weekly, or monthly',
                es: 'Programa flexible de alquiler: diario, semanal o mensual'
            },
            {en: 'Primary bathrooms with marble countertops', es: 'Baños principales con encimeras de mármol'},
            {en: 'Finished closets and TVs in all bedrooms', es: 'Clósets terminados y TVs en todas las habitaciones'},
            {en: 'Wine coolers in select residences', es: 'Cavas de vino en residencias seleccionadas'},
        ],
    },
    {
        id: 'one-twenty-brickell-residences',
        name: 'One Twenty Brickell Residences',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Fully furnished Brickell living with a deeded office suite in every home',
            es: 'Vida amueblada en Brickell con oficina con escritura en cada hogar'
        },
        description: {
            en: 'One Twenty Brickell Residences by PMG rises 34 stories at 120 SW 9th Street in West Brickell, one minute from Brickell City Centre. The sold-out tower pairs 240 fully finished and furnished studio-to-three-bedroom residences with a separately deeded office suite per home — a first-of-its-kind concept in Miami — plus 60,000 sq ft of amenities spanning a sky bar, wellness spa, pickleball court, and pool deck. Designed by Sieger Suarez Architects with interiors by Cotofana Designs, cranes are on site and vertical construction is underway with delivery expected in 2028.',
            es: 'One Twenty Brickell Residences de PMG se eleva 34 pisos en 120 SW 9th Street en West Brickell, a un minuto de Brickell City Centre. La torre agotada combina 240 residencias totalmente terminadas y amuebladas, de estudio a tres habitaciones, con una oficina con escritura independiente por hogar — un concepto pionero en Miami — además de 60,000 pies cuadrados de amenidades que incluyen sky bar, spa de bienestar, cancha de pickleball y terraza de piscina. Diseñado por Sieger Suarez Architects con interiores de Cotofana Designs, las grúas ya están en el sitio y la construcción vertical está en marcha con entrega estimada en 2028.',
        },
        address: '120 SW 9th Street, Miami, FL 33130',
        floors: 34,
        units: {en: '240 residences', es: '240 residencias'},
        completionYear: '2028',
        priceFrom: '$750K',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {en: '60,000 sq ft of luxury amenities', es: '60,000 pies cuadrados de amenidades de lujo'},
            {
                en: 'Sky bar and lounge with Brickell skyline views',
                es: 'Sky bar y salón con vistas al horizonte de Brickell'
            },
            {
                en: 'Double-height owners lounge with catering kitchen',
                es: 'Salón de propietarios de doble altura con cocina de catering'
            },
            {en: 'Pool deck and yoga lawn', es: 'Terraza de piscina y jardín de yoga'},
            {en: 'Wellness spa and fitness center', es: 'Spa de bienestar y gimnasio'},
            {en: 'Pickleball court, cafe and juice bar', es: 'Cancha de pickleball, cafetería y bar de jugos'},
        ],
        features: [
            {en: 'Fully furnished and finished residences', es: 'Residencias totalmente amuebladas y terminadas'},
            {
                en: 'Deeded private office suite included with each home',
                es: 'Oficina privada con escritura incluida con cada hogar'
            },
            {
                en: 'Designer polywood floors and built-in master closets',
                es: 'Pisos de polimadera de diseñador y clósets integrados en dormitorio principal'
            },
            {
                en: 'High-end washer and dryer in every residence',
                es: 'Lavadora y secadora de alta gama en cada residencia'
            },
            {
                en: 'Smart home technology and contemporary lighting',
                es: 'Tecnología de hogar inteligente e iluminación contemporánea'
            },
            {
                en: 'Studios to three-bedroom layouts from 547 to 1,661 sq ft',
                es: 'Distribuciones de estudio a tres habitaciones de 547 a 1,661 pies cuadrados'
            },
        ],
    },
    {
        id: 'the-residences-at-mandarin-oriental',
        name: 'The Residences at Mandarin Oriental',
        areaId: 'brickell-key',
        areaName: 'Brickell Key',
        tagline: {
            en: 'The Residences at Mandarin Oriental in Brickell Key',
            es: 'The Residences at Mandarin Oriental en Brickell Key'
        },
        priceFrom: '$6.6M',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'rivage-bal-harbour',
        name: 'Rivage Bal Harbour',
        areaId: 'bal-harbour',
        areaName: 'Bal Harbour',
        tagline: {en: 'Rivage Bal Harbour in Bal Harbour', es: 'Rivage Bal Harbour en Bal Harbour'},
        priceFrom: '$8.0M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: '501-first-residences',
        name: '501 First Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: '501 First Residences in Downtown Miami', es: '501 First Residences en Downtown Miami'},
        priceFrom: '$375K',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'the-crosby-miami-world-center',
        name: 'The Crosby Miami World Center',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'The Crosby Miami World Center in Downtown Miami',
            es: 'The Crosby Miami World Center en Downtown Miami'
        },
        priceFrom: '$379K',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'gale-hotel-and-residences',
        name: 'Gale Hotel & Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'Gale Hotel & Residences in Downtown Miami', es: 'Gale Hotel & Residences en Downtown Miami'},
        priceFrom: '$389K',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'cloud-one-residences',
        name: 'Cloud One Residences',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {en: 'Cloud One Residences in Wynwood', es: 'Cloud One Residences en Wynwood'},
        priceFrom: '$491K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: '14-roc-miami',
        name: '14 Roc Miami',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: '14 Roc Miami in Downtown Miami', es: '14 Roc Miami en Downtown Miami'},
        priceFrom: '$509K',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (9).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (10).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (11).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (12).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (13).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (14).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (15).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (16).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (17).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (18).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (19).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (20).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (21).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (22).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (23).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (24).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (25).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (26).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (27).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (28).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (29).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (30).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (31).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (32).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (33).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (34).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (35).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (36).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/image-gallery/image (37).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/14-roc-miami/video.mp4')
    },
    {
        id: '26th-and-2nd-wynwood',
        name: 'Twenty Sixth & 2nd Wynwood Residences',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {
            en: 'The first luxury condos with deeded office suites, partnered with Airbnb',
            es: 'Los primeros condos de lujo con oficinas con escritura, en alianza con Airbnb'
        },
        description: {
            en: 'Twenty Sixth & 2nd Wynwood Residences, by PMG and LNDMRK Development with architecture by Cube 3, is an 8-story boutique building of 233 luxury residences in the heart of Wynwood. Each residence is designed with a dedicated office space, and owners can host their home and office 365 days a year on Airbnb with full-service on-site management. The building offers 32,000 sq ft of wellness-inspired amenities including a meditation glass house, thermal circuit, and an elevated resort-style rooftop pool and lounge.',
            es: 'Twenty Sixth & 2nd Wynwood Residences, de PMG y LNDMRK Development con arquitectura de Cube 3, es un edificio boutique de 8 pisos con 233 residencias de lujo en el corazón de Wynwood. Cada residencia está diseñada con un espacio de oficina dedicado, y los propietarios pueden ofrecer su hogar y oficina en Airbnb los 365 días del año con administración de servicio completo en el edificio. Ofrece 32,000 pies cuadrados de amenidades inspiradas en el bienestar, incluyendo una casa de cristal de meditación, circuito termal y una piscina rooftop estilo resort con lounge.',
        },
        floors: 8,
        units: {en: '233 residences', es: '233 residencias'},
        priceFrom: '$540K',
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {en: '32,000 sq ft of wellness-inspired amenities', es: '32,000 pies cuadrados de amenidades de bienestar'},
            {en: 'Resort-style rooftop pool and lounge', es: 'Piscina rooftop estilo resort y lounge'},
            {en: 'Meditation glass house and thermal circuit', es: 'Casa de cristal de meditación y circuito termal'},
            {en: 'Outdoor infrared sauna and steam room', es: 'Sauna infrarrojo exterior y sala de vapor'},
            {en: 'Conference rooms and office lounges', es: 'Salas de conferencias y salones de oficina'},
            {en: 'Curated custom art installations', es: 'Instalaciones de arte personalizadas'},
        ],
        features: [
            {en: 'Dedicated office space in every residence', es: 'Espacio de oficina dedicado en cada residencia'},
            {en: 'Host home and office 365 days on Airbnb', es: 'Alquila hogar y oficina 365 días en Airbnb'},
            {en: 'Fully furnished residences and office suites', es: 'Residencias y oficinas totalmente amuebladas'},
            {en: 'Full-service on-site management', es: 'Administración de servicio completo en el edificio'},
            {en: 'Smart building technology', es: 'Tecnología de edificio inteligente'},
            {en: 'Views of Wynwood and the Miami skyline', es: 'Vistas de Wynwood y el skyline de Miami'},
        ],
    },
    {
        id: 'one-west-12-miami',
        name: 'One West 12 Miami',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'One West 12 Miami in Downtown Miami', es: 'One West 12 Miami en Downtown Miami'},
        priceFrom: '$550K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'frida-kahlo-wynwood',
        name: 'Frida Kahlo Wynwood',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {en: 'Frida Kahlo Wynwood in Wynwood', es: 'Frida Kahlo Wynwood en Wynwood'},
        priceFrom: '$550K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: '7200-collins',
        name: '7200 Collins',
        areaId: 'north-beach',
        areaName: 'North Beach',
        tagline: {en: '7200 Collins in North Beach', es: '7200 Collins en North Beach'},
        priceFrom: '$550K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'flow-house-miami',
        name: 'Flow House Miami',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {
            en: 'Furnished, turnkey residences at the centre of Miami Worldcenter',
            es: 'Residencias amuebladas y llave en mano en el corazón de Miami Worldcenter'
        },
        description: {
            en: 'Flow House is a completed 41-story tower at 697 North Miami Avenue, in the middle of the Miami Worldcenter district. Flow & Partners built it with Merrimac Ventures around 466 fully furnished residences, from studios to two-bedrooms of roughly 300 to 1,050 square feet, plus more than 46,000 square feet of amenities weighted toward wellness, work and community. Owners can opt into a developer-backed leaseback with fully managed rental services, and 36,900 square feet of ground-floor retail and dining sit directly below. Closings are underway and pricing starts at $480,000.',
            es: 'Flow House es una torre terminada de 41 pisos en el 697 de North Miami Avenue, en pleno distrito de Miami Worldcenter. Flow & Partners la construyó junto a Merrimac Ventures en torno a 466 residencias totalmente amuebladas, desde estudios hasta dos habitaciones de unos 300 a 1,050 pies cuadrados, más de 46,000 pies cuadrados de amenidades orientadas al bienestar, el trabajo y la comunidad. El propietario puede optar por un leaseback respaldado por el desarrollador con gestión de renta incluida, y 36,900 pies cuadrados de retail y restaurantes ocupan la planta baja. Los cierres ya están en marcha y los precios comienzan en $480,000.',
        },
        address: '697 North Miami Avenue, Miami, FL 33136',
        floors: 41,
        units: {
            en: '466 furnished residences, studios to 2 bedrooms',
            es: '466 residencias amuebladas, de estudios a 2 habitaciones'
        },
        completionYear: 'Now',
        priceFrom: '$480K',
        type: 'resort',
        status: 'completed',
        amenities: [
            {en: '126-foot lap pool with cabanas', es: 'Piscina de 126 pies con cabanas'},
            {
                en: 'Spa with sauna, steam rooms and cold plunge',
                es: 'Spa con sauna, baños de vapor e inmersión fría'
            },
            {
                en: 'Technogym fitness center, yoga and Pilates studio',
                es: 'Gimnasio Technogym, estudio de yoga y pilates'
            },
            {
                en: 'Coworking floor with private offices, boardroom and podcast studio',
                es: 'Piso de coworking con oficinas privadas, sala de juntas y estudio de podcast'
            },
            {
                en: 'Flow Social Club, screening room and game room',
                es: 'Flow Social Club, sala de proyección y sala de juegos'
            },
            {
                en: '36,900 sq ft of ground-floor retail and dining',
                es: '36,900 pies cuadrados de retail y restaurantes en planta baja'
            },
            {en: 'Pet-friendly throughout', es: 'Pet friendly en todas las áreas'},
        ],
        features: [
            {en: 'Delivered fully furnished and turnkey', es: 'Entregadas totalmente amuebladas y llave en mano'},
            {
                en: 'Studios to two-bedrooms, 300 to 1,050 square feet',
                es: 'De estudios a dos habitaciones, de 300 a 1,050 pies cuadrados'
            },
            {
                en: 'Optional developer-backed leaseback with managed rentals',
                es: 'Leaseback opcional respaldado por el desarrollador con renta gestionada'
            },
            {en: 'Completed — closings underway', es: 'Terminado: cierres en marcha'},
            {
                en: 'Walkable to Miami Worldcenter, Bayside and the Kaseya Center',
                es: 'A poca distancia caminando de Miami Worldcenter, Bayside y el Kaseya Center'
            },
            {
                en: 'Developed by Flow & Partners with Merrimac Ventures',
                es: 'Desarrollado por Flow & Partners junto a Merrimac Ventures'
            },
        ],
        image: '/images/projects/flow-house-miami/01-entrance.jpg',
        thumbnail: '/images/projects/flow-house-miami/thumbnail.webp',
        gallery: [
            '/images/projects/flow-house-miami/01-entrance.jpg',
            '/images/projects/flow-house-miami/02-tower.jpg',
            '/images/projects/flow-house-miami/03-pool-deck.jpg',
            '/images/projects/flow-house-miami/04-residence.jpg',
            '/images/projects/flow-house-miami/05-bar-lounge.jpg',
            '/images/projects/flow-house-miami/06-cafe-bar.jpg',
            '/images/projects/flow-house-miami/07-meeting-room.jpg',
            '/images/projects/flow-house-miami/08-lounge.jpg',
            '/images/projects/flow-house-miami/09-market.jpg',
        ],
    },
    {
        id: 'melia-brickell',
        name: 'Melia Residences Miami',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'Branded residences at Melia in the heart of Brickell',
            es: 'Residencias de marca de Melia en el corazon de Brickell'
        },
        priceFrom: '$500K',
        type: 'branded',
        status: 'under-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/image-gallery/image (8).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/melia-brickell/video.mp4')
    },
    {
        id: 'seventeen-gables',
        name: 'Seventeen Gables',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {
            en: 'Boutique residences steps from downtown Coral Gables',
            es: 'Residencias boutique a pasos del centro de Coral Gables'
        },
        description: {
            en: 'Seventeen Gables is a boutique building of 120 one-, two-, and three-bedroom residences at Alhambra and Douglas, within walking distance of downtown Coral Gables dining and shopping. Residents enjoy a 24-hour concierge, pool, gym, sauna, co-work space, yoga lawn and more, with assigned parking and valet. Estimated completion Q1 2028.',
            es: 'Seventeen Gables es un edificio boutique de 120 residencias de una, dos y tres habitaciones en Alhambra y Douglas, a poca distancia a pie de los restaurantes y tiendas del centro de Coral Gables. Los residentes disfrutan de conserjería 24 horas, piscina, gimnasio, sauna, espacio de co-working, jardín de yoga y más, con estacionamiento asignado y valet. Finalización estimada: primer trimestre de 2028.',
        },
        address: 'Alhambra Circle & S Douglas Road, Coral Gables, FL 33134',
        units: {en: '120 residences', es: '120 residencias'},
        completionYear: '2028',
        priceFrom: '$635K',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {en: '24-hour concierge', es: 'Conserjería 24 horas'},
            {en: 'Pool', es: 'Piscina'},
            {en: 'Fitness center', es: 'Gimnasio'},
            {en: 'Sauna', es: 'Sauna'},
            {en: 'Co-work space', es: 'Espacio de co-working'},
            {en: 'Yoga lawn', es: 'Jardín de yoga'},
            {en: 'Assigned parking and valet', es: 'Estacionamiento asignado y valet'},
        ],
        features: [
            {en: '1-, 2- and 3-bedroom residences', es: 'Residencias de 1, 2 y 3 habitaciones'},
            {en: 'Den layouts available', es: 'Distribuciones con den disponibles'},
            {
                en: 'Walkable to downtown Coral Gables dining and shopping',
                es: 'A pasos de los restaurantes y tiendas del centro de Coral Gables'
            },
            {en: 'Views toward Brickell, Downtown and the Gables', es: 'Vistas hacia Brickell, Downtown y los Gables'},
        ],
    },
    {
        id: 'the-rider-residences',
        name: 'The Rider Residences',
        areaId: 'edgewater',
        areaName: 'Midtown - Edgewater',
        tagline: {en: 'The Rider Residences in Midtown - Edgewater', es: 'The Rider Residences en Midtown - Edgewater'},
        priceFrom: '$600K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'oasis-hallandale',
        name: 'Oasis Hallandale',
        areaId: 'hallandale-hollywood',
        areaName: 'Hallandale-Hollywood',
        tagline: {en: 'Oasis Hallandale in Hallandale-Hollywood', es: 'Oasis Hallandale en Hallandale-Hollywood'},
        priceFrom: '$670K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'okan-tower',
        name: 'Okan Tower',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'Okan Tower in Downtown Miami', es: 'Okan Tower en Downtown Miami'},
        priceFrom: '$680K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'e11even-residences-beyond',
        name: 'E11EVEN Residences Beyond',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'E11EVEN Residences Beyond in Downtown Miami', es: 'E11EVEN Residences Beyond en Downtown Miami'},
        priceFrom: '$750K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'delano-residences',
        name: 'Delano Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'Delano Residences in Downtown Miami', es: 'Delano Residences en Downtown Miami'},
        priceFrom: '$750K',
        type: 'branded',
        status: 'pre-construction'
    },
    {
        id: 'hq-residences-edgewater',
        name: 'HQ Residences Edgewater',
        areaId: 'edgewater',
        areaName: 'Edgewater',
        tagline: {en: 'HQ Residences Edgewater in Edgewater', es: 'HQ Residences Edgewater en Edgewater'},
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (1).jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (1).jpg'),
        priceFrom: '$850K',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (9).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (10).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (11).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (12).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (13).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (14).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (15).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (16).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (17).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (18).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (19).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (20).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (21).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (22).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (23).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (24).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (25).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (26).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (27).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (28).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/image-gallery/image (29).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/hq-residences-edgewater/video.mp4')
    },
    {
        id: 'west-eleventh-residences',
        name: 'West Eleventh Residences',
        areaId: 'downtown',
        areaName: 'Downtown Miami',
        tagline: {en: 'West Eleventh Residences in Downtown Miami', es: 'West Eleventh Residences en Downtown Miami'},
        priceFrom: '$905K',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'mr-c-residences-coconut-grove',
        name: 'Mr. C Residences Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Mr. C Residences Coconut Grove in Coconut Grove',
            es: 'Mr. C Residences Coconut Grove en Coconut Grove'
        },
        priceFrom: '$1.1M',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'alhambra-parc',
        name: 'Alhambra Parc',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {en: 'Alhambra Parc in Coral Gables', es: 'Alhambra Parc en Coral Gables'},
        priceFrom: '$1.1M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'hollywood-moon',
        name: 'Hollywood Moon',
        areaId: 'hallandale-hollywood',
        areaName: 'Hallandale-Hollywood',
        tagline: {
            en: 'Forty-eight boutique residences between the ocean and the Intracoastal',
            es: 'Cuarenta y ocho residencias boutique entre el océano y el Intracoastal'
        },
        description: {
            en: 'Hollywood Moon is a boutique collection of just 48 residences on South Ocean Drive in Hollywood Beach, arranged as two sculptural volumes between the Atlantic and the Intracoastal. Floor plans run from one to five bedrooms across roughly 1,142 to 7,924 square feet, each with wraparound balconies and water views in both directions. Unilog Group is developing the project with Adache Group Architects; more than 20,000 square feet of amenities include an oceanfront infinity-edge pool, a spa, a panoramic fitness centre, a chef-ready clubhouse and the signature Moon Lounge. Completion is anticipated in 2027.',
            es: 'Hollywood Moon es una colección boutique de solo 48 residencias sobre South Ocean Drive, en Hollywood Beach, dispuesta en dos volúmenes escultóricos entre el Atlántico y el Intracoastal. Las plantas van de una a cinco habitaciones, entre unos 1,142 y 7,924 pies cuadrados, cada una con balcones envolventes y vistas al agua en ambas direcciones. Unilog Group desarrolla el proyecto junto a Adache Group Architects; más de 20,000 pies cuadrados de amenidades incluyen piscina infinita frente al mar, spa, gimnasio panorámico, clubhouse con cocina de chef y el característico Moon Lounge. La entrega está prevista para 2027.',
        },
        address: '901 South Ocean Drive, Hollywood, FL 33019',
        floors: 8,
        units: {
            en: '48 residences, 1 to 5 bedrooms',
            es: '48 residencias, de 1 a 5 habitaciones'
        },
        completionYear: '2027',
        priceFrom: '$1.2M',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {en: 'Oceanfront infinity-edge pool', es: 'Piscina infinita frente al mar'},
            {en: 'Spa with treatment suites', es: 'Spa con suites de tratamiento'},
            {en: 'Panoramic fitness center', es: 'Gimnasio panorámico'},
            {en: 'Chef-ready clubhouse', es: 'Clubhouse con cocina de chef'},
            {en: 'The Moon Lounge for golden-hour gatherings', es: 'Moon Lounge para reuniones al atardecer'},
            {
                en: 'Over 20,000 sq ft of resort-style amenities',
                es: 'Más de 20,000 pies cuadrados de amenidades tipo resort'
            },
        ],
        features: [
            {
                en: 'One to five bedrooms, 1,142 to 7,924 square feet',
                es: 'De una a cinco habitaciones, de 1,142 a 7,924 pies cuadrados'
            },
            {
                en: 'Expansive wraparound balconies',
                es: 'Amplios balcones envolventes'
            },
            {
                en: 'Ocean or Intracoastal views from every residence',
                es: 'Vistas al océano o al Intracoastal desde cada residencia'
            },
            {
                en: 'Imported Italian kitchens with Sub-Zero and Wolf appliances',
                es: 'Cocinas italianas importadas con electrodomésticos Sub-Zero y Wolf'
            },
            {en: 'Seamless indoor-outdoor living', es: 'Vida interior-exterior sin transiciones'},
            {
                en: 'Designed by Adache Group Architects for Unilog Group',
                es: 'Diseñado por Adache Group Architects para Unilog Group'
            },
        ],
        image: '/images/projects/hollywood-moon/01-facade-night.jpg',
        thumbnail: '/images/projects/hollywood-moon/thumbnail.webp',
        gallery: [
            '/images/projects/hollywood-moon/01-facade-night.jpg',
            '/images/projects/hollywood-moon/02-aerial.jpg',
            '/images/projects/hollywood-moon/03-exterior-day.jpg',
            '/images/projects/hollywood-moon/04-terrace-ocean-view.jpg',
            '/images/projects/hollywood-moon/05-lobby.jpg',
            '/images/projects/hollywood-moon/06-residence.jpg',
            '/images/projects/hollywood-moon/07-pool-sunset.jpg',
        ],
    },
    {
        id: 'arbor-coconut-grove',
        name: 'Arbor Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {en: 'Arbor Coconut Grove in Coconut Grove', es: 'Arbor Coconut Grove en Coconut Grove'},
        priceFrom: '$1.2M',
        type: 'luxury',
        status: 'completed'
    },
    {
        id: 'alana-bay-harbor-islands',
        name: 'Alana Bay Harbor Islands',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Alana Bay Harbor Islands in Bay Harbor Islands',
            es: 'Alana Bay Harbor Islands en Bay Harbor Islands'
        },
        address: '9901 West Bay Harbor Drive, Bay Harbor Islands, FL 33154',
        priceFrom: '$1.3M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'surf-row-residences',
        name: 'Surf Row Residences',
        areaId: 'surfside',
        areaName: 'Surfside',
        tagline: {en: 'Surf Row Residences in Surfside', es: 'Surf Row Residences en Surfside'},
        priceFrom: '$1.4M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'solina-bay-harbor-islands',
        name: 'Solina Bay Harbor Islands',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {
            en: 'Solina Bay Harbor Islands in Bay Harbor Islands',
            es: 'Solina Bay Harbor Islands en Bay Harbor Islands'
        },
        priceFrom: '$1.4M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'miami-design-residences',
        name: 'Miami Design Residences',
        areaId: 'midtown-miami',
        areaName: 'Midtown',
        tagline: {en: 'Miami Design Residences in Midtown', es: 'Miami Design Residences en Midtown'},
        priceFrom: '$1.4M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'the-lincoln-coconut-grove',
        name: 'The Lincoln Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Boutique Grove living with rooftop wellness and bay views',
            es: 'Vida boutique en el Grove con bienestar en la azotea y vistas a la bahia'
        },
        description: {
            en: 'An intimate Coconut Grove address with 48 luxury residences, one- to four-bedroom layouts plus den, and a rooftop-forward amenity program centered on wellness, service, and open-air living.',
            es: 'Una direccion intima en Coconut Grove con 48 residencias de lujo, distribuciones de una a cuatro habitaciones mas den, y un programa de amenidades centrado en la azotea, el bienestar, el servicio y la vida al aire libre.',
        },
        address: '3151 SW 27th Ave, Coconut Grove, Miami, FL 33133',
        floors: 8,
        units: {en: '48 residences', es: '48 residencias'},
        completionYear: '2028',
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/banner.jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/thumbnail.webp'),
        priceFrom: '$1.5M',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {
                en: 'Resort-style rooftop pool and observation deck',
                es: 'Piscina tipo resort en la azotea y plataforma de observacion'
            },
            {en: '40-foot heated lap pool with cabanas', es: 'Piscina climatizada de 40 pies con cabanas'},
            {
                en: 'Spa with sauna, steam room, and hot and cold plunge tubs',
                es: 'Spa con sauna, vapor y tinas de inmersion fria y caliente'
            },
            {en: 'State-of-the-art fitness center', es: 'Gimnasio de ultima generacion'},
            {en: 'Co-working lounge and resident lounge', es: 'Salon de coworking y salon de residentes'},
            {en: 'Golf simulator', es: 'Simulador de golf'},
            {en: 'Enclosed private dog park and grooming room', es: 'Parque privado para perros y sala de aseo'},
            {
                en: '24/7 front desk, concierge, and night security',
                es: 'Recepcion 24/7, conserjeria y seguridad nocturna'
            },
        ],
        features: [
            {en: 'One- to four-bedroom residences plus den', es: 'Residencias de una a cuatro habitaciones mas den'},
            {en: 'Up to 11-foot ceiling heights', es: 'Alturas de techo de hasta 11 pies'},
            {en: 'Snaidero Italian-designed kitchens', es: 'Cocinas Snaidero de diseno italiano'},
            {en: 'Miele appliances and built-in wine fridge', es: 'Electrodomesticos Miele y cava de vino integrada'},
            {
                en: 'Spacious private balconies with glass railings',
                es: 'Amplios balcones privados con barandales de vidrio'
            },
            {en: 'Smart-technology-ready residences', es: 'Residencias preparadas para tecnologia inteligente'},
            {en: 'Eight-foot doors with concealed hinges', es: 'Puertas de ocho pies con bisagras ocultas'},
            {en: 'Private elevators serving selected homes', es: 'Ascensores privados para residencias seleccionadas'},
        ],
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (7).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (8).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (9).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/image-gallery/image (10).jpg'),
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lincoln-coconut-grove/video.mp4'),
    },
    {
        id: 'the-colette-residences',
        name: 'The Colette Residences',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'A 38-home boutique collection between South Brickell and Coconut Grove',
            es: 'Una coleccion boutique de 38 hogares entre South Brickell y Coconut Grove'
        },
        description: {
            en: 'A refined Brickell collection of 38 residences across five levels, pairing two- to four-bedroom homes and two penthouses with rooftop-centered amenities and intimate, low-density living.',
            es: 'Una coleccion refinada en Brickell de 38 residencias en cinco niveles, que combina hogares de dos a cuatro habitaciones y dos penthouses con amenidades centradas en la azotea y una vida intima de baja densidad.',
        },
        address: '1880 Brickell Ave, Miami, FL 33129',
        floors: 5,
        units: {en: '38 residences', es: '38 residencias'},
        completionYear: '2028',
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/banner.jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/thumbnail.webp'),
        priceFrom: '$1.52M',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {
                en: 'Double-height lobby with natural light and greenery',
                es: 'Lobby de doble altura con luz natural y vegetacion'
            },
            {
                en: 'Screening room, children\'s playroom, and meeting room',
                es: 'Sala de cine, sala de juegos infantil y sala de reuniones'
            },
            {
                en: 'Technogym fitness center with outdoor wellness area',
                es: 'Gimnasio Technogym con area de bienestar al aire libre'
            },
            {en: 'Spa with jacuzzi, sauna, and massage room', es: 'Spa con jacuzzi, sauna y sala de masaje'},
            {en: 'Indoor lounge with catering kitchen', es: 'Salon interior con cocina de catering'},
            {en: 'Outdoor lounge with kitchen and barbecue area', es: 'Salon exterior con cocina y area de barbacoa'},
            {
                en: 'Rooftop pool with private cabanas and large sun deck',
                es: 'Piscina en la azotea con cabanas privadas y amplia terraza solar'
            },
            {en: '24/7 concierge, valet, and front desk service', es: 'Conserjeria, valet y recepcion 24/7'},
        ],
        features: [
            {
                en: 'Two- to four-bedroom residences plus penthouses',
                es: 'Residencias de dos a cuatro habitaciones mas penthouses'
            },
            {en: 'Private balconies and wrapped terraces', es: 'Balcones privados y terrazas envolventes'},
            {en: 'Up to 10-foot-6-inch ceilings', es: 'Alturas de techo de hasta 10 pies y 6 pulgadas'},
            {
                en: 'Four private elevators with password-protected entry',
                es: 'Cuatro ascensores privados con acceso protegido por contrasena'
            },
            {
                en: 'Miele appliances and 78-bottle wine cooler',
                es: 'Electrodomesticos Miele y cava de vino de 78 botellas'
            },
            {en: 'Custom Italian millwork by Cesar and Lema', es: 'Mobiliario italiano a medida de Cesar y Lema'},
            {
                en: 'Smart-home wiring and central A/C with linear diffusers',
                es: 'Cableado para hogar inteligente y aire central con difusores lineales'
            },
            {en: 'Private rooftop pools for the penthouses', es: 'Piscinas privadas en la azotea para los penthouses'},
        ],
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (7).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (8).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/image-gallery/image (9).jpg'),
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-colette-residences/video.mp4'),
    },
    {
        id: 'lilli-miami-edgewater',
        name: 'Lilli Miami Edgewater',
        areaId: 'edgewater',
        areaName: 'Midtown - Edgewater',
        tagline: {
            en: 'Lilli Miami Edgewater in Midtown - Edgewater',
            es: 'Lilli Miami Edgewater en Midtown - Edgewater'
        },
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (1).jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (1).jpg'),
        priceFrom: '$1.6M',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (9).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (10).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (11).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (12).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (13).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (14).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (15).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (16).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/image-gallery/image (17).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/lilli-miami-edgewater/video.mp4')
    },
    {
        id: 'continuum-club-and-residences',
        name: 'Continuum Club & Residences',
        areaId: 'north-bay-village',
        areaName: 'North Bay Village',
        tagline: {
            en: 'Continuum Club & Residences in North Bay Village',
            es: 'Continuum Club & Residences en North Bay Village'
        },
        priceFrom: '$1.7M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'la-mare-regency',
        name: 'La Mare Regency',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {en: 'La Mare Regency in Bay Harbor Islands', es: 'La Mare Regency en Bay Harbor Islands'},
        priceFrom: '$1.9M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'una-residences',
        name: 'Una Residences',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {en: 'Una Residences in Brickell', es: 'Una Residences en Brickell'},
        priceFrom: '$2.1M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'palma-del-lago',
        name: 'Palma Del Lago',
        areaId: 'miami-lakes',
        areaName: 'Miami Lakes',
        tagline: {
            en: 'Estate and island-series homes inspired by Miami Lakes living',
            es: 'Casas de serie estate e island inspiradas en el estilo de vida de Miami Lakes'
        },
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (1).jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (1).jpg'),
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/palma-del-lago/image-gallery/image (8).jpg')],
        priceFrom: '$2.0M',
        type: 'luxury',
        status: 'pre-construction',
        factsheetPdf: '',
        floorplansPdf: '',
        videoUrl: ''
    },
    {
        id: 'la-baia-south',
        name: 'La Baia South',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {en: 'La Baia South in Bay Harbor Islands', es: 'La Baia South en Bay Harbor Islands'},
        address: '9201 East Bay Harbor Drive, Bay Harbor Islands, FL 33154',
        priceFrom: '$2.2M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'the-standard-residences-brickell',
        name: 'The Standard Residences Brickell',
        areaId: 'brickell',
        areaName: 'Brickell',
        tagline: {
            en: 'The Standard Residences Brickell in Brickell',
            es: 'The Standard Residences Brickell en Brickell'
        },
        priceFrom: '$680K',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'bay-harbor-towers',
        name: 'Bay Harbor Towers',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {en: 'Bay Harbor Towers in Bay Harbor Islands', es: 'Bay Harbor Towers en Bay Harbor Islands'},
        priceFrom: '$2.5M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'ziggurat-coconut-grove-miami',
        name: 'Ziggurat Coconut Grove Miami',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Ziggurat Coconut Grove Miami in Coconut Grove',
            es: 'Ziggurat Coconut Grove Miami en Coconut Grove'
        },
        priceFrom: '$2.5M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'koya-bay',
        name: 'Koya Bay',
        areaId: 'north-beach',
        areaName: 'North Beach',
        tagline: {
            en: 'Ten waterfront villas on the Eastern Shores canal',
            es: 'Diez villas frente al agua sobre el canal de Eastern Shores'
        },
        description: {
            en: 'Koya Bay is a completed enclave of ten four-story waterfront residences in the private Eastern Shores neighbourhood of North Miami Beach, set on a canal that opens to the Intracoastal beside Oleta River State Park. Each villa runs 3 to 5 bedrooms across roughly 4,300 to 5,300 square feet, with a private elevator, a rooftop terrace and a two-car garage that can take a lift. Interiors are by Dell Anno, and the community adds a pool and sundeck, a fitness centre and a yoga studio.',
            es: 'Koya Bay es un enclave terminado de diez residencias de cuatro pisos frente al agua en el barrio privado de Eastern Shores, en North Miami Beach, sobre un canal que desemboca en el Intracoastal junto al Oleta River State Park. Cada villa ofrece de 3 a 5 habitaciones en unos 4,300 a 5,300 pies cuadrados, con ascensor privado, terraza en la azotea y garaje para dos autos con opción de elevador. Los interiores son de Dell Anno, y la comunidad suma piscina con solárium, gimnasio y estudio de yoga.',
        },
        address: '4098 NE 167th Street, North Miami Beach, FL 33160',
        floors: 4,
        units: {
            en: '10 residences, 3 to 5 bedrooms',
            es: '10 residencias, de 3 a 5 habitaciones'
        },
        completionYear: 'Now',
        priceFrom: '$2.8M',
        type: 'luxury',
        status: 'completed',
        amenities: [
            {en: 'Waterfront pool and sundeck', es: 'Piscina y solárium frente al agua'},
            {en: 'Fitness center and yoga studio', es: 'Gimnasio y estudio de yoga'},
            {en: 'Private dockage on the canal', es: 'Amarre privado sobre el canal'},
            {
                en: 'Gated enclave of only ten residences',
                es: 'Enclave cerrado de solo diez residencias'
            },
            {
                en: 'Next to Oleta River State Park',
                es: 'Junto al Oleta River State Park'
            },
            {en: 'Tropical modern landscaping', es: 'Paisajismo tropical moderno'},
        ],
        features: [
            {en: 'Four-story villas with private elevator', es: 'Villas de cuatro pisos con ascensor privado'},
            {
                en: '3 to 5 bedrooms across 4,300 to 5,300 square feet',
                es: 'De 3 a 5 habitaciones en 4,300 a 5,300 pies cuadrados'
            },
            {en: 'Expansive private rooftop terrace', es: 'Amplia terraza privada en la azotea'},
            {
                en: 'Two-car garage with optional car lift',
                es: 'Garaje para dos autos con elevador opcional'
            },
            {en: 'Interiors by Dell Anno', es: 'Interiores de Dell Anno'},
            {en: 'Smart-home controls throughout', es: 'Controles de hogar inteligente en toda la residencia'},
        ],
        image: '/images/projects/koya-bay/01-waterfront-exterior.jpg',
        thumbnail: '/images/projects/koya-bay/thumbnail.webp',
        gallery: [
            '/images/projects/koya-bay/01-waterfront-exterior.jpg',
            '/images/projects/koya-bay/02-rooftop-terrace.jpg',
            '/images/projects/koya-bay/03-living-room.jpg',
            '/images/projects/koya-bay/04-great-room.jpg',
            '/images/projects/koya-bay/05-living-terrace.jpg',
            '/images/projects/koya-bay/06-primary-bedroom.jpg',
            '/images/projects/koya-bay/07-bedroom.jpg',
            '/images/projects/koya-bay/08-kitchen.jpg',
            '/images/projects/koya-bay/09-dining.jpg',
        ],
    },
    {
        id: 'ponce-park-residences',
        name: 'Ponce Park Residences',
        areaId: 'coral-gables',
        areaName: 'Coral Gables',
        tagline: {en: 'Ponce Park Residences in Coral Gables', es: 'Ponce Park Residences en Coral Gables'},
        priceFrom: '$3.1M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: '9900-west',
        name: '9900 West',
        areaId: 'bay-harbor',
        areaName: 'Bay Harbor Islands',
        tagline: {en: '9900 West in Bay Harbor Islands', es: '9900 West en Bay Harbor Islands'},
        priceFrom: '$3.4M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'pagani-north-bay-village',
        name: 'Pagani North Bay Village',
        areaId: 'north-bay-village',
        areaName: 'North Bay Village',
        tagline: {
            en: 'Pagani North Bay Village in North Bay Village',
            es: 'Pagani North Bay Village en North Bay Village'
        },
        priceFrom: '$4.2M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'avenia-by-fendi-casa',
        name: 'Avenia by Fendi Casa',
        areaId: 'aventura',
        areaName: 'Aventura',
        tagline: {en: 'Avenia by Fendi Casa in Aventura', es: 'Avenia by Fendi Casa en Aventura'},
        address: '20605 NE 34th Ave, Aventura, FL 33180',
        floors: 15,
        units: {en: '22 residences', es: '22 residencias'},
        completionYear: '2028',
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/banner.jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/thumbnail.webp'),
        priceFrom: '$5.0M',
        type: 'branded',
        status: 'under-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/image-gallery/image (9).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/pdfs/brochure.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/avenia-by-fendi-casa/pdfs/planos.pdf'),
        videoUrl: ''
    },
    {
        id: 'four-seasons-private-residences-coconut-grove',
        name: 'Four Seasons Private Residences Coconut Grove',
        areaId: 'coconut-grove',
        areaName: 'Coconut Grove',
        tagline: {
            en: 'Four Seasons Private Residences Coconut Grove in Coconut Grove',
            es: 'Four Seasons Private Residences Coconut Grove en Coconut Grove'
        },
        priceFrom: '$5.6M',
        type: 'luxury',
        status: 'pre-construction'
    },
    {
        id: 'ocean-house',
        name: 'Ocean House',
        areaId: 'surfside',
        areaName: 'Surfside',
        tagline: {en: 'Ocean House in Surfside', es: 'Ocean House en Surfside'},
        priceFrom: '$10.0M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'six-fisher-island',
        name: 'Six Fisher Island',
        areaId: 'fisher-island',
        areaName: 'Fisher Island',
        tagline: {en: 'Six Fisher Island in Fisher Island', es: 'Six Fisher Island en Fisher Island'},
        priceFrom: '$17.1M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'the-perigon-miami-beach',
        name: 'The Perigon Miami Beach',
        areaId: 'miami-beach',
        areaName: 'Miami Beach',
        tagline: {en: 'The Perigon Miami Beach in Miami Beach', es: 'The Perigon Miami Beach en Miami Beach'},
        priceFrom: '$26.9M',
        type: 'luxury',
        status: 'under-construction'
    },
    {
        id: 'fouquets-hotel-residences',
        name: "Fouquet's Hotel & Residences",
        areaId: 'miami-design-district',
        areaName: 'Miami Design District',
        tagline: {
            en: "Parisian luxury hospitality arrives in Miami's Design District",
            es: 'La lujosa hospitalidad parisina llega al Distrito de Diseño de Miami'
        },
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (1).jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (1).jpg'),
        priceFrom: '$1.8M',
        type: 'branded',
        status: 'pre-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (9).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (10).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (11).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (12).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (13).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (14).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (15).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (16).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (17).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (18).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (19).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (20).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (21).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (22).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (23).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (24).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (25).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (26).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (27).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (28).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/image-gallery/image (29).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/fouquets-hotel-residences/pdfs/planos.pdf')
    },
    {
        id: 'ritz-carlton-pompano-beach',
        name: 'The Ritz-Carlton Residences, Pompano Beach',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'A Ritz-Carlton like no other, spanning oceanfront and intracoastal club living',
            es: 'Un Ritz-Carlton como ningun otro, entre la playa y el intracoastal'
        },
        description: {
            en: 'The Ritz-Carlton Residences, Pompano Beach by Fortune International Group and Oak Capital stretches from the Atlantic shoreline to the Intracoastal with two distinct towers, service by The Ritz-Carlton Hotel Company, and a rare private beach club plus private yacht club lifestyle. Designed by Luis Revuelta with interiors and landscape concept by Piero Lissoni, it pairs branded hospitality, marina access, and resort-style residential living in one of Broward County\'s fastest-rising waterfront enclaves.',
            es: 'The Ritz-Carlton Residences, Pompano Beach de Fortune International Group y Oak Capital se extiende desde la costa atlantica hasta el Intracoastal con dos torres distintas, servicio de The Ritz-Carlton Hotel Company y un estilo de vida poco comun con club de playa privado y yacht club privado. Disenado por Luis Revuelta con interiores y concepto de paisajismo de Piero Lissoni, combina hospitalidad de marca, acceso a marina y vida residencial tipo resort en uno de los enclaves frente al agua con mayor impulso de Broward.',
        },
        floors: 32,
        units: {en: 'Beach Tower + Marina Tower residences', es: 'Residencias en Beach Tower y Marina Tower'},
        type: 'branded',
        status: 'under-construction',
        amenities: [
            {en: 'Private beach club and private yacht club', es: 'Club de playa privado y yacht club privado'},
            {en: '24/7 valet, concierge, and attended lobby', es: 'Valet, concierge y lobby atendido 24/7'},
            {
                en: 'Housekeeping, in-residence dining, and personal chef services',
                es: 'Housekeeping, dining en residencia y chef privado'
            },
            {
                en: 'Guest suites with housekeeping service in each tower',
                es: 'Suites para invitados con housekeeping en cada torre'
            },
            {
                en: 'Boat charter, marina lifestyle, and full reservation services',
                es: 'Charter nautico, estilo de vida de marina y servicios de reservas'
            },
            {
                en: 'Owners-only resort programming across both waterfronts',
                es: 'Programacion tipo resort solo para propietarios en ambos frentes de agua'
            },
        ],
        features: [
            {
                en: 'Two-tower collection spanning oceanfront and intracoastal frontage',
                es: 'Coleccion de dos torres entre frente de playa e intracoastal'
            },
            {en: 'Architecture by Luis Revuelta', es: 'Arquitectura de Luis Revuelta'},
            {
                en: 'Interiors and landscape concept by Piero Lissoni',
                es: 'Interiores y concepto paisajistico de Piero Lissoni'
            },
            {
                en: 'Managed and serviced by The Ritz-Carlton Hotel Company',
                es: 'Operado y atendido por The Ritz-Carlton Hotel Company'
            },
            {
                en: 'Direct access to both beach and marina experiences',
                es: 'Acceso directo tanto a experiencias de playa como de marina'
            },
            {
                en: 'Expansive waterfront residences with panoramic views',
                es: 'Amplias residencias frente al agua con vistas panoramicas'
            },
        ],
    },
    {
        id: 'ocean-580',
        name: 'Ocean580',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'Seventeen exclusive beachfront residences with rooftop resort amenities',
            es: 'Diecisiete residencias exclusivas frente al mar con amenidades rooftop'
        },
        description: {
            en: 'Ocean580 is a boutique beachfront address in Pompano Beach by Claridge Homes, with architecture by FSMY and interiors by Manhas Design. Planned as a collection of only 17 three-bedroom-plus-den residences, the project blends private-elevator arrival, oversized terraces, and a hospitality-minded rooftop lounge with a quieter, low-density ownership experience.',
            es: 'Ocean580 es una direccion boutique frente al mar en Pompano Beach de Claridge Homes, con arquitectura de FSMY e interiores de Manhas Design. Concebido como una coleccion de solo 17 residencias de tres habitaciones mas den, el proyecto combina llegada por elevador privado, terrazas amplias y un rooftop con enfoque de hospitalidad dentro de una experiencia de propiedad mas intima y de baja densidad.',
        },
        units: {en: '17 residences', es: '17 residencias'},
        priceFrom: '$4.35M',
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {
                en: 'Rooftop lounge with spa, outdoor kitchen, and dining',
                es: 'Rooftop lounge con spa, cocina exterior y comedor'
            },
            {
                en: 'Tree-lined porte cochere and ocean-view lobby',
                es: 'Porte cochere arbolado y lobby con vistas al oceano'
            },
            {en: '24-hour valet and concierge', es: 'Valet y concierge 24 horas'},
            {
                en: 'Ocean-view party room with warming kitchen',
                es: 'Salon social con vista al oceano y cocina de apoyo'
            },
            {en: 'Entertainment lounge with billiards room', es: 'Lounge de entretenimiento con sala de billar'},
            {en: 'Wellness room and on-site management', es: 'Sala de bienestar y administracion en sitio'},
        ],
        features: [
            {
                en: 'All residences are three bedrooms plus den',
                es: 'Todas las residencias son de tres habitaciones mas den'
            },
            {en: 'Private elevator entry foyers', es: 'Foyers de entrada por elevador privado'},
            {
                en: 'Large east and west terraces for sunrise and sunset views',
                es: 'Grandes terrazas al este y oeste para amaneceres y atardeceres'
            },
            {en: 'Floor-to-ceiling impact glazing', es: 'Cristaleria de impacto de piso a techo'},
            {
                en: 'Miele appliance package with custom cabinetry',
                es: 'Paquete de electrodomesticos Miele con gabinetes a medida'
            },
            {
                en: 'Freestanding designer bathtubs and smart-home capability',
                es: 'Tinas independientes de diseno y capacidad smart-home'
            },
        ],
    },
    {
        id: 'waldorf-astoria-pompano-beach',
        name: 'Waldorf Astoria Residences Pompano Beach',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'An arrival of the extraordinary on the sand in Pompano Beach',
            es: 'Una llegada a lo extraordinario sobre la arena de Pompano Beach'
        },
        description: {
            en: 'Waldorf Astoria Residences Pompano Beach brings Related Group and Merrimac Ventures to 1350 South Ocean Boulevard with Nichols architecture, BAMO interiors, and Enea landscape design. Framed as the first stand-alone Waldorf Astoria residence, the project centers on a 20,000-square-foot oceanfront pool deck, hospitality-grade wellness, and a private club atmosphere that extends from the beach to marina privileges off site.',
            es: 'Waldorf Astoria Residences Pompano Beach lleva a Related Group y Merrimac Ventures a 1350 South Ocean Boulevard con arquitectura de Nichols, interiores de BAMO y paisajismo de Enea. Presentado como la primera residencia Waldorf Astoria independiente, el proyecto se centra en una terraza de piscina oceanfront de 20,000 pies cuadrados, bienestar de nivel hotelero y una atmosfera de club privado que se extiende desde la playa hasta privilegios de marina fuera del sitio.',
        },
        address: '1350 South Ocean Boulevard, Pompano Beach, FL 33062',
        completionYear: '2027',
        type: 'branded',
        status: 'under-construction',
        amenities: [
            {
                en: '20,000 sq ft oceanfront pool deck with cabanas and outdoor bar',
                es: 'Terraza de piscina oceanfront de 20,000 pies cuadrados con cabanas y bar exterior'
            },
            {en: 'Peacock Alley inspired owners lounge', es: 'Salon de propietarios inspirado en Peacock Alley'},
            {
                en: 'Beachside cafe and acclaimed signature restaurant',
                es: 'Cafe junto a la playa y restaurante emblematico'
            },
            {
                en: 'Wellness center with treatment room, sauna, steam, and mani-pedi room',
                es: 'Centro de bienestar con sala de tratamiento, sauna, vapor y sala de mani-pedi'
            },
            {
                en: 'Fitness and movement studio, simulator room, and entertainment lounge',
                es: 'Estudio de fitness y movimiento, simulador y lounge de entretenimiento'
            },
            {
                en: 'Resident yacht club membership and marina concierge access',
                es: 'Membresia de yacht club y acceso a concierge de marina'
            },
        ],
        features: [
            {en: 'Private elevator entry foyers', es: 'Foyers de entrada por elevador privado'},
            {en: 'Private balconies up to 10 feet deep', es: 'Balcones privados de hasta 10 pies de profundidad'},
            {
                en: 'BAMO-designed kitchens and freestanding tubs',
                es: 'Cocinas y tinas independientes disenadas por BAMO'
            },
            {en: 'Sub-Zero and Wolf appliance package', es: 'Paquete de electrodomesticos Sub-Zero y Wolf'},
            {
                en: 'Floor-to-ceiling marble primary baths with Dornbracht fixtures',
                es: 'Banos principales en marmol de piso a techo con griferia Dornbracht'
            },
            {
                en: 'Smart-home readiness with high-speed connectivity',
                es: 'Preparacion smart-home con conectividad de alta velocidad'
            },
        ],
    },
    {
        id: 'salato',
        name: 'Salato Residences',
        areaId: 'pompano-beach',
        areaName: 'Pompano Beach',
        tagline: {
            en: 'A completed boutique oceanfront collection with only 40 private residences',
            es: 'Una coleccion boutique oceanfront ya completada con solo 40 residencias privadas'
        },
        description: {
            en: 'Salato Residences at 305 Briny Avenue is a completed oceanfront condominium by U.S. Development, with architecture by Randall Stofft Architects and interiors by Steven G. The 40-residence collection focuses on larger floor plans, deep terraces, and an intimate amenity program built around the pool deck, spa, owners lounge, and service-rich resort living directly on the beach.',
            es: 'Salato Residences en 305 Briny Avenue es un condominio oceanfront completado por U.S. Development, con arquitectura de Randall Stofft Architects e interiores de Steven G. La coleccion de 40 residencias se enfoca en planos amplios, terrazas profundas y un programa intimo de amenidades alrededor de la terraza de piscina, spa, owners lounge y una vida tipo resort con servicio directamente sobre la playa.',
        },
        address: '305 Briny Ave, Pompano Beach, FL 33062',
        units: {en: '40 residences including 6 penthouses', es: '40 residencias incluyendo 6 penthouses'},
        completionYear: '2026',
        priceFrom: '$2.0M',
        type: 'luxury',
        status: 'completed',
        amenities: [
            {en: '80-foot ocean-view pool and spa', es: 'Piscina y spa de 80 pies con vista al oceano'},
            {
                en: '20,000 sq ft amenity deck with covered bar and loggia',
                es: 'Amenity deck de 20,000 pies cuadrados con bar cubierto y loggia'
            },
            {
                en: 'Salato Spa with dual dry saunas and steam showers',
                es: 'Salato Spa con saunas secas dobles y duchas de vapor'
            },
            {en: 'Fitness center and club room with chef\'s kitchen', es: 'Gimnasio y club room con cocina de chef'},
            {
                en: 'Owners lounge, hobby rooms, and poolside grilling areas',
                es: 'Owners lounge, hobby rooms y areas de parrilla junto a la piscina'
            },
            {
                en: '24/7 valet plus curated resident services and programming',
                es: 'Valet 24/7 mas servicios y programacion curada para residentes'
            },
        ],
        features: [
            {
                en: 'Large residences from 2,106 to 3,354 sq ft',
                es: 'Residencias amplias de 2,106 a 3,354 pies cuadrados'
            },
            {en: '14-foot-deep terraces', es: 'Terrazas de 14 pies de profundidad'},
            {en: 'Semi-private elevator access', es: 'Acceso por elevador semi privado'},
            {
                en: 'Oceanfront layouts with oversized entertaining spaces',
                es: 'Distribuciones frente al mar con amplias areas sociales'
            },
            {en: 'Boutique scale with only 40 residences', es: 'Escala boutique con solo 40 residencias'},
            {
                en: 'Penthouse collection with two-story layouts',
                es: 'Coleccion de penthouses con distribuciones de dos niveles'
            },
        ],
    },
    {
        id: 'rose-wynwood',
        name: 'Rose Wynwood',
        areaId: 'wynwood',
        areaName: 'Wynwood',
        tagline: {
            en: 'A design-forward Wynwood address blending residences, retail, and active amenities',
            es: 'Una direccion de diseno en Wynwood que mezcla residencias, retail y amenidades activas'
        },
        description: {
            en: 'Rose Wynwood is a six-story mixed-use project associated with Norwyn Development and Charles Benson, pairing 140 residences with retail frontage and lifestyle amenities in the creative core of Wynwood. The concept leans into European-inspired design, urban walkability, and a younger amenity mix built around recreation, rooftop leisure, and neighborhood connectivity.',
            es: 'Rose Wynwood es un proyecto mixto de seis pisos asociado a Norwyn Development y Charles Benson, que combina 140 residencias con espacios retail y amenidades de estilo de vida en el nucleo creativo de Wynwood. El concepto se apoya en un diseno de inspiracion europea, caminabilidad urbana y una mezcla de amenidades mas joven centrada en recreacion, rooftop leisure y conexion con el vecindario.',
        },
        address: '3223 NW 5th Ave, Miami, FL 33127',
        floors: 6,
        units: {en: '140 residences', es: '140 residencias'},
        completionYear: '2027',
        priceFrom: '$450K',
        type: 'luxury',
        status: 'pre-construction',
        amenities: [
            {en: 'Rooftop pool and lounge', es: 'Piscina y lounge en la azotea'},
            {en: 'Pickleball and paddle courts', es: 'Canchas de pickleball y paddle'},
            {en: 'Jogging track and active recreation areas', es: 'Pista de jogging y areas de recreacion activa'},
            {en: '10,465 sq ft of retail frontage', es: '10,465 pies cuadrados de espacios retail'},
            {
                en: 'Parking garage and lifestyle-oriented common spaces',
                es: 'Garage de estacionamiento y espacios comunes orientados al estilo de vida'
            },
            {
                en: 'Walkable access to Wynwood dining and galleries',
                es: 'Acceso caminable a gastronomia y galerias de Wynwood'
            },
        ],
        features: [
            {en: 'Studio to three-bedroom layouts', es: 'Distribuciones de estudio a tres habitaciones'},
            {
                en: 'European-inspired architecture and interiors',
                es: 'Arquitectura e interiores de inspiracion europea'
            },
            {en: 'Smart-home features', es: 'Funciones smart-home'},
            {
                en: 'Euro-style kitchens with premium appliances',
                es: 'Cocinas estilo europeo con electrodomesticos premium'
            },
            {en: '9-foot ceilings', es: 'Techos de 9 pies'},
            {
                en: 'Urban residences tailored for short-drive, walkable living',
                es: 'Residencias urbanas pensadas para una vida caminable y conectada'
            },
        ],
    },
    {
        id: 'nora-house',
        name: 'Nora House',
        areaId: 'west-palm-beach',
        areaName: 'West Palm Beach',
        tagline: {
            en: 'Residential living arrives at the center of the new NORA District',
            es: 'La vida residencial llega al centro del nuevo distrito NORA'
        },
        description: {
            en: 'Nora House introduces for-sale residences into West Palm Beach\'s emerging NORA District, creating a design-driven lifestyle address tied directly to the neighborhood\'s walkable retail and dining fabric. Backed by The Ronto Group, the project combines rooftop and terrace-level amenities, large two- to three-bedroom-plus-den floor plans, and elevated views toward the city, Intracoastal, and Atlantic.',
            es: 'Nora House introduce residencias en venta en el emergente distrito NORA de West Palm Beach, creando una direccion de estilo de vida orientada al diseno y conectada directamente con la oferta caminable de retail y gastronomia del vecindario. Respaldado por The Ronto Group, el proyecto combina amenidades en rooftop y nivel terraza, amplios planos de dos a tres habitaciones mas den y vistas elevadas hacia la ciudad, el Intracoastal y el Atlantico.',
        },
        units: {
            en: 'Large-format residences with 17 floor plan types',
            es: 'Residencias amplias con 17 tipos de plano'
        },
        type: 'luxury',
        status: 'pre-construction',
        address: '955 N Railroad Avenue, Suite B, West Palm Beach, FL 33401',
        amenities: [
            {en: 'Rooftop resort pool, spa, and social areas', es: 'Piscina rooftop tipo resort, spa y areas sociales'},
            {
                en: 'Second terrace-level lap pool and landscaped courtyard',
                es: 'Segunda piscina de nado en terraza y courtyard ajardinado'
            },
            {
                en: 'Wellness center with hot and cold plunge, steam, and sauna',
                es: 'Centro de bienestar con plunge frio y caliente, vapor y sauna'
            },
            {
                en: 'Pickleball courts, bowling alley, and golf simulator',
                es: 'Canchas de pickleball, bowling y simulador de golf'
            },
            {en: 'Sports and games lounge plus outdoor bar', es: 'Lounge de deportes y juegos mas bar exterior'},
            {en: 'Guest suites for visiting family and friends', es: 'Suites para invitados de familiares y amigos'},
        ],
        features: [
            {
                en: 'Large two- and three-bedroom-plus-den layouts',
                es: 'Amplias distribuciones de dos y tres habitaciones mas den'
            },
            {
                en: 'Views of the city, Intracoastal, and Atlantic Ocean',
                es: 'Vistas a la ciudad, el Intracoastal y el Oceano Atlantico'
            },
            {en: 'Wolf, Sub-Zero, and Miele kitchens', es: 'Cocinas con Wolf, Sub-Zero y Miele'},
            {en: 'Italkraft cabinetry and quartzite countertops', es: 'Gabinetes Italkraft y topes de quartzite'},
            {en: 'Travertine and spa-style primary baths', es: 'Banos principales en travertino y estilo spa'},
            {
                en: 'Design-led residences connected to the NORA District',
                es: 'Residencias guiadas por el diseno conectadas al distrito NORA'
            },
        ],
    },
    {
        id: 'olara',
        name: 'Olara',
        areaId: 'west-palm-beach',
        areaName: 'West Palm Beach',
        tagline: {
            en: 'Waterfront resort living on Flagler Drive with a private marina and Jose Andres dining',
            es: 'Vida resort frente al agua en Flagler Drive con marina privada y dining de Jose Andres'
        },
        description: {
            en: 'Olara brings a large-scale waterfront vision to 1919 N Flagler Drive in West Palm Beach from Savanna, with architecture by Arquitectonica and interiors by Gabellini Sheppard. The 28-story, 275-residence tower blends marina access, expansive wellness programming, branded culinary cachet, and a broad unit mix designed for buyers seeking newer Palm Beach-area luxury without sacrificing amenity depth.',
            es: 'Olara lleva una vision waterfront de gran escala a 1919 N Flagler Drive en West Palm Beach por parte de Savanna, con arquitectura de Arquitectonica e interiores de Gabellini Sheppard. La torre de 28 pisos y 275 residencias combina acceso a marina, una oferta amplia de bienestar, respaldo culinario de marca y una mezcla variada de unidades para compradores que buscan lujo nuevo en el area de Palm Beach sin renunciar a amenidades profundas.',
        },
        address: '1919 N Flagler Dr, West Palm Beach, FL 33407',
        floors: 28,
        units: {en: '275 residences', es: '275 residencias'},
        completionYear: '2028',
        priceFrom: '$1.7M',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {en: '192-foot private marina', es: 'Marina privada de 192 pies'},
            {en: '80,000+ sq ft of amenities', es: 'Mas de 80,000 pies cuadrados de amenidades'},
            {
                en: '13,000 sq ft fitness complex and five-star spa',
                es: 'Complejo fitness de 13,000 pies cuadrados y spa de cinco estrellas'
            },
            {
                en: 'Olympic lap pool, leisure pool, and waterfront veranda',
                es: 'Piscina olimpica de nado, leisure pool y veranda frente al agua'
            },
            {
                en: 'Jose Andres dining concept and social club spaces',
                es: 'Concepto gastronomico de Jose Andres y espacios de club social'
            },
            {
                en: 'Game room, sports simulator, and co-working areas',
                es: 'Game room, simulador deportivo y areas de co-working'
            },
        ],
        features: [
            {en: 'Two- to four-bedroom-plus-den residences', es: 'Residencias de dos a cuatro habitaciones mas den'},
            {en: 'Interiors by Gabellini Sheppard', es: 'Interiores por Gabellini Sheppard'},
            {
                en: 'Waterfront terraces with broad bay and skyline views',
                es: 'Terrazas frente al agua con amplias vistas a la bahia y skyline'
            },
            {
                en: 'Resort-led service and amenity depth uncommon in the market',
                es: 'Servicio y profundidad de amenidades tipo resort poco comunes en el mercado'
            },
            {en: 'LEED Gold and WELL Gold pursuit', es: 'Buscando certificaciones LEED Gold y WELL Gold'},
            {
                en: 'Large-format residences tailored for primary or seasonal living',
                es: 'Residencias amplias pensadas para vida primaria o estacional'
            },
        ],
    },
    {
        id: 'sage-intracoastal',
        name: 'Sage Intracoastal Residences',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'A seamless blend of modern luxury and timeless serenity on the Intracoastal',
            es: 'Una mezcla perfecta de lujo moderno y serenidad atemporal sobre el Intracoastal'
        },
        description: {
            en: 'Sage Intracoastal Residences is a boutique Fort Lauderdale tower by PMG with FSMY architecture and BAMO interiors at 900 Intracoastal Drive. With only 44 residences and a construction timeline already underway, the project leans into privacy, water views protected by Bonnet House, and a wellness-first lifestyle centered on spa, movement, cabanas, and hospitality-grade resident service.',
            es: 'Sage Intracoastal Residences es una torre boutique en Fort Lauderdale de PMG con arquitectura de FSMY e interiores de BAMO en 900 Intracoastal Drive. Con solo 44 residencias y construccion ya en marcha, el proyecto apuesta por privacidad, vistas al agua protegidas por Bonnet House y un estilo de vida wellness-first centrado en spa, movimiento, cabanas y servicio residencial de nivel hospitalidad.',
        },
        address: '900 Intracoastal Drive, Fort Lauderdale, FL 33304',
        floors: 28,
        units: {en: '44 residences', es: '44 residencias'},
        completionYear: '2027',
        priceFrom: '$3.0M',
        type: 'luxury',
        status: 'under-construction',
        amenities: [
            {
                en: 'Waterfront pool, jacuzzi, and private cabana suites',
                es: 'Piscina frente al agua, jacuzzi y cabanas privadas'
            },
            {
                en: 'Sage Wellness Spa with steam, sauna, and cold plunge',
                es: 'Sage Wellness Spa con vapor, sauna y cold plunge'
            },
            {en: 'Fitness center, movement studio, and yoga lawn', es: 'Gimnasio, movement studio y yoga lawn'},
            {
                en: 'Water-view bar, lounge, cafe, and grilling areas',
                es: 'Bar, lounge, cafe y areas de parrilla con vista al agua'
            },
            {
                en: 'Golf simulator and resident social spaces',
                es: 'Simulador de golf y espacios sociales para residentes'
            },
            {
                en: '24-hour valet, porte cochere, and curated resident services',
                es: 'Valet 24 horas, porte cochere y servicios curados para residentes'
            },
        ],
        features: [
            {
                en: 'Only two residences per floor across most levels',
                es: 'Solo dos residencias por piso en la mayoria de niveles'
            },
            {
                en: 'Three- and four-bedroom homes from 2,767 sq ft',
                es: 'Residencias de tres y cuatro habitaciones desde 2,767 pies cuadrados'
            },
            {
                en: 'BAMO Italian cabinetry and floor-to-ceiling impact glass',
                es: 'Gabinetes italianos de BAMO y vidrio de impacto de piso a techo'
            },
            {en: 'Terraces with summer kitchens', es: 'Terrazas con cocinas de verano'},
            {
                en: 'Semi-private elevator arrival and boutique scale',
                es: 'Llegada por elevador semi privado y escala boutique'
            },
            {en: 'Protected water views along the Intracoastal', es: 'Vistas protegidas al agua sobre el Intracoastal'},
        ],
    },
    {
        id: 'st-regis-ft-lauderdale',
        name: 'St. Regis Residences Fort Lauderdale',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'St. Regis brand arrives at Bahia Mar on the Fort Lauderdale waterfront',
            es: 'La marca St. Regis llega a Bahia Mar en el paseo marítimo de Fort Lauderdale'
        },
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (1).jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (1).jpg'),
        priceFrom: '$2.5M',
        type: 'branded',
        status: 'pre-construction',
        gallery: [mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (1).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (2).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (3).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (4).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (5).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (6).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (7).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (8).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (9).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (10).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (11).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (12).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (13).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (14).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (15).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (16).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (17).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (18).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (19).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (20).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (21).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (22).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (23).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (24).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (25).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (26).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (27).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (28).jpg'), mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/image-gallery/image (29).jpg')],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/st-regis-ft-lauderdale/pdfs/planos.pdf')
    },
    {
        id: 'the-lauderdale',
        name: 'The Lauderdale',
        areaId: 'ft-lauderdale',
        areaName: 'Fort Lauderdale',
        tagline: {
            en: 'Luxury EB-5 residential investment with direct Brightline connectivity',
            es: 'Inversión residencial de lujo EB-5 con conectividad directa a Brightline'
        },
        description: {
            en: 'The Lauderdale is a luxury residential development in Fort Lauderdale featuring direct access to Brightline Station with seamless connectivity to Miami, Boca Raton, Aventura, and Orlando. Positioned in a vibrant mixed-use neighborhood with high-end shopping, dining, and entertainment, the project combines sophisticated urban living with investment-grade EB-5 opportunities.',
            es: 'The Lauderdale es un desarrollo residencial de lujo en Fort Lauderdale con acceso directo a la estación de Brightline y conectividad sin problemas a Miami, Boca Raton, Aventura y Orlando. Ubicado en un vibrante vecindario de uso mixto con tiendas de lujo, gastronomía y entretenimiento, el proyecto combina una vida urbana sofisticada con oportunidades de inversión EB-5 de primer nivel.',
        },
        image: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/banner.jpg'),
        thumbnail: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/banner.jpg'),
        priceFrom: '$950K',
        type: 'luxury',
        status: 'pre-construction',
        gallery: [
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (1).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (2).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (3).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (4).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (5).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (6).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (7).jpg'),
            mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/image-gallery/image (8).jpg'),
        ],
        amenities: [
            {en: 'Direct Brightline station access', es: 'Acceso directo a la estación de Brightline'},
            {en: 'Rooftop infinity pool and spa', es: 'Piscina infinita y spa en azotea'},
            {en: 'Fitness center and wellness studio', es: 'Gimnasio y estudio de bienestar'},
            {en: '24-hour concierge and valet', es: 'Conserjería y valet 24 horas'},
            {en: 'Residents lounge and co-working spaces', es: 'Lounge para residentes y espacios de co-working'},
            {en: 'Pet-friendly amenities', es: 'Amenidades amigables con mascotas'},
        ],
        features: [
            {en: 'Mixed-income residential community', es: 'Comunidad residencial de ingresos mixtos'},
            {
                en: 'Prime location near shopping, dining, and entertainment',
                es: 'Ubicación privilegiada cerca de tiendas, restaurantes y entretenimiento'
            },
            {en: 'EB-5 investment opportunities', es: 'Oportunidades de inversión EB-5'},
            {en: 'Modern architectural design', es: 'Diseño arquitectónico moderno'},
            {en: 'Seamless urban transit connectivity', es: 'Conectividad de tránsito urbano sin problemas'},
            {en: 'Sustainable building practices', es: 'Prácticas de construcción sostenible'},
        ],
        factsheetPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/pdfs/hoja.pdf'),
        floorplansPdf: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/pdfs/planos.pdf'),
        videoUrl: mediaUrl('https://pagina-mama.s3.amazonaws.com/assets2/desarrollos/the-lauderdale/video.mp4'),
    },
];

function rotateTake(values: string[], start: number, count: number) {
    return Array.from({length: count}, (_, offset) => values[(start + offset) % values.length]);
}

/** Convert an English term list into bilingual LocaleString entries. */
function toLocaleList(terms: string[]): LocaleString[] {
    return terms.map((en) => ({en, es: esTerms[en] ?? en}));
}

function buildAmenities(project: ProjectSeed, index: number): LocaleString[] {
    const base = amenityProfiles[project.type];
    const local = beachAreas.has(project.areaId) ? coastalAmenityExtras : urbanAmenityExtras;
    const wellness = /well|wellness/i.test(project.name) ? wellnessAmenityExtras : [];
    const terms = Array.from(new Set([...base, ...rotateTake(local, index, 2), ...wellness])).slice(0, 7);
    return toLocaleList(terms);
}

function buildFeatures(project: ProjectSeed, index: number): LocaleString[] {
    const extras = beachAreas.has(project.areaId)
        ? ['Deep terraces', 'Summer kitchen options', 'Panoramic water views']
        : ['Double-height lobby arrival', 'Home office niche', 'Private storage options'];
    const terms = Array.from(new Set([...featureProfiles[project.type], ...rotateTake(extras, index, 2)])).slice(0, 7);
    return toLocaleList(terms);
}

function buildDescription(project: ProjectSeed, index: number): LocaleString {
    const enTag = project.tagline.en.toLowerCase();
    const esTag = project.tagline.es.toLowerCase();

    const enOpeners = [
        `${project.name} brings ${enTag} to ${project.areaName}, pairing striking architecture with the polish and ease today's luxury buyers expect in South Florida.`,
        `${project.name} is poised to become one of the most talked-about addresses in ${project.areaName}, where ${enTag} meets hospitality-led living and refined contemporary design.`,
        `${project.name} introduces a fresh point of view to ${project.areaName}, balancing elevated amenities, strong design credentials, and the lifestyle convenience that drives long-term demand.`,
        `${project.name} captures the momentum of ${project.areaName} with ${enTag}, creating a residence collection that feels both current and enduring in equal measure.`,
    ];

    const esOpeners = [
        `${project.name} trae ${esTag} a ${project.areaName}, combinando una arquitectura impactante con el refinamiento y la comodidad que los compradores de lujo de hoy esperan en el Sur de Florida.`,
        `${project.name} está destinado a convertirse en una de las direcciones más comentadas de ${project.areaName}, donde ${esTag} se une a una vida liderada por la hospitalidad y un diseño contemporáneo refinado.`,
        `${project.name} introduce un punto de vista fresco en ${project.areaName}, equilibrando amenidades elevadas, sólidas credenciales de diseño y la comodidad de estilo de vida que impulsa la demanda a largo plazo.`,
        `${project.name} captura el impulso de ${project.areaName} con ${esTag}, creando una colección de residencias que se siente a la vez actual y perdurable en igual medida.`,
    ];

    const i = index % enOpeners.length;
    return {
        en: `${enOpeners[i]} ${typeCopy[project.type].en} ${statusCopy[project.status].en}`,
        es: `${esOpeners[i]} ${typeCopy[project.type].es} ${statusCopy[project.status].es}`,
    };
}

function buildAddress(project: ProjectSeed): string {
    return project.address ?? '';
}

export const projects: Project[] = projectSeeds.map((project, index) => {
    const unitCount = 90 + ((index * 13) % 260);
    // Media comes from the verified S3 manifest first and from the seed's own
    // curated URLs where the bucket has nothing; missing media resolves to
    // ''/[] so pages hide those blocks.
    const media = resolveProjectMedia(project.id, project.areaId, {
        image: project.image,
        thumbnail: project.thumbnail,
        gallery: project.gallery,
        factsheetPdf: project.factsheetPdf,
        floorplansPdf: project.floorplansPdf,
        videoUrl: project.videoUrl,
    });
    return {
        ...project,
        image: media.image,
        thumbnail: media.thumbnail,
        description: project.description ?? buildDescription(project, index),
        amenities: project.amenities ?? buildAmenities(project, index),
        features: project.features ?? buildFeatures(project, index),
        floors: project.floors ?? (18 + (index % 45)),
        units: project.units ?? {en: `${unitCount} residences`, es: `${unitCount} residencias`},
        completionYear: project.completionYear ?? completionMap[project.status][index % completionMap[project.status].length],
        address: buildAddress(project),
        gallery: media.gallery,
        factsheetPdf: media.factsheetPdf,
        floorplansPdf: media.floorplansPdf,
        videoUrl: media.videoUrl,
    };
});

export const featuredProjects = projects.filter((project) => project.featured);
