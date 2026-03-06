"use client";

import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Search, Upload, Keyboard, ScanLine, Image as ImageIcon, X, Recycle, Leaf, AlertTriangle, HeartPulse, Factory, ArrowRight, Zap, Globe, Send, MessageSquare, Minimize2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
// Textarea removed
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { auditProductAction, chatWithProductAction } from '@/utils/db/actions';

// DEMO: Fallback Database for Non-Food Items (Pilot Pen, etc.)
const FALLBACK_DB: Record<string, any> = {
    '4902505342905': {
        product: {
            product_name: "Pilot V5 Hi-Tecpoint Pen",
            brands: "Pilot",
            image_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Pilot_V5_Hi-Tecpoint_0.5mm.jpg/640px-Pilot_V5_Hi-Tecpoint_0.5mm.jpg",
            quantity: "1 unit",
            packaging: "Plastic Barrel, Metal Tip",
            ingredients_text: "Polypropylene, Ink, Stainless Steel",
            _keywords: ["pen", "stationery", "pilot"]
        },
        status: 1
    }
};

export default function ScannerPage() {
    const [loading, setLoading] = useState(false);
    const [barcode, setBarcode] = useState("");
    const [productData, setProductData] = useState<any>(null);
    const [audit, setAudit] = useState<any>(null);
    const [mode, setMode] = useState<'manual' | 'upload'>('manual');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!barcode || barcode.length < 3) {
            toast.error("Please enter a valid barcode");
            return;
        }
        await fetchProduct(barcode);
    };

    const fetchProduct = async (code: string) => {
        setLoading(true);
        try {
            const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${code}.json`);
            const data = await res.json();

            if (data.status === 0) {
                // Check Fallback DB
                if (FALLBACK_DB[code]) {
                    console.log("Found in Fallback DB");
                    const fallbackData = FALLBACK_DB[code];
                    setProductData(fallbackData.product);
                    const auditResult = await auditProductAction(fallbackData);
                    setAudit(auditResult);
                    setLoading(false);
                    return;
                }

                toast.error("Product not found. Try another barcode?");
                setLoading(false);
                return;
            }

            setProductData(data.product);
            const auditResult = await auditProductAction(data);
            setAudit(auditResult);

        } catch (error) {
            console.error("Scan Error", error);
            toast.error("Failed to analyze product.");
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            toast.loading("Analyzing Image...", { duration: 1500 }); // Keep toast for user feedback

            // Convert to Base64
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = async () => {
                const base64 = (reader.result as string).split(',')[1];

                try {
                    // Call Server Action
                    const detectedCode = await import('@/utils/db/actions').then(mod => mod.identifyBarcodeAction(base64));

                    if (detectedCode && detectedCode !== "null") {
                        toast.success(`Product Identified: ${detectedCode}`);
                        setBarcode(detectedCode);
                        fetchProduct(detectedCode);
                    } else {
                        toast.error("Could not read barcode or identify product. Try manual entry.");
                    }
                } catch (err) {
                    console.error("Barcode detection error:", err);
                    toast.error("Failed to process image.");
                }
            };
        }
    };

    const reset = () => {
        setBarcode("");
        setProductData(null);
        setAudit(null);
    };

    return (
        <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] font-sans relative flex flex-col items-center">

            {/* Navbar */}
            <nav className="w-full max-w-7xl px-6 py-6 flex justify-between items-center z-50">
                <Link href="/" className="flex items-center gap-2 group">
                    <div className="h-10 w-10 bg-[#f0e6d2] rounded-full flex items-center justify-center group-hover:bg-white transition-colors">
                        <ArrowLeft className="h-6 w-6 text-[#1a2e1a]" />
                    </div>
                    <span className="font-bold text-lg tracking-widest uppercase opacity-80 group-hover:opacity-100 transition-opacity">Back</span>
                </Link>
                <div className="flex items-center gap-2 px-4 py-2 bg-[#f0e6d2]/10 border border-[#f0e6d2]/20 rounded-full backdrop-blur-md">
                    <ScanLine className="h-4 w-4 text-[#f0e6d2]" />
                    <span className="text-xs font-bold tracking-[0.2em] uppercase">The Truth Scanner</span>
                </div>
            </nav>

            {/* Content Area - Full Width for Dashboard */}
            <main className="flex-1 w-full px-6 pb-20 flex flex-col items-center justify-center relative">

                {/* Decorative Background Elements */}
                <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[#4ade80]/5 rounded-full blur-[128px]"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[#f0e6d2]/5 rounded-full blur-[128px]"></div>
                </div>

                {/* 1. Input Section */}
                {!loading && !productData && (
                    <div className="w-full max-w-xl space-y-12 relative z-10 animate-in fade-in zoom-in-95 duration-700">
                        <div className="text-center space-y-6">
                            <h1 className="text-6xl md:text-7xl font-black tracking-tighter text-[#f0e6d2]">
                                UNCOVER<br />THE TRUTH.
                            </h1>
                            <p className="text-xl text-[#f0e6d2]/60 font-medium max-w-md mx-auto leading-relaxed">
                                Scan any product to instantly reveal its recycling fate, brand ethics, and carbon cost.
                            </p>
                        </div>

                        <div className="bg-[#f0e6d2]/5 border border-[#f0e6d2]/10 backdrop-blur-xl p-2 rounded-[2rem]">
                            <div className="flex bg-[#1a2e1a]/50 rounded-[1.5rem] p-1 mb-8">
                                <button
                                    onClick={() => setMode('manual')}
                                    className={`flex-1 py-4 rounded-[1.2rem] text-sm font-bold tracking-widest uppercase transition-all ${mode === 'manual' ? 'bg-[#f0e6d2] text-[#1a2e1a] shadow-lg scale-[1.02]' : 'text-[#f0e6d2]/50 hover:text-[#f0e6d2]'}`}
                                >
                                    Manual Input
                                </button>
                                <button
                                    onClick={() => setMode('upload')}
                                    className={`flex-1 py-4 rounded-[1.2rem] text-sm font-bold tracking-widest uppercase transition-all ${mode === 'upload' ? 'bg-[#f0e6d2] text-[#1a2e1a] shadow-lg scale-[1.02]' : 'text-[#f0e6d2]/50 hover:text-[#f0e6d2]'}`}
                                >
                                    Upload Image
                                </button>
                            </div>

                            <div className="px-6 pb-6">
                                {mode === 'manual' ? (
                                    <form onSubmit={handleSearch} className="space-y-4">
                                        <div className="relative group">
                                            <Input
                                                type="number"
                                                placeholder="Enter Barcode (e.g. 5449...)"
                                                className="h-20 bg-[#1a2e1a] border-[#f0e6d2]/20 text-[#f0e6d2] text-2xl font-mono text-center rounded-2xl focus:ring-0 focus:border-[#f0e6d2] transition-colors placeholder:text-[#f0e6d2]/20"
                                                value={barcode}
                                                onChange={(e) => setBarcode(e.target.value)}
                                                autoFocus
                                            />
                                        </div>
                                        <Button type="submit" className="w-full h-20 text-xl font-black uppercase tracking-widest bg-[#f0e6d2] hover:bg-white text-[#1a2e1a] rounded-2xl transition-all shadow-xl hover:scale-[1.01] active:scale-[0.99]">
                                            Audit Product <ArrowRight className="ml-2 h-6 w-6" />
                                        </Button>
                                    </form>
                                ) : (
                                    <div
                                        onClick={() => fileInputRef.current?.click()}
                                        className="border-2 border-dashed border-[#f0e6d2]/20 bg-[#1a2e1a]/50 rounded-2xl h-60 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-[#f0e6d2]/50 hover:bg-[#1a2e1a] transition-all group"
                                    >
                                        <div className="h-20 w-20 rounded-full bg-[#f0e6d2]/5 flex items-center justify-center group-hover:scale-110 transition-transform border border-[#f0e6d2]/10">
                                            <Upload className="h-8 w-8 text-[#f0e6d2]/60 group-hover:text-[#f0e6d2]" />
                                        </div>
                                        <div className="text-center space-y-2">
                                            <p className="text-lg font-bold text-[#f0e6d2] group-hover:text-white">Tap to Upload Image</p>
                                            <p className="text-xs text-[#f0e6d2]/40 uppercase tracking-widest">JPG • PNG • HEIC</p>
                                        </div>
                                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                            <img src="https://static.openfoodfacts.org/images/logos/off-logo-horizontal-light.png" className="h-8 opacity-80" alt="OpenFoodFacts" />
                            {/* Gemini Logo Placeholder for aesthetic */}
                            <div className="flex items-center gap-2 font-bold text-[#f0e6d2]"><Zap className="h-4 w-4" /> Powered by Gemini AI</div>
                        </div>
                    </div>
                )}

                {/* 2. Loading State */}
                {loading && (
                    <div className="flex flex-col items-center justify-center space-y-8 z-20 animate-in fade-in duration-500">
                        <div className="relative">
                            <div className="w-32 h-32 border-[6px] border-[#f0e6d2]/10 border-t-[#f0e6d2] rounded-full animate-spin"></div>
                            <ScanLine className="absolute inset-0 m-auto h-12 w-12 text-[#f0e6d2] animate-pulse" />
                        </div>
                        <h2 className="text-3xl font-black text-[#f0e6d2] uppercase tracking-widest animate-pulse">Auditing...</h2>
                    </div>
                )}

                {/* 3. Result Dashboard - Full Width Immersive */}
                {!loading && productData && audit && (
                    <div className="w-full max-w-[1800px] grid grid-cols-1 lg:grid-cols-12 gap-6 pb-32 animate-in slide-in-from-bottom-20 fade-in duration-700">

                        {/* LEFT COL: Product Visuals & Quick Stats */}
                        <div className="lg:col-span-4 space-y-6">
                            {/* Product Card */}
                            <Card className="bg-[#f0e6d2] text-[#1a2e1a] border-none rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
                                <span className="absolute top-6 left-6 bg-[#1a2e1a] text-[#f0e6d2] text-xs font-black uppercase tracking-widest px-4 py-2 rounded-full z-20">
                                    {productData.brands}
                                </span>

                                <div className="relative aspect-[3/4] w-full mb-8 rounded-3xl overflow-hidden shadow-inner bg-white">
                                    <img
                                        src={productData.image_url}
                                        alt={productData.product_name}
                                        className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-700"
                                    />
                                </div>

                                <h1 className="text-4xl font-black uppercase leading-tight mb-2 tracking-tight">{productData.product_name}</h1>
                                <p className="text-xl font-bold opacity-60 mb-6">{productData.quantity}</p>
                            </Card>

                            {/* Flash Card: WHICH BIN? */}
                            <Card className={`rounded-[2.5rem] border-none p-10 flex flex-col items-center justify-center text-center shadow-2xl transition-colors duration-500 min-h-[300px] ${audit.binColor === 'Blue' ? 'bg-blue-600 text-white' :
                                audit.binColor === 'Green' ? 'bg-green-600 text-white' :
                                    'bg-[#0f0f0f] text-white'
                                }`}>
                                <div className="mb-6 p-6 rounded-full bg-white/20 backdrop-blur-sm">
                                    {audit.binColor === 'Blue' ? <Recycle className="h-16 w-16" /> :
                                        audit.binColor === 'Green' ? <Leaf className="h-16 w-16" /> :
                                            <Factory className="h-16 w-16" />}
                                </div>
                                <div className="text-sm font-bold uppercase tracking-widest opacity-80 mb-2">Disposal Guide</div>
                                <div className="text-5xl font-black uppercase tracking-tight leading-none mb-4">{audit.binLabel}</div>
                                <div className="px-5 py-2 bg-white/20 rounded-full text-sm font-black uppercase tracking-wider">
                                    {audit.wasteType || 'General Waste'}
                                </div>
                            </Card>
                        </div>

                        {/* RIGHT COL: Detailed Audit & Deep Dive */}
                        <div className="lg:col-span-8 space-y-6">

                            {/* 1. Truth Scanner & Story */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-10 flex flex-col justify-center">
                                    <div className="flex items-center gap-4 mb-8">
                                        <ScanLine className="h-8 w-8 text-[#f0e6d2]" />
                                        <h3 className="text-2xl font-black text-[#f0e6d2] uppercase tracking-widest">Truth Scanner</h3>
                                    </div>
                                    <div className="flex items-center gap-6 mb-8">
                                        <div className={`h-24 w-24 rounded-3xl flex items-center justify-center shrink-0 font-black text-3xl shadow-lg transform rotate-3 ${audit.recyclability.status === 'Green' ? 'bg-green-500 text-[#1a2e1a]' : 'bg-red-500 text-white'}`}>
                                            {audit.recyclability.status === 'Green' ? 'YES' : 'NO'}
                                        </div>
                                        <div>
                                            <div className="text-xl font-black text-[#f0e6d2] mb-2">Is it Recyclable?</div>
                                            <p className="text-[#f0e6d2]/70 leading-relaxed font-medium">{audit.recyclability.details}</p>
                                        </div>
                                    </div>
                                    {/* Disposal Steps */}
                                    <div className="bg-[#f0e6d2]/5 p-6 rounded-2xl border border-[#f0e6d2]/10">
                                        <div className="text-xs font-bold uppercase text-[#f0e6d2]/50 mb-3">Disposal Instructions</div>
                                        <ul className="space-y-3">
                                            {audit.disposalInstructions?.map((step: string, i: number) => (
                                                <li key={i} className="flex items-center gap-3 text-[#f0e6d2]/90 font-medium">
                                                    <div className="h-2 w-2 rounded-full bg-[#f0e6d2]"></div> {step}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </Card>

                                <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-10 flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-4 mb-8">
                                            <Globe className="h-8 w-8 text-[#f0e6d2]" />
                                            <h3 className="text-2xl font-black text-[#f0e6d2] uppercase tracking-widest">Product Story</h3>
                                        </div>
                                        <p className="text-lg text-[#f0e6d2]/80 leading-relaxed italic relative font-serif">
                                            <span className="absolute -top-4 -left-2 text-6xl opacity-20">"</span>
                                            {audit.productStory}
                                            <span className="absolute -bottom-4 right-0 text-6xl opacity-20">"</span>
                                        </p>
                                    </div>

                                    <div className="mt-8 pt-8 border-t border-[#f0e6d2]/10">
                                        <div className="flex items-center justify-between text-[#f0e6d2]">
                                            <div className="text-xs font-bold uppercase opacity-50">Audited By</div>
                                            <div className="flex items-center gap-2 font-black uppercase tracking-widest">
                                                <Zap className="h-4 w-4 text-green-400 fill-green-400" />
                                                WasteVision AI
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            </div>

                            {/* 2. Brand Auditor & Ingredients (Split) */}
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                <Card className="bg-[#f0e6d2] text-[#1a2e1a] rounded-[2.5rem] p-8 shadow-xl">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-widest mb-1">Brand Auditor</h3>
                                            <div className="text-sm font-bold opacity-60">Corporate ESG Analysis for {productData.brands}</div>
                                        </div>
                                        <div className={`text-6xl font-black ${audit.brandParams.rating === 'A' ? 'text-green-600' :
                                            audit.brandParams.rating === 'F' ? 'text-red-600' : 'text-[#1a2e1a]'
                                            }`}>
                                            {audit.brandParams.rating}
                                        </div>
                                    </div>
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-4">
                                            <span className="text-xs font-bold uppercase w-16">Score</span>
                                            <div className="flex-1 h-6 bg-[#1a2e1a]/10 rounded-full overflow-hidden">
                                                <div className="h-full bg-[#1a2e1a]" style={{ width: `${audit.brandParams.score}%` }}></div>
                                            </div>
                                            <span className="font-bold text-xl">{audit.brandParams.score}/100</span>
                                        </div>

                                        <div className="p-5 bg-white/50 rounded-2xl border border-[#1a2e1a]/5">
                                            <div className="text-xs font-bold uppercase mb-3 opacity-60 text-red-700">Recent Scandals / Issues</div>
                                            <ul className="space-y-2">
                                                {audit.brandParams.scandals.length > 0 ? (
                                                    audit.brandParams.scandals.map((s: string, i: number) => (
                                                        <li key={i} className="flex items-start gap-2 text-sm font-bold text-red-900 leading-tight">
                                                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> {s}
                                                        </li>
                                                    ))
                                                ) : <li className="text-sm text-green-700 font-bold">No major recent scandals detected.</li>}
                                            </ul>
                                        </div>
                                    </div>
                                </Card>

                                {/* Ingredient Analysis */}
                                <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-8">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <h3 className="text-xl font-black uppercase text-[#f0e6d2] tracking-widest mb-1">Ingredients</h3>
                                            <div className="text-sm font-bold text-[#f0e6d2]/50">
                                                {audit.ingredientsAnalysis?.processingLevel || "Detailed Breakdown"}
                                            </div>
                                        </div>
                                        <div className="bg-[#f0e6d2]/10 px-4 py-2 rounded-xl text-[#f0e6d2] font-black uppercase text-xs">
                                            {audit.ingredientsAnalysis?.additivesCount || 0} Additives
                                        </div>
                                    </div>

                                    <div className="space-y-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                                        {audit.ingredientsAnalysis?.list?.map((ing: any, i: number) => (
                                            <div key={i} className="group">
                                                <div className="flex justify-between text-sm font-bold text-[#f0e6d2] mb-1">
                                                    <span>{ing.name}</span>
                                                    <span className={`${ing.impact === 'Bad' ? 'text-red-400' :
                                                        ing.impact === 'Good' ? 'text-green-400' : 'text-[#f0e6d2]/50'
                                                        }`}>{ing.percentage}</span>
                                                </div>
                                                <div className="w-full h-1.5 bg-[#f0e6d2]/10 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${ing.impact === 'Bad' ? 'bg-red-500' :
                                                            ing.impact === 'Good' ? 'bg-green-500' : 'bg-[#f0e6d2]/30'
                                                            }`}
                                                        style={{ width: ing.percentage?.replace('%', '') + '%' }}
                                                    ></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </Card>
                            </div>

                            {/* 3. Deep Dive: Health, Carbon & Eco Swap */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Health Scan */}
                                <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-8">
                                    <h3 className="text-lg font-bold text-[#f0e6d2] uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <HeartPulse className="h-5 w-5" /> Health Scan
                                    </h3>
                                    <div className="space-y-6">
                                        <div className="flex justify-between font-bold text-[#f0e6d2] text-xl">
                                            <span>Purity Score</span>
                                            <span>{audit.healthScan.score}/100</span>
                                        </div>
                                        <div className="bg-[#f0e6d2]/5 p-4 rounded-xl text-sm text-[#f0e6d2]/80 leading-relaxed border-l-2 border-[#f0e6d2]/20">
                                            {audit.healthScan.verdict}
                                        </div>
                                    </div>
                                </Card>

                                {/* Carbon Lifecycle */}
                                <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-8">
                                    <div className="flex items-center gap-3 mb-6">
                                        <Factory className="h-6 w-6 text-[#f0e6d2]" />
                                        <h3 className="text-lg font-bold text-[#f0e6d2] uppercase tracking-widest">Carbon Cost</h3>
                                    </div>
                                    <div className="flex flex-col gap-4">
                                        <div className="text-3xl font-black text-[#f0e6d2]">{audit.carbonFootprint.estimate}</div>
                                        <div className="text-xs text-[#f0e6d2]/60 leading-relaxed">
                                            {audit.carbonFootprint.lifecycleDetails}
                                        </div>
                                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mt-2">
                                            <div className={`h-full rounded-full ${audit.carbonFootprint.level === 'Low' ? 'bg-green-500 w-1/4' :
                                                audit.carbonFootprint.level === 'High' ? 'bg-red-500 w-full' : 'bg-yellow-500 w-1/2'
                                                }`}></div>
                                        </div>
                                    </div>
                                </Card>

                                {/* Eco Swap */}
                                {audit.ecoSwap.exists ? (
                                    <Card className="bg-gradient-to-br from-green-900/50 to-green-800/30 backdrop-blur-xl border border-green-500/30 rounded-[2.5rem] p-8 relative overflow-hidden flex flex-col justify-center">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/20 rounded-full blur-3xl pointer-events-none"></div>
                                        <h3 className="text-lg font-bold text-green-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                            <Leaf className="h-5 w-5" /> Eco Swap
                                        </h3>
                                        <div className="text-xl font-black text-white mb-2">{audit.ecoSwap.productName}</div>
                                        <p className="text-xs text-gray-300 leading-relaxed mb-4">"{audit.ecoSwap.reason}"</p>
                                        <Button className="w-full bg-green-500 hover:bg-green-400 text-[#1a2e1a] font-bold rounded-xl">
                                            Find Store
                                        </Button>
                                    </Card>
                                ) : (
                                    <Card className="bg-[#1a2e1a]/80 backdrop-blur-xl border border-[#f0e6d2]/10 rounded-[2.5rem] p-8 flex flex-col justify-center items-center text-center opacity-50">
                                        <Leaf className="h-8 w-8 text-[#f0e6d2] mb-2" />
                                        <div className="text-[#f0e6d2] font-bold">No Swap Needed</div>
                                    </Card>
                                )}
                            </div>

                            <Button onClick={reset} variant="ghost" className="w-full py-8 text-[#f0e6d2]/50 hover:text-[#f0e6d2] hover:bg-[#f0e6d2]/5 rounded-3xl uppercase tracking-widest text-sm font-bold">
                                Scan Another Item
                            </Button>
                        </div>
                    </div>
                )}
            </main>

            {/* AI Assistant Chat Interface */}
            <AIChatAssistant context={audit} />
        </div>
    );
}

