export type FrequencyKey = 'one_time' | 'weekly' | 'biweekly' | 'monthly';
export type PlanKey = 'basic' | 'standard' | 'premium';
export type BookingGoal = 'inspection' | 'cleaning' | 'quote' | 'contact';

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  tags: string[];
  image: string;
  imageAlt: string;
}

export interface PricingPlan {
  key: PlanKey;
  name: string;
  subtitle: string;
  featured?: boolean;
  rates: Record<FrequencyKey, { amount: number | null; unit: string; note?: string }>;
  features: string[];
}

export interface ReviewItem {
  id: string;
  company: string;
  quote: string;
  author: string;
  role: string;
  rating: number;
  outcome: string;
}

export interface FaqItem {
  id: string;
  number: string;
  question: string;
  answer: string;
}

export interface ArticleItem {
  slug: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  featured?: boolean;
  sections: { heading: string; body: string }[];
}

export interface SvgTemplateItem {
  id: string;
  title: string;
  description: string;
  aspectRatio: '1:1' | '4:3' | '16:9' | '3:4';
  prompt: string;
  svg: string;
}

export const GENERATED_IMAGES = {
  aboutWalkthrough: '/src/assets/images/about_cleaning_walkthrough_1797615296057.jpg',
  serviceCommercial: '/src/assets/images/service_commercial_cleaning_1797615295754.jpg',
  serviceOffice: '/src/assets/images/service_office_cleaning_1797615296238.jpg',
  faqBackdrop: '/src/assets/images/faq_team_backdrop_1797615295862.jpg',
  footerBackdrop: '/src/assets/images/footer_lobby_backdrop_1797615297474.jpg',
  articleEco: '/src/assets/images/article_eco_cleaning_1797615296559.jpg',
} as const;

export const PARTNER_BRANDS = [
  'Northgate',
  'Solstice',
  'Alder & Co.',
  'Crestline',
  'Meridian',
  'Harborview',
  'Oakridge',
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'commercial-cleaning',
    number: '01',
    title: 'Commercial cleaning',
    shortDesc: 'Scheduled care for lobbies, retail spaces, and high-traffic venues.',
    fullDesc:
      'We provide daily, weekly, and monthly commercial cleaning programs tailored to your facility footprint and operating hours. From glass lobbies and terrazzo corridors to executive restrooms and lounge zones.',
    tags: ['Lobbies', 'Retail', 'Office', 'Venues', 'Commercial spaces', 'Heritage sites'],
    image: GENERATED_IMAGES.serviceCommercial,
    imageAlt: 'DCL House Cleaning Services specialist cleaning a bright terrazzo commercial lobby',
  },
  {
    id: 'office-cleaning',
    number: '02',
    title: 'Office cleaning',
    shortDesc: 'Quiet after-hours sanitation for modern desks, boardrooms, and kitchens.',
    fullDesc:
      'Keep shared desks, glass conference rooms, acoustic booths, and pantry spaces consistently ready for morning arrivals. Our vetted teams follow surface-safe checklists using plant-based neutral formulas.',
    tags: ['Boardrooms', 'Open offices', 'Break rooms', 'Glass walls', 'Sanitization'],
    image: GENERATED_IMAGES.serviceOffice,
    imageAlt: 'Spotless executive boardroom with gleaming walnut table and glass partitions',
  },
  {
    id: 'industrial-facilities',
    number: '03',
    title: 'Industrial facilities',
    shortDesc: 'Heavy-duty floor scrubbing, dust extraction, and safety-zone upkeep.',
    fullDesc:
      'Structured maintenance for light manufacturing hubs, showrooms, logistics bays, and studios. Includes HEPA dust control, concrete floor degreasing, and high-bay fixture dusting coordinated around shift schedules.',
    tags: ['Showrooms', 'Warehouses', 'HEPA dust', 'Concrete sealing', 'Safety compliance'],
    image: GENERATED_IMAGES.serviceCommercial,
    imageAlt: 'Commercial floor care equipment inside a sunlit modern interior',
  },
  {
    id: 'specialized-restoration',
    number: '04',
    title: 'Specialized restoration',
    shortDesc: 'Post-renovation detailing, stone polishing, and upholstery deep extraction.',
    fullDesc:
      'Targeted deep-care projects designed to reset surfaces after build-outs or seasonal transitions. We restore honed travertine, clarify architectural glass, and lift embedded soil from acoustic textiles.',
    tags: ['Post-buildout', 'Stone care', 'Upholstery', 'Window clarity', 'Move-in reset'],
    image: GENERATED_IMAGES.articleEco,
    imageAlt: 'Plant-based glass and surface care bottles with natural brushes and microfiber cloths',
  },
  {
    id: 'common-areas',
    number: '05',
    title: 'Common areas',
    shortDesc: 'Consistent upkeep for residential buildings, stairwells, and shared lounges.',
    fullDesc:
      'Dedicated custodial attention for multi-family residential complexes, coworking lounges, elevator cabs, mailrooms, and fitness amenities so residents and tenants experience crisp presentation every day.',
    tags: ['Residential lobbies', 'Elevators', 'Stairwells', 'Fitness rooms', 'Courtyards'],
    image: GENERATED_IMAGES.aboutWalkthrough,
    imageAlt: 'Specialist wiping down a warm oak reception desk in a bright glass atrium',
  },
];

