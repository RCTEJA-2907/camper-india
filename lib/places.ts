// Rough coordinates for cities where vans are listed or circuits start, so we can say
// "this van is 40 km from the start of the circuit" without a maps API.
export const CITY_COORDS: Record<string, [number, number]> = {
  manali: [32.2396, 77.1887], shimla: [31.1048, 77.1734], chandigarh: [30.7333, 76.7794], delhi: [28.6139, 77.209],
  "new delhi": [28.6139, 77.209], leh: [34.1526, 77.5771], srinagar: [34.0837, 74.7973], dehradun: [30.3165, 78.0322],
  rishikesh: [30.0869, 78.2676], jaipur: [26.9124, 75.7873], udaipur: [24.5854, 73.7125], jodhpur: [26.2389, 73.0243],
  jaisalmer: [26.9157, 70.9083], ahmedabad: [23.0225, 72.5714], mumbai: [19.076, 72.8777], pune: [18.5204, 73.8567],
  goa: [15.4909, 73.8278], panaji: [15.4909, 73.8278], mangaluru: [12.9141, 74.856], mangalore: [12.9141, 74.856],
  bengaluru: [12.9716, 77.5946], bangalore: [12.9716, 77.5946], mysuru: [12.2958, 76.6394], kochi: [9.9312, 76.2673],
  trivandrum: [8.5241, 76.9366], thiruvananthapuram: [8.5241, 76.9366], chennai: [13.0827, 80.2707],
  hyderabad: [17.385, 78.4867], kolkata: [22.5726, 88.3639], guwahati: [26.1445, 91.7362], shillong: [25.5788, 91.8933],
  gangtok: [27.3389, 88.6065], siliguri: [26.7271, 88.3953], bhubaneswar: [20.2961, 85.8245],
};

export function cityCoords(city: string): [number, number] | null {
  return CITY_COORDS[city.trim().toLowerCase()] ?? null;
}

/** Great-circle distance in km. Roads in the hills are longer, so treat it as "as the crow flies". */
export function haversineKm([lat1, lng1]: [number, number], [lat2, lng2]: [number, number]): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(a)));
}
