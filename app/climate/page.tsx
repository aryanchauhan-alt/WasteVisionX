"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import Map, { Source, Layer, NavigationControl, Marker } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader, TreeDeciduous, Home, Sun, Wind, Thermometer, Droplets, MapPin, Gauge } from 'lucide-react';
import { toast } from 'react-hot-toast';

// ----------------------------------------------------------------------
// TYPES & CONSTANTS
// ----------------------------------------------------------------------

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

// Initial View: Modern City (e.g., Dubai or New York) or User's Location
const INITIAL_VIEW_STATE = {
    latitude: 25.1972,  // Dubai Downtown (Good for 3D buildings)
    longitude: 55.2744,
    zoom: 16,
    pitch: 60,
    bearing: -20
};

type InterventionType = 'tree' | 'green_roof' | 'solar';

interface Intervention {
    id: string;
    type: InterventionType;
    lat: number;
    lng: number;
}

// ----------------------------------------------------------------------
// COMPONENT
// ----------------------------------------------------------------------

export default function ClimateSimPage() {
    const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
    const [selectedTool, setSelectedTool] = useState<InterventionType | null>(null);
    const [interventions, setInterventions] = useState<Intervention[]>([]);
    const [isLocating, setIsLocating] = useState(false);
    const [heatData, setHeatData] = useState<any>(null); // Heatmap Data

    // Live Weather Data State
    const [liveWeather, setLiveWeather] = useState<{
        temp: number;
        aqi: number;
        loaded: boolean;
    }>({ temp: 30, aqi: 50, loaded: false });

    // Fetch Live Weather from Open-Meteo
    const fetchWeather = async (lat: number, lng: number) => {
        try {
            // Open-Meteo Free API: Current Weather
            const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m`);
            const weatherData = await weatherRes.json();

            // Open-Meteo Air Quality (Separate endpoint usually, masking with random for demo if strictly needed, 
            // but let's try to simulate real fetch or use standard 50 default if API fails)
            // Real AQI API is separate: https://air-quality-api.open-meteo.com/v1/air-quality?latitude=52.52&longitude=13.41&current=us_aqi
            const aqiRes = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi`);
            const aqiData = await aqiRes.json();

            setLiveWeather({
                temp: weatherData.current?.temperature_2m || 30,
                aqi: aqiData.current?.us_aqi || 55,
                loaded: true
            });
            toast.success(`Weather data fetched for location!`);
        } catch (error) {
            console.error("Weather fetch failed", error);
            // Non-blocking error
        }
    };

    // Auto-detect location on mount
    useEffect(() => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    setViewState(prev => ({
                        ...prev,
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude,
                        zoom: 16
                    }));
                    fetchWeather(pos.coords.latitude, pos.coords.longitude);
                    toast.success("Located you!");
                },
                (err) => {
                    console.log("Location access denied or not available", err);
                }
            );
        }
    }, []);

    // Generate Heatmap Data (Simulate Heat Islands)
    useEffect(() => {
        const features = [];
        for (let i = 0; i < 50; i++) {
            features.push({
                type: 'Feature',
                properties: { mag: Math.random() }, // Random heat intensity
                geometry: {
                    type: 'Point',
                    coordinates: [
                        INITIAL_VIEW_STATE.longitude + (Math.random() - 0.5) * 0.015,
                        INITIAL_VIEW_STATE.latitude + (Math.random() - 0.5) * 0.015
                    ]
                }
            });
        }
        setHeatData({ type: 'FeatureCollection', features });
    }, []);

    // Simulation Stats
    const [stats, setStats] = useState({
        tempReduction: 0, // Degrees Celsius
        aqiImprovement: 0, // Index points
        energyGenerated: 0, // kWh
        carbonOffset: 0, // kg
    });

    // Calculate stats whenever interventions change
    useEffect(() => {
        let temp = 0;
        let aqi = 0;
        let energy = 0;

        interventions.forEach(item => {
            if (item.type === 'tree') {
                temp += 0.05; // Each tree cools slightly
                aqi += 0.5;
            } else if (item.type === 'green_roof') {
                temp += 0.2;
                aqi += 1.5;
            } else if (item.type === 'solar') {
                energy += 5; // 5 kWh per panel
            }
        });

        setStats({
            tempReduction: parseFloat(temp.toFixed(2)),
            aqiImprovement: parseFloat(aqi.toFixed(1)),
            energyGenerated: energy,
            carbonOffset: parseFloat((energy * 0.4 + aqi * 0.2).toFixed(1))
        });
    }, [interventions]);

    const handleMapClick = (event: mapboxgl.MapLayerMouseEvent) => {
        if (!selectedTool) return;

        // Add intervention at clicked coordinate
        const newIntervention: Intervention = {
            id: Math.random().toString(36).substr(2, 9),
            type: selectedTool,
            lat: event.lngLat.lat,
            lng: event.lngLat.lng
        };

        setInterventions(prev => [...prev, newIntervention]);
        toast.success(`Allocated ${selectedTool.replace('_', ' ')}!`);
    };

    const handleLocateMe = () => {
        setIsLocating(true);
        if (!("geolocation" in navigator)) {
            toast.error("Geolocation not supported");
            setIsLocating(false);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setViewState(prev => ({
                    ...prev,
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    zoom: 16
                }));
                fetchWeather(pos.coords.latitude, pos.coords.longitude);
                toast.success("Found your location!");
                setIsLocating(false);
            },
            (err) => {
                toast.error("Could not find location");
                setIsLocating(false);
            }
        );
    };

    // Heatmap Layer Style
    const heatmapLayer = {
        id: 'heatmap',
        maxzoom: 15,
        type: 'heatmap',
        paint: {
            'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 1, 1],
            'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 15, 3],
            'heatmap-color': [
                'interpolate',
                ['linear'],
                ['heatmap-density'],
                0, 'rgba(33,102,172,0)',
                0.2, 'rgb(103,169,207)',
                0.4, 'rgb(209,229,240)',
                0.6, 'rgb(253,219,199)',
                0.8, 'rgb(239,138,98)',
                1, 'rgb(178,24,43)'
            ],
            'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 15, 20],
            'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 14, 1, 15, 0]
        }
    };

    // 3D Building Layer Style - Modified for Satellite Visibility
    // We make them slightly more transparent so they look like "ghost" overlays on the real satellite map
    const buildingLayer = {
        id: '3d-buildings',
        source: 'composite',
        'source-layer': 'building',
        filter: ['==', 'extrude', 'true'],
        type: 'fill-extrusion',
        minzoom: 14,
        paint: {
            'fill-extrusion-color': '#ffffff', // White buildings
            'fill-extrusion-height': [
                'interpolate', ['linear'], ['zoom'],
                14, 0,
                14.05, ['get', 'height']
            ],
            'fill-extrusion-base': [
                'interpolate', ['linear'], ['zoom'],
                14, 0,
                14.05, ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.3 // More transparent to see the satellite ground
        }
    };

    // ----------------------------------------------------------------------
    // RENDER
    // ----------------------------------------------------------------------

    if (!MAPBOX_TOKEN) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-8 text-center">
                <Home className="h-16 w-16 text-red-500 mb-4" />
                <h1 className="text-3xl font-bold mb-2">Mapbox Token Missing</h1>
                <p className="text-gray-400 max-w-md">
                    To run the 3D City Sim, you must add a <code>NEXT_PUBLIC_MAPBOX_TOKEN</code> to your <code>.env.local</code> file.
                </p>
                <Button className="mt-6" variant="outline" onClick={() => window.location.reload()}>
                    Check Again
                </Button>
            </div>
        );
    }

    return (
        <div className="relative w-full h-screen bg-gray-900 overflow-hidden">

            {/* 3D MAP */}
            <Map
                {...viewState}
                onMove={(evt: any) => setViewState(evt.viewState)}
                style={{ width: '100%', height: '100%' }}
                // SATELLITE STYLE (Hybrid shows labels and roads)
                mapStyle="mapbox://styles/mapbox/satellite-streets-v12"
                mapboxAccessToken={MAPBOX_TOKEN}
                onClick={handleMapClick}
                cursor={selectedTool ? 'crosshair' : 'grab'}
            >
                {/* Sim Controls */}
                <NavigationControl position="top-right" />

                {/* Locate Me Button */}
                <div className="absolute top-24 right-2 z-10">
                    <Button
                        variant="secondary"
                        size="icon"
                        onClick={handleLocateMe}
                        className="bg-black/50 hover:bg-black/70 text-white border-white/10 backdrop-blur-md"
                        title="Find My Location"
                    >
                        {isLocating ? <Loader className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                    </Button>
                </div>

                {/* Heatmap Layer */}
                {heatData && (
                    <Source type="geojson" data={heatData}>
                        <Layer {...heatmapLayer as any} />
                    </Source>
                )}

                {/* Buildings */}
                <Layer {...buildingLayer as any} />

                {/* Render Interventions */}
                {interventions.map(item => (
                    <Marker
                        key={item.id}
                        latitude={item.lat}
                        longitude={item.lng}
                        anchor="bottom"
                    >
                        <div className="animate-bounce">
                            {item.type === 'tree' && <span className="text-3xl transform -translate-y-4">🌳</span>}
                            {item.type === 'green_roof' && <span className="text-3xl transform -translate-y-4">🌿</span>}
                            {item.type === 'solar' && <span className="text-3xl transform -translate-y-4">⚡</span>}
                        </div>
                    </Marker>
                ))}
            </Map>

            {/* UI OVERLAYS - UPGRADED STATS PANEL */}
            {/* 1. Stats Panel (Top Left) */}
            <div className="absolute top-6 left-6 z-10 w-96">
                <Card className="bg-black/60 backdrop-blur-xl border border-white/10 text-white p-5 shadow-2xl rounded-2xl">
                    <h2 className="text-xl font-bold mb-4 flex items-center justify-between">
                        <span className="flex items-center gap-2">🌍 Climate Monitor</span>
                        {liveWeather.loaded ? (
                            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full uppercase tracking-widest">Live Data</span>
                        ) : (
                            <span className="text-[10px] bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded-full uppercase tracking-widest">Simulating...</span>
                        )}
                    </h2>

                    <div className="space-y-4">
                        {/* Temperature Row */}
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Thermometer className="h-5 w-5 text-red-400" />
                                <div>
                                    <div className="text-xs text-gray-400 uppercase font-semibold">Temperature</div>
                                    <div className="font-mono text-lg">{liveWeather.temp}°C <span className="text-xs text-gray-500">(Curr)</span></div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-green-400 uppercase font-semibold">After Sim</div>
                                <div className="font-mono text-xl text-green-300 font-bold">
                                    {(liveWeather.temp - stats.tempReduction).toFixed(1)}°C
                                </div>
                            </div>
                        </div>

                        {/* AQI Row */}
                        <div className="bg-white/5 p-3 rounded-xl border border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Wind className="h-5 w-5 text-blue-400" />
                                <div>
                                    <div className="text-xs text-gray-400 uppercase font-semibold">Air Quality (AQI)</div>
                                    <div className="font-mono text-lg">{liveWeather.aqi} <span className="text-xs text-gray-500">(Curr)</span></div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-green-400 uppercase font-semibold">Improvement</div>
                                <div className="font-mono text-xl text-green-300 font-bold">
                                    {Math.max(0, liveWeather.aqi - stats.aqiImprovement).toFixed(0)} <span className="text-xs">(-{stats.aqiImprovement.toFixed(0)})</span>
                                </div>
                            </div>
                        </div>

                        {/* Power Row (Sim Only) */}
                        <div className="bg-gradient-to-r from-yellow-500/10 to-transparent p-3 rounded-xl border border-yellow-500/20 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Sun className="h-5 w-5 text-yellow-400" />
                                <div>
                                    <div className="text-xs text-gray-400 uppercase font-semibold">Solar Generation</div>
                                    <div className="font-mono text-lg text-yellow-200">{stats.energyGenerated} kWh</div>
                                </div>
                            </div>
                            <Gauge className="h-6 w-6 text-yellow-500/50" />
                        </div>

                    </div>
                </Card>
            </div>

            {/* 2. Toolbox (Bottom Center) */}
            <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-10 w-full max-w-md px-4">
                <Card className="bg-black/70 backdrop-blur-2xl border border-white/10 text-white p-3 rounded-full flex justify-between gap-2 shadow-2xl ring-1 ring-white/10">
                    <Button
                        variant={selectedTool === 'tree' ? 'default' : 'ghost'}
                        onClick={() => setSelectedTool(selectedTool === 'tree' ? null : 'tree')}
                        className={`rounded-full h-16 w-16 flex flex-col items-center justify-center gap-1 transition-all duration-300 ${selectedTool === 'tree' ? 'bg-green-600 shadow-[0_0_20px_rgba(22,163,74,0.5)] scale-110' : 'hover:bg-white/10 text-gray-300'}`}
                    >
                        <span className="text-2xl">🌳</span>
                        <span className="text-[10px] font-bold">Tree</span>
                    </Button>

                    <Button
                        variant={selectedTool === 'green_roof' ? 'default' : 'ghost'}
                        onClick={() => setSelectedTool(selectedTool === 'green_roof' ? null : 'green_roof')}
                        className={`rounded-full h-16 w-16 flex flex-col items-center justify-center gap-1 transition-all duration-300 ${selectedTool === 'green_roof' ? 'bg-emerald-600 shadow-[0_0_20px_rgba(5,150,105,0.5)] scale-110' : 'hover:bg-white/10 text-gray-300'}`}
                    >
                        <span className="text-2xl">🌿</span>
                        <span className="text-[10px] font-bold">Roof</span>
                    </Button>

                    <Button
                        variant={selectedTool === 'solar' ? 'default' : 'ghost'}
                        onClick={() => setSelectedTool(selectedTool === 'solar' ? null : 'solar')}
                        className={`rounded-full h-16 w-16 flex flex-col items-center justify-center gap-1 transition-all duration-300 ${selectedTool === 'solar' ? 'bg-yellow-600 shadow-[0_0_20px_rgba(202,138,4,0.5)] scale-110' : 'hover:bg-white/10 text-gray-300'}`}
                    >
                        <span className="text-2xl">⚡</span>
                        <span className="text-[10px] font-bold">Solar</span>
                    </Button>
                </Card>
                <p className="text-center text-white/70 text-xs mt-4 uppercase tracking-widest font-mono font-semibold text-shadow-sm">
                    {selectedTool ? `Click map to place ${selectedTool}` : 'Select a tool to modify your city'}
                </p>
            </div>

        </div>
    );
}