export const FREQUENCY_LABELS: Record<FrequencyKey, string> = {
  one_time: 'One-time',
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
};

export const PRICING_PLANS: PricingPlan[] = [
  {
    key: 'basic',
    name: 'Basic',
    subtitle: 'Essential upkeep for compact offices, studios, and apartments.',
    rates: {
      one_time: { amount: 49, unit: '/ hr' },
      weekly: { amount: 42, unit: '/ hr' },
      biweekly: { amount: 45, unit: '/ hr' },
      monthly: { amount: 47, unit: '/ hr' },
    },
    features: [
      'Surface dusting & high-touch wipe-down',
      'HEPA vacuuming & hard-floor mopping',
      'Restroom refresh & fixture polish',
      'Trash sorting & liner replacement',
    ],
  },
  {
    key: 'standard',
    name: 'Standard',
    subtitle: 'Comprehensive deep cleaning built for active commercial teams.',
    featured: true,
    rates: {
      one_time: { amount: 129, unit: '/ hr' },
      weekly: { amount: 108, unit: '/ hr' },
      biweekly: { amount: 116, unit: '/ hr' },
      monthly: { amount: 122, unit: '/ hr' },
    },
    features: [
      'Everything in Basic plus glass detailing',
      'Kitchen, pantry & appliance interior care',
      'Conference room reset & upholstery lint care',
      'Supervisor QA walkthrough & photo report',
    ],
  },
  {
    key: 'premium',
    name: 'Premium',
    subtitle: 'Full-facility care with restoration, eco supplies, and priority crews.',
    rates: {
      one_time: { amount: 155, unit: '/ hr' },
      weekly: { amount: 136, unit: '/ hr' },
      biweekly: { amount: 144, unit: '/ hr' },
      monthly: { amount: null, unit: '', note: 'Custom quote' },
    },
    features: [
      'Dedicated crew lead & flexible night shifts',
      'Stone sealing, carpet & steam extraction',
      'Plant-based refillable eco chemistry included',
      '24-hour rapid dispatch guarantee',
    ],
  },
];

export const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Book your service',
    description:
      'Choose a cleaning service or rate plan, select your preferred date, and tell us about your space in under two minutes.',
  },
  {
    number: '02',
    title: 'We do the cleaning',
    description:
      'Our insured, background-checked team arrives on schedule equipped with HEPA tools and surface-safe eco supplies.',
  },
  {
    number: '03',
    title: 'Enjoy a fresh space',
    description:
      'Review the completed walkthrough with your site lead. If any zone falls short, we re-service it promptly at no charge.',
  },
];

