// Sample trip stories for the seed. Videos are public YouTube travel videos, embedded the way YouTube allows.
export interface StorySeed {
  author: "ananya" | "rohan" | "meera" | "arjun" | "priya" | "vikram" | "sara";
  title: string;
  excerpt: string;
  body: string;
  circuit?: string;
  van?: number; // index into the seed vans
  tripDays: number;
  tripAgo: number; // days ago the trip started
  daysAgo: number; // days ago the story was posted
  cheers: number;
  videoIds?: string[];
  cover?: { kind: "outside" | "camp" | "inside"; theme: "himalaya" | "ladakh" | "goa" | "rajasthan" | "kerala" | "northeast" };
}

export const SEED_STORIES: StorySeed[] = [
  {
    author: "ananya",
    title: "The moon lake, a diesel heater and five days in Spiti",
    excerpt: "We drove out of Manali at 5 AM, through the Atal Tunnel, and by lunch the world had turned into a cold desert. Here's how our first campervan trip went.",
    circuit: "spiti-loop", van: 0, tripDays: 5, tripAgo: 60, daysAgo: 52, cheers: 6,
    cover: { kind: "camp", theme: "ladakh" },
    body: `We drove out of Manali at 5 AM, through the Atal Tunnel, and by lunch the world had turned into a cold desert. Neither of us had driven a campervan before, and Arjun spent twenty minutes walking us through the heater, the water pump and the gas, which turned out to be the most useful twenty minutes of the trip.

## Day 1–2: Chandratal and Kunzum La

The road from Gramphu to Batal is everything people warn you about: rocks, streams across the road, and trucks that need the whole width. We went slowly and crossed the water before noon, as everyone told us to. The tent colony at Chandratal was full of bikers, so we slept in the van with the heater on low and woke up to frost on the windows.

Walking around the lake at sunrise was the moment the whole trip made sense.

## Day 3–4: Kaza, Key and Langza

Kaza was our base. We filled up on diesel (the last pump for a long way), then did Key Monastery in the morning and Langza in the afternoon. A grandmother in Langza showed us a fossil from her field and refused to take any money for tea.

This guide helped us plan the whole route. It's worth watching before you go:

https://www.youtube.com/watch?v=PSENCyLjgHs

## What I'd tell a first-timer

Take two extra days. Spiti is not a place to rush, and the altitude will slow you down anyway. Carry cash, download offline maps, and pick a van with a proper heater. October nights went to minus five.`,
  },
  {
    author: "rohan",
    title: "Desert nights in a motorhome: Jaipur to the Sam dunes",
    excerpt: "Five of us, one 7-metre motorhome with a hot shower, and the whole Thar desert. A road trip through forts and dunes.",
    circuit: "rajasthan-heritage", van: 2, tripDays: 5, tripAgo: 30, daysAgo: 22, cheers: 4,
    videoIds: ["jQA8yO_tN1M"],
    cover: { kind: "outside", theme: "rajasthan" },
    body: `I'd seen this video of a small camper van crossing the desert from Jaisalmer to Jodhpur (it's at the top of this post) and decided we had to do it, only bigger. Vikram's motorhome sleeps six, has a real toilet and shower, and still feels like camping.

## Jaipur and Pushkar

We picked up the van in Jaipur and did Amber Fort at opening time. Old Jaipur is not built for a 7-metre vehicle, so we parked outside the walls and took autos to Hawa Mahal. Pushkar was the first night in the van: a desert camp let us park inside their compound for ₹500.

## Jodhpur to Jaisalmer

Long, straight, empty highway. We passed more camels than cars. Mehrangarh at golden hour is the most dramatic fort I've seen. In Jaisalmer, people actually live inside the fort, and someone's grandmother sold us the best kachori of the trip.

## Sam dunes

We drove out to Kuldhara, the abandoned village, then to Sam for sunset. That night we sat on the roof with chai and counted shooting stars until we gave up. Then a hot shower in the middle of the desert. Unbeatable.

Next time we'll do the southern half: Ranakpur, Kumbhalgarh and Udaipur, and finish the trail.`,
  },
  {
    author: "meera",
    title: "Backwaters with two kids and an AC camper",
    excerpt: "Everyone said a campervan trip with a 5-year-old and an 8-year-old was a bad idea. Here's the Kerala loop that proved them wrong.",
    circuit: "kerala-backwaters", van: 1, tripDays: 4, tripAgo: 108, daysAgo: 100, cheers: 5,
    cover: { kind: "inside", theme: "kerala" },
    body: `Everyone said a campervan trip with a 5-year-old and an 8-year-old was a bad idea. They were wrong, mostly because the kids thought the bunk beds were the best thing that had ever happened to them.

## Munnar and Thekkady

Priya's camper has AC, which matters more than you'd think in Kerala. We climbed to Munnar on the first day. The ghat road is slow, so leave early. A tea estate let us park the van on a slope over the gardens. The kids spotted three Nilgiri tahr at Eravikulam and talked about nothing else for a day.

## Kumarakom and Alleppey

We parked at a homestay near Punnamada and took a day houseboat into the narrow canals. Lunch on the boat was karimeen fried in banana leaf. My son ate two.

## Varkala and Kovalam

We ended at Varkala's cliff cafés and a final swim at Kovalam. Eight stops in four days is a lot, but Kerala distances are short. Our first circuit badge too!

Tip for parents: pack a small foldable potty, and plan one stop every two hours. The van fridge full of tender coconut water saved us.`,
  },
  {
    author: "ananya",
    title: "A pop-top for two from South Goa to Gokarna",
    excerpt: "Three days, two people and the smallest camper on the platform. The Konkan coast is made for this.",
    circuit: "konkan-coast", van: 3, tripDays: 3, tripAgo: 72, daysAgo: 66, cheers: 3,
    cover: { kind: "outside", theme: "goa" },
    body: `Sara's little pop-top is the opposite of a motorhome: you can park it anywhere, and Goa's beach lanes reward that.

## Fontainhas and Palolem

We started with breakfast in Fontainhas, among the yellow and blue Portuguese houses, then drove south to Palolem. In season, Palolem's lanes are jammed, so we parked at Patnem and walked along the beach.

## Over the border to Gokarna

Gokarna is two hours from Palolem and feels like Goa twenty years ago. We parked near Kudle beach and walked the cliff trail to Om, Half Moon and Paradise beach. The pop-top roof bed with the sea breeze coming through the mesh was the best sleep of the year.

Next time: start in Mumbai and do the whole Konkan road, with the sea forts.`,
  },
  {
    author: "arjun",
    title: "A host's notes: driving a campervan on Himalayan roads",
    excerpt: "I've handed my van over to more than a hundred renters heading into Spiti and Lahaul. Here's what I tell every one of them.",
    circuit: "spiti-loop", van: 0, tripDays: 10, tripAgo: 200, daysAgo: 140, cheers: 7,
    cover: { kind: "outside", theme: "himalaya" },
    body: `I've handed my van over to more than a hundred renters heading into Spiti and Lahaul. Here's what I tell every one of them.

## Before you leave

Check the weather at Kunzum La, not in Manali. Download offline maps. Fill the water tank and the diesel tank, every time you see a pump.

## On the road

Use low gears downhill and never ride the brakes on long descents. Vehicles going uphill have right of way. Honk at blind corners. Cross streams in the morning, when the snowmelt is lower.

## Altitude

Sleep low on the first nights: Kalpa or Nako before Kaza. Drink much more water than you think you need. If anyone gets a bad headache that won't go away, go down. Don't push on.

## At camp

Park level, chock the wheels, and run the heater on low with a window cracked open. Take every bit of rubbish back with you. Spiti has no way of dealing with it.

The mountains will be there next year. Drive like you want to come back.`,
  },
];
