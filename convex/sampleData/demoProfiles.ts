/**
 * Demo profiles for seeding the database
 * Using specific Unsplash photo IDs to ensure each profile has photos of the same model
 */

export interface DemoProfileBase {
  name: string;
  dateOfBirth: number; // Unix timestamp
  gender: string;
  bio: string;
  lookingFor: string[];
  ageRange: { min: number; max: number };
  interests: string[];
  photos: string[];
}

export interface DemoProfile extends DemoProfileBase {
  location: { latitude: number; longitude: number };
  maxDistance?: number; // undefined = unlimited (no distance filter)
}

/**
 * Helper to convert age to a dateOfBirth timestamp
 * Picks a random birthday within the past year, so the computed age is always exactly `age`
 */
function ageToDateOfBirth(age: number): number {
  const dob = new Date();
  dob.setFullYear(dob.getFullYear() - age);
  dob.setDate(dob.getDate() - 1 - Math.floor(Math.random() * 364));
  return dob.getTime();
}

// Nairobi region locations - city neighbourhoods plus nearby towns
const nairobiLocations = [
  { latitude: -1.2864, longitude: 36.8172 }, // Nairobi CBD
  { latitude: -1.2676, longitude: 36.8108 }, // Westlands
  { latitude: -1.2921, longitude: 36.7856 }, // Kilimani
  { latitude: -1.2833, longitude: 36.7833 }, // Kileleshwa
  { latitude: -1.2794, longitude: 36.7686 }, // Lavington
  { latitude: -1.2610, longitude: 36.8190 }, // Parklands
  { latitude: -1.2996, longitude: 36.8155 }, // Upper Hill
  { latitude: -1.3197, longitude: 36.7073 }, // Karen
  { latitude: -1.3390, longitude: 36.7630 }, // Lang'ata
  { latitude: -1.3120, longitude: 36.8340 }, // South B
  { latitude: -1.3200, longitude: 36.8270 }, // South C
  { latitude: -1.2190, longitude: 36.8180 }, // Runda
  { latitude: -1.2330, longitude: 36.8050 }, // Gigiri
  { latitude: -1.2210, longitude: 36.8970 }, // Kasarani
  { latitude: -1.3030, longitude: 36.9120 }, // Embakasi
  { latitude: -1.2080, longitude: 36.7830 }, // Ruaka
  { latitude: -1.1714, longitude: 36.8356 }, // Kiambu
  { latitude: -1.3960, longitude: 36.7510 }, // Ongata Rongai
  { latitude: -1.3640, longitude: 36.9290 }, // Syokimau
  { latitude: -1.3527, longitude: 36.6699 }, // Ngong
];

// Max distances in miles - bigger steps, undefined = unlimited (no distance filter)
const maxDistances: (number | undefined)[] = [
  10, 25, 50, 100, undefined,  // 5 options cycling through profiles
  25, 50, 100, undefined, 10,
  50, 100, undefined, 10, 25,
  100, undefined, 10, 25, 50,
  undefined, 10, 25, 50, 100,
  10, 25, 50, 100, undefined,
  25, 50, 100, undefined, 10,
  50, 100, undefined, 10, 25,
  100, undefined, 10, 25, 50,
  undefined, 10, 25, 50, 100,
];

