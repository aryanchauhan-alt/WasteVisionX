"use client";

import { useEffect, useState } from "react";
import { useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DefaultIcon } from "@/lib/fixLeafletIcon";
import { reverseGeocode } from "@/lib/geocode";

type LocationPickerProps = {
  onLocationSelect: (loc: { lat: number; lng: number; address?: string }) => void;
  initialLocation?: { lat: number; lng: number };
  isInteractive?: boolean;
};

const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

// Premium LocationPicker with Dark Theme
export default function LocationPicker({ onLocationSelect, initialLocation, isInteractive = true }: LocationPickerProps) {
  const [center, setCenter] = useState<[number, number]>(initialLocation ? [initialLocation.lat, initialLocation.lng] : INDIA_CENTER);
  const [position, setPosition] = useState<[number, number] | null>(initialLocation ? [initialLocation.lat, initialLocation.lng] : null);
  const [searchQuery, setSearchQuery] = useState("");
  const [address, setAddress] = useState<string>("");

  // Manual Leaflet Refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return; // Prevent Double Init

    const map = L.map(mapContainerRef.current).setView(center, 13); // Zoom closer

    // DARK THEME TILES (CartoDB Dark Matter)
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(map);

    mapInstanceRef.current = map;

    // Click Event
    map.on('click', (e) => {
      if (isInteractive) {
        updateLocation(e.latlng.lat, e.latlng.lng);
      }
    });

    // Auto-Locate if no initial location
    if (!initialLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        map.flyTo([latitude, longitude], 16);
        if (isInteractive) updateLocation(latitude, longitude);
      });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Marker & View
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (position) {
      if (markerRef.current) {
        markerRef.current.setLatLng(position);
      } else {
        const marker = L.marker(position, {
          icon: DefaultIcon,
          draggable: isInteractive
        }).addTo(map);

        // Premium Popup
        marker.bindPopup(() => {
          const el = document.createElement('div');
          el.className = "p-2 min-w-[200px]";
          el.innerHTML = `
                    <p class="font-bold text-sm text-gray-800">Selected Location</p>
                    <p class="text-xs text-gray-500 mt-1">${address || "Loading..."}</p>
                `;
          return el;
        });

        marker.on('dragend', (e) => {
          const loc = e.target.getLatLng();
          updateLocation(loc.lat, loc.lng);
        });

        markerRef.current = marker;
        map.panTo(position); // Smooth Pan
      }
    }
  }, [position, isInteractive]);

  // Handle Center Pan
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(center);
    }
  }, [center]);

  // Update Popups
  useEffect(() => {
    if (markerRef.current && address) {
      markerRef.current.getPopup()?.setContent(`<p class="font-bold text-sm text-gray-800">Selected Location</p><p class="text-xs text-gray-500 mt-1">${address}</p>`);
      markerRef.current.openPopup();
    }
  }, [address]);


  // Update parent + address
  const updateLocation = async (lat: number, lng: number) => {
    setPosition([lat, lng]);
    // setCenter([lat, lng]); // Removed as per diff

    try {
      const resolved = await reverseGeocode(lat, lng);
      setAddress(resolved);
      onLocationSelect({ lat, lng, address: resolved });
    } catch {
      onLocationSelect({ lat, lng, address: `${lat}, ${lng}` });
    }
  };

  // Search with OpenStreetMap
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery
        )}&limit=1`,
        // { // Removed headers as per diff
        //   headers: { "User-Agent": "WasteVisionX-StudentProject" },
        // }
      );

      const data = await res.json();
      if (data.length > 0) {
        const { lat, lon } = data[0];
        const newLat = parseFloat(lat);
        const newLng = parseFloat(lon);
        updateLocation(newLat, newLng);
        mapInstanceRef.current?.flyTo([newLat, newLng], 16);
      } else {
        alert("Location not found");
      }
    } catch (err) {
      console.error(err);
      alert("Search failed.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Bar - Glassmorphism */}
      <div className="relative">
        <input
          type="text"
          className="w-full pl-4 pr-12 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#4ade80] transition-all"
          placeholder="Search location..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button
          onClick={handleSearch}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-[#4ade80] text-[#1a2e1a] rounded-lg hover:scale-105 transition-transform"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
        </button>
      </div>

      {/* MAP Container */}
      <div className="rounded-2xl overflow-hidden h-[400px] border border-white/20 shadow-2xl relative z-0">
        <div ref={mapContainerRef} className="w-full h-full z-0 bg-[#1a2e1a]" />
      </div>
    </div>
  );
}