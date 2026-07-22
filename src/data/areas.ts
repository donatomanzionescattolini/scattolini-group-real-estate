import { Area } from './types';
import { resolveAreaMedia } from './media';

/**
 * Area gallery images resolved from the verified S3 manifest — only files
 * that actually exist (in whatever format they were uploaded) are returned.
 */
function areaGallery(areaId: string): string[] {
  return resolveAreaMedia(areaId).gallery;
}

/**
 * Banner file formats, tried in order at render time so an area banner resolves
 * regardless of which format is actually stored on S3 (webp/jpg/png/…).
 */
export const BANNER_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'] as const;

/**
 * Resolves an area's banner URL from the verified S3 manifest (falling back to
 * carousel/thumbnail imagery so the hero never renders an empty container).
 */
function areaBanner(id: string): string {
  return resolveAreaMedia(id).bannerImage;
}

/**
 * Thumbnail file formats, tried in order at render time so an area thumbnail
 * resolves regardless of which format is actually stored on S3 (webp/jpg/png/…).
 */
export const THUMBNAIL_EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'] as const;

/**
 * Resolves an area's thumbnail URL from the verified S3 manifest.
 */
function areaThumbnail(id: string): string {
  return resolveAreaMedia(id).image;
}

export const areas: Area[] = [
  {
    id: 'brickell',
    name: 'Brickell',
    tagline: { en: "Miami's Financial District", es: 'El Distrito Financiero de Miami' },
    description: {
      en: "Brickell is the financial powerhouse of Miami and all of South Florida. Its glittering skyline of towers, world-class dining, and cosmopolitan energy attract discerning residents and investors from around the globe. The iconic Brickell City Centre anchors a neighborhood that seamlessly blends business and luxury living.",
      es: 'Brickell es el motor financiero de Miami y de todo el Sur de Florida. Su deslumbrante horizonte de torres, su gastronomía de clase mundial y su energía cosmopolita atraen a residentes e inversores exigentes de todo el mundo. El icónico Brickell City Centre ancla un vecindario que combina a la perfección los negocios y la vida de lujo.',
    },
    image: areaThumbnail('brickell'),
    projectCount: 21,
    bannerImage: areaBanner('brickell'),
    gallery: areaGallery('brickell'),
  },
  {
    id: 'miami-beach',
    name: 'Miami Beach',
    tagline: { en: 'The Magic City Shoreline', es: 'La Costa de la Ciudad Mágica' },
    description: {
      en: "Miami Beach is where sun, sea, and sophistication converge. With Art Deco architecture, world-famous Ocean Drive, and pristine Atlantic shores, Miami Beach has long captivated high-net-worth buyers seeking a permanent address or a distinguished second home. Demand consistently outpaces supply, making every acquisition here a sound long-term investment.",
      es: 'Miami Beach es donde convergen el sol, el mar y la sofisticación. Con su arquitectura Art Decó, la mundialmente famosa Ocean Drive y sus prístinas costas atlánticas, Miami Beach ha cautivado durante mucho tiempo a compradores de alto poder adquisitivo que buscan una residencia permanente o una distinguida segunda vivienda. La demanda supera constantemente a la oferta, lo que convierte cada adquisición en una sólida inversión a largo plazo.',
    },
    image: areaThumbnail('miami-beach'),
    projectCount: 10,
    bannerImage: areaBanner('miami-beach'),
    gallery: areaGallery('miami-beach'),
  },
  {
    id: 'edgewater',
    name: 'Edgewater',
    tagline: { en: 'Bayfront Living Redefined', es: 'La Vida Frente a la Bahía Redefinida' },
    description: {
      en: "Edgewater is one of Miami's most dynamic residential corridors, stretching along Biscayne Bay north of downtown. Luxury towers with panoramic water views are transforming the skyline, while Wynwood's cultural energy lies just steps away. A rare blend of urban connectivity and serene waterfront living.",
      es: 'Edgewater es uno de los corredores residenciales más dinámicos de Miami, que se extiende a lo largo de la Bahía de Biscayne al norte del centro. Torres de lujo con vistas panorámicas al agua están transformando el horizonte, mientras la energía cultural de Wynwood se encuentra a pocos pasos. Una rara combinación de conectividad urbana y serena vida frente al agua.',
    },
    image: areaThumbnail('edgewater'),
    projectCount: 13,
    bannerImage: areaBanner('edgewater'),
    gallery: areaGallery('edgewater'),
  },
  {
    id: 'downtown',
    name: 'Downtown Miami',
    tagline: { en: 'The Heart of the City', es: 'El Corazón de la Ciudad' },
    description: {
      en: "Downtown Miami pulses with reinvention. From the newly completed World Center to iconic branded residences rising above Bayfront, this is where Miami's ambition is most visible. Residents enjoy front-row seats to the city's cultural renaissance, world-class dining, and the best sunset views on the bay.",
      es: 'El centro de Miami vibra con reinvención. Desde el recién terminado World Center hasta las icónicas residencias de marca que se elevan sobre Bayfront, es aquí donde la ambición de Miami es más visible. Los residentes disfrutan de un asiento de primera fila para el renacimiento cultural de la ciudad, su gastronomía de clase mundial y las mejores vistas del atardecer sobre la bahía.',
    },
    image: areaThumbnail('downtown'),
    projectCount: 19,
    bannerImage: areaBanner('downtown'),
    gallery: areaGallery('downtown'),
  },
  {
    id: 'coconut-grove',
    name: 'Coconut Grove',
    tagline: { en: "Miami's Oldest Neighborhood", es: 'El Vecindario Más Antiguo de Miami' },
    description: {
      en: "Coconut Grove — simply 'The Grove' to locals — is Miami's most charming and storied neighborhood. Lush canopied streets, a sparkling bayfront, chef-driven restaurants, and a bohemian spirit create an unmatched quality of life. From tycoons to artists, its A-list heritage makes every address here genuinely exclusive.",
      es: 'Coconut Grove —simplemente "The Grove" para los locales— es el vecindario más encantador y legendario de Miami. Sus frondosas calles arboladas, su resplandeciente costa, sus restaurantes de autor y su espíritu bohemio crean una calidad de vida inigualable. Desde magnates hasta artistas, su prestigioso legado hace que cada dirección aquí sea genuinamente exclusiva.',
    },
    image: areaThumbnail('coconut-grove'),
    projectCount: 7,
    bannerImage: areaBanner('coconut-grove'),
    gallery: areaGallery('coconut-grove'),
  },
  {
    id: 'coral-gables',
    name: 'Coral Gables',
    tagline: { en: 'The City Beautiful', es: 'La Ciudad Hermosa' },
    description: {
      en: "Coral Gables is an architectural masterpiece — a planned Mediterranean city of grand boulevards, coral-rock landmarks, and world-class institutions. Home to the University of Miami and the legendary Biltmore Hotel, its prestigious zip code has endured as one of South Florida's most coveted addresses for nearly a century.",
      es: 'Coral Gables es una obra maestra arquitectónica: una ciudad mediterránea planificada de grandes bulevares, monumentos de roca coralina e instituciones de clase mundial. Hogar de la Universidad de Miami y del legendario Hotel Biltmore, su prestigioso código postal ha perdurado como una de las direcciones más codiciadas del Sur de Florida durante casi un siglo.',
    },
    image: areaThumbnail('coral-gables'),
    projectCount: 6,
    bannerImage: areaBanner('coral-gables'),
    gallery: areaGallery('coral-gables'),
  },
  {
    id: 'sunny-isles',
    name: 'Sunny Isles Beach',
    tagline: { en: 'The Riviera of the South', es: 'La Riviera del Sur' },
    description: {
      en: "Often called the 'Riviera of South Florida,' Sunny Isles Beach is a barrier island city celebrated for its extraordinary ultra-luxury towers and pristine Atlantic beachfront. An internationally recognized enclave that draws discerning buyers from across the globe.",
      es: 'A menudo llamada la "Riviera del Sur de Florida", Sunny Isles Beach es una ciudad en una isla barrera célebre por sus extraordinarias torres de ultralujo y su prístina playa atlántica. Un enclave reconocido internacionalmente que atrae a compradores exigentes de todo el mundo.',
    },
    image: areaThumbnail('sunny-isles'),
    projectCount: 3,
    bannerImage: areaBanner('sunny-isles'),
    gallery: areaGallery('sunny-isles'),
  },
  {
    id: 'wynwood',
    name: 'Wynwood',
    tagline: { en: 'Art, Culture & Innovation', es: 'Arte, Cultura e Innovación' },
    description: {
      en: "Wynwood has transformed from a warehouse district into one of the most creatively charged neighborhoods in the world. Open-air galleries, acclaimed restaurants, and a thriving startup culture make it the epicenter of Miami's creative economy — and a compelling destination for a new generation of urban residents.",
      es: 'Wynwood se ha transformado de un distrito de almacenes en uno de los vecindarios con más carga creativa del mundo. Galerías al aire libre, restaurantes aclamados y una próspera cultura de startups lo convierten en el epicentro de la economía creativa de Miami, y en un destino atractivo para una nueva generación de residentes urbanos.',
    },
    image: areaThumbnail('wynwood'),
    projectCount: 5,
    bannerImage: areaBanner('wynwood'),
    gallery: areaGallery('wynwood'),
  },
  {
    id: 'bay-harbor',
    name: 'Bay Harbor Islands',
    tagline: { en: 'Intimate Island Living', es: 'Vida Insular Íntima' },
    description: {
      en: "Bay Harbor Islands is one of Miami-Dade's best-kept secrets — a tranquil, pedestrian-friendly twin-island community just minutes from Bal Harbour Shops and the beach. Boutique luxury developments and a genuine neighborhood feel make it a prized address for those seeking refinement without the bustle.",
      es: 'Bay Harbor Islands es uno de los secretos mejor guardados de Miami-Dade: una tranquila comunidad de dos islas, ideal para peatones, a pocos minutos de Bal Harbour Shops y la playa. Sus desarrollos de lujo boutique y su auténtico ambiente de vecindario la convierten en una dirección preciada para quienes buscan refinamiento sin el bullicio.',
    },
    image: areaThumbnail('bay-harbor'),
    projectCount: 11,
    bannerImage: areaBanner('bay-harbor'),
    gallery: areaGallery('bay-harbor'),
  },
  {
    id: 'midtown-miami',
    name: 'Midtown Miami',
    tagline: { en: 'The Design Hub', es: 'El Núcleo del Diseño' },
    description: {
      en: "Midtown Miami sits at the intersection of art, design, and urban living. Adjacent to Wynwood and the Design District, this walkable neighborhood offers modern residences, curated retail, and a cosmopolitan energy that draws residents who value connectivity and creative culture.",
      es: 'Midtown Miami se sitúa en la intersección del arte, el diseño y la vida urbana. Adyacente a Wynwood y al Design District, este vecindario peatonal ofrece residencias modernas, comercio curado y una energía cosmopolita que atrae a residentes que valoran la conectividad y la cultura creativa.',
    },
    image: areaThumbnail('midtown-miami'),
    projectCount: 4,
    bannerImage: areaBanner('midtown-miami'),
    gallery: areaGallery('midtown-miami'),
  },
  {
    id: 'north-bay-village',
    name: 'North Bay Village',
    tagline: { en: 'Island City Serenity', es: 'Serenidad de Ciudad Insular' },
    description: {
      en: "North Bay Village is a charming island city nestled in Biscayne Bay between Miami and Miami Beach. With direct waterfront access, a tight-knit community, and new luxury developments, it offers a peaceful residential experience just moments from the mainland.",
      es: 'North Bay Village es una encantadora ciudad insular ubicada en la Bahía de Biscayne entre Miami y Miami Beach. Con acceso directo al agua, una comunidad muy unida y nuevos desarrollos de lujo, ofrece una experiencia residencial apacible a solo minutos del continente.',
    },
    image: areaThumbnail('north-bay-village'),
    projectCount: 4,
    bannerImage: areaBanner('north-bay-village'),
    gallery: areaGallery('north-bay-village'),
  },
  {
    id: 'south-miami',
    name: 'South Miami',
    tagline: { en: 'Neighborhood Elegance', es: 'Elegancia de Vecindario' },
    description: {
      en: "South Miami is a tree-lined, family-friendly community with a small-town feel and a sophisticated lifestyle. Its walkable Sunset Drive district, excellent schools, and close-knit character make it one of the most livable and sought-after addresses in Miami-Dade.",
      es: 'South Miami es una comunidad arbolada y familiar con un ambiente de pueblo pequeño y un estilo de vida sofisticado. Su peatonal distrito de Sunset Drive, sus excelentes escuelas y su carácter cercano la convierten en una de las direcciones más habitables y solicitadas de Miami-Dade.',
    },
    image: areaThumbnail('south-miami'),
    projectCount: 0,
    bannerImage: areaBanner('south-miami'),
    gallery: areaGallery('south-miami'),
  },
  {
    id: 'homestead',
    name: 'Homestead',
    tagline: { en: 'Florida Living at Its Finest', es: 'La Vida en Florida en su Máxima Expresión' },
    description: {
      en: "Homestead offers an exceptional quality of life anchored by natural beauty — Everglades National Park, Biscayne Bay, and a thriving local community. New master-planned developments are bringing modern amenities and contemporary homes to this rapidly growing South Miami-Dade hub.",
      es: 'Homestead ofrece una calidad de vida excepcional anclada en la belleza natural: el Parque Nacional de los Everglades, la Bahía de Biscayne y una próspera comunidad local. Nuevos desarrollos planificados están trayendo amenidades modernas y viviendas contemporáneas a este centro de rápido crecimiento del sur de Miami-Dade.',
    },
    image: areaThumbnail('homestead'),
    projectCount: 5,
    bannerImage: areaBanner('homestead'),
    gallery: areaGallery('homestead'),
  },
  {
    id: 'pinecrest',
    name: 'Pinecrest',
    tagline: { en: 'Prestige & Privacy', es: 'Prestigio y Privacidad' },
    description: {
      en: "Pinecrest is synonymous with prestige — lush estate-sized lots, top-ranked schools, and a serene residential character that sets it apart in Miami-Dade. Often called 'the Beverly Hills of Miami,' its carefully curated housing stock appeals to the most discerning buyers.",
      es: 'Pinecrest es sinónimo de prestigio: frondosos lotes de tamaño señorial, escuelas de primer nivel y un sereno carácter residencial que la distingue en Miami-Dade. A menudo llamada "el Beverly Hills de Miami", su cuidada oferta de viviendas atrae a los compradores más exigentes.',
    },
    image: areaThumbnail('pinecrest'),
    projectCount: 3,
    bannerImage: areaBanner('pinecrest'),
    gallery: areaGallery('pinecrest'),
  },
  {
    id: 'doral',
    name: 'Doral',
    tagline: { en: 'Live, Work, Learn & Play', es: 'Vivir, Trabajar, Aprender y Disfrutar' },
    description: {
      en: "Doral's motto says it all. Strategically positioned near Miami International Airport with a thriving business ecosystem, world-class golf, diverse dining, and a large international community, Doral is one of Miami-Dade's fastest-growing and most dynamic cities.",
      es: 'El lema de Doral lo dice todo. Estratégicamente ubicada cerca del Aeropuerto Internacional de Miami, con un próspero ecosistema empresarial, golf de clase mundial, gastronomía diversa y una gran comunidad internacional, Doral es una de las ciudades de más rápido crecimiento y más dinámicas de Miami-Dade.',
    },
    image: areaThumbnail('doral'),
    projectCount: 0,
    bannerImage: areaBanner('doral'),
    gallery: areaGallery('doral'),
  },
  {
    id: 'hollywood',
    name: 'Hollywood',
    tagline: { en: 'The Broadwalk City', es: 'La Ciudad del Broadwalk' },
    description: {
      en: "Hollywood, Florida balances small-town charm with resort-style living. Its famous Broadwalk, pristine beaches, and a growing collection of luxury residences make it a top destination for buyers seeking beach proximity without the South Beach premium.",
      es: 'Hollywood, Florida, equilibra el encanto de un pueblo pequeño con un estilo de vida tipo resort. Su famoso Broadwalk, sus prístinas playas y una creciente colección de residencias de lujo la convierten en un destino preferido para compradores que buscan cercanía a la playa sin el sobreprecio de South Beach.',
    },
    image: areaThumbnail('hollywood'),
    projectCount: 3,
    bannerImage: areaBanner('hollywood'),
    gallery: areaGallery('hollywood'),
  },
  {
    id: 'aventura',
    name: 'Aventura',
    tagline: { en: 'Sophisticated Urban Living', es: 'Vida Urbana Sofisticada' },
    description: {
      en: "Aventura is a master-planned city that has grown into one of South Florida's most desirable addresses. Anchored by Aventura Mall — one of the largest shopping centers in the U.S. — and bordered by the Intracoastal Waterway, Aventura offers a polished, walkable lifestyle.",
      es: 'Aventura es una ciudad planificada que se ha convertido en una de las direcciones más deseadas del Sur de Florida. Anclada por Aventura Mall —uno de los centros comerciales más grandes de EE. UU.— y bordeada por el Intracoastal Waterway, Aventura ofrece un estilo de vida pulido y peatonal.',
    },
    image: areaThumbnail('aventura'),
    projectCount: 1,
    bannerImage: areaBanner('aventura'),
    gallery: areaGallery('aventura'),
  },
  {
    id: 'ft-lauderdale',
    name: 'Fort Lauderdale',
    tagline: { en: 'The Venice of America', es: 'La Venecia de América' },
    description: {
      en: "Fort Lauderdale's 165 miles of navigable waterways have earned it the title 'Venice of America.' From Las Olas Boulevard's upscale dining and boutiques to the pristine shoreline, Fort Lauderdale offers an elevated coastal lifestyle with exceptional value compared to Miami.",
      es: 'Las 165 millas de vías navegables de Fort Lauderdale le han valido el título de "Venecia de América". Desde la gastronomía y las boutiques de alto nivel de Las Olas Boulevard hasta la prístina costa, Fort Lauderdale ofrece un elevado estilo de vida costero con un valor excepcional en comparación con Miami.',
    },
    image: areaThumbnail('ft-lauderdale'),
    projectCount: 10,
    bannerImage: areaBanner('ft-lauderdale'),
    gallery: areaGallery('ft-lauderdale'),
  },
  {
    id: 'pompano-beach',
    name: 'Pompano Beach',
    tagline: { en: "Broward's Hidden Gem", es: 'La Joya Oculta de Broward' },
    description: {
      en: "Pompano Beach is Broward County's most exciting growth story. Its rapidly evolving beachfront, the acclaimed Pompano Beach Fishing Village, and a wave of new luxury developments are positioning it as the next great destination on Florida's Gold Coast.",
      es: 'Pompano Beach es la historia de crecimiento más emocionante del condado de Broward. Su costa en rápida evolución, la aclamada Pompano Beach Fishing Village y una ola de nuevos desarrollos de lujo la están posicionando como el próximo gran destino de la Gold Coast de Florida.',
    },
    image: areaThumbnail('pompano-beach'),
    projectCount: 6,
    bannerImage: areaBanner('pompano-beach'),
    gallery: areaGallery('pompano-beach'),
  },
  {
    id: 'west-palm-beach',
    name: 'West Palm Beach',
    tagline: { en: "Palm Beach County's Crown Jewel", es: 'La Joya de la Corona del Condado de Palm Beach' },
    description: {
      en: "West Palm Beach is Palm Beach County's vibrant cultural and commercial center. With its thriving arts scene, upscale dining on Clematis Street and CityPlace, and the glamour of nearby Palm Beach Island, it is one of Florida's most dynamic real estate markets.",
      es: 'West Palm Beach es el vibrante centro cultural y comercial del condado de Palm Beach. Con su próspera escena artística, su gastronomía de alto nivel en Clematis Street y CityPlace, y el glamour de la cercana Palm Beach Island, es uno de los mercados inmobiliarios más dinámicos de Florida.',
    },
    image: areaThumbnail('west-palm-beach'),
    projectCount: 4,
    bannerImage: areaBanner('west-palm-beach'),
    gallery: areaGallery('west-palm-beach'),
  },
  {
    id: 'palm-beach',
    name: 'Palm Beach',
    tagline: { en: "America's Legendary Island Enclave", es: 'El Legendario Enclave Insular de Estados Unidos' },
    description: {
      en: "Palm Beach is one of the most storied addresses in America — a barrier island synonymous with old-world glamour, oceanfront estates, and the legendary Worth Avenue. From the iconic Breakers resort to a new generation of waterfront residences along its shores and the Clear Lake corridor, the Palm Beaches continue to attract the world's most discerning buyers seeking privacy, prestige, and enduring value.",
      es: 'Palm Beach es una de las direcciones con más historia de Estados Unidos: una isla barrera sinónimo de glamour clásico, mansiones frente al mar y la legendaria Worth Avenue. Desde el icónico resort The Breakers hasta una nueva generación de residencias frente al agua a lo largo de sus costas y del corredor de Clear Lake, los Palm Beaches siguen atrayendo a los compradores más exigentes del mundo en busca de privacidad, prestigio y valor duradero.',
    },
    image: areaThumbnail('palm-beach'),
    projectCount: 1,
    bannerImage: areaBanner('palm-beach'),
    gallery: areaGallery('palm-beach'),
  },
  {
    id: 'orlando',
    name: 'Orlando',
    tagline: { en: 'Where Dreams Take Shape', es: 'Donde los Sueños Toman Forma' },
    description: {
      en: "Orlando is far more than theme parks — it is one of the fastest-growing metropolitan areas in the United States, with a booming economy, outstanding infrastructure, and a diverse real estate market offering everything from resort vacation homes to upscale urban residences.",
      es: 'Orlando es mucho más que parques temáticos: es una de las áreas metropolitanas de más rápido crecimiento de Estados Unidos, con una economía en auge, una infraestructura excepcional y un mercado inmobiliario diverso que ofrece desde casas de vacaciones tipo resort hasta residencias urbanas de alto nivel.',
    },
    image: areaThumbnail('orlando'),
    projectCount: 2,
    bannerImage: areaBanner('orlando'),
    gallery: areaGallery('orlando'),
  },
  {
    id: 'florida-city',
    name: 'Florida City',
    tagline: { en: 'Gateway to the Keys', es: 'La Puerta de Entrada a los Cayos' },
    description: {
      en: "Florida City is the southernmost city in Miami-Dade County and the gateway to the Florida Keys and Everglades. Its affordable new residential communities offer an exceptional lifestyle close to nature, with easy access to the greater South Miami corridor.",
      es: 'Florida City es la ciudad más al sur del condado de Miami-Dade y la puerta de entrada a los Cayos de Florida y los Everglades. Sus nuevas comunidades residenciales accesibles ofrecen un estilo de vida excepcional cerca de la naturaleza, con fácil acceso al corredor del sur de Miami.',
    },
    image: areaThumbnail('florida-city'),
    projectCount: 4,
    bannerImage: areaBanner('florida-city'),
    gallery: areaGallery('florida-city'),
  },
  {
    id: 'dania-beach',
    name: 'Dania Beach',
    tagline: { en: "Broward's Beachside Gem", es: 'La Joya Costera de Broward' },
    description: {
      en: "Dania Beach is Broward County's oldest city, now undergoing a vibrant renaissance. Its beachfront proximity, arts and antiques character, and proximity to Fort Lauderdale-Hollywood International Airport make it a compelling option for buyers and investors alike.",
      es: 'Dania Beach es la ciudad más antigua del condado de Broward, hoy en pleno y vibrante renacimiento. Su cercanía a la playa, su carácter de arte y antigüedades y su proximidad al Aeropuerto Internacional de Fort Lauderdale-Hollywood la convierten en una opción atractiva tanto para compradores como para inversores.',
    },
    image: areaThumbnail('dania-beach'),
    projectCount: 1,
    bannerImage: areaBanner('dania-beach'),
    gallery: areaGallery('dania-beach'),
  },
  {
    id: 'pembroke-pines',
    name: 'Pembroke Pines',
    tagline: { en: 'Suburban Sophistication', es: 'Sofisticación Suburbana' },
    description: {
      en: "Pembroke Pines is one of Broward County's most established and family-friendly cities. Excellent schools, diverse dining, accessible parks, and a well-planned suburban environment make it one of South Florida's most practical and livable communities.",
      es: 'Pembroke Pines es una de las ciudades más consolidadas y familiares del condado de Broward. Sus excelentes escuelas, su gastronomía diversa, sus accesibles parques y un entorno suburbano bien planificado la convierten en una de las comunidades más prácticas y habitables del Sur de Florida.',
    },
    image: areaThumbnail('pembroke-pines'),
    projectCount: 0,
    bannerImage: areaBanner('pembroke-pines'),
    gallery: areaGallery('pembroke-pines'),
  },
  {
    id: 'miami-design-district',
    name: 'Miami Design District',
    tagline: { en: 'Where Luxury Meets Art', es: 'Donde el Lujo se Encuentra con el Arte' },
    description: {
      en: "The Miami Design District is an internationally celebrated luxury shopping and cultural destination. Home to the world's finest fashion houses, cutting-edge galleries, and acclaimed restaurants, it represents the pinnacle of Miami's cultural renaissance and is emerging as a premier residential address.",
      es: 'El Miami Design District es un destino de compras de lujo y cultura célebre internacionalmente. Hogar de las casas de moda más prestigiosas del mundo, galerías de vanguardia y restaurantes aclamados, representa la cúspide del renacimiento cultural de Miami y emerge como una dirección residencial de primer nivel.',
    },
    image: areaThumbnail('miami-design-district'),
    projectCount: 1,
    bannerImage: areaBanner('miami-design-district'),
    gallery: areaGallery('miami-design-district'),
  },
  {
    id: 'miami-river',
    name: 'Miami River',
    tagline: { en: 'Waterfront Transformation', es: 'Transformación Frente al Agua' },
    description: {
      en: "The Miami River corridor is experiencing a remarkable transformation as world-class developers reimagine this historic waterfront with iconic luxury towers. Residents enjoy direct river access, sweeping bay views, and immediate connectivity to Brickell and Downtown.",
      es: 'El corredor del Miami River está experimentando una notable transformación a medida que desarrolladores de clase mundial reimaginan este histórico frente de agua con icónicas torres de lujo. Los residentes disfrutan de acceso directo al río, amplias vistas a la bahía y conectividad inmediata con Brickell y el centro.',
    },
    image: areaThumbnail('miami-river'),
    projectCount: 3,
    bannerImage: areaBanner('miami-river'),
    gallery: areaGallery('miami-river'),
  },
  {
    id: 'north-beach',
    name: 'North Beach',
    tagline: { en: 'Quiet Oceanfront Sophistication', es: 'Sofisticacion Frente al Mar en Calma' },
    description: {
      en: 'North Beach offers a quieter, design-forward alternative to South Beach, with boutique luxury projects, walkable blocks, and growing demand from buyers seeking shoreline living with neighborhood character.',
      es: 'North Beach ofrece una alternativa mas tranquila y de diseno frente a South Beach, con proyectos boutique de lujo, calles caminables y una demanda creciente de compradores que buscan vida costera con identidad de barrio.',
    },
    image: areaThumbnail('north-beach'),
    projectCount: 3,
    bannerImage: areaBanner('north-beach'),
    gallery: areaGallery('north-beach'),
  },
  {
    id: 'brickell-key',
    name: 'Brickell Key',
    tagline: { en: 'Private Island Living in Brickell', es: 'Vida Insular Privada en Brickell' },
    description: {
      en: 'Brickell Key is an ultra-private island enclave moments from Miami\'s financial core, known for premium waterfront towers, controlled access, and a distinct lifestyle appeal for global buyers.',
      es: 'Brickell Key es un enclave insular ultraprivado a minutos del centro financiero de Miami, reconocido por sus torres premium frente al agua, acceso controlado y atractivo de estilo de vida para compradores globales.',
    },
    image: areaThumbnail('brickell-key'),
    projectCount: 2,
    bannerImage: areaBanner('brickell-key'),
    gallery: areaGallery('brickell-key'),
  },
  {
    id: 'bal-harbour',
    name: 'Bal Harbour',
    tagline: { en: 'Ultra-Luxury by the Atlantic', es: 'Ultralujo Junto al Atlantico' },
    description: {
      en: 'Bal Harbour combines one of South Florida\'s most prestigious beachfront settings with globally recognized luxury retail and a tightly held inventory of high-end residences.',
      es: 'Bal Harbour combina una de las ubicaciones frente al mar mas prestigiosas del Sur de Florida con comercio de lujo reconocido globalmente y un inventario limitado de residencias de alta gama.',
    },
    image: areaThumbnail('bal-harbour'),
    projectCount: 1,
    bannerImage: areaBanner('bal-harbour'),
    gallery: areaGallery('bal-harbour'),
  },
  {
    id: 'hallandale-hollywood',
    name: 'Hallandale-Hollywood',
    tagline: { en: 'Emerging Coastal Investment Corridor', es: 'Corredor Costero de Inversion en Crecimiento' },
    description: {
      en: 'Hallandale-Hollywood continues to attract new residential investment thanks to beach proximity, major redevelopment momentum, and strong value relative to core Miami neighborhoods.',
      es: 'Hallandale-Hollywood sigue atrayendo nueva inversion residencial por su cercania a la playa, el impulso de reurbanizacion y su valor relativo frente a mercados centrales de Miami.',
    },
    image: areaThumbnail('hallandale-hollywood'),
    projectCount: 2,
    bannerImage: areaBanner('hallandale-hollywood'),
    gallery: areaGallery('hallandale-hollywood'),
  },
  {
    id: 'surfside',
    name: 'Surfside',
    tagline: { en: 'Boutique Oceanfront Exclusivity', es: 'Exclusividad Boutique Frente al Mar' },
    description: {
      en: 'Surfside delivers boutique oceanfront exclusivity between Bal Harbour and Miami Beach, with a limited supply of premium residences and strong long-term wealth preservation appeal.',
      es: 'Surfside ofrece exclusividad boutique frente al mar entre Bal Harbour y Miami Beach, con una oferta limitada de residencias premium y solido atractivo de preservacion patrimonial.',
    },
    image: areaThumbnail('surfside'),
    projectCount: 2,
    bannerImage: areaBanner('surfside'),
    gallery: areaGallery('surfside'),
  },
  {
    id: 'south-beach',
    name: 'South Beach',
    tagline: { en: 'Iconic Beachfront Prestige', es: 'Prestigio Iconico Frente a la Playa' },
    description: {
      en: 'South Beach remains one of Miami\'s most internationally recognized addresses, where trophy residences, hospitality brands, and cultural energy support resilient global demand.',
      es: 'South Beach sigue siendo una de las direcciones mas reconocidas internacionalmente de Miami, donde residencias trofeo, marcas hoteleras y energia cultural sostienen una demanda global resiliente.',
    },
    image: areaThumbnail('south-beach'),
    projectCount: 1,
    bannerImage: areaBanner('south-beach'),
    gallery: areaGallery('south-beach'),
  },
  {
    id: 'fisher-island',
    name: 'Fisher Island',
    tagline: { en: 'Private Island Ultra-Luxury', es: 'Ultralujo en Isla Privada' },
    description: {
      en: 'Fisher Island is one of the most exclusive private island communities in the United States, offering unmatched privacy, resort-level amenities, and globally sought-after trophy assets.',
      es: 'Fisher Island es una de las comunidades privadas mas exclusivas de Estados Unidos, con privacidad incomparable, amenidades de nivel resort y activos trofeo codiciados globalmente.',
    },
    image: areaThumbnail('fisher-island'),
    projectCount: 1,
    bannerImage: areaBanner('fisher-island'),
    gallery: areaGallery('fisher-island'),
  },
  {
    id: 'davie',
    name: 'Davie',
    tagline: { en: 'Equestrian Roots, Modern Estates', es: 'Raíces Ecuestres, Estates Modernos' },
    description: {
      en: "Davie is Broward County's beloved equestrian town, where horse trails, sprawling homesites, and a laid-back western character meet top-rated schools and quick access to Fort Lauderdale and Weston. New gated estate communities are redefining the market, attracting families seeking space, privacy, and long-term value in the heart of South Florida.",
      es: 'Davie es el querido pueblo ecuestre del condado de Broward, donde los senderos para caballos, los amplios lotes y un carácter western relajado se unen a escuelas de primer nivel y un rápido acceso a Fort Lauderdale y Weston. Nuevas comunidades cerradas de estates están redefiniendo el mercado, atrayendo a familias que buscan espacio, privacidad y valor a largo plazo en el corazón del Sur de Florida.',
    },
    image: areaThumbnail('davie'),
    projectCount: 2,
    bannerImage: areaBanner('davie'),
    gallery: areaGallery('davie'),
  },
  {
    id: 'miami-lakes',
    name: 'Miami Lakes',
    tagline: { en: 'A Master-Planned Garden Town', es: 'Un Pueblo Jardín Planificado' },
    description: {
      en: "Miami Lakes is one of South Florida's most successful master-planned communities, designed around tree-lined streets, more than twenty namesake lakes, and a walkable Main Street of shops and restaurants. Its established neighborhoods, parks, and strong sense of community make it a consistently sought-after address for families and professionals in northwest Miami-Dade.",
      es: 'Miami Lakes es una de las comunidades planificadas más exitosas del Sur de Florida, diseñada en torno a calles arboladas, más de veinte lagos que le dan nombre y una Main Street caminable de tiendas y restaurantes. Sus vecindarios consolidados, parques y fuerte sentido de comunidad la convierten en una dirección constantemente codiciada para familias y profesionales del noroeste de Miami-Dade.',
    },
    image: areaThumbnail('miami-lakes'),
    projectCount: 1,
    bannerImage: areaBanner('miami-lakes'),
    gallery: areaGallery('miami-lakes'),
  },
  {
    id: 'key-biscayne',
    name: 'Key Biscayne',
    tagline: { en: 'Private Island Prestige', es: 'Prestigio en Isla Privada' },
    description: {
      en: "Key Biscayne is one of Miami's most exclusive island communities, reachable via the Rickenbacker Causeway and defined by pristine beaches, lush parks, and a serene village atmosphere. Its limited land supply, top-ranked schools, and unmatched waterfront lifestyle make every residence here a prized long-term asset for the world's most discerning buyers.",
      es: 'Key Biscayne es una de las comunidades insulares más exclusivas de Miami, accesible por el Rickenbacker Causeway y definida por playas prístinas, parques exuberantes y un tranquilo ambiente de pueblo. Su limitada oferta de suelo, sus escuelas de primer nivel y su estilo de vida frente al agua sin igual hacen de cada residencia aquí un activo valioso a largo plazo para los compradores más exigentes del mundo.',
    },
    image: areaThumbnail('key-biscayne'),
    projectCount: 0,
    bannerImage: areaBanner('key-biscayne'),
    gallery: areaGallery('key-biscayne'),
  },
  {
    id: 'little-havana',
    name: 'Little Havana',
    tagline: { en: "Miami's Cultural Soul", es: 'El Alma Cultural de Miami' },
    description: {
      en: "Little Havana is the beating cultural heart of Miami — a vibrant neighborhood celebrated for its iconic Calle Ocho, world-class Cuban cuisine, colorful murals, and the legendary Domino Park. Beyond its cultural richness, it is an increasingly sought-after destination for buyers and investors attracted by its character, central location, and strong appreciation potential.",
      es: 'La Pequeña Habana es el latente corazón cultural de Miami: un vecindario vibrante celebrado por su icónica Calle Ocho, la gastronomía cubana de clase mundial, los coloridos murales y el legendario Domino Park. Más allá de su riqueza cultural, es un destino cada vez más codiciado por compradores e inversores atraídos por su carácter, su ubicación central y su fuerte potencial de revalorización.',
    },
    image: areaThumbnail('little-havana'),
    projectCount: 0,
    bannerImage: areaBanner('little-havana'),
    gallery: areaGallery('little-havana'),
  },
  {
    id: 'little-haiti',
    name: 'Little Haiti',
    tagline: { en: 'Vibrant Culture, Rising Value', es: 'Cultura Vibrante, Valor en Ascenso' },
    description: {
      en: "Little Haiti is one of Miami's most culturally rich and rapidly evolving neighborhoods. Known for its vibrant Haitian heritage, colorful murals, and dynamic arts scene — anchored by the Magic City Innovation District — it is transforming into one of the city's most compelling investment corridors, drawing creatives, entrepreneurs, and savvy buyers alike.",
      es: 'La Pequeña Haití es uno de los vecindarios culturalmente más ricos y de más rápida evolución de Miami. Conocida por su vibrante herencia haitiana, sus coloridos murales y su dinámica escena artística, anclada por el Magic City Innovation District, se está transformando en uno de los corredores de inversión más atractivos de la ciudad, atrayendo a creativos, emprendedores y compradores perspicaces.',
    },
    image: areaThumbnail('little-haiti'),
    projectCount: 0,
    bannerImage: areaBanner('little-haiti'),
    gallery: areaGallery('little-haiti'),
  },
  {
    id: 'allapattah',
    name: 'Allapattah',
    tagline: { en: "Miami's Next Creative Frontier", es: 'La Próxima Frontera Creativa de Miami' },
    description: {
      en: "Allapattah is Miami's fastest-rising creative neighborhood, propelled by the arrival of world-class institutions like the Rubell Museum and a wave of new residential and mixed-use developments. Sitting between Wynwood and the Health District, it offers investors and residents a rare early-mover advantage in one of the city's most exciting urban transformations.",
      es: 'Allapattah es el vecindario creativo de más rápido ascenso en Miami, impulsado por la llegada de instituciones de clase mundial como el Rubell Museum y una ola de nuevos desarrollos residenciales y de uso mixto. Situado entre Wynwood y el Distrito de Salud, ofrece a inversores y residentes una rara ventaja de entrada anticipada en una de las transformaciones urbanas más emocionantes de la ciudad.',
    },
    image: areaThumbnail('allapattah'),
    projectCount: 0,
    bannerImage: areaBanner('allapattah'),
    gallery: areaGallery('allapattah'),
  },
  {
    id: 'miami-shores',
    name: 'Miami Shores',
    tagline: { en: 'Charming Village by the Bay', es: 'Encantador Pueblo junto a la Bahía' },
    description: {
      en: "Miami Shores is a tree-shaded village community nestled between Miami and North Miami along Biscayne Bay. Its beautifully preserved mid-century homes, excellent public schools, walkable streets, and genuine neighborhood character make it one of Miami-Dade's most livable and quietly prestigious addresses.",
      es: 'Miami Shores es una comunidad de estilo pueblo con sombra de árboles ubicada entre Miami y North Miami a lo largo de la Bahía de Biscayne. Sus hermosas casas de mediados de siglo bien conservadas, sus excelentes escuelas públicas, sus calles peatonales y su genuino carácter de vecindario la convierten en una de las direcciones más habitables y discretamente prestigiosas de Miami-Dade.',
    },
    image: areaThumbnail('miami-shores'),
    projectCount: 0,
    bannerImage: areaBanner('miami-shores'),
    gallery: areaGallery('miami-shores'),
  },
  {
    id: 'upper-east-side',
    name: 'Upper East Side',
    tagline: { en: 'Historic Charm Meets Modern Miami', es: 'Encanto Histórico se Encuentra con el Miami Moderno' },
    description: {
      en: "Miami's Upper East Side — encompassing neighborhoods like Morningside, Bayside, and Shorecrest — is a beautifully preserved corridor of historic estates and bayfront properties north of Downtown. With its canopied streets, Art Deco and Mediterranean Revival homes, and growing restaurant and arts scene, it is attracting a new generation of buyers seeking authentic Miami character and strong appreciation potential.",
      es: 'El Upper East Side de Miami, que abarca vecindarios como Morningside, Bayside y Shorecrest, es un corredor bellamente preservado de estates históricos y propiedades frente a la bahía al norte del centro. Con sus calles arboladas, casas Art Déco y de Revival Mediterráneo y una creciente escena gastronómica y artística, atrae a una nueva generación de compradores que buscan el auténtico carácter de Miami y un fuerte potencial de revalorización.',
    },
    image: areaThumbnail('upper-east-side'),
    projectCount: 0,
    bannerImage: areaBanner('upper-east-side'),
    gallery: areaGallery('upper-east-side'),
  },
  {
    id: 'overtown',
    name: 'Overtown',
    tagline: { en: "Miami's Historic Heart", es: 'El Corazón Histórico de Miami' },
    description: {
      en: "Overtown is one of Miami's most historically significant neighborhoods — once known as the 'Harlem of the South' for its legendary jazz clubs and cultural legacy. Today, Overtown is experiencing a remarkable renaissance, with new mixed-use developments and arts initiatives revitalizing the area while honoring its rich heritage. Its location adjacent to downtown makes it a compelling destination for investors and residents alike.",
      es: "Overtown es uno de los vecindarios más históricos de Miami, conocido en su día como el 'Harlem del Sur' por sus legendarios clubes de jazz y su legado cultural. Hoy, Overtown vive un notable renacimiento, con nuevos desarrollos de uso mixto e iniciativas artísticas que revitalizan el área mientras honran su rica herencia. Su ubicación adyacente al centro lo convierte en un destino atractivo tanto para inversores como para residentes.",
    },
    image: areaThumbnail('overtown'),
    projectCount: 0,
    bannerImage: areaBanner('overtown'),
    gallery: areaGallery('overtown'),
  },
  {
    id: 'kendall',
    name: 'Kendall',
    tagline: { en: 'Suburban Excellence in Southwest Miami-Dade', es: 'Excelencia Suburbana en el Suroeste de Miami-Dade' },
    description: {
      en: "Kendall is the sprawling suburban heart of southwest Miami-Dade, offering exceptional value, top-rated schools, diverse dining, and abundant green space. One of South Florida's most populated and family-friendly communities, Kendall delivers a high quality of life with convenient access to the rest of Miami-Dade through the Palmetto and Florida's Turnpike corridors.",
      es: 'Kendall es el extenso corazón suburbano del suroeste de Miami-Dade, ofreciendo un valor excepcional, escuelas de primer nivel, gastronomía diversa y abundante espacio verde. Una de las comunidades más pobladas y familiares del Sur de Florida, Kendall ofrece una alta calidad de vida con acceso conveniente al resto de Miami-Dade a través de los corredores del Palmetto y el Florida\'s Turnpike.',
    },
    image: areaThumbnail('kendall'),
    projectCount: 0,
    bannerImage: areaBanner('kendall'),
    gallery: areaGallery('kendall'),
  },
  {
    id: 'palmetto-bay',
    name: 'Palmetto Bay',
    tagline: { en: 'The Village of Parks', es: 'El Pueblo de los Parques' },
    description: {
      en: "Palmetto Bay — known as the 'Village of Parks' — is an upscale unincorporated community in south Miami-Dade renowned for its lush green spaces, top-performing schools, and spacious single-family estates. With Biscayne Bay to the east and Old Cutler Road's canopy of banyan trees, it offers a serene, prestigious lifestyle sought by families and professionals who value privacy and natural beauty.",
      es: 'Palmetto Bay, conocido como el "Pueblo de los Parques", es una comunidad no incorporada de alto nivel en el sur de Miami-Dade, reconocida por sus exuberantes espacios verdes, sus escuelas de alto rendimiento y sus espaciosas mansiones unifamiliares. Con la Bahía de Biscayne al este y el dosel de ceibas de Old Cutler Road, ofrece un estilo de vida sereno y prestigioso buscado por familias y profesionales que valoran la privacidad y la belleza natural.',
    },
    image: areaThumbnail('palmetto-bay'),
    projectCount: 0,
    bannerImage: areaBanner('palmetto-bay'),
    gallery: areaGallery('palmetto-bay'),
  },
  {
    id: 'cutler-bay',
    name: 'Cutler Bay',
    tagline: { en: 'South Miami-Dade Living', es: 'Vida en el Sur de Miami-Dade' },
    description: {
      en: "Cutler Bay is a well-planned suburban community in south Miami-Dade that offers residents an affordable yet high-quality lifestyle close to Biscayne Bay, nature preserves, and the natural beauty of South Florida. Its diverse housing options, family-friendly environment, and strategic location between Miami and Homestead make it an increasingly attractive choice for buyers seeking value and tranquility.",
      es: 'Cutler Bay es una comunidad suburbana bien planificada en el sur de Miami-Dade que ofrece a sus residentes un estilo de vida asequible pero de alta calidad, cerca de la Bahía de Biscayne, reservas naturales y la belleza natural del Sur de Florida. Sus diversas opciones de vivienda, su entorno familiar y su ubicación estratégica entre Miami y Homestead la convierten en una opción cada vez más atractiva para compradores que buscan valor y tranquilidad.',
    },
    image: areaThumbnail('cutler-bay'),
    projectCount: 0,
    bannerImage: areaBanner('cutler-bay'),
    gallery: areaGallery('cutler-bay'),
  },
  {
    id: 'hialeah',
    name: 'Hialeah',
    tagline: { en: "Miami-Dade's Vibrant Second City", es: 'La Vibrante Segunda Ciudad de Miami-Dade' },
    description: {
      en: "Hialeah is the second-largest city in Miami-Dade County and one of the most dynamic communities in South Florida. With a richly diverse Latin culture, a thriving commercial corridor, excellent connectivity to major highways and Miami International Airport, and a growing number of new residential developments, Hialeah represents exceptional value and long-term investment potential.",
      es: 'Hialeah es la segunda ciudad más grande del condado de Miami-Dade y una de las comunidades más dinámicas del Sur de Florida. Con una rica cultura latina diversa, un próspero corredor comercial, una excelente conectividad con las principales autopistas y el Aeropuerto Internacional de Miami, y un número creciente de nuevos desarrollos residenciales, Hialeah representa un valor excepcional y un potencial de inversión a largo plazo.',
    },
    image: areaThumbnail('hialeah'),
    projectCount: 0,
    bannerImage: areaBanner('hialeah'),
    gallery: areaGallery('hialeah'),
  },
];
