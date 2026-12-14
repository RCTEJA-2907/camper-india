// Vans and builds that businesses with unclaimed pages have posted on their OWN YouTube channel or
// Instagram account, shown through the official embeds with a credit and link back (see builder_embeds).
// Every entry was checked (2026-12-14) to come from the business's own account: a YouTube channel their
// website links to or that carries their name (confirmed with YouTube's oEmbed author), or a post on
// their own Instagram profile. Reviews by vloggers and customers' posts were left out. Never add someone else's video of their van, and never copy the media.
//
// kind "youtube": ref = the video id (youtube.com/watch?v=<ref>)
// kind "instagram": ref = the post or reel shortcode (instagram.com/p/<ref>)

/** @type {Record<string, { kind: "youtube" | "instagram", ref: string, title: string, author: string }[]>} */
export const PREFILL_EMBEDS = {
  "motorhome-adventures": [
    {kind: "youtube", ref: "o0RZ-hsyXEw", title: "Eleonora, a Tata Winger luxury lounger", author: "Motorhome Adventures"},
    {kind: "youtube", ref: "TmsIzRdsRY0", title: "A compact caravan designed for the Northeast", author: "Motorhome Adventures"},
    {kind: "instagram", ref: "DQ9COfiEvzg", title: "Rogue, a Bolero 4WD flatbed hardtop caravan", author: "@motorhomeadventures"},
    {kind: "instagram", ref: "CxiT5lAS7NY", title: "4x4 Tempo Traveller caravan with two expanding decks", author: "@motorhomeadventures"},
  ],
  "motohom": [
    {kind: "youtube", ref: "vpA8VXVgzRg", title: "Motohom caravan experience in Bengaluru", author: "Motohom Caravans"},
    {kind: "youtube", ref: "g85N6p6TNis", title: "Inside the 8-seater T5 caravan", author: "Motohom Caravans"},
    {kind: "instagram", ref: "Dgzwn1XoSCr", title: "Caravan holidays across Maharashtra", author: "@motohom.caravans"},
  ],
  "caravanit": [
    {kind: "youtube", ref: "Fgw0OG9pY9s", title: "CaravanIT's luxury smart caravan", author: "CaravanIT"},
    {kind: "youtube", ref: "qO5ukeY23OU", title: "A fully loaded luxury caravan to rent", author: "CaravanIT"},
    {kind: "instagram", ref: "DgVHwbzSb30", title: "Their luxury caravan, inside and out", author: "@caravanit"},
  ],
  "first-call-trip": [
    {kind: "youtube", ref: "rBhKc9Y3uJg", title: "6-seater motorhome with a queen bed", author: "Motorhome Hire India"},
    {kind: "youtube", ref: "b8MeUATsga0", title: "8-seater caravan with toilet and kitchen", author: "Motorhome Hire India"},
    {kind: "youtube", ref: "jCUNY-Z0PuA", title: "5-seater caravan with recliners and sofa bed", author: "Motorhome Hire India"},
  ],
  "vahn": [
    {kind: "youtube", ref: "Ad9flbe129w", title: "Courser, a bespoke motorhome", author: "Vahn"},
    {kind: "youtube", ref: "h6AEgHi8pWo", title: "A tiny, versatile caravan", author: "Vahn"},
    {kind: "youtube", ref: "zCzqM8BHP64", title: "The Roller caravan", author: "Vahn"},
    {kind: "instagram", ref: "DgCOe8qimYW", title: "Vahn, makers of mobile things", author: "@travelwithvahn"},
  ],
  "azad-automotive": [
    {kind: "youtube", ref: "VRAs6ILAqo8", title: "Voyager camper and motorhome", author: "Azad Automotive Customs"},
    {kind: "youtube", ref: "WryezLHK2hw", title: "Force T-2 Traveller campervan", author: "Azad Automotive Customs"},
    {kind: "instagram", ref: "Dbxa9jOtQ9q", title: "The Sprinter Pop-Up camper", author: "@azad_automotive_customs"},
    {kind: "instagram", ref: "DUSYgvVEmF2", title: "Voyager Royale", author: "@azad_automotive_customs"},
  ],
  "earthcamper": [
    {kind: "youtube", ref: "Kpv0YFS-_2k", title: "Campervan build and tour", author: "Wild Outdoors (EarthCamper)"},
    {kind: "youtube", ref: "bQ1g63QE1is", title: "8 campervan conversions", author: "Wild Outdoors (EarthCamper)"},
    {kind: "instagram", ref: "DWZuPcsEzH7", title: "A bed that folds away in seconds", author: "@earth_camper"},
    {kind: "instagram", ref: "DWVqpzviaIl", title: "A full kitchen in a small campervan", author: "@earth_camper"},
  ],
  "ojes": [
    {kind: "youtube", ref: "kLPY-XANxnU", title: "The Statesman caravan", author: "OJES Designs"},
    {kind: "youtube", ref: "ZCy5lEEfwuE", title: "Crosscountry 4020 T2", author: "OJES Designs"},
    {kind: "instagram", ref: "Dg7axr5BWyl", title: "The Statesman RV", author: "@ojesdesigns"},
    {kind: "instagram", ref: "DcKqvxEtBRo", title: "Custom Force Urbania", author: "@ojesdesigns"},
  ],
  "kalapuraparambil": [
    {kind: "youtube", ref: "QMc0DPaMI4w", title: "Force Traveller caravan, a house on wheels", author: "Kalapuraparambil Automobiles"},
    {kind: "youtube", ref: "co68F7ut88k", title: "A caravan for travelling around India", author: "Kalapuraparambil Automobiles"},
    {kind: "youtube", ref: "JGmTOTDj7x8", title: "Their caravans and tour vehicles", author: "Kalapuraparambil Automobiles"},
    {kind: "instagram", ref: "DgznqDZztj1", title: "Premium Force Urbania modifications", author: "@kalapuraparambil_automobiles_"},
  ],
  "jcbl": [
    {kind: "youtube", ref: "9kKVq9fKul8", title: "JCBL luxury motorhome", author: "JCBL Limited"},
    {kind: "youtube", ref: "G-GnHs14yg0", title: "Villa Mobilay motorhome", author: "JCBL Limited"},
    {kind: "instagram", ref: "DgccZM_QJuj", title: "Home comforts on the road", author: "@jcbl_limited"},
  ],
  "camperwheel": [
    {kind: "instagram", ref: "DfWylFgMBx7", title: "13-seater premium caravan", author: "@camperwheelofficial"},
  ],
  "carawander": [
    {kind: "instagram", ref: "Df34p9sHsQd", title: "A caravan trip through Rajasthan", author: "@carawander_official"},
    {kind: "instagram", ref: "DgJx50jBuJV", title: "On the road with Carawander", author: "@carawander_official"},
  ],
  "carvaa": [
    {kind: "youtube", ref: "W45cJSFpvhs", title: "Exploring India in their caravans", author: "Carvaa Travelers"},
    {kind: "youtube", ref: "et32RvO4YFc", title: "Their revamped caravan interior", author: "Carvaa Travelers"},
    {kind: "instagram", ref: "CnmoPYTqcn2", title: "Their caravan in the snow", author: "@carvaa.india"},
  ],
  "my-rolling-homes": [
    {kind: "youtube", ref: "TDr-52cVG1M", title: "Full walkthrough of The Explorer", author: "The Lazy Nomads (My Rolling Homes)"},
  ],
  "roadhouse": [
    {kind: "instagram", ref: "Chte45-LN6E", title: "Life in a Roadhouse campervan", author: "@theroadhouse.in"},
  ],
  "rv-rentals": [
    {kind: "youtube", ref: "Puxd0pE1ka4", title: "Their ultra-luxury caravan", author: "RV Rentals"},
    {kind: "youtube", ref: "JFnwPFCvDmc", title: "A new caravan joins the fleet", author: "RV Rentals"},
    {kind: "youtube", ref: "-M85uH7YW60", title: "A small caravan on the Tata Yodha", author: "RV Rentals"},
  ],
  "frontlines-caravan": [
    {kind: "youtube", ref: "5MjnXYUrPzY", title: "Frontline's Caravan", author: "Frontline's Caravan"},
    {kind: "youtube", ref: "6kX8-2KmRcU", title: "Their home on wheels", author: "Frontline's Caravan"},
  ],
};
