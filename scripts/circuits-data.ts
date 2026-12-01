// Curated campervan circuits for the seed. Coordinates are approximate (good enough for the route map
// and for "vans near the start"). Each stop is a place; places can be shared between circuits.

export interface PlaceSeed {
  slug: string;
  name: string;
  state: string;
  kind: string;
  lat: number;
  lng: number;
  blurb: string;
  campTip?: string;
  note?: string; // what to do here on this circuit
}

export interface CircuitSeed {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  region: string;
  states: string[];
  startCity: string;
  endCity: string;
  days: number;
  distanceKm: number;
  bestSeason: string;
  difficulty: "easy" | "moderate" | "challenging";
  theme: "ladakh" | "goa" | "rajasthan" | "kerala" | "northeast";
  tone: string;
  badgeName: string;
  tips: string[];
  stops: PlaceSeed[];
}

export const CIRCUITS: CircuitSeed[] = [
  {
    slug: "spiti-loop",
    title: "Spiti Valley Loop",
    tagline: "Cold desert, cliff-top monasteries and the highest roads you will ever drive",
    description:
      "The classic Himalayan circuit: climb out of Shimla through the apple orchards of Kinnaur, follow the Sutlej and Spiti rivers into a high cold desert, then cross Kunzum La and the Atal Tunnel down to Manali. Drive it clockwise so you acclimatise slowly on the Kinnaur side.",
    region: "Himalaya",
    states: ["Himachal Pradesh"],
    startCity: "Shimla",
    endCity: "Manali",
    days: 10,
    distanceKm: 780,
    bestSeason: "June to early October",
    difficulty: "challenging",
    theme: "ladakh",
    tone: "from-indigo-500 to-sky-400",
    badgeName: "Spiti Snow Leopard",
    tips: [
      "Go Shimla → Kinnaur → Spiti → Manali to acclimatise gradually. Spend a night at Kalpa or Nako before Kaza.",
      "Fill up at Kaza: it is the last reliable fuel for about 200 km towards Manali.",
      "The Losar–Batal–Gramphu stretch is unpaved with water crossings. Cross before noon, when the streams are lower.",
      "Kunzum La usually opens in June and closes with the first snow in October. Check with locals in Kaza.",
    ],
    stops: [
      { slug: "shimla", name: "Shimla", state: "Himachal Pradesh", kind: "town", lat: 31.1048, lng: 77.1734, blurb: "Colonial hill town and the gateway to the old Hindustan–Tibet road.", campTip: "Stay outside town towards Kufri; Shimla's lanes are tight for vans.", note: "Stock up on groceries and gas before the climb." },
      { slug: "sarahan", name: "Sarahan, Bhimakali Temple", state: "Himachal Pradesh", kind: "temple", lat: 31.5094, lng: 77.7964, blurb: "Wood-and-stone temple in Kath-Kuni style, with Shrikhand peak behind it.", campTip: "The temple trust lets vehicles park near the guest house." },
      { slug: "chitkul", name: "Chitkul", state: "Himachal Pradesh", kind: "town", lat: 31.351, lng: 78.437, blurb: "The last inhabited village on the road to Tibet, on the Baspa river.", campTip: "Riverside campsites below the village; nights are cold even in summer.", note: "Detour up the Sangla valley; worth the extra day." },
      { slug: "kalpa", name: "Kalpa", state: "Himachal Pradesh", kind: "viewpoint", lat: 31.5376, lng: 78.255, blurb: "Sunrise on the Kinner Kailash range from an apple-orchard village.", campTip: "Homestays at Roghi road have space for a van." },
      { slug: "nako-lake", name: "Nako Lake", state: "Himachal Pradesh", kind: "lake", lat: 31.88, lng: 78.627, blurb: "A small sacred lake at 3,600 m in a village of mud-brick houses.", note: "Good acclimatisation night before Spiti." },
      { slug: "tabo", name: "Tabo Monastery", state: "Himachal Pradesh", kind: "monastery", lat: 32.0938, lng: 78.3826, blurb: "Founded in 996 CE, with murals often called the Ajanta of the Himalaya." },
      { slug: "dhankar", name: "Dhankar Monastery", state: "Himachal Pradesh", kind: "monastery", lat: 32.085, lng: 78.216, blurb: "Perched on a crumbling cliff above the meeting of the Spiti and Pin rivers.", note: "Hike 2 km up to Dhankar Lake if you're acclimatised." },
      { slug: "key", name: "Key Monastery", state: "Himachal Pradesh", kind: "monastery", lat: 32.2976, lng: 78.0118, blurb: "Spiti's postcard: a white fortress-monastery stacked on a hill.", campTip: "Base yourself in Kaza (14 km) for Key, Kibber and Langza." },
      { slug: "langza", name: "Langza", state: "Himachal Pradesh", kind: "town", lat: 32.27, lng: 78.08, blurb: "Giant Buddha over a village where locals find marine fossils.", note: "Ask a villager to show you the fossils; please don't take any." },
      { slug: "kunzum-la", name: "Kunzum La", state: "Himachal Pradesh", kind: "pass", lat: 32.397, lng: 77.639, blurb: "4,551 m pass between Spiti and Lahaul, ringed with prayer flags." },
      { slug: "chandratal", name: "Chandratal Lake", state: "Himachal Pradesh", kind: "lake", lat: 32.475, lng: 77.617, blurb: "The crescent 'moon lake', turquoise at 4,300 m.", campTip: "Stay at the tent colony 3 km before the lake; camping on the shore is not allowed.", note: "Walk the last stretch and circle the lake at sunset." },
      { slug: "atal-tunnel", name: "Atal Tunnel", state: "Himachal Pradesh", kind: "pass", lat: 32.4, lng: 77.15, blurb: "9 km tunnel under the Rohtang ridge, the quickest way back to Manali." },
      { slug: "manali", name: "Manali", state: "Himachal Pradesh", kind: "town", lat: 32.2396, lng: 77.1887, blurb: "Pine forests, cafés and the end of the loop.", campTip: "Campsites along the Beas towards Solang.", note: "Hand the van back and celebrate in Old Manali." },
    ],
  },
  {
    slug: "konkan-coast",
    title: "Konkan Coast Road",
    tagline: "Sea forts, coconut villages and beach after beach from Mumbai to Gokarna",
    description:
      "A slow coastal drive down India's west coast: sea forts the Marathas held against every navy that came, temple towns on the sand, fish thali in every village and some of India's cleanest beaches. Mostly good roads, with a few ferries and ghat sections.",
    region: "West coast",
    states: ["Maharashtra", "Goa", "Karnataka"],
    startCity: "Mumbai",
    endCity: "Gokarna",
    days: 9,
    distanceKm: 820,
    bestSeason: "October to February",
    difficulty: "easy",
    theme: "goa",
    tone: "from-fuchsia-500 to-orange-400",
    badgeName: "Konkan Coastrunner",
    tips: [
      "Use the coastal roads, not NH66, for the best villages. Expect narrow lanes and slow days.",
      "Monsoon (June to September) is lush and dramatic but some coastal roads flood and sea forts close.",
      "Carry cash: many small beach villages have no card machines.",
    ],
    stops: [
      { slug: "alibaug", name: "Alibaug", state: "Maharashtra", kind: "beach", lat: 18.6414, lng: 72.8722, blurb: "Mumbai's weekend beach, with Kolaba Fort reachable on foot at low tide.", note: "Take the Ro-Ro ferry from Mumbai to skip the city traffic." },
      { slug: "murud-janjira", name: "Murud-Janjira Fort", state: "Maharashtra", kind: "fort", lat: 18.2999, lng: 72.9644, blurb: "An island fortress that was never captured.", campTip: "Park at Rajpuri jetty and take a sailboat across." },
      { slug: "harihareshwar", name: "Harihareshwar", state: "Maharashtra", kind: "temple", lat: 17.9937, lng: 73.0225, blurb: "Shiva temple on a rocky headland with a cliff-side pradakshina path." },
      { slug: "ganpatipule", name: "Ganpatipule", state: "Maharashtra", kind: "temple", lat: 17.1447, lng: 73.2647, blurb: "A beach-front Ganpati temple on a long white-sand bay.", campTip: "MTDC resort grounds take campervans in the off-season." },
      { slug: "ratnagiri", name: "Ratnagiri", state: "Maharashtra", kind: "fort", lat: 16.9944, lng: 73.3, blurb: "Alphonso mango country, Ratnadurg fort and its lighthouse.", note: "In April and May, buy Alphonso mangoes straight from the orchards." },
      { slug: "sindhudurg", name: "Sindhudurg Fort", state: "Maharashtra", kind: "fort", lat: 16.0434, lng: 73.4627, blurb: "Shivaji's sea fort off Malvan, built on an island in 1667." },
      { slug: "tarkarli", name: "Tarkarli", state: "Maharashtra", kind: "beach", lat: 16.0167, lng: 73.4667, blurb: "Clear water for snorkelling, plus Malvani seafood.", campTip: "Homestays on the Karli river side have space for a van." },
      { slug: "fontainhas", name: "Fontainhas, Panaji", state: "Goa", kind: "town", lat: 15.4989, lng: 73.8278, blurb: "Goa's Latin quarter of painted Portuguese houses." },
      { slug: "palolem", name: "Palolem", state: "Goa", kind: "beach", lat: 15.01, lng: 74.0232, blurb: "A crescent bay lined with palms in south Goa.", campTip: "Park at Patnem and walk; Palolem lanes jam up in season." },
      { slug: "gokarna", name: "Gokarna, Om Beach", state: "Karnataka", kind: "beach", lat: 14.5196, lng: 74.3188, blurb: "A temple town with a chain of beaches reached on cliff trails.", note: "Walk Kudle → Om → Half Moon → Paradise beach." },
    ],
  },
  {
    slug: "rajasthan-heritage",
    title: "Rajasthan Heritage Trail",
    tagline: "Forts, palaces and a night under desert stars",
    description:
      "Rajasthan's royal circuit by road: the pink city, a holy lake, the blue city under Mehrangarh, a living golden fort in the Thar and a night on the dunes, then south through the Aravallis to the lakes of Udaipur. Long, straight highways; big skies; dhabas everywhere.",
    region: "North-west",
    states: ["Rajasthan"],
    startCity: "Jaipur",
    endCity: "Udaipur",
    days: 10,
    distanceKm: 1450,
    bestSeason: "October to March",
    difficulty: "moderate",
    theme: "rajasthan",
    tone: "from-amber-500 to-rose-500",
    badgeName: "Desert Royal",
    tips: [
      "Days are hot even in winter but desert nights drop near freezing. Pack layers and a heavy blanket.",
      "Old city lanes in Jaipur, Jodhpur and Jaisalmer are too narrow for vans. Park outside and take an auto.",
      "Avoid driving after dark on rural highways: camels, cattle and unlit tractors.",
    ],
    stops: [
      { slug: "amber-fort", name: "Amber Fort", state: "Rajasthan", kind: "fort", lat: 26.9855, lng: 75.8513, blurb: "Hill fort of red sandstone and mirror-work halls above Maota lake.", note: "Go at opening time to beat the crowds." },
      { slug: "hawa-mahal", name: "Hawa Mahal, Jaipur", state: "Rajasthan", kind: "fort", lat: 26.9239, lng: 75.8267, blurb: "The palace of winds: 953 latticed windows on one honeycomb façade." },
      { slug: "pushkar", name: "Pushkar Lake", state: "Rajasthan", kind: "lake", lat: 26.4897, lng: 74.5511, blurb: "A holy lake ringed by 52 ghats and one of India's few Brahma temples.", campTip: "Desert camps on the edge of town have space for vans." },
      { slug: "mehrangarh", name: "Mehrangarh Fort", state: "Rajasthan", kind: "fort", lat: 26.2978, lng: 73.0185, blurb: "A cliff-top fort over Jodhpur's blue houses.", note: "Do the zipline at Mehrangarh if you're brave." },
      { slug: "jaisalmer-fort", name: "Jaisalmer Fort", state: "Rajasthan", kind: "fort", lat: 26.9124, lng: 70.9126, blurb: "A living fort: people still live inside the golden walls." },
      { slug: "kuldhara", name: "Kuldhara", state: "Rajasthan", kind: "town", lat: 26.815, lng: 70.8, blurb: "A village abandoned overnight two centuries ago, now silent ruins." },
      { slug: "sam-dunes", name: "Sam Sand Dunes", state: "Rajasthan", kind: "nature", lat: 26.8333, lng: 70.5167, blurb: "Rolling Thar dunes for sunset, camel rides and folk music.", campTip: "Desert camps let vans park inside their compound for the night.", note: "Stay the night: the stars out here are unreal." },
      { slug: "ranakpur", name: "Ranakpur Jain Temple", state: "Rajasthan", kind: "temple", lat: 25.116, lng: 73.472, blurb: "1,444 carved marble pillars, no two the same." },
      { slug: "kumbhalgarh", name: "Kumbhalgarh Fort", state: "Rajasthan", kind: "fort", lat: 25.1486, lng: 73.5868, blurb: "Its 36 km wall is said to be the second longest in the world." },
      { slug: "udaipur", name: "Lake Pichola, Udaipur", state: "Rajasthan", kind: "lake", lat: 24.5764, lng: 73.6835, blurb: "The City Palace and the Lake Palace floating at sunset.", note: "Take a boat at golden hour to finish the trail." },
    ],
  },
  {
    slug: "kerala-backwaters",
    title: "Kerala Backwaters & Hills",
    tagline: "Tea hills, spice forests, houseboat canals and cliff beaches",
    description:
      "God's Own Country in one loop: start among the fishing nets of Fort Kochi, climb into Munnar's tea estates and the spice forests of Thekkady, then drop into the backwater villages of Kumarakom and Alleppey before ending on the red cliffs of Varkala and Kovalam's bay.",
    region: "South",
    states: ["Kerala"],
    startCity: "Kochi",
    endCity: "Thiruvananthapuram",
    days: 7,
    distanceKm: 620,
    bestSeason: "September to March",
    difficulty: "easy",
    theme: "kerala",
    tone: "from-teal-500 to-emerald-400",
    badgeName: "Backwater Navigator",
    tips: [
      "Ghat roads to Munnar and Thekkady are narrow with buses coming round blind corners. Honk and take it slow.",
      "Park the van at the jetty and take a day houseboat or a shikara into the narrow canals.",
      "Kerala has strict rules on dumping grey water. Use designated points.",
    ],
    stops: [
      { slug: "fort-kochi", name: "Fort Kochi", state: "Kerala", kind: "town", lat: 9.9658, lng: 76.2421, blurb: "Chinese fishing nets, Dutch bungalows and street art by the sea.", note: "Watch the nets being hauled in at sunset." },
      { slug: "munnar", name: "Munnar Tea Gardens", state: "Kerala", kind: "nature", lat: 10.0889, lng: 77.0595, blurb: "Endless rolling tea estates at 1,600 m.", campTip: "Several estates offer van parking with a view; ask at the tea factory." },
      { slug: "eravikulam", name: "Eravikulam National Park", state: "Kerala", kind: "nature", lat: 10.2, lng: 77.08, blurb: "Home of the Nilgiri tahr, and of the neelakurinji flower that blooms every 12 years.", note: "Closed in calving season (roughly February to March)." },
      { slug: "thekkady", name: "Thekkady, Periyar", state: "Kerala", kind: "nature", lat: 9.6031, lng: 77.1615, blurb: "Spice plantations and a lake safari in a tiger reserve." },
      { slug: "kumarakom", name: "Kumarakom", state: "Kerala", kind: "backwater", lat: 9.6177, lng: 76.43, blurb: "Bird sanctuary and quiet canals on the edge of Vembanad lake." },
      { slug: "alleppey", name: "Alappuzha (Alleppey)", state: "Kerala", kind: "backwater", lat: 9.4981, lng: 76.3388, blurb: "The houseboat capital, with canals running between paddy fields.", campTip: "Park at a homestay near Punnamada and take a houseboat for the day.", note: "Eat karimeen pollichathu on the boat." },
      { slug: "varkala", name: "Varkala Cliff", state: "Kerala", kind: "beach", lat: 8.7379, lng: 76.7163, blurb: "Red laterite cliffs over the Arabian Sea, with cafés along the edge." },
      { slug: "kovalam", name: "Kovalam", state: "Kerala", kind: "beach", lat: 8.4004, lng: 76.9787, blurb: "A lighthouse beach in a crescent bay, just outside Thiruvananthapuram." },
    ],
  },
  {
    slug: "northeast-hills",
    title: "Northeast Hills: Meghalaya to Tawang",
    tagline: "Living root bridges, glass-clear rivers and a monastery above the clouds",
    description:
      "Two worlds in one road trip. First Meghalaya's 'abode of clouds': waterfalls, crystal rivers and bridges grown from living tree roots. Then across the Brahmaputra plains past Kaziranga's rhinos and up through Arunachal's Sela Pass to Tawang, India's largest monastery.",
    region: "Northeast",
    states: ["Assam", "Meghalaya", "Arunachal Pradesh"],
    startCity: "Guwahati",
    endCity: "Tawang",
    days: 11,
    distanceKm: 1250,
    bestSeason: "October to April",
    difficulty: "challenging",
    theme: "northeast",
    tone: "from-green-600 to-teal-400",
    badgeName: "Cloud Kingdom Explorer",
    tips: [
      "Indian visitors need an Inner Line Permit for Arunachal Pradesh; apply online before you go. Foreign nationals need a Protected Area Permit.",
      "Sela Pass (4,170 m) can get snow from December to February. Carry chains and check the road with the army post.",
      "Landslides close roads in the monsoon. Keep a buffer day or two.",
      "Fuel stations thin out after Bhalukpong. Fill up whenever you can.",
    ],
    stops: [
      { slug: "kamakhya", name: "Kamakhya Temple, Guwahati", state: "Assam", kind: "temple", lat: 26.1664, lng: 91.7055, blurb: "Ancient Shakti temple on Nilachal hill over the Brahmaputra." },
      { slug: "umiam", name: "Umiam Lake", state: "Meghalaya", kind: "lake", lat: 25.656, lng: 91.887, blurb: "A huge blue reservoir on the way up to Shillong." },
      { slug: "shillong", name: "Shillong", state: "Meghalaya", kind: "town", lat: 25.5788, lng: 91.8933, blurb: "Pine hills, live music and the 'Scotland of the East'.", campTip: "Park outside the centre; the town's roads are steep and narrow." },
      { slug: "sohra", name: "Sohra (Cherrapunji)", state: "Meghalaya", kind: "waterfall", lat: 25.277, lng: 91.69, blurb: "Among the wettest places on earth, with Nohkalikai Falls dropping 340 m.", campTip: "Several resorts have space to park a van overnight." },
      { slug: "nongriat", name: "Double-Decker Root Bridge, Nongriat", state: "Meghalaya", kind: "nature", lat: 25.244, lng: 91.68, blurb: "A two-level bridge grown from living rubber-tree roots by Khasi villagers.", note: "About 3,500 steps down and back up from Tyrna. Start early." },
      { slug: "mawlynnong", name: "Mawlynnong", state: "Meghalaya", kind: "town", lat: 25.201, lng: 91.916, blurb: "Often called Asia's cleanest village, with a sky-walk over the Bangladesh plains." },
      { slug: "dawki", name: "Dawki, Umngot River", state: "Meghalaya", kind: "nature", lat: 25.186, lng: 92.019, blurb: "A river so clear the boats seem to float on air.", note: "Go between November and April, when the water is clearest." },
      { slug: "kaziranga", name: "Kaziranga National Park", state: "Assam", kind: "nature", lat: 26.5775, lng: 93.1711, blurb: "Two-thirds of the world's one-horned rhinos live here.", campTip: "Lodges at Kohora let vans park; book a jeep safari for the morning." },
      { slug: "dirang", name: "Dirang", state: "Arunachal Pradesh", kind: "town", lat: 27.358, lng: 92.24, blurb: "A valley of hot springs and an old stone dzong, a good acclimatisation stop." },
      { slug: "sela-pass", name: "Sela Pass", state: "Arunachal Pradesh", kind: "pass", lat: 27.505, lng: 92.105, blurb: "A 4,170 m pass with a frozen lake and prayer flags." },
      { slug: "tawang", name: "Tawang Monastery", state: "Arunachal Pradesh", kind: "monastery", lat: 27.586, lng: 91.868, blurb: "India's largest monastery, 400 years old, looking over the clouds.", note: "Make it in time for the monks' morning prayers." },
    ],
  },
];