// Sub-Component for AI Chat

// Helper to simple-render markdown (Bold & Newlines)
const renderMessageContent = (text: string) => {
    // 1. Handle Newlines
    const lines = text.split('\n');
    return lines.map((line, i) => (
        <div key={i} className="min-h-[1.2em]">
            {/* 2. Handle Bold (**text**) */}
            {line.split(/(\*\*.*?\*\*)/g).map((part, j) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} className="font-black text-white">{part.slice(2, -2)}</strong>;
                }
                return <span key={j}>{part}</span>;
            })}
        </div>
    ));
};

function AIChatAssistant({ context }: { context: any }) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<{ role: 'user' | 'model', content: string }[]>([
        { role: 'model', content: "Hello! I'm your Sustainability Assistant. Ask me anything about this product's impact, ingredients, or disposal!" }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isOpen]);

    const handleSend = async () => {
        if (!input.trim() || !context) return;

        const userMsg = input;
        setInput("");
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            const response = await chatWithProductAction(context, userMsg, messages);
            setMessages(prev => [...prev, { role: 'model', content: response }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', content: "Sorry, I encountered an error. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    if (!context) return null;

    return (
        <div className={`fixed bottom-6 right-6 z-50 transition-all duration-500 ease-in-out ${isOpen ? 'w-[550px] h-[800px] max-w-[calc(100vw-48px)] max-h-[calc(100vh-100px)]' : 'w-auto h-auto'}`}>
            {isOpen ? (
                <Card className="w-full h-full bg-[#1a2e1a]/95 backdrop-blur-xl border border-[#f0e6d2]/20 shadow-2xl rounded-[2rem] flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in">
                    {/* Header */}
                    <div className="p-6 border-b border-[#f0e6d2]/10 flex justify-between items-center bg-[#f0e6d2]/5">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center">
                                <Zap className="h-5 w-5 text-[#1a2e1a] fill-[#1a2e1a]" />
                            </div>
                            <div>
                                <div className="font-bold text-[#f0e6d2]">Eco Assistant</div>
                                <div className="text-xs text-green-400 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> Online
                                </div>
                            </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-[#f0e6d2]/50 hover:text-[#f0e6d2]">
                            <Minimize2 className="h-5 w-5" />
                        </Button>
                    </div>

                    {/* Messages */}
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                        {messages.map((m, i) => (
                            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${m.role === 'user'
                                    ? 'bg-[#f0e6d2] text-[#1a2e1a] rounded-tr-none'
                                    : 'bg-white/10 text-[#f0e6d2] rounded-tl-none border border-[#f0e6d2]/10'
                                    }`}>
                                    {renderMessageContent(m.content)}
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-white/10 p-4 rounded-2xl rounded-tl-none flex gap-2">
                                    <span className="w-2 h-2 bg-[#f0e6d2]/50 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-[#f0e6d2]/50 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-2 h-2 bg-[#f0e6d2]/50 rounded-full animate-bounce delay-200"></span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="p-4 border-t border-[#f0e6d2]/10 bg-[#f0e6d2]/5">
                        <div className="relative">
                            <Input
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Ask about ingredients, impact..."
                                className="bg-[#1a2e1a]/50 border-none text-[#f0e6d2] placeholder:text-[#f0e6d2]/30 rounded-xl pr-12 py-6 focus-visible:ring-1 focus-visible:ring-green-500"
                            />
                            <Button
                                onClick={handleSend}
                                disabled={!input.trim() || loading}
                                className="absolute right-1 top-1 h-10 w-10 bg-green-500 hover:bg-green-400 text-[#1a2e1a] rounded-lg p-0 flex items-center justify-center transition-all"
                            >
                                <Send className="h-5 w-5" />
                            </Button>
                        </div>
                    </div>
                </Card>
            ) : (
                <Button
                    onClick={() => setIsOpen(true)}
                    className="h-20 w-20 rounded-full bg-green-500 hover:bg-green-400 text-[#1a2e1a] shadow-lg shadow-green-500/20 flex items-center justify-center transition-all hover:scale-110 animate-in zoom-in"
                >
                    <MessageSquare className="h-10 w-10 fill-[#1a2e1a]" />
                </Button>
            )}
        </div>
    );
}
