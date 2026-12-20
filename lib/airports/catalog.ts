export type GlobalAirport = {
  code: string;
  city: string;
  country: string;
  name: string;
  region: "Asia" | "Europe" | "North America" | "South America" | "Middle East & Africa" | "Oceania";
  lat: number;
  lon: number;
};

/**
 * Global commercial airport directory spanning all 6 inhabited continents with real
 * IATA codes and WGS84 coordinates (used for route mapping, great-circle distance,
 * and dynamic flight duration/pricing).
 */
export const GLOBAL_AIRPORTS: readonly GlobalAirport[] = [
  // Philippines & Southeast Asia
  { code: "MNL", city: "Manila", country: "Philippines", name: "Ninoy Aquino International", region: "Asia", lat: 14.5086, lon: 121.0194 },
  { code: "CEB", city: "Cebu", country: "Philippines", name: "Mactan-Cebu International", region: "Asia", lat: 10.3075, lon: 123.9794 },
  { code: "DVO", city: "Davao", country: "Philippines", name: "Francisco Bangoy International", region: "Asia", lat: 7.1255, lon: 125.6458 },
  { code: "CRK", city: "Clark", country: "Philippines", name: "Clark International", region: "Asia", lat: 15.186, lon: 120.5603 },
  { code: "SIN", city: "Singapore", country: "Singapore", name: "Changi Airport", region: "Asia", lat: 1.3644, lon: 103.9915 },
  { code: "BKK", city: "Bangkok", country: "Thailand", name: "Suvarnabhumi Airport", region: "Asia", lat: 13.69, lon: 100.7501 },
  { code: "KUL", city: "Kuala Lumpur", country: "Malaysia", name: "Kuala Lumpur International", region: "Asia", lat: 2.7456, lon: 101.7072 },
  { code: "CGK", city: "Jakarta", country: "Indonesia", name: "Soekarno-Hatta International", region: "Asia", lat: -6.1256, lon: 106.6559 },
  { code: "DPS", city: "Bali", country: "Indonesia", name: "Ngurah Rai International", region: "Asia", lat: -8.7482, lon: 115.1672 },
  { code: "SGN", city: "Ho Chi Minh City", country: "Vietnam", name: "Tan Son Nhat International", region: "Asia", lat: 10.8188, lon: 106.6519 },
  { code: "HAN", city: "Hanoi", country: "Vietnam", name: "Noi Bai International", region: "Asia", lat: 21.2212, lon: 105.8072 },

  // East & South Asia
  { code: "NRT", city: "Tokyo", country: "Japan", name: "Narita International", region: "Asia", lat: 35.7647, lon: 140.3864 },
  { code: "HND", city: "Tokyo Haneda", country: "Japan", name: "Haneda Airport", region: "Asia", lat: 35.5494, lon: 139.7798 },
  { code: "KIX", city: "Osaka", country: "Japan", name: "Kansai International", region: "Asia", lat: 34.4347, lon: 135.244 },
  { code: "ICN", city: "Seoul", country: "South Korea", name: "Incheon International", region: "Asia", lat: 37.4602, lon: 126.4407 },
  { code: "HKG", city: "Hong Kong", country: "Hong Kong", name: "Hong Kong International", region: "Asia", lat: 22.308, lon: 113.9185 },
  { code: "TPE", city: "Taipei", country: "Taiwan", name: "Taoyuan International", region: "Asia", lat: 25.0777, lon: 121.2328 },
  { code: "PVG", city: "Shanghai", country: "China", name: "Pudong International", region: "Asia", lat: 31.1443, lon: 121.8083 },
  { code: "PEK", city: "Beijing", country: "China", name: "Beijing Capital International", region: "Asia", lat: 40.0799, lon: 116.6031 },
  { code: "DEL", city: "New Delhi", country: "India", name: "Indira Gandhi International", region: "Asia", lat: 28.5562, lon: 77.1 },
  { code: "BOM", city: "Mumbai", country: "India", name: "Chhatrapati Shivaji International", region: "Asia", lat: 19.0896, lon: 72.8656 },

  // Middle East & Africa
  { code: "DXB", city: "Dubai", country: "United Arab Emirates", name: "Dubai International", region: "Middle East & Africa", lat: 25.2532, lon: 55.3657 },
  { code: "DOH", city: "Doha", country: "Qatar", name: "Hamad International", region: "Middle East & Africa", lat: 25.2731, lon: 51.6081 },
  { code: "AUH", city: "Abu Dhabi", country: "United Arab Emirates", name: "Zayed International", region: "Middle East & Africa", lat: 24.433, lon: 54.6511 },
  { code: "RUH", city: "Riyadh", country: "Saudi Arabia", name: "King Khalid International", region: "Middle East & Africa", lat: 24.9576, lon: 46.6988 },
  { code: "IST", city: "Istanbul", country: "Turkey", name: "Istanbul Airport", region: "Middle East & Africa", lat: 41.2753, lon: 28.7519 },
  { code: "CAI", city: "Cairo", country: "Egypt", name: "Cairo International", region: "Middle East & Africa", lat: 30.1219, lon: 31.4056 },
  { code: "JNB", city: "Johannesburg", country: "South Africa", name: "O.R. Tambo International", region: "Middle East & Africa", lat: -26.1367, lon: 28.2411 },
  { code: "CPT", city: "Cape Town", country: "South Africa", name: "Cape Town International", region: "Middle East & Africa", lat: -33.9715, lon: 18.6021 },
  { code: "NBO", city: "Nairobi", country: "Kenya", name: "Jomo Kenyatta International", region: "Middle East & Africa", lat: -1.3192, lon: 36.9278 },
  { code: "CMN", city: "Casablanca", country: "Morocco", name: "Mohammed V International", region: "Middle East & Africa", lat: 33.3675, lon: -7.5899 },

  // Europe
  { code: "LHR", city: "London", country: "United Kingdom", name: "Heathrow Airport", region: "Europe", lat: 51.47, lon: -0.4543 },
  { code: "CDG", city: "Paris", country: "France", name: "Charles de Gaulle", region: "Europe", lat: 49.0097, lon: 2.5479 },
  { code: "FRA", city: "Frankfurt", country: "Germany", name: "Frankfurt Airport", region: "Europe", lat: 50.0379, lon: 8.5622 },
  { code: "AMS", city: "Amsterdam", country: "Netherlands", name: "Schiphol Airport", region: "Europe", lat: 52.3105, lon: 4.7683 },
  { code: "MAD", city: "Madrid", country: "Spain", name: "Adolfo Suárez Madrid-Barajas", region: "Europe", lat: 40.4983, lon: -3.5676 },
  { code: "BCN", city: "Barcelona", country: "Spain", name: "Josep Tarradellas Barcelona-El Prat", region: "Europe", lat: 41.2974, lon: 2.0833 },
  { code: "FCO", city: "Rome", country: "Italy", name: "Leonardo da Vinci-Fiumicino", region: "Europe", lat: 41.8003, lon: 12.2389 },
  { code: "MXP", city: "Milan", country: "Italy", name: "Milano Malpensa", region: "Europe", lat: 45.6301, lon: 8.7255 },
  { code: "ZRH", city: "Zurich", country: "Switzerland", name: "Zurich Airport", region: "Europe", lat: 47.4647, lon: 8.5492 },
  { code: "VIE", city: "Vienna", country: "Austria", name: "Vienna International", region: "Europe", lat: 48.1103, lon: 16.5697 },
  { code: "CPH", city: "Copenhagen", country: "Denmark", name: "Copenhagen Airport", region: "Europe", lat: 55.618, lon: 12.6508 },
  { code: "ARN", city: "Stockholm", country: "Sweden", name: "Stockholm Arlanda", region: "Europe", lat: 59.6498, lon: 17.9238 },
  { code: "DUB", city: "Dublin", country: "Ireland", name: "Dublin Airport", region: "Europe", lat: 53.4264, lon: -6.2499 },
  { code: "LIS", city: "Lisbon", country: "Portugal", name: "Humberto Delgado", region: "Europe", lat: 38.7742, lon: -9.1342 },
  { code: "ATH", city: "Athens", country: "Greece", name: "Athens International", region: "Europe", lat: 37.9364, lon: 23.9445 },

  // North America
  { code: "JFK", city: "New York", country: "United States", name: "John F. Kennedy International", region: "North America", lat: 40.6413, lon: -73.7781 },
  { code: "LAX", city: "Los Angeles", country: "United States", name: "Los Angeles International", region: "North America", lat: 33.9416, lon: -118.4085 },
  { code: "SFO", city: "San Francisco", country: "United States", name: "San Francisco International", region: "North America", lat: 37.6213, lon: -122.379 },
  { code: "ORD", city: "Chicago", country: "United States", name: "O'Hare International", region: "North America", lat: 41.9742, lon: -87.9073 },
  { code: "MIA", city: "Miami", country: "United States", name: "Miami International", region: "North America", lat: 25.7959, lon: -80.287 },
  { code: "SEA", city: "Seattle", country: "United States", name: "Seattle-Tacoma International", region: "North America", lat: 47.4502, lon: -122.3088 },
  { code: "DFW", city: "Dallas", country: "United States", name: "Dallas/Fort Worth International", region: "North America", lat: 32.8998, lon: -97.0403 },
  { code: "YYZ", city: "Toronto", country: "Canada", name: "Toronto Pearson International", region: "North America", lat: 43.6777, lon: -79.6248 },
  { code: "YVR", city: "Vancouver", country: "Canada", name: "Vancouver International", region: "North America", lat: 49.1967, lon: -123.1815 },
  { code: "MEX", city: "Mexico City", country: "Mexico", name: "Benito Juárez International", region: "North America", lat: 19.4363, lon: -99.0721 },
  { code: "CUN", city: "Cancún", country: "Mexico", name: "Cancún International", region: "North America", lat: 21.0365, lon: -86.8771 },

  // South America
  { code: "BOG", city: "Bogotá", country: "Colombia", name: "El Dorado International", region: "South America", lat: 4.7016, lon: -74.1469 },
  { code: "LIM", city: "Lima", country: "Peru", name: "Jorge Chávez International", region: "South America", lat: -12.0219, lon: -77.1143 },
  { code: "GRU", city: "São Paulo", country: "Brazil", name: "Guarulhos International", region: "South America", lat: -23.4356, lon: -46.4731 },
  { code: "GIG", city: "Rio de Janeiro", country: "Brazil", name: "Galeão International", region: "South America", lat: -22.8099, lon: -43.2505 },
  { code: "EZE", city: "Buenos Aires", country: "Argentina", name: "Ministro Pistarini International", region: "South America", lat: -34.8222, lon: -58.5358 },
  { code: "SCL", city: "Santiago", country: "Chile", name: "Arturo Merino Benítez", region: "South America", lat: -33.393, lon: -70.7858 },
  { code: "PTY", city: "Panama City", country: "Panama", name: "Tocumen International", region: "South America", lat: 9.0714, lon: -79.3835 },

  // Oceania
  { code: "SYD", city: "Sydney", country: "Australia", name: "Sydney Kingsford Smith", region: "Oceania", lat: -33.9399, lon: 151.1753 },
  { code: "MEL", city: "Melbourne", country: "Australia", name: "Melbourne Tullamarine", region: "Oceania", lat: -37.669, lon: 144.841 },
  { code: "BNE", city: "Brisbane", country: "Australia", name: "Brisbane Airport", region: "Oceania", lat: -27.3942, lon: 153.1218 },
  { code: "PER", city: "Perth", country: "Australia", name: "Perth Airport", region: "Oceania", lat: -31.9385, lon: 115.9672 },
  { code: "AKL", city: "Auckland", country: "New Zealand", name: "Auckland Airport", region: "Oceania", lat: -37.0082, lon: 174.785 },
];