export const REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    company: 'Northgate Architecture',
    quote:
      'DCL House Cleaning Services transformed how our studio feels at 8 AM. Glass walls, drafting tables, and concrete floors stay immaculate without harsh chemical odors.',
    author: 'Hannah Lindholm',
    role: 'Operations Director',
    rating: 5.0,
    outcome: 'Weekly care · 14 months',
  },
  {
    id: 'rev-2',
    company: 'Solstice Health Group',
    quote:
      'Their crew documents every exam room and lobby zone after closing. On-time arrival and checklist precision cut our internal QA time in half.',
    author: 'David Morales',
    role: 'Facility Manager',
    rating: 4.9,
    outcome: 'Daily service · 3 clinics',
  },
  {
    id: 'rev-3',
    company: 'Alder & Co. Design',
    quote:
      'We brought them in after a full loft renovation and never looked back. Fine plaster dust disappeared from every beam, fixture, and vent in one weekend.',
    author: 'Claire Beaumont',
    role: 'Managing Partner',
    rating: 5.0,
    outcome: 'Post-buildout + Bi-weekly',
  },
  {
    id: 'rev-4',
    company: 'Crestline Coworking',
    quote:
      'Member satisfaction scores jumped within the first month of switching to DCL House Cleaning Services. Shared kitchens and phone booths look brand new before every event.',
    author: 'Kenji Takahashi',
    role: 'Community Lead',
    rating: 4.9,
    outcome: 'Nightly crew · 18,000 sq ft',
  },
  {
    id: 'rev-5',
    company: 'Meridian Residences',
    quote:
      'Quiet, courteous, and remarkably thorough in our marble lobby and fitness lounge. Our concierge team relies on them every single week.',
    author: 'Rebecca Okafor',
    role: 'Property Manager',
    rating: 5.0,
    outcome: 'Common area care · 2 towers',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    number: '01',
    question: 'What spaces and surfaces do you cover?',
    answer:
      'We service commercial offices, retail lobbies, architectural studios, residential common areas, and private homes. Our crews handle glass, sealed wood, terrazzo, honed stone, stainless steel, and commercial textiles. Hazardous waste, exterior high-rise rope access, and active mold remediation are outside our scope.',
  },
  {
    id: 'faq-2',
    number: '02',
    question: 'Are your cleaning solutions safe for people and pets?',
    answer:
      'Yes. We standardize on biodegradable, pH-neutral, low-VOC formulas packaged in refillable bottles. Fragrance-free hospital-grade options are available on request for clinics, nurseries, or scent-sensitive offices.',
  },
  {
    id: 'faq-3',
    number: '03',
    question: 'How does booking and scheduling confirmation work?',
    answer:
      'Submit your preferred service, rate plan, and date through the booking form to receive an instant reference number (NTF-XXXX). A dedicated coordinator confirms exact arrival time, crew size, and access instructions within two business hours.',
  },
  {
    id: 'faq-4',
    number: '04',
    question: 'Do I need to be present during the cleaning visit?',
    answer:
      'Not at all. Most commercial clients provide keycard, lockbox, or concierge access for after-hours care. Your team lead sends a completion note and checklist confirmation as soon as the space is locked up.',
  },
  {
    id: 'faq-5',
    number: '05',
    question: 'What happens if a spot is missed after a visit?',
    answer:
      'Reach out within 24 hours referencing your booking number or email our support desk. Under our Spotless Service Guarantee, we dispatch a specialist to address the missed area at no additional cost.',
  },
];

