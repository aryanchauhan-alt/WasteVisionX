"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icon in Next.js
const icon = L.icon({
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

type CollectionTask = {
    id: number
    location: string
    wasteType: string
    amount: string
    status: 'pending' | 'in_progress' | 'completed' | 'verified'
    date: string
    collectorId: number | null
    latitude?: number | null
    longitude?: number | null
}

type WasteMapProps = {
    tasks: CollectionTask[];
    onTaskSelect: (task: CollectionTask) => void;
};

const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

export default function WasteMap({ tasks, onTaskSelect }: WasteMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const markersRef = useRef<L.LayerGroup | null>(null);

    // Initialize Map
    useEffect(() => {
        if (!mapContainerRef.current) return;
        if (mapInstanceRef.current) return;

        const map = L.map(mapContainerRef.current).setView(INDIA_CENTER, 5);

        // DARK THEME TILES
        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
            subdomains: 'abcd',
            maxZoom: 20
        }).addTo(map);

        markersRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        return () => {
            map.remove();
            mapInstanceRef.current = null;
        };
    }, []);

    // Update Markers
    useEffect(() => {
        if (!mapInstanceRef.current || !markersRef.current) return;

        markersRef.current.clearLayers();

        const validTasks = tasks.filter(t => t.latitude && t.longitude);

        validTasks.forEach(task => {
            const marker = L.marker([task.latitude!, task.longitude!], { icon })
                .bindPopup(() => {
                    const el = document.createElement('div');
                    el.className = "min-w-[200px] text-gray-800";
                    el.innerHTML = `
                        <h3 class="font-bold text-lg mb-1">${task.wasteType}</h3>
                        <p class="text-sm font-medium mb-1">${task.amount}</p>
                        <p class="text-xs text-gray-500 mb-3">${task.location}</p>
                        <button id="btn-${task.id}" class="w-full bg-[#1a2e1a] text-[#f0e6d2] px-3 py-2 rounded font-bold hover:bg-[#2f4d2f] transition-colors">
                            ${task.status === 'pending' ? 'View & Claim' : 'View Details'}
                        </button>
                    `;

                    // Add Click Listener to Button inside Popup
                    // We need to use event delegation or direct binding after popup open
                    // Leaflet string popups are tricky for React events.
                    // Instead, we handle click on marker generally.
                    return el;
                });

            // Handle Marker Click
            marker.on('click', () => {
                // We can't easily capture the button click inside the string popup for React logic
                // But we can just select the task when the marker is clicked?
                // Or let the user click the popup button?
                // Let's rely on the marker click for now or direct binding
            });

            // Bind Popup Open event to attach button listener
            marker.on('popupopen', () => {
                const btn = document.getElementById(`btn-${task.id}`);
                if (btn) {
                    btn.onclick = () => onTaskSelect(task);
                }
            });

            markersRef.current?.addLayer(marker);
        });

    }, [tasks, onTaskSelect]);

    return (
        <div className="rounded-3xl overflow-hidden h-[600px] border border-white/10 shadow-lg relative z-0">
            <div ref={mapContainerRef} className="w-full h-full z-0 bg-[#1a2e1a]" />
        </div>
    );
}