const BY_CODE = new Map(GLOBAL_AIRPORTS.map((a) => [a.code, a]));

export function findGlobalAirport(codeOrCity: string | undefined): GlobalAirport | undefined {
  if (!codeOrCity) return undefined;
  const q = codeOrCity.trim();
  if (!q) return undefined;
  const byCode = BY_CODE.get(q.toUpperCase());
  if (byCode) return byCode;
  const lower = q.toLowerCase();
  return (
    GLOBAL_AIRPORTS.find((a) => a.city.toLowerCase() === lower) ??
    GLOBAL_AIRPORTS.find(
      (a) =>
        a.city.toLowerCase().includes(lower) ||
        a.country.toLowerCase().includes(lower)
    )
  );
}

/** Searches global airports by IATA code, city, country, airport name, or region. */
export function searchGlobalAirports(
  query: string,
  extra: readonly { code: string; city: string }[] = [],
  limit = 12
): GlobalAirport[] {
  const merged = [...GLOBAL_AIRPORTS];
  for (const e of extra) {
    const code = e.code.toUpperCase();
    if (!BY_CODE.has(code)) {
      merged.push({
        code,
        city: e.city,
        country: "Network",
        name: `${e.city} Airport`,
        region: "Asia",
        lat: 14.5,
        lon: 121.0,
      });
    }
  }
  const q = query.trim().toLowerCase();
  if (!q) return merged.slice(0, limit);

  return merged
    .map((a) => {
      const code = a.code.toLowerCase();
      const city = a.city.toLowerCase();
      const country = a.country.toLowerCase();
      const name = a.name.toLowerCase();
      let score = 0;
      if (code === q) score = 100;
      else if (code.startsWith(q)) score = 85;
      else if (city === q) score = 80;
      else if (city.startsWith(q)) score = 70;
      else if (country.startsWith(q)) score = 55;
      else if (city.includes(q)) score = 45;
      else if (country.includes(q) || name.includes(q)) score = 30;
      else if (a.region.toLowerCase().includes(q)) score = 20;
      return { airport: a, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.airport.city.localeCompare(b.airport.city))
    .slice(0, limit)
    .map((x) => x.airport);
}

/** Great-circle Haversine distance in kilometers between two coordinates. */
export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(s))));
}

/** Realistic jetliner block time in minutes (taxi/climb + ~830 km/h cruise + stopover if ultra-long). */
export function estimateFlightMinutes(km: number): { minutes: number; stops: number } {
  const stops = km > 12_500 ? 1 : 0;
  const cruiseMin = Math.round((km / 830) * 60);
  const overhead = 40 + stops * 95;
  return { minutes: Math.max(55, cruiseMin + overhead), stops };
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round((totalMinutes % 60) / 5) * 5;
  if (m === 60) return `${h + 1}h 00m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}