export const ARTICLES: ArticleItem[] = [
  {
    slug: 'office-air-quality-checklist',
    category: 'Workplace',
    date: 'December 12, 2026',
    readTime: '5 min read',
    title: 'How HEPA detailing improves office air quality and focus',
    excerpt:
      'Dust settles inside acoustic panels, HVAC diffusers, and monitor stands long before it appears on desks. Here is our quarterly reset protocol.',
    image: GENERATED_IMAGES.serviceOffice,
    imageAlt: 'Sunlit spotless executive office with clean air and clear glass walls',
    sections: [
      {
        heading: 'Why standard wiping leaves micro-particulates behind',
        body: 'Dry feather dusters simply lift fine dust back into circulation. Using sealed multi-stage HEPA filtration paired with damp, color-coded microfiber cloths captures allergens permanently before they resettle on keyboards and vent grilles.',
      },
      {
        heading: 'High-priority zones for weekly maintenance',
        body: 'Focus crew rotations on fabric chair backs, return-air vents, lighting baffles, and window sills. Keeping these hidden traps clear lowers visible surface film and keeps indoor scent naturally neutral.',
      },
    ],
  },
  {
    slug: 'refillable-botanical-chemistry',
    category: 'Sustainability',
    date: 'November 28, 2026',
    readTime: '4 min read',
    title: 'Why refillable botanical formulas outperform harsh commercial sprays',
    excerpt:
      'Switching to pH-neutral plant concentrates cuts plastic waste by 82% while protecting honed travertine, oak, and architectural coatings.',
    image: GENERATED_IMAGES.articleEco,
    imageAlt: 'Refillable green and amber glass spray bottles with folded microfiber cloths',
    featured: true,
    sections: [
      {
        heading: 'Protecting sensitive natural materials',
        body: 'Acidic and chlorine-based sprays gradually etch marble, dull brass hardware, and dry out oiled timber desks. Neutral plant-derived surfactants dissolve oils and fingerprints cleanly without stripping factory sealants.',
      },
      {
        heading: 'Refill discipline across multi-site teams',
        body: 'By dosing concentrated cartridges into heavy-duty amber and matte forest-green spray bottles at our depot, teams keep crisp brand presentation, exact dilution ratios, and dramatically lower single-use plastic consumption.',
      },
      {
        heading: 'Zero lingering residue for residents and guests',
        body: 'Clean spaces should smell like open windows rather than synthetic lemon or bleach. Low-VOC formulations evaporate cleanly, leaving glass streak-free and kitchens welcoming immediately after service.',
      },
    ],
  },
  {
    slug: 'lobby-care-first-impressions',
    category: 'Operations',
    date: 'November 10, 2026',
    readTime: '6 min read',
    title: 'Designing a repeatable closing checklist for high-traffic lobbies',
    excerpt:
      'Terrazzo floors, glass curtain walls, and reception timber demand exact sequencing so morning guests walk into effortless calm.',
    image: GENERATED_IMAGES.aboutWalkthrough,
    imageAlt: 'Professional cleaner wiping a warm timber reception desk in a modern atrium',
    sections: [
      {
        heading: 'Top-to-bottom sequencing avoids rework',
        body: 'Every DCL House Cleaning Services lobby rotation starts high with glass mullions and pendant dusting, moves across oak reception millwork and seating frames, and finishes with low-moisture terrazzo scrubbing on the exit path.',
      },
      {
        heading: 'Documented sign-offs keep standards steady',
        body: 'Clear zone-by-zone checklists ensure that relief staff and primary leads deliver identical results every evening, regardless of weather or event foot traffic.',
      },
    ],
  },
];

export const SPACE_TYPES = [
  'Commercial office',
  'Retail or showroom',
  'Apartment / home',
  'Industrial / warehouse',
  'Medical or wellness clinic',
  'Building common areas',
  'Other (specify with coordinator)',
];

export const SERVICE_LOCATIONS = [
  'Austin — Downtown',
  'Austin — Domain & North',
  'Austin — East Side',
  'Austin — South Congress',
  'Round Rock & Cedar Park',
  'Westlake & Lakeway',
  'Confirm service area',
];

export const STUDIO_BRAND_SWATCHES = [
  { name: 'Forest Green', hex: '#003A26' },
  { name: 'Emerald', hex: '#06A054' },
  { name: 'Lime Accent', hex: '#B5F534' },
  { name: 'Mint Surface', hex: '#E6F3E3' },
  { name: 'Charcoal Ink', hex: '#0B1E1B' },
  { name: 'Dark Card', hex: '#132826' },
  { name: 'Pure White', hex: '#FFFFFF' },
];

