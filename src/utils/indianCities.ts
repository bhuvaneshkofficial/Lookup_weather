import type { LocationSuggestion } from '../types/weather.ts';

export const QUICK_INDIAN_CITIES = [
  'Chennai',
  'Bengaluru',
  'Mumbai',
  'Vellore',
  'Hyderabad',
  'Delhi',
];

export const INDIAN_CITY_DIRECTORY: Array<LocationSuggestion & { aliases?: string[] }> = [
  { id: 'in-chennai', name: 'Chennai', region: 'Tamil Nadu', country: 'India', label: 'Chennai, Tamil Nadu', lat: 13.0827, lon: 80.2707, aliases: ['madras'] },
  { id: 'in-bengaluru', name: 'Bengaluru', region: 'Karnataka', country: 'India', label: 'Bengaluru, Karnataka', lat: 12.9716, lon: 77.5946, aliases: ['bangalore', 'blr'] },
  { id: 'in-mumbai', name: 'Mumbai', region: 'Maharashtra', country: 'India', label: 'Mumbai, Maharashtra', lat: 19.076, lon: 72.8777, aliases: ['bombay'] },
  { id: 'in-vellore', name: 'Vellore', region: 'Tamil Nadu', country: 'India', label: 'Vellore, Tamil Nadu', lat: 12.9165, lon: 79.1325, aliases: ['vit'] },
  { id: 'in-hyderabad', name: 'Hyderabad', region: 'Telangana', country: 'India', label: 'Hyderabad, Telangana', lat: 17.385, lon: 78.4867, aliases: ['hyd'] },
  { id: 'in-delhi', name: 'New Delhi', region: 'Delhi', country: 'India', label: 'New Delhi, Delhi', lat: 28.6139, lon: 77.209, aliases: ['delhi', 'ncr'] },
  { id: 'in-coimbatore', name: 'Coimbatore', region: 'Tamil Nadu', country: 'India', label: 'Coimbatore, Tamil Nadu', lat: 11.0168, lon: 76.9558 },
  { id: 'in-madurai', name: 'Madurai', region: 'Tamil Nadu', country: 'India', label: 'Madurai, Tamil Nadu', lat: 9.9252, lon: 78.1198 },
  { id: 'in-trichy', name: 'Tiruchirappalli', region: 'Tamil Nadu', country: 'India', label: 'Tiruchirappalli, Tamil Nadu', lat: 10.7905, lon: 78.7047, aliases: ['trichy'] },
  { id: 'in-salem', name: 'Salem', region: 'Tamil Nadu', country: 'India', label: 'Salem, Tamil Nadu', lat: 11.6643, lon: 78.146 },
  { id: 'in-pune', name: 'Pune', region: 'Maharashtra', country: 'India', label: 'Pune, Maharashtra', lat: 18.5204, lon: 73.8567 },
  { id: 'in-kolkata', name: 'Kolkata', region: 'West Bengal', country: 'India', label: 'Kolkata, West Bengal', lat: 22.5726, lon: 88.3639, aliases: ['calcutta'] },
  { id: 'in-ahmedabad', name: 'Ahmedabad', region: 'Gujarat', country: 'India', label: 'Ahmedabad, Gujarat', lat: 23.0225, lon: 72.5714 },
  { id: 'in-jaipur', name: 'Jaipur', region: 'Rajasthan', country: 'India', label: 'Jaipur, Rajasthan', lat: 26.9124, lon: 75.7873 },
  { id: 'in-kochi', name: 'Kochi', region: 'Kerala', country: 'India', label: 'Kochi, Kerala', lat: 9.9312, lon: 76.2673, aliases: ['cochin'] },
  { id: 'in-thiruvananthapuram', name: 'Thiruvananthapuram', region: 'Kerala', country: 'India', label: 'Thiruvananthapuram, Kerala', lat: 8.5241, lon: 76.9366, aliases: ['trivandrum'] },
  { id: 'in-mysuru', name: 'Mysuru', region: 'Karnataka', country: 'India', label: 'Mysuru, Karnataka', lat: 12.2958, lon: 76.6394, aliases: ['mysore'] },
  { id: 'in-mangaluru', name: 'Mangaluru', region: 'Karnataka', country: 'India', label: 'Mangaluru, Karnataka', lat: 12.9141, lon: 74.856, aliases: ['mangalore'] },
  { id: 'in-visakhapatnam', name: 'Visakhapatnam', region: 'Andhra Pradesh', country: 'India', label: 'Visakhapatnam, Andhra Pradesh', lat: 17.6868, lon: 83.2185, aliases: ['vizag'] },
  { id: 'in-chandigarh', name: 'Chandigarh', region: 'Chandigarh', country: 'India', label: 'Chandigarh, India', lat: 30.7333, lon: 76.7794 },
  { id: 'in-lucknow', name: 'Lucknow', region: 'Uttar Pradesh', country: 'India', label: 'Lucknow, Uttar Pradesh', lat: 26.8467, lon: 80.9462 },
  { id: 'in-puducherry', name: 'Puducherry', region: 'Puducherry', country: 'India', label: 'Puducherry, India', lat: 11.9416, lon: 79.8083, aliases: ['pondicherry'] },
  { id: 'in-noida', name: 'Noida', region: 'Uttar Pradesh', country: 'India', label: 'Noida, Uttar Pradesh', lat: 28.5355, lon: 77.391 },
  { id: 'in-gurugram', name: 'Gurugram', region: 'Haryana', country: 'India', label: 'Gurugram, Haryana', lat: 28.4595, lon: 77.0266, aliases: ['gurgaon'] },
  { id: 'in-ooty', name: 'Ooty', region: 'Tamil Nadu', country: 'India', label: 'Ooty, Tamil Nadu', lat: 11.4102, lon: 76.695, aliases: ['udhagamandalam', 'ootacamund', 'nilgiris'] },
  { id: 'in-kodaikanal', name: 'Kodaikanal', region: 'Tamil Nadu', country: 'India', label: 'Kodaikanal, Tamil Nadu', lat: 10.2381, lon: 77.4892, aliases: ['kodai'] },
  { id: 'in-yercaud', name: 'Yercaud', region: 'Tamil Nadu', country: 'India', label: 'Yercaud, Tamil Nadu', lat: 11.7753, lon: 78.2093, aliases: ['shevaroy'] },
  { id: 'in-valparai', name: 'Valparai', region: 'Tamil Nadu', country: 'India', label: 'Valparai, Tamil Nadu', lat: 10.3269, lon: 76.9554 },
  { id: 'in-coonoor', name: 'Coonoor', region: 'Tamil Nadu', country: 'India', label: 'Coonoor, Tamil Nadu', lat: 11.353, lon: 76.7959 },
  { id: 'in-yelagiri', name: 'Yelagiri', region: 'Tamil Nadu', country: 'India', label: 'Yelagiri, Tamil Nadu', lat: 12.578, lon: 78.6345, aliases: ['elagiri'] },
  { id: 'in-munnar', name: 'Munnar', region: 'Kerala', country: 'India', label: 'Munnar, Kerala', lat: 10.0889, lon: 77.0595 },
  { id: 'in-wayanad', name: 'Wayanad', region: 'Kerala', country: 'India', label: 'Wayanad, Kerala', lat: 11.6854, lon: 76.132, aliases: ['kalpetta'] },
  { id: 'in-coorg', name: 'Madikeri', region: 'Karnataka', country: 'India', label: 'Madikeri (Coorg), Karnataka', lat: 12.4244, lon: 75.7382, aliases: ['coorg', 'kodagu', 'mercara'] },
  { id: 'in-chikmagalur', name: 'Chikmagalur', region: 'Karnataka', country: 'India', label: 'Chikmagalur, Karnataka', lat: 13.3161, lon: 75.772, aliases: ['chikkamagaluru'] },
  { id: 'in-mahabaleshwar', name: 'Mahabaleshwar', region: 'Maharashtra', country: 'India', label: 'Mahabaleshwar, Maharashtra', lat: 17.9307, lon: 73.6477 },
  { id: 'in-lonavala', name: 'Lonavala', region: 'Maharashtra', country: 'India', label: 'Lonavala, Maharashtra', lat: 18.7557, lon: 73.4091, aliases: ['khandala'] },
  { id: 'in-mahabalipuram', name: 'Mahabalipuram', region: 'Tamil Nadu', country: 'India', label: 'Mahabalipuram, Tamil Nadu', lat: 12.6208, lon: 80.1945, aliases: ['mamallapuram'] },
  { id: 'in-alibaug', name: 'Alibaug', region: 'Maharashtra', country: 'India', label: 'Alibaug, Maharashtra', lat: 18.6414, lon: 72.8722, aliases: ['alibag'] },
  { id: 'in-manali', name: 'Manali', region: 'Himachal Pradesh', country: 'India', label: 'Manali, Himachal Pradesh', lat: 32.2396, lon: 77.1887 },
  { id: 'in-shimla', name: 'Shimla', region: 'Himachal Pradesh', country: 'India', label: 'Shimla, Himachal Pradesh', lat: 31.1048, lon: 77.1734, aliases: ['simla'] },
  { id: 'in-mussoorie', name: 'Mussoorie', region: 'Uttarakhand', country: 'India', label: 'Mussoorie, Uttarakhand', lat: 30.4598, lon: 78.0644 },
  { id: 'in-nainital', name: 'Nainital', region: 'Uttarakhand', country: 'India', label: 'Nainital, Uttarakhand', lat: 29.3919, lon: 79.4542 },
  { id: 'in-darjeeling', name: 'Darjeeling', region: 'West Bengal', country: 'India', label: 'Darjeeling, West Bengal', lat: 27.041, lon: 88.2663 },
  { id: 'in-gangtok', name: 'Gangtok', region: 'Sikkim', country: 'India', label: 'Gangtok, Sikkim', lat: 27.3389, lon: 88.6065 },
  { id: 'in-shillong', name: 'Shillong', region: 'Meghalaya', country: 'India', label: 'Shillong, Meghalaya', lat: 25.5788, lon: 91.8933 },
  { id: 'in-leh', name: 'Leh', region: 'Ladakh', country: 'India', label: 'Leh, Ladakh', lat: 34.1526, lon: 77.5771, aliases: ['ladakh'] },
];

export function matchIndianCities(query: string): LocationSuggestion[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return INDIAN_CITY_DIRECTORY.filter((city) => {
    if (city.name.toLowerCase().includes(q)) return true;
    if (city.region.toLowerCase().includes(q)) return true;
    if (city.aliases?.some((a) => a.includes(q))) return true;
    return false;
  }).slice(0, 5);
}

export function isSameCity(cityName: string, quickCity: string): boolean {
  const a = cityName.trim().toLowerCase();
  const b = quickCity.trim().toLowerCase();
  if (a === b) return true;
  if ((a === 'bangalore' || a === 'bengaluru') && (b === 'bangalore' || b === 'bengaluru')) return true;
  if ((a === 'new delhi' || a === 'delhi') && (b === 'new delhi' || b === 'delhi')) return true;
  return false;
}
