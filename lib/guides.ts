// Route and destination guides, served at short URLs such as camperindia.com/spiti.
// They are written for what people search on Google ("Bengaluru to Coorg by campervan",
// "campervan rental in Kerala") and live in code, so they work even when the database has no
// circuits or vans yet. When a matching circuit exists, the page links to it.

export interface GuideStop {
  name: string;
  note: string;
}

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export interface Guide {
  slug: string;
  /** H1 on the page. */
  title: string;
  /** <title> for search results: short, with the main search phrase first. */
  seoTitle: string;
  /** Meta description, about 150 characters. */
  description: string;
  eyebrow: string;
  /** Tailwind gradient for the hero, matching the circuit colours. */
  tone: string;
  /** Circuit to link to, when one is seeded with this slug. */
  circuitSlug?: string;
  /** Where to look for vans to rent. */
  startCity: string;
  facts: { label: string; value: string }[];
  intro: string[];
  route: { heading: string; stops: GuideStop[] };
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  updated: string; // ISO date
}

export const GUIDES: Guide[] = [
  {
    slug: "coorg",
    title: "Bengaluru to Coorg by campervan",
    seoTitle: "Bengaluru to Coorg by Campervan: Route, Stops and Where to Park",
    description:
      "Drive from Bengaluru to Coorg in a campervan: the best route via Mysuru, stops worth making, where to park overnight, the best season and road tips.",
    eyebrow: "Weekend route · Karnataka",
    tone: "from-emerald-600 to-lime-500",
    startCity: "Bengaluru",
    facts: [
      { label: "Distance", value: "About 260 km to Madikeri" },
      { label: "Drive time", value: "5 to 6 hours" },
      { label: "Ideal trip", value: "3 days, 2 nights" },
      { label: "Best season", value: "October to March" },
      { label: "Roads", value: "Expressway, then two-lane and ghat roads" },
    ],
    intro: [
      "Coorg (Kodagu) is the easiest mountain escape from Bengaluru: coffee estates, misty hills, waterfalls and the source of the Kaveri, all within a day's drive. In a campervan you can wake up between coffee bushes instead of checking out of a hotel by 11.",
      "The fastest way is the Bengaluru–Mysuru expressway, then west through Hunsur or Kushalnagar to Madikeri. Leave Bengaluru early to clear city traffic before 7 am and you can be eating Coorgi pandi curry for lunch.",
    ],
    route: {
      heading: "The route and stops",
      stops: [
        { name: "Bengaluru", note: "Stock up on groceries, water and gas. Leave before sunrise to beat the traffic out of the city." },
        { name: "Srirangapatna", note: "Tipu Sultan's island fort town on the Kaveri, right off the expressway. A good first chai stop." },
        { name: "Mysuru", note: "Skip the city centre in a big van. If you stop, the palace grounds have bus and coach parking." },
        { name: "Bylakuppe", note: "One of India's largest Tibetan settlements. Visit the Golden Temple at Namdroling Monastery and eat momos and thukpa." },
        { name: "Kushalnagar and Dubare", note: "Dubare elephant camp on the Kaveri is busiest in the morning. Nisargadhama, a bamboo island park, is next door." },
        { name: "Madikeri", note: "Coorg's main town. Raja's Seat for sunset, Abbey Falls in the morning. Town lanes are steep and tight, so park on the edge." },
        { name: "Bhagamandala and Talacauvery", note: "The source of the Kaveri, high on the Brahmagiri hills. The last stretch is a narrow climb, so take it slowly." },
        { name: "Mandalpatti", note: "Grassland viewpoint above the clouds. The final road is rough: leave a large van below and take a local jeep up." },
      ],
    },
    sections: [
      {
        heading: "Where to park and sleep",
        paragraphs: [
          "Coorg has no public campervan parks yet, so the best overnight spots are private: coffee estate homestays and resorts with open grounds. Many homestays will let you park and use a bathroom for a small fee if you call ahead.",
        ],
        list: [
          "Ask before you park on any estate road. Most of Coorg's land is private plantation.",
          "Pick flat, gravel ground in the monsoon. Red soil turns to mud fast and vans get stuck.",
          "Avoid parking under big trees in wind or heavy rain, when branches come down.",
          "Never empty grey or black water on estates or into streams. Use a toilet at your homestay.",
        ],
      },
      {
        heading: "When to go",
        paragraphs: [
          "October to March is the best time: cool, dry and green after the rains. March and April bring coffee blossom, when the estates smell of jasmine. June to September is heavy monsoon, beautiful but slippery, with leeches and some waterfalls off limits.",
        ],
      },
      {
        heading: "Road tips for a campervan",
        list: [
          "The Bengaluru–Mysuru expressway is tolled. Keep FASTag balance topped up.",
          "If you return via Nagarhole or Bandipur, forest roads close to traffic at night. Plan to clear them well before dark.",
          "Ghat roads past Madikeri are narrow with blind bends. Use your horn and low gears on the descents.",
          "Fuel up in Kushalnagar or Madikeri. Pumps are sparse on the smaller hill roads.",
        ],
      },
    ],
    faqs: [
      { q: "How long does it take to drive from Bengaluru to Coorg?", a: "About 5 to 6 hours for the roughly 260 km to Madikeri via the Mysuru expressway, if you leave early and keep stops short. Allow longer at weekends." },
      { q: "Can I rent a campervan in Bengaluru for a Coorg trip?", a: "Yes. Hosts on Camper India list campervans and motorhomes in and around Bengaluru. You pay a price per day with free kilometres included, plus a refundable deposit." },
      { q: "Where can I park a campervan overnight in Coorg?", a: "At coffee estate homestays, resorts and private campsites that allow vehicles. Call ahead, since most land in Coorg is private." },
      { q: "Is Coorg good for a campervan in the monsoon?", a: "It is possible but harder: heavy rain, muddy ground and slippery ghat roads. October to March is far easier." },
    ],
    updated: "2026-12-15",
  },
  {
    slug: "kerala",
    title: "Campervan rental in Kerala",
    seoTitle: "Campervan Rental in Kerala: Routes, Caravan Parks and Tips",
    description:
      "Rent a campervan in Kerala and drive Munnar, Thekkady, the Alleppey backwaters and Varkala. Best route, where to park, the best season and what to check before you book.",
    eyebrow: "Destination guide · Kerala",
    tone: "from-teal-500 to-emerald-400",
    circuitSlug: "kerala-backwaters",
    startCity: "Kochi",
    facts: [
      { label: "Classic loop", value: "Kochi to Thiruvananthapuram, about 620 km" },
      { label: "Ideal trip", value: "7 days" },
      { label: "Best season", value: "September to March" },
      { label: "Pick up", value: "Kochi or Thiruvananthapuram" },
      { label: "Roads", value: "Good highways, narrow ghat roads to the hills" },
    ],
    intro: [
      "Kerala packs tea hills, spice forests, backwaters and beaches into a state you can cross in a day, which makes it one of the best places in India for a first campervan trip. The state government also backs caravan tourism, with a caravan policy and a growing number of caravan parks.",
      "Most trips start in Kochi, climb to Munnar and Thekkady, come down to the backwaters at Kumarakom and Alappuzha, and finish on the cliffs at Varkala or the beach at Kovalam.",
    ],
    route: {
      heading: "A 7-day Kerala campervan route",
      stops: [
        { name: "Fort Kochi", note: "Pick up the van, stock up, and watch the Chinese fishing nets at sunset." },
        { name: "Munnar", note: "About 130 km up the ghats into the tea estates. Give yourself two nights: Eravikulam National Park and the tea museum are worth a full day." },
        { name: "Thekkady", note: "Spice plantation walks and a boat on Periyar lake. Roads from Munnar wind through cardamom hills." },
        { name: "Vagamon", note: "Pine forests and meadows, and home to one of Kerala's first caravan parks." },
        { name: "Kumarakom and Alappuzha", note: "Park at a homestay or jetty and spend a day on a houseboat or a small canoe in the narrow canals." },
        { name: "Varkala", note: "Red laterite cliffs over the sea, with cafés along the edge. Park above the cliff and walk down." },
        { name: "Kovalam and Thiruvananthapuram", note: "Finish at the lighthouse beach and drop the van in the capital." },
      ],
    },
    sections: [
      {
        heading: "Where to park and sleep",
        paragraphs: [
          "Kerala's caravan parks are the easiest option: they have water, power and waste points. Outside them, homestays, resorts and tea estates often allow vans on their grounds if you ask ahead.",
        ],
        list: [
          "Kerala is strict about dumping waste water. Empty tanks only at proper waste points.",
          "Backwater villages have narrow lanes. Park at a jetty or homestay and explore on foot or by boat.",
          "Avoid parking on the beach sand itself. Vans sink, and many beaches don't allow vehicles.",
        ],
      },
      {
        heading: "What to check before you rent",
        list: [
          "Price per day, free kilometres per day and the charge per extra km. Hill routes add kilometres quickly.",
          "The deposit and when it comes back.",
          "Whether the van has a working fridge, inverter or solar, and a water tank big enough for two days.",
          "Height and length. Some ghat hairpins and old town gates are tight for large motorhomes.",
          "Whether bedding, a gas stove and kitchen kit are included.",
        ],
      },
      {
        heading: "When to go",
        paragraphs: [
          "September to March is dry and pleasant, with December and January the busiest. The southwest monsoon (June to August) is lush but brings landslide warnings on hill roads. April and May are hot and humid on the coast but fine in Munnar.",
        ],
      },
    ],
    faqs: [
      { q: "Can you rent a campervan in Kerala?", a: "Yes. Campervans and motorhomes are listed by hosts in Kochi, Thiruvananthapuram and other cities. On Camper India you see the price per day, free kilometres and deposit before you book, and can make an offer to the host in chat." },
      { q: "Is caravan tourism allowed in Kerala?", a: "Yes. Kerala has a caravan tourism policy and caravan parks with facilities for vans. Outside those, park on private property with the owner's permission." },
      { q: "How many days do you need for Kerala by campervan?", a: "Seven days covers Kochi, Munnar, Thekkady, the backwaters and Varkala without rushing. Five days works if you skip Thekkady." },
      { q: "Can you take a campervan to Munnar?", a: "Yes, but the ghat road is narrow with buses on blind bends. Drive in daylight and use low gears on the way down." },
    ],
    updated: "2026-12-15",
  },
  {
    slug: "spiti",
    title: "Spiti Valley by campervan: route and where to park",
    seoTitle: "Spiti Valley by Campervan: Route, Permits and Where to Park",
    description:
      "Plan a Spiti Valley road trip in a campervan or caravan: the Shimla to Manali loop, where to park overnight, permits, fuel, altitude and the best season.",
    eyebrow: "Route guide · Himachal Pradesh",
    tone: "from-indigo-500 to-sky-400",
    circuitSlug: "spiti-loop",
    startCity: "Shimla",
    facts: [
      { label: "Loop", value: "Shimla to Manali via Kaza, about 780 km" },
      { label: "Ideal trip", value: "10 days" },
      { label: "Best season", value: "June to early October" },
      { label: "Highest point", value: "Kunzum La, 4,551 m" },
      { label: "Roads", value: "Mostly paved; rough stretches and water crossings near Batal" },
    ],
    intro: [
      "Spiti is a high cold desert between Himachal and Tibet: cliff-top monasteries, fossil villages and some of the highest drivable roads in the world. Doing it in a campervan means you carry your bed, stove and warm clothes everywhere, which matters in a valley with few hotels.",
      "Drive the loop clockwise, from Shimla through Kinnaur to Kaza and out over Kunzum La to Manali. You gain height slowly on the Kinnaur side, which is the best way to avoid altitude sickness.",
    ],
    route: {
      heading: "The Spiti loop, stop by stop",
      stops: [
        { name: "Shimla", note: "Stock up on food and gas. Shimla's lanes are tight for vans, so stay outside town towards Kufri." },
        { name: "Sarahan", note: "The wood-and-stone Bhimakali temple. The temple trust lets vehicles park near its guest house." },
        { name: "Sangla and Chitkul", note: "Worth the detour: Chitkul is the last village on the road to Tibet, with riverside campsites below it." },
        { name: "Kalpa", note: "Sunrise over the Kinner Kailash range. Homestays on the Roghi road have space for a van." },
        { name: "Nako", note: "A small sacred lake at 3,600 m. Sleep here to acclimatise before Spiti." },
        { name: "Tabo and Dhankar", note: "A 1,000-year-old monastery, then a monastery on a crumbling cliff above two rivers." },
        { name: "Kaza", note: "Spiti's main town and your base for Key Monastery, Kibber, Langza and Hikkim. Fill the tank here." },
        { name: "Kunzum La and Chandratal", note: "Cross the pass, then stay at the tent colony about 3 km before Chandratal. Camping on the lake shore is not allowed." },
        { name: "Atal Tunnel to Manali", note: "Through the tunnel under the Rohtang ridge and down to Manali to finish the loop." },
      ],
    },
    sections: [
      {
        heading: "Where to park a campervan in Spiti",
        paragraphs: [
          "Spiti has no formal caravan parks, so most nights you park at a homestay, a guest house or a licensed campsite. Villages are small and close-knit: ask before you park, and you will usually be offered tea.",
        ],
        list: [
          "Kaza: homestays and guest houses on the edge of town have space for a van and hot water.",
          "Chandratal: use the tent colony area before the lake. The lake shore is protected and closed to camping.",
          "Kalpa, Nako and Chitkul: homestays and riverside campsites take vans.",
          "Never park on a pasture or in a dry riverbed. Streams rise fast in the afternoon.",
          "Carry all rubbish out of the valley. Spiti has very little waste handling.",
        ],
      },
      {
        heading: "Permits, fuel and altitude",
        list: [
          "Indian travellers need no permit for the Spiti loop. Foreign nationals need an Inner Line Permit for the stretch near the Tibet border, issued in Shimla, Reckong Peo or Kaza.",
          "The Atal Tunnel needs no permit. The Rohtang Pass road above it does.",
          "Fuel up at Reckong Peo and Kaza. Kaza is the last reliable pump for about 200 km towards Manali.",
          "Spend at least one night around 3,000 m (Kalpa or Nako) before sleeping in Kaza. Headache and breathlessness that get worse mean go lower.",
          "Diesel can gel in extreme cold. Ask your host whether the van needs winter diesel or an additive late in the season.",
        ],
      },
      {
        heading: "Is your van right for Spiti?",
        paragraphs: [
          "Most compact campervans and van conversions handle the Kinnaur side and Kaza fine. The Losar–Batal–Gramphu stretch has loose rock and water crossings, so ground clearance matters more than size. Large motorhomes are better doing Shimla to Kaza and back the same way.",
        ],
      },
    ],
    faqs: [
      { q: "Can you take a campervan to Spiti Valley?", a: "Yes. The Shimla–Kaza road through Kinnaur is paved most of the way. The Kunzum La side towards Manali is rougher, with water crossings, and is open roughly June to October." },
      { q: "Do you need a permit for Spiti?", a: "Indian citizens don't. Foreign nationals need an Inner Line Permit for the border stretch in Kinnaur and Spiti." },
      { q: "Where can I park a caravan in Spiti?", a: "At homestays, guest houses and licensed campsites in Kaza, Kalpa, Nako, Chitkul, and at the tent colony before Chandratal. Ask the owner first." },
      { q: "What is the best time for Spiti by road?", a: "June to early October, when Kunzum La is open and the full loop is possible. In winter only the Kinnaur side to Kaza is reachable." },
    ],
    updated: "2026-12-15",
  },
  {
    slug: "konkan",
    title: "Mumbai to Goa by campervan on the Konkan coast",
    seoTitle: "Mumbai to Goa by Campervan: Konkan Coast Road Trip Guide",
    description:
      "Drive Mumbai to Goa by campervan along the Konkan coast: sea forts, beach villages, ferries, where to park overnight and the best time to go.",
    eyebrow: "Road trip · Maharashtra and Goa",
    tone: "from-fuchsia-500 to-orange-400",
    circuitSlug: "konkan-coast",
    startCity: "Mumbai",
    facts: [
      { label: "Distance", value: "About 600 km by highway, more on the coast road" },
      { label: "Ideal trip", value: "5 to 7 days" },
      { label: "Best season", value: "October to February" },
      { label: "Ferries", value: "A few river-mouth ferries carry vehicles" },
      { label: "Roads", value: "Good highway inland, narrow lanes on the coast" },
    ],
    intro: [
      "The Konkan coast is India's best slow road trip: sea forts, temple towns on the sand, coconut villages and fish thali in every stop. The NH66 highway gets you to Goa in a long day, but the real trip is the coastal road, hopping from beach to beach.",
      "In a campervan you can stop wherever the light is good, cook fresh fish from the morning market and sleep a few steps from the sea, at homestays and resort grounds that welcome vans.",
    ],
    route: {
      heading: "The coast road, stop by stop",
      stops: [
        { name: "Alibaug", note: "Take the Ro-Ro ferry from Mumbai to skip city traffic. Kolaba Fort is a walk across the sand at low tide." },
        { name: "Murud-Janjira", note: "An island fort that was never captured. Park at Rajpuri jetty and take a sailboat across." },
        { name: "Harihareshwar", note: "A Shiva temple on a headland with a cliff-side walking path round it." },
        { name: "Ganpatipule", note: "Beach-front temple on a long white-sand bay. MTDC resort grounds take campervans in the off-season." },
        { name: "Ratnagiri", note: "Ratnadurg fort and lighthouse. In April and May, buy Alphonso mangoes from the orchards." },
        { name: "Tarkarli and Malvan", note: "Clear water for snorkelling, Sindhudurg sea fort, and Malvani seafood. Homestays on the river side have room for a van." },
        { name: "Goa", note: "Cross into north Goa, see Fontainhas in Panaji, and head south to quieter beaches like Patnem and Palolem." },
      ],
    },
    sections: [
      {
        heading: "Where to park and sleep",
        paragraphs: [
          "The Konkan coast is friendly to vans if you ask. Homestays, MTDC resorts and beach shacks with a compound often let you park for a fee or the price of dinner.",
        ],
        list: [
          "Don't drive onto beach sand. Vans sink, and many beaches ban vehicles.",
          "Goa police discourage overnight parking on beach roads. Use a campsite, guest house or resort ground.",
          "In fishing villages, keep clear of boat ramps and net-drying areas.",
          "Carry cash. Many small villages have no card machine.",
        ],
      },
      {
        heading: "Ferries and roads",
        list: [
          "Several creek ferries (for example Dighi–Agardanda and Bagmandla–Veshvi) carry cars. Call ahead to check timings and whether your van's length fits.",
          "If a ferry is out, the inland detour via NH66 adds an hour or two.",
          "Coastal lanes are narrow, with buses and trucks. Drive in daylight and give way on bends.",
        ],
      },
      {
        heading: "When to go",
        paragraphs: [
          "October to February is calm, dry and warm. The monsoon (June to September) is green and dramatic, but seas close, some ferries stop, sea forts shut and low coastal roads can flood.",
        ],
      },
    ],
    faqs: [
      { q: "How long does it take to drive Mumbai to Goa?", a: "About 10 to 12 hours on NH66 for roughly 600 km. On the coastal road with stops, plan 5 to 7 days." },
      { q: "Can I take a campervan on the Konkan ferries?", a: "Many creek ferries carry cars and small vans. Larger motorhomes may not fit, so check with the ferry operator before you go." },
      { q: "Where can I park a campervan in Goa?", a: "At campsites, guest houses and resorts with parking. Overnight parking on beach roads is discouraged." },
      { q: "Can I rent a campervan in Mumbai for a Goa trip?", a: "Yes. Hosts list campervans in Mumbai and Pune on Camper India. Compare the free kilometres per day, since the coast road adds distance." },
    ],
    updated: "2026-12-15",
  },
  {
    slug: "rajasthan",
    title: "Rajasthan road trip by campervan",
    seoTitle: "Rajasthan by Campervan: Road Trip Route, Desert Camps and Tips",
    description:
      "Plan a Rajasthan road trip in a campervan: Jaipur, Pushkar, Jodhpur, Jaisalmer and Udaipur, with a night on the dunes, where to park and the best season.",
    eyebrow: "Road trip · Rajasthan",
    tone: "from-amber-500 to-rose-500",
    circuitSlug: "rajasthan-heritage",
    startCity: "Jaipur",
    facts: [
      { label: "Loop", value: "Jaipur to Udaipur via Jaisalmer, about 1,450 km" },
      { label: "Ideal trip", value: "10 days" },
      { label: "Best season", value: "October to March" },
      { label: "Start from", value: "Jaipur, or Delhi (about 280 km away)" },
      { label: "Roads", value: "Long, straight highways; narrow old-city lanes" },
    ],
    intro: [
      "Rajasthan was made for a road trip: wide highways, huge skies, a fort on every hill and dhabas every few kilometres. A campervan lets you sleep under desert stars outside Jaisalmer and still wake up near a palace.",
      "The classic route runs from Jaipur to Pushkar and Jodhpur, out west to Jaisalmer and the Thar dunes, then south through the Aravallis to Ranakpur, Kumbhalgarh and the lakes of Udaipur.",
    ],
    route: {
      heading: "The heritage loop, stop by stop",
      stops: [
        { name: "Jaipur", note: "Amber Fort at opening time, then Hawa Mahal. Park outside the old city and take an auto in." },
        { name: "Pushkar", note: "A holy lake ringed by ghats. Desert camps on the edge of town have space for vans." },
        { name: "Jodhpur", note: "Mehrangarh fort over the blue city. Old-city lanes are too narrow for vans." },
        { name: "Jaisalmer", note: "A living golden fort where people still live inside the walls. Kuldhara's abandoned village is nearby." },
        { name: "Sam or Khuri dunes", note: "Spend a night in the Thar. Desert camps let vans park inside their compound." },
        { name: "Ranakpur and Kumbhalgarh", note: "A marble Jain temple of 1,444 carved pillars, then a fort with one of the world's longest walls." },
        { name: "Udaipur", note: "Finish with a boat on Lake Pichola at golden hour." },
      ],
    },
    sections: [
      {
        heading: "Where to park and sleep",
        paragraphs: [
          "Heritage hotels, havelis with courtyards and desert camps are the best overnight spots. Highway dhabas often let you park overnight if you eat there, but they are noisy with trucks.",
        ],
        list: [
          "Park outside old cities (Jaipur, Jodhpur, Jaisalmer) and use autos. The lanes are too narrow and crowded for vans.",
          "In the desert, stay inside a camp's compound rather than alone on the dunes.",
          "Carry extra water. Long stretches in the west have few towns.",
        ],
      },
      {
        heading: "When to go",
        paragraphs: [
          "October to March. Days are warm and nights in the desert drop close to freezing, so pack layers and a heavy blanket. April to June regularly passes 45°C, which is hard on people and van fridges alike.",
        ],
      },
      {
        heading: "Road tips for a campervan",
        list: [
          "Avoid driving after dark on rural highways: camels, cattle and unlit tractors.",
          "Fuel stations are frequent on national highways but sparse west of Jaisalmer. Fill up before heading to the dunes.",
          "Keep FASTag topped up for the expressways and national highways.",
        ],
      },
    ],
    faqs: [
      { q: "Is Rajasthan good for a campervan trip?", a: "Yes. Highways are good, distances are long but easy, and desert camps, heritage hotels and dhabas give you places to park." },
      { q: "How many days do you need for Rajasthan by road?", a: "Ten days covers Jaipur, Pushkar, Jodhpur, Jaisalmer and Udaipur. A week works if you skip Jaisalmer." },
      { q: "Can you camp in the Thar desert in a campervan?", a: "Yes, at desert camps near Sam and Khuri that let vans park inside their compound. Avoid camping alone far from a camp." },
      { q: "Can I rent a campervan in Jaipur or Delhi?", a: "Yes. Hosts list campervans in Jaipur, Delhi and other cities on Camper India, with the price per day, free kilometres and deposit shown up front." },
    ],
    updated: "2026-12-15",
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