export const SVG_TEMPLATES: SvgTemplateItem[] = [
  {
    id: 'eco-emblem',
    title: 'Eco Care Emblem',
    description: 'Layered geometric leaf seal with editable headline and badge year.',
    aspectRatio: '1:1',
    prompt: 'Minimalist eco cleaning badge with botanical leaf, sparkle stars, and clean typography.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <g id="background">
    <rect x="0" y="0" width="600" height="600" rx="48" fill="#E6F3E3" />
    <circle cx="300" cy="300" r="228" fill="#FFFFFF" stroke="#003A26" stroke-width="2" />
  </g>
  <g id="ring-frame">
    <circle cx="300" cy="300" r="196" fill="#003A26" />
    <circle cx="300" cy="300" r="176" fill="none" stroke="#B5F534" stroke-width="2" stroke-dasharray="6 8" />
  </g>
  <g id="botanical-icon">
    <path d="M300 185 C355 210 385 265 362 325 C342 368 286 382 248 348 C222 292 252 225 300 185 Z" fill="#06A054" />
    <path d="M300 198 L300 356" stroke="#E6F3E3" stroke-width="4" stroke-linecap="round" />
    <path d="M300 250 L338 228" stroke="#E6F3E3" stroke-width="3" stroke-linecap="round" />
    <path d="M300 292 L262 272" stroke="#E6F3E3" stroke-width="3" stroke-linecap="round" />
    <path d="M300 322 L334 306" stroke="#E6F3E3" stroke-width="3" stroke-linecap="round" />
  </g>
  <g id="sparkles">
    <path d="M398 188 L405 207 L424 214 L405 221 L398 240 L391 221 L372 214 L391 207 Z" fill="#B5F534" />
    <path d="M206 340 L211 353 L224 358 L211 363 L206 376 L201 363 L188 358 L201 353 Z" fill="#B5F534" />
  </g>
  <g id="typography">
    <text x="300" y="422" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="34" font-weight="700" fill="#FFFFFF" letter-spacing="3">DCL</text>
    <text x="300" y="452" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="500" fill="#B5F534" letter-spacing="2.2">HOUSE CLEANING SERVICES</text>
  </g>
</svg>`,
  },
  {
    id: 'process-diagram',
    title: '3-Step Care Diagram',
    description: 'Horizontal editorial infographic mapping booking, cleaning, and walkthrough.',
    aspectRatio: '16:9',
    prompt: 'Clean 3-step horizontal commercial cleaning process diagram with numbered nodes.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <g id="canvas-background">
    <rect width="800" height="450" rx="28" fill="#0B1E1B" />
    <rect x="32" y="32" width="736" height="386" rx="20" fill="#132826" stroke="#315A48" stroke-width="1.5" />
  </g>
  <g id="header-copy">
    <text x="64" y="88" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#B5F534" letter-spacing="2">DCL HOUSE CLEANING SERVICES</text>
    <text x="64" y="132" font-family="Plus Jakarta Sans, sans-serif" font-size="34" font-weight="600" fill="#FFFFFF">Three steps to spotless spaces</text>
  </g>
  <g id="connector-track">
    <line x1="150" y1="242" x2="650" y2="242" stroke="#315A48" stroke-width="3" stroke-dasharray="8 8" />
  </g>
  <g id="step-one">
    <rect x="64" y="176" width="204" height="196" rx="20" fill="#FFFFFF" />
    <circle cx="112" cy="224" r="24" fill="#003A26" />
    <text x="112" y="230" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="700" fill="#B5F534">01</text>
    <text x="88" y="294" font-family="Plus Jakarta Sans, sans-serif" font-size="20" font-weight="700" fill="#0B1E1B">Book online</text>
    <text x="88" y="322" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#0B1E1B">Choose scope, plan,</text>
    <text x="88" y="340" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#0B1E1B">and preferred visit date.</text>
  </g>
  <g id="step-two">
    <rect x="298" y="176" width="204" height="196" rx="20" fill="#003A26" stroke="#06A054" stroke-width="1.5" />
    <circle cx="346" cy="224" r="24" fill="#B5F534" />
    <text x="346" y="230" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="700" fill="#003A26">02</text>
    <text x="322" y="294" font-family="Plus Jakarta Sans, sans-serif" font-size="20" font-weight="700" fill="#FFFFFF">Deep cleaning</text>
    <text x="322" y="322" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#E6F3E3">Vetted crews use HEPA</text>
    <text x="322" y="340" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#E6F3E3">tools and eco formulas.</text>
  </g>
  <g id="step-three">
    <rect x="532" y="176" width="204" height="196" rx="20" fill="#E6F3E3" />
    <circle cx="580" cy="224" r="24" fill="#06A054" />
    <text x="580" y="230" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">03</text>
    <text x="556" y="294" font-family="Plus Jakarta Sans, sans-serif" font-size="20" font-weight="700" fill="#0B1E1B">QA sign-off</text>
    <text x="556" y="322" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#0B1E1B">Walkthrough verified</text>
    <text x="556" y="340" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#0B1E1B">with 24h guarantee.</text>
  </g>
</svg>`,
  },
  {
    id: 'commercial-rate-card',
    title: 'Seasonal Promo Card',
    description: 'Editable campaign card showcasing rate highlights and callout headline.',
    aspectRatio: '4:3',
    prompt: 'Layered promotional graphic card for commercial cleaning quarterly inspection.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <g id="surface">
    <rect width="640" height="480" rx="32" fill="#003A26" />
  </g>
  <g id="geometric-accent">
    <circle cx="540" cy="110" r="140" fill="#06A054" opacity="0.35" />
    <circle cx="540" cy="110" r="88" fill="#B5F534" opacity="0.22" />
    <rect x="44" y="44" width="552" height="392" rx="22" fill="none" stroke="#315A48" stroke-width="1.5" />
  </g>
  <g id="headline">
    <text x="76" y="108" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="600" fill="#B5F534" letter-spacing="3">QUARTERLY INSPECTION</text>
    <text x="76" y="176" font-family="Plus Jakarta Sans, sans-serif" font-size="48" font-weight="700" fill="#FFFFFF">Spotless Spaces,</text>
    <text x="76" y="232" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="52" font-weight="500" fill="#B5F534">Seamless Service</text>
  </g>
  <g id="price-callout">
    <rect x="76" y="286" width="248" height="106" rx="18" fill="#132826" stroke="#315A48" stroke-width="1.5" />
    <text x="104" y="328" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="500" fill="#E6F3E3">Starting Standard Rate</text>
    <text x="104" y="370" font-family="Plus Jakarta Sans, sans-serif" font-size="36" font-weight="700" fill="#FFFFFF">$129</text>
    <text x="196" y="368" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="400" fill="#B5F534">/ hour</text>
  </g>
  <g id="action-label">
    <rect x="356" y="322" width="208" height="56" rx="14" fill="#FFFFFF" />
    <text x="460" y="356" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="16" font-weight="600" fill="#003A26">Schedule Inspection</text>
  </g>
</svg>`,
  },
  {
    id: 'door-hanger',
    title: 'Freshly Cleaned Tag',
    description: 'Vertical architectural room sign for serviced offices and suites.',
    aspectRatio: '3:4',
    prompt: 'Minimalist vertical freshly sanitized space badge for hospitality and offices.',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 600" width="450" height="600">
  <g id="card-base">
    <rect width="450" height="600" rx="36" fill="#FFFFFF" stroke="#003A26" stroke-width="2" />
    <rect x="24" y="24" width="402" height="552" rx="26" fill="#E6F3E3" />
  </g>
  <g id="hanger-cutout">
    <circle cx="225" cy="94" r="34" fill="#FFFFFF" stroke="#003A26" stroke-width="3" />
  </g>
  <g id="check-seal">
    <circle cx="225" cy="240" r="68" fill="#003A26" />
    <path d="M192 242 L214 264 L260 218" fill="none" stroke="#B5F534" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
  </g>
  <g id="copy-block">
    <text x="225" y="366" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="32" font-weight="700" fill="#0B1E1B">Freshly Serviced</text>
    <text x="225" y="408" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="28" font-weight="500" fill="#007942">Ready for your team</text>
    <line x1="125" y1="444" x2="325" y2="444" stroke="#003A26" stroke-width="1" opacity="0.25" />
    <text x="225" y="486" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="600" fill="#003A26" letter-spacing="1.6">DCL HOUSE CLEANING SERVICES</text>
    <text x="225" y="514" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="400" fill="#0B1E1B">HEPA Filtered · Low-VOC Formula</text>
  </g>
</svg>`,
  },
];
