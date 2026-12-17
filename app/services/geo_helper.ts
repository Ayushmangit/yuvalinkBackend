const CITY_COORDS: Record<string, [number, number]> = {
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  mumbai: [19.076, 72.8777],
  moradabad: [28.8386, 78.7733],
  bengal: [22.5726, 88.3639],
  'west bengal': [22.5726, 88.3639],
  kolkata: [22.5726, 88.3639],
  guwahati: [26.1445, 91.7362],
  assam: [26.2006, 92.9376],
  pune: [18.5204, 73.8567],
  bangalore: [12.9716, 77.5946],
  bengaluru: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  hyderabad: [17.385, 78.4867],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
  patna: [25.5941, 85.1376],
  bihar: [25.0961, 85.3131],
  dehradun: [30.3165, 78.0322],
  uttarakhand: [30.0668, 79.0193],
  bhubaneswar: [20.2961, 85.8245],
  odisha: [20.9517, 85.0985],
  kochi: [9.9312, 76.2673],
  kerala: [10.8505, 76.2711],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  shimla: [31.1048, 77.1734],
  himachal: [31.1048, 77.1734],
  srinagar: [34.0837, 74.7973],
  nagpur: [21.1458, 79.0882],
  bhopal: [23.2599, 77.4126],
  indore: [22.7196, 75.8577],
  varanasi: [25.3176, 82.9739],
}

export async function resolveCityCoordinates(
  city?: string | null
): Promise<{ latitude: number; longitude: number }> {
  const normalized = (city || '').trim().toLowerCase()

  if (normalized && CITY_COORDS[normalized]) {
    const [latitude, longitude] = CITY_COORDS[normalized]
    return { latitude, longitude }
  }

  for (const [key, coords] of Object.entries(CITY_COORDS)) {
    if (normalized.includes(key)) {
      return { latitude: coords[0], longitude: coords[1] }
    }
  }

  if (normalized) {
    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 2500)
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          `${city}, India`
        )}`,
        {
          headers: { 'User-Agent': 'YuvaLink-DisasterRelief/1.0' },
          signal: controller.signal,
        }
      )
      clearTimeout(timeout)
      if (res.ok) {
        const data = (await res.json()) as Array<{ lat: string; lon: string }>
        if (data.length > 0) {
          return {
            latitude: Number.parseFloat(data[0].lat),
            longitude: Number.parseFloat(data[0].lon),
          }
        }
      }
    } catch {
      // Fallback to central India coordinates
    }
  }

  return { latitude: 22.9734, longitude: 78.6569 }
}
