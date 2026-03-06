export async function reverseGeocode(lat: number, lng: number) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      {
        headers: {
          "User-Agent": "WasteVisionX-Student-Project"
        }
      }
    );

    const data = await res.json();
    return data?.display_name || "Unknown location";
  } catch {
    return "Location unavailable";
  }
}