const baseProfiles: DemoProfileBase[] = [
  // ============================================================================
  // WOMEN PROFILES
  // ============================================================================
  {
    name: "Wanjiku",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "woman",
    bio: "Yoga instructor who loves hiking and sunset photography. Fluent in three languages and always planning my next adventure. Looking for someone who values wellness and spontaneous road trips.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 24, max: 35 },
    interests: ["Yoga", "Photography", "Hiking", "Travel", "Coffee", "Cooking"],
    photos: [
      "https://images.unsplash.com/photo-1738177111446-5ea95e2c4a5b?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1738177111644-3a246e92bb74?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1738177111726-676fca765aa8?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Achieng",
    dateOfBirth: ageToDateOfBirth(24),
    gender: "woman",
    bio: "Art curator with a passion for contemporary design. Weekend farmer's market enthusiast and amateur baker. I believe in meaningful conversations over great wine.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 22, max: 30 },
    interests: ["Art", "Fashion", "Wine", "Cooking", "Movies", "Fashion"],
    photos: [
      "https://images.unsplash.com/photo-1771771425345-ea40b23e8220?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Njeri",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "woman",
    bio: "Pastry chef with dreams of opening my own café. Love experimenting with flavors and hosting dinner parties. Looking for someone who appreciates good food and better company.",
    lookingFor: ["man"],
    ageRange: { min: 25, max: 38 },
    interests: ["Cooking", "Cooking", "Travel", "Wine", "Foodie", "Nature"],
    photos: [
      "https://images.unsplash.com/photo-1554727242-741c14fa561c?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Chebet",
    dateOfBirth: ageToDateOfBirth(25),
    gender: "woman",
    bio: "Physical therapist who believes in active living. Trail running, yoga, and beach volleyball are my jam. Looking for a partner in crime for outdoor adventures and cozy movie nights.",
    lookingFor: ["man"],
    ageRange: { min: 24, max: 34 },
    interests: ["Fitness", "Yoga", "Sports", "Movies", "Movies", "Beach"],
    photos: [
      "https://images.unsplash.com/photo-1632828169028-11b148c180fb?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Akinyi",
    dateOfBirth: ageToDateOfBirth(23),
    gender: "woman",
    bio: "Graphic designer with a love for vintage aesthetics. Thrift shopping queen, vinyl collector, and aspiring DJ. Looking for someone who appreciates art and doesn't take life too seriously.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 21, max: 30 },
    interests: ["Art", "Music", "Fashion", "Music", "Dancing", "Art"],
    photos: [
      "https://images.unsplash.com/photo-1707162740878-087394a935c7?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1707162740897-cf2f057d2a41?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Mumbua",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "woman",
    bio: "Marketing director who secretly writes poetry. Love spontaneous weekend getaways, trying new restaurants, and dancing salsa. Looking for someone who can keep up with my energy.",
    lookingFor: ["man"],
    ageRange: { min: 26, max: 36 },
    interests: ["Dancing", "Travel", "Foodie", "Reading", "Music", "Wine"],
    photos: [
      "https://images.unsplash.com/photo-1611432579402-7037e3e2c1e4?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Wambui",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "woman",
    bio: "Environmental lawyer fighting for our planet. When I'm not in court, I'm hiking with my rescue dog or tending to my urban garden. Seeking someone who cares about making a difference.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 27, max: 40 },
    interests: ["Nature", "Hiking", "Pets", "Reading", "Nature", "Cooking"],
    photos: [
      "https://images.unsplash.com/photo-1762810543525-189cc724409f?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Nafula",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "woman",
    bio: "Pediatric nurse with an infectious laugh. Love game nights, true crime podcasts, and making the perfect cup of tea. Looking for someone kind who appreciates the little things.",
    lookingFor: ["man"],
    ageRange: { min: 24, max: 34 },
    interests: ["Reading", "Gaming", "Coffee", "Movies", "Pets", "Cooking"],
    photos: [
      "https://images.unsplash.com/photo-1618298363483-e31a31f1a1e2?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Atieno",
    dateOfBirth: ageToDateOfBirth(24),
    gender: "woman",
    bio: "Aspiring actress and part-time barista. Obsessed with classic films, live theater, and discovering hidden speakeasies. Looking for someone who loves adventure and good conversation.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 22, max: 32 },
    interests: ["Movies", "Art", "Coffee", "Dancing", "Music", "Fashion"],
    photos: [
      "https://images.unsplash.com/photo-1508002366005-75a695ee2d17?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Nyambura",
    dateOfBirth: ageToDateOfBirth(31),
    gender: "woman",
    bio: "Interior designer who turns houses into homes. Weekend antique hunter and amateur photographer. Seeking someone with good taste who appreciates beautiful spaces.",
    lookingFor: ["man"],
    ageRange: { min: 28, max: 42 },
    interests: ["Art", "Photography", "Fashion", "Travel", "Wine", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1770419252442-1485fd76cdb2?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kemunto",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "woman",
    bio: "Data scientist who speaks fluent Python and sarcasm. Love board game nights, craft cocktails, and heated debates about the best pizza in the city. Looking for a witty partner.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Gaming", "Coffee", "Foodie", "Reading", "Music", "Movies"],
    photos: [
      "https://images.unsplash.com/photo-1629747387925-6905ff5a558a?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Jepkosgei",
    dateOfBirth: ageToDateOfBirth(25),
    gender: "woman",
    bio: "Elementary school teacher who believes in making learning fun. Love camping, country music, and perfecting my grandmother's recipes. Looking for someone genuine and family-oriented.",
    lookingFor: ["man"],
    ageRange: { min: 24, max: 35 },
    interests: ["Cooking", "Music", "Nature", "Hiking", "Reading", "Pets"],
    photos: [
      "https://images.unsplash.com/photo-1507152832244-10d45c7eda57?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Zawadi",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "woman",
    bio: "Freelance writer and travel blogger. 40 countries and counting! Love local food, sunset chasing, and meaningful connections. Looking for a fellow adventurer to explore with.",
    lookingFor: ["man"],
    ageRange: { min: 27, max: 40 },
    interests: ["Travel", "Photography", "Foodie", "Reading", "Hiking", "Beach"],
    photos: [
      "https://images.unsplash.com/photo-1602693130669-9c9e53cc320c?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Makena",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "woman",
    bio: "ER doctor who needs someone to help me decompress. Love spicy food, stand-up comedy, and spontaneous karaoke. Looking for someone who doesn't mind my unpredictable schedule.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 26, max: 38 },
    interests: ["Music", "Foodie", "Movies", "Dancing", "Travel", "Fitness"],
    photos: [
      "https://images.unsplash.com/photo-1530785602389-07594beb8b73?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Amani",
    dateOfBirth: ageToDateOfBirth(23),
    gender: "woman",
    bio: "Fashion merchandising student with an eye for style. Love vintage shopping, making mood boards, and discovering new music. Looking for someone creative with their own unique vibe.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 21, max: 28 },
    interests: ["Fashion", "Music", "Art", "Photography", "Dancing", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1598602692077-7ef014d41f86?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Wairimu",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "woman",
    bio: "Professional ballet dancer transitioning into teaching. Love classical music, foreign films, and long walks in Karura Forest. Looking for someone who appreciates art and dedication.",
    lookingFor: ["man"],
    ageRange: { min: 24, max: 35 },
    interests: ["Dancing", "Music", "Movies", "Art", "Yoga", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1632765854612-9b02b6ec2b15?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Moraa",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "woman",
    bio: "Startup founder building the future of sustainable fashion. Love morning runs, oat milk lattes, and mentoring young entrepreneurs. Looking for someone equally driven and passionate.",
    lookingFor: ["man"],
    ageRange: { min: 27, max: 40 },
    interests: ["Fitness", "Coffee", "Fashion", "Travel", "Reading", "Nature"],
    photos: [
      "https://images.unsplash.com/photo-1523824921871-d6f1a15151f1?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Naliaka",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "woman",
    bio: "Sommelier at an upscale restaurant. Love discovering new wines, cooking elaborate meals, and lazy Sunday brunches. Looking for someone who enjoys the finer things in life.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 25, max: 38 },
    interests: ["Wine", "Cooking", "Foodie", "Travel", "Art", "Music"],
    photos: [
      "https://images.unsplash.com/photo-1785436859362-3ad9b22bc624?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1785436859380-f22f139cc212?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Nyokabi",
    dateOfBirth: ageToDateOfBirth(32),
    gender: "woman",
    bio: "Museum curator with a PhD in art history. Love weekend gallery hopping, reading biographies, and discussing conspiracy theories. Looking for an intellectual who can keep me engaged.",
    lookingFor: ["man"],
    ageRange: { min: 28, max: 45 },
    interests: ["Art", "Reading", "Movies", "Wine", "Travel", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1512361436605-a484bdb34b5f?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Jerop",
    dateOfBirth: ageToDateOfBirth(25),
    gender: "woman",
    bio: "Fitness influencer and certified nutritionist. Love sunrise workouts, meal prep Sundays, and helping others reach their goals. Looking for someone who shares my healthy lifestyle.",
    lookingFor: ["man"],
    ageRange: { min: 23, max: 32 },
    interests: ["Fitness", "Yoga", "Cooking", "Beach", "Photography", "Hiking"],
    photos: [
      "https://images.unsplash.com/photo-1709820300614-28c47eedcd39?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kathambi",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "woman",
    bio: "Veterinarian with a soft spot for animals of all sizes. Love nature documentaries, farmers markets, and finding the best hole-in-the-wall restaurants. Seeking a kind soul.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 25, max: 36 },
    interests: ["Pets", "Nature", "Foodie", "Movies", "Hiking", "Reading"],
    photos: [
      "https://images.unsplash.com/photo-1507152927179-bc4ebfef7103?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Adhiambo",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "woman",
    bio: "Classical pianist turned music therapist. Love live concerts, road trips, and baking elaborate desserts. Looking for someone who appreciates both silence and symphony.",
    lookingFor: ["man"],
    ageRange: { min: 27, max: 40 },
    interests: ["Music", "Cooking", "Travel", "Art", "Reading", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1628682819415-afbd0eb5f93a?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1628682814595-a3f0816b25ff?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1628682819417-5cf9bf661d92?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Ndinda",
    dateOfBirth: ageToDateOfBirth(24),
    gender: "woman",
    bio: "UX designer who's obsessed with making technology more human. Love escape rooms, true crime podcasts, and competitive mini golf. Looking for someone playful and creative.",
    lookingFor: ["man", "woman"],
    ageRange: { min: 22, max: 30 },
    interests: ["Gaming", "Art", "Coffee", "Movies", "Music", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1614174756993-80e8a9ca854b?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Wanjiru",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "woman",
    bio: "Sports journalist covering Kenyan football. Love the beautiful game, craft beer, and heated sports debates. Looking for someone who won't mind my weekend schedule during season.",
    lookingFor: ["man"],
    ageRange: { min: 24, max: 34 },
    interests: ["Sports", "Travel", "Photography", "Foodie", "Movies", "Fitness"],
    photos: [
      "https://images.unsplash.com/photo-1526380469674-be22ba33ffde?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },

  // ============================================================================
  // MEN PROFILES
  // ============================================================================
  {
    name: "Kamau",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "man",
    bio: "Software engineer by day, musician by night. I love playing guitar, attending jazz concerts, and exploring local coffee shops. Seeking someone creative and curious.",
    lookingFor: ["woman"],
    ageRange: { min: 23, max: 32 },
    interests: ["Music", "Coffee", "Coffee", "Reading", "Art", "Reading"],
    photos: [
      "https://images.unsplash.com/photo-1614023342667-6f060e9d1e04?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Otieno",
    dateOfBirth: ageToDateOfBirth(31),
    gender: "man",
    bio: "Documentary filmmaker who's passionate about storytelling. Recently got into rock climbing and I'm always up for trying new outdoor activities. Dog dad to a golden retriever named Bear.",
    lookingFor: ["woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Movies", "Hiking", "Pets", "Photography", "Nature", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1741183602303-84f0341407c6?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kiprop",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "man",
    bio: "Architect who loves building things, both digitally and physically. Occasional surfer on the Kenyan coast, amateur woodworker, and dedicated coffee snob. Seeking someone adventurous and creative.",
    lookingFor: ["woman"],
    ageRange: { min: 24, max: 32 },
    interests: ["Art", "Sports", "Coffee", "Coffee", "Art", "Beach"],
    photos: [
      "https://images.unsplash.com/photo-1764592358977-a181a6e71af4?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Mwangi",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "man",
    bio: "Chef at a farm-to-table restaurant. Obsessed with sustainable food and local ingredients. When I'm not in the kitchen, you'll find me at the farmers market or on my bike.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 25, max: 38 },
    interests: ["Cooking", "Nature", "Fitness", "Foodie", "Wine", "Nature"],
    photos: [
      "https://images.unsplash.com/photo-1633592693410-48dde7309702?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Ochieng",
    dateOfBirth: ageToDateOfBirth(33),
    gender: "man",
    bio: "Venture capitalist with a startup background. Tennis player, wine enthusiast, and amateur chef. Seeking someone ambitious who enjoys deep conversations and spontaneous travel.",
    lookingFor: ["woman"],
    ageRange: { min: 26, max: 38 },
    interests: ["Sports", "Wine", "Travel", "Travel", "Cooking", "Reading"],
    photos: [
      "https://images.unsplash.com/photo-1620511469298-7c119cc6982c?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kiprono",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "man",
    bio: "Emergency room physician who needs someone to help me unwind. Love cooking Italian food, watching Premier League, and weekend hiking trips. Looking for someone patient and fun.",
    lookingFor: ["woman"],
    ageRange: { min: 24, max: 33 },
    interests: ["Cooking", "Sports", "Hiking", "Movies", "Travel", "Wine"],
    photos: [
      "https://images.unsplash.com/photo-1614890094520-7b8dd0ec56d2?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Mutua",
    dateOfBirth: ageToDateOfBirth(32),
    gender: "man",
    bio: "Corporate lawyer by day, stand-up comedy enthusiast by night. Love whiskey tastings, political debates, and finding the best brunch spots. Seeking someone witty and opinionated.",
    lookingFor: ["woman"],
    ageRange: { min: 26, max: 38 },
    interests: ["Movies", "Foodie", "Reading", "Travel", "Wine", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1768489038932-a63eef1fe51f?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1768489038991-b120542c84f0?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1768489038118-353427798951?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Njoroge",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "man",
    bio: "Product manager at a tech startup. Love indoor climbing, board game nights, and perfecting my espresso technique. Looking for someone curious who enjoys both adventure and cozy nights in.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 25, max: 35 },
    interests: ["Hiking", "Gaming", "Coffee", "Travel", "Music", "Movies"],
    photos: [
      "https://images.unsplash.com/photo-1612299320930-31e3506614df?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Wafula",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "man",
    bio: "Photographer specializing in street photography. Love urban exploration, vintage cameras, and late-night conversations over ramen. Seeking someone artistic with their own creative passion.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 23, max: 32 },
    interests: ["Photography", "Art", "Foodie", "Travel", "Music", "Coffee"],
    photos: [
      "https://images.unsplash.com/photo-1779029061448-3ae40535480d?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kariuki",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "man",
    bio: "High school history teacher who makes the past come alive. Love museums, historical fiction, and planning elaborate themed dinner parties. Looking for someone intellectually curious.",
    lookingFor: ["woman"],
    ageRange: { min: 26, max: 36 },
    interests: ["Reading", "Cooking", "Movies", "Travel", "Wine", "Art"],
    photos: [
      "https://images.unsplash.com/photo-1612720572242-fefde96650f6?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Odhiambo",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "man",
    bio: "Physical therapist and former college basketball player. Love staying active, weekend beach trips, and trying new workout classes. Looking for someone who enjoys an active lifestyle.",
    lookingFor: ["woman"],
    ageRange: { min: 22, max: 30 },
    interests: ["Sports", "Fitness", "Beach", "Movies", "Music", "Foodie"],
    photos: [
      "https://images.unsplash.com/photo-1693071689934-80da90442826?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1693070503207-6ad6bf8b9a00?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kimani",
    dateOfBirth: ageToDateOfBirth(34),
    gender: "man",
    bio: "Airline pilot who's been to more countries than I can count. Love scuba diving, photography, and collecting stories from around the world. Seeking someone who doesn't mind my travel schedule.",
    lookingFor: ["woman"],
    ageRange: { min: 27, max: 40 },
    interests: ["Travel", "Photography", "Beach", "Hiking", "Wine", "Cooking"],
    photos: [
      "https://images.unsplash.com/photo-1628375385883-6e086364f66d?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Cheruiyot",
    dateOfBirth: ageToDateOfBirth(31),
    gender: "man",
    bio: "Craft brewery owner living my dream. Love experimenting with new recipes, live music, and Sunday farmers markets. Looking for someone who enjoys good beer and better conversation.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 25, max: 38 },
    interests: ["Foodie", "Music", "Nature", "Cooking", "Coffee", "Art"],
    photos: [
      "https://images.unsplash.com/photo-1659422440915-d516c6dc932e?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1659422440143-9329dd06298c?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1659422441691-1d153dd8ee75?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Musyoka",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "man",
    bio: "Financial analyst who knows how to balance work and play. Love golf, weekend safaris, and finding the best happy hour in the city. Seeking someone ambitious with a great sense of humor.",
    lookingFor: ["woman"],
    ageRange: { min: 24, max: 32 },
    interests: ["Sports", "Travel", "Wine", "Foodie", "Movies", "Fitness"],
    photos: [
      "https://images.unsplash.com/photo-1776781205743-33b4c1106adc?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Barasa",
    dateOfBirth: ageToDateOfBirth(25),
    gender: "man",
    bio: "Graphic designer with an obsession for clean aesthetics. Love cycling, indie films, and discovering new music. Looking for someone creative who appreciates the beauty in everyday things.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 22, max: 30 },
    interests: ["Art", "Fitness", "Movies", "Music", "Coffee", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1697747886053-f9f46fabd582?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Baraka",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "man",
    bio: "Marine biologist splitting my time between Nairobi and the coast. Love surfing, environmental activism, and cooking seafood the right way. Seeking someone who cares about our planet.",
    lookingFor: ["woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Beach", "Nature", "Cooking", "Travel", "Photography", "Hiking"],
    photos: [
      "https://images.unsplash.com/photo-1758178397267-b360e4aa06af?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Githinji",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "man",
    bio: "Mechanical engineer who builds rally cars as a hobby. Love the Safari Rally, road trips, and fixing things with my hands. Looking for someone who appreciates passion and dedication.",
    lookingFor: ["woman"],
    ageRange: { min: 24, max: 33 },
    interests: ["Sports", "Travel", "Movies", "Music", "Fitness", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1562173650-f61426fbe683?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Omondi",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "man",
    bio: "Music producer working with indie artists. Love vinyl, live shows, and late-night studio sessions. Seeking someone creative who understands the artist lifestyle.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 22, max: 32 },
    interests: ["Music", "Art", "Coffee", "Dancing", "Fashion", "Movies"],
    photos: [
      "https://images.unsplash.com/photo-1684197894364-804f59cbc574?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Maina",
    dateOfBirth: ageToDateOfBirth(32),
    gender: "man",
    bio: "Real estate developer with an eye for potential. Love architecture tours, Naivasha weekends, and renovating my old bungalow. Looking for someone who appreciates craftsmanship.",
    lookingFor: ["woman"],
    ageRange: { min: 27, max: 40 },
    interests: ["Art", "Wine", "Travel", "Cooking", "Photography", "Nature"],
    photos: [
      "https://images.unsplash.com/photo-1770283556277-812f8b185a64?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1770283554817-84f395e8ea57?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Kibet",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "man",
    bio: "Personal trainer who believes fitness should be fun. Love HIIT, meal prep, and helping people transform their lives. Seeking someone who values health and personal growth.",
    lookingFor: ["woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Fitness", "Cooking", "Hiking", "Beach", "Sports", "Yoga"],
    photos: [
      "https://images.unsplash.com/photo-1625181796571-7f0d4571ab12?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Koech",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "man",
    bio: "Veterinarian specializing in exotic animals. Love nature documentaries, hiking, and my two rescue cats. Looking for someone kind who shares my love for animals.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 24, max: 34 },
    interests: ["Pets", "Nature", "Hiking", "Movies", "Photography", "Reading"],
    photos: [
      "https://images.unsplash.com/photo-1522529599102-193c0d76b5b6?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Macharia",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "man",
    bio: "Cybersecurity expert who protects companies from hackers. Love escape rooms, chess, and solving complex puzzles. Seeking someone intelligent who enjoys mental challenges.",
    lookingFor: ["woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Gaming", "Coffee", "Reading", "Movies", "Travel", "Music"],
    photos: [
      "https://images.unsplash.com/photo-1654155427842-a4a249bf693e?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Ouma",
    dateOfBirth: ageToDateOfBirth(31),
    gender: "man",
    bio: "Executive chef at a fine-dining restaurant in Nairobi. Love farmers markets, wine pairings, and cooking elaborate meals for friends. Looking for someone who appreciates culinary art.",
    lookingFor: ["woman"],
    ageRange: { min: 26, max: 38 },
    interests: ["Cooking", "Wine", "Foodie", "Travel", "Art", "Music"],
    photos: [
      "https://images.unsplash.com/photo-1638802126176-ca7352b39fa6?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Juma",
    dateOfBirth: ageToDateOfBirth(25),
    gender: "man",
    bio: "Content creator and travel vlogger. Love exploring hidden gems, trying street food, and connecting with people worldwide. Seeking someone adventurous who doesn't mind living on camera.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 21, max: 30 },
    interests: ["Travel", "Photography", "Foodie", "Music", "Beach", "Hiking"],
    photos: [
      "https://images.unsplash.com/photo-1492462543947-040389c4a66c?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Karanja",
    dateOfBirth: ageToDateOfBirth(33),
    gender: "man",
    bio: "Patent attorney who gets genuinely excited about innovation. Love sci-fi, chess, and building elaborate LEGO sets. Looking for someone nerdy who doesn't take themselves too seriously.",
    lookingFor: ["woman"],
    ageRange: { min: 27, max: 40 },
    interests: ["Reading", "Gaming", "Movies", "Coffee", "Travel", "Art"],
    photos: [
      "https://images.unsplash.com/photo-1630494693052-5bef2683bcaa?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Simiyu",
    dateOfBirth: ageToDateOfBirth(28),
    gender: "man",
    bio: "Jazz pianist who plays at local venues. Love late-night jam sessions, vinyl collecting, and cooking soul food. Seeking someone who appreciates music and genuine connection.",
    lookingFor: ["woman"],
    ageRange: { min: 24, max: 34 },
    interests: ["Music", "Cooking", "Art", "Coffee", "Dancing", "Movies"],
    photos: [
      "https://images.unsplash.com/photo-1521443331827-88ee11ea2706?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Rotich",
    dateOfBirth: ageToDateOfBirth(30),
    gender: "man",
    bio: "Orthopedic surgeon who spends free time in the mountains. Love climbing Mount Kenya, mountain biking, and anything that gets adrenaline pumping. Looking for an adventurous spirit.",
    lookingFor: ["woman"],
    ageRange: { min: 26, max: 36 },
    interests: ["Sports", "Travel", "Hiking", "Fitness", "Nature", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1784651989032-b55410f21e52?w=800&h=1000&q=80&fit=crop&crop=faces",
      "https://images.unsplash.com/photo-1784651988968-8e66442d058c?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Onyango",
    dateOfBirth: ageToDateOfBirth(27),
    gender: "man",
    bio: "Social media marketing manager for lifestyle brands. Love rooftop bars, weekend festivals, and staying ahead of trends. Seeking someone social who knows how to have fun.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 23, max: 32 },
    interests: ["Music", "Fashion", "Foodie", "Dancing", "Travel", "Photography"],
    photos: [
      "https://images.unsplash.com/photo-1736097761298-9e906e77045f?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Mutiso",
    dateOfBirth: ageToDateOfBirth(29),
    gender: "man",
    bio: "Urban planner working to make cities more livable. Love cycling, community gardens, and local politics. Looking for someone who cares about building a better future.",
    lookingFor: ["woman"],
    ageRange: { min: 25, max: 35 },
    interests: ["Nature", "Fitness", "Reading", "Coffee", "Art", "Cooking"],
    photos: [
      "https://images.unsplash.com/photo-1723221890385-6949a72be9da?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
  {
    name: "Muriithi",
    dateOfBirth: ageToDateOfBirth(26),
    gender: "man",
    bio: "Startup founder in the sustainable tech space. Love brainstorming sessions, meditation retreats, and building things from scratch. Seeking someone driven with big dreams.",
    lookingFor: ["woman", "man"],
    ageRange: { min: 23, max: 33 },
    interests: ["Reading", "Yoga", "Coffee", "Travel", "Hiking", "Art"],
    photos: [
      "https://images.unsplash.com/photo-1783715209395-33682fcebb19?w=800&h=1000&q=80&fit=crop&crop=faces",
    ],
  },
];

/**
 * Map profiles with locations - all in the Nairobi region
 */
export const demoProfiles: DemoProfile[] = baseProfiles.map((profile, index) => {
  return {
    ...profile,
    interests: [...new Set(profile.interests)],
    location: nairobiLocations[index % nairobiLocations.length],
    maxDistance: maxDistances[index % maxDistances.length],
  };
});
