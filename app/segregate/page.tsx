"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Webcam from "react-webcam";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Upload, Camera, Loader, CheckCircle, AlertTriangle, RefreshCw, Image as ImageIcon, Video, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "react-hot-toast";
import { analyzeVideoAction, saveSegregationReport, getUserByEmail, verifyWaste, detectWasteAction } from "@/utils/db/actions";
import { SegregationResult } from "@/utils/ai/VideoScanner";
import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";

import dynamic from 'next/dynamic';
const LocationMap = dynamic(() => import('@/components/LocationPicker'), { ssr: false });

const CAMERA_VIDEO_CONSTRAINTS = {
    width: 1280,
    height: 720,
    facingMode: "environment",
};

export default function SegregationPage() {
    const [isClient, setIsClient] = useState(false);
    const [mode, setMode] = useState<'photo' | 'video' | 'live'>('photo');
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<SegregationResult | null>(null);
    const [user, setUser] = useState<any>(null);
    const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

    const [showLocationConfirm, setShowLocationConfirm] = useState(false);
    const [confirmLocation, setConfirmLocation] = useState<{ lat: number, lng: number } | null>(null);

    // AI & Camera Refs
    const webcamRef = useRef<Webcam>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const overlayRef = useRef<HTMLCanvasElement>(null);

    // AI Model State (COCO-SSD Only)
    const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null);
    const [modelReady, setModelReady] = useState(false);
    const [modelStatus, setModelStatus] = useState('Loading AI...');
    const requestRef = useRef<number>();

    // Store base64 image for report
    const [base64Image, setBase64Image] = useState<string | null>(null);

    // Hybrid Detection State
    const [smartDetections, setSmartDetections] = useState<any[]>([]);
    const [frozenFrame, setFrozenFrame] = useState<string | null>(null); // For "Snap & Solve"
    const lastSmartCheck = useRef<number>(0);

    // Router
    const { push } = useRouter();

    // Initialize COCO-SSD
    useEffect(() => {
        setIsClient(true);
        const init = async () => {
            // Load User
            const email = localStorage.getItem('userEmail');
            if (email) {
                const u = await getUserByEmail(email);
                setUser(u);
            }
            // Get Location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                    (err) => console.log("Location denied", err)
                );
            }

            // Load COCO-SSD Model
            try {
                setModelStatus('Loading TensorFlow...');
                await tf.ready();

                setModelStatus('Loading COCO-SSD...');
                const loadedModel = await cocoSsd.load({ base: 'mobilenet_v2' });
                setModel(loadedModel);
                setModelReady(true);
                setModelStatus('AI Ready');
                console.log("✅ COCO-SSD loaded for detection");
            } catch (err) {
                console.error("Failed to load models:", err);
                setModelStatus('Model failed to load');
            }
        };
        init();
    }, []);

    // UNIVERSAL WASTE CLASSIFIER - Strict Mapping for Best Accuracy
    const getWasteCategory = (className: string) => {
        const lower = className.toLowerCase();

        // 1. Wet/Organic (Compostable)
        // High confidence organic items
        if (['banana', 'apple', 'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'potted plant', 'onion', 'potato'].includes(lower)) {
            return { label: 'Wet Waste (Organic)', color: '#ef4444', bin: 'Green Bin' }; // Red/Green for organic
        }

        // 2. Dry Recycling (Plastic/Metal/Glass)
        // Common containers found in trash
        if (['bottle', 'wine glass', 'cup', 'can', 'bowl', 'plastic bag', 'water bottle'].includes(lower)) {
            return { label: 'Recyclable (Dry)', color: '#3b82f6', bin: 'Blue Bin' };
        }

        // 3. E-Waste (Electronics)
        // High value hazardous waste
        if (['cell phone', 'laptop', 'mouse', 'keyboard', 'remote', 'tv', 'microwave', 'oven', 'toaster', 'clock', 'hair drier'].includes(lower)) {
            return { label: 'E-Waste (Hazardous)', color: '#8b5cf6', bin: 'Red Bin' };
        }

        // 4. Paper/Cardboard
        if (['book', 'paper', 'notebook'].includes(lower)) {
            return { label: 'Paper Waste', color: '#f59e0b', bin: 'Blue Bin' };
        }

        // 5. Textiles/Cloth
        if (['backpack', 'handbag', 'suitcase', 'tie', 'umbrella', 'teddy bear'].includes(lower)) {
            return { label: 'Textile/Donation', color: '#ec4899', bin: 'Donation Box' };
        }

        // 6. Bulky/Special
        if (['chair', 'couch', 'bed', 'dining table', 'toilet', 'refrigerator', 'potted plant'].includes(lower)) {
            return { label: 'Bulky Waste', color: '#22c55e', bin: 'Special Pickup' };
        }

        // 7. Ignore/Non-Waste (Hallucination Prevention)
        // If it sees an animal or vehicle, it's likely background or error in a waste context
        if (['person', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe', 'bird', 'car', 'truck', 'motorcycle', 'airplane', 'bus', 'train', 'boat', 'traffic light', 'stop sign', 'bench'].includes(lower)) {
            return null; // Return null to skip drawing
        }

        // Default to General Dry Waste if it's a known object but fits nowhere else (e.g. 'scissors', 'vase')
        return { label: 'Dry Waste (General)', color: '#64748b', bin: 'Blue Bin' };
    };

    // COCO-SSD Detection Loop
    const lastPredictionsRef = useRef<cocoSsd.DetectedObject[]>([]);

    useEffect(() => {
        let animationFrameId: number;

        const detectFrame = async () => {
            // IF FROZEN, STOP DETECTING (Save Resources & Keep Static)
            if (frozenFrame) return;

            if (mode !== 'live' || !model || !webcamRef.current?.video || webcamRef.current.video.readyState !== 4) {
                if (mode !== 'live') return;
                animationFrameId = requestAnimationFrame(detectFrame);
                return;
            }

            const video = webcamRef.current.video;
            const canvas = overlayRef.current;

            if (!canvas || !video) {
                animationFrameId = requestAnimationFrame(detectFrame);
                return;
            }

            const ctx = canvas.getContext("2d");
            if (!ctx) {
                animationFrameId = requestAnimationFrame(detectFrame);
                return;
            }

            // Sync Canvas Size
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
            }

            // --- REAL-TIME COCO-SSD DETECTION (Video Feed Only) ---
            try {
                // Lower threshold to 0.4 for broader detection
                const predictions = await model.detect(video, 10, 0.4);
                lastPredictionsRef.current = predictions;

                // --- DRAWING ---
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.lineWidth = 3;

                // Draw COCO-SSD Predictions (Dotted)
                predictions.forEach((prediction) => {
                    const category = getWasteCategory(prediction.class);
                    if (!category) return;

                    const [x, y, width, height] = prediction.bbox;
                    const color = category.color;

                    ctx.save();
                    ctx.globalAlpha = 0.6;
                    ctx.strokeStyle = color;
                    ctx.setLineDash([5, 5]);
                    ctx.strokeRect(x, y, width, height);

                    ctx.fillStyle = color;
                    ctx.font = 'bold 12px Arial';
                    ctx.fillText(prediction.class, x, y - 5);
                    ctx.restore();
                });

                // Status Indicator
                ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
                ctx.fillRect(10, 10, 300, 30);
                ctx.fillStyle = '#4ade80';
                ctx.font = 'bold 14px Arial';
                const activeCount = predictions.filter(p => getWasteCategory(p.class) !== null).length;
                ctx.fillText(`⚡ Live Preview: ${activeCount} items`, 20, 30);

            } catch (err) {
                console.error("Detection error:", err);
            }

            animationFrameId = requestAnimationFrame(detectFrame);
        };

        if (mode === 'live' && model && !frozenFrame) { // Only run if NOT frozen
            console.log("Starting Live Detection Loop");
            detectFrame();
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [mode, model, frozenFrame]); // Re-run when frozenFrame changes

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const selected = e.target.files[0];
            setFile(selected);
            setPreviewUrl(URL.createObjectURL(selected));
            setResult(null);
            setBase64Image(null);
        }
    };

    const handleAnalyze = async () => {
        if (!user && !localStorage.getItem('userEmail')) {
            toast.error("Please login first.");
            return;
        }

        setAnalyzing(true);
        try {
            let analysisResult: any;
            let currentBase64 = "";

            if (mode === 'photo') {
                if (!file) throw new Error("No photo selected");
                const reader = new FileReader();
                const base64Promise = new Promise<string>((resolve) => {
                    reader.onload = (e) => resolve((e.target?.result as string).split(',')[1]);
                    reader.readAsDataURL(file);
                });
                currentBase64 = await base64Promise;

                // Use detectWasteAction for detailed multi-modal analysis (same as Live)
                const detectRes = await detectWasteAction(currentBase64);

                if (detectRes && detectRes.objects) {
                    setSmartDetections(detectRes.objects); // detailed list

                    const tips = detectRes.objects.map((o: any) => o.recycling_tip).filter(Boolean);
                    analysisResult = {
                        summary: detectRes.summary,
                        suggestedBins: ["Check Smart Guide"],
                        analysis: detectRes.objects.map((obj: any) => ({
                            category: obj.category,
                            count: 1,
                            reasoning: obj.recycling_tip,
                            confidence: obj.confidence,
                            hazardLevel: obj.hazard_level
                        })),
                        segregationGuide: tips,
                        recyclingInstructions: ["Sort by category"],
                    };
                } else {
                    // Fallback
                    const verifyRes = await verifyWaste(currentBase64);
                    analysisResult = {
                        summary: `Detected ${verifyRes.quantity} of ${verifyRes.wasteType}.`,
                        suggestedBins: verifyRes.recyclingInstructions ? ["Check Instructions"] : ["General Waste"],
                        analysis: [{
                            category: verifyRes.wasteType,
                            count: 1,
                            reasoning: verifyRes.impactAnalysis.environmentalImpact,
                            confidence: verifyRes.confidence,
                            hazardLevel: verifyRes.hazardLevel,
                        }],
                        segregationGuide: verifyRes.segregationGuide,
                        recyclingInstructions: verifyRes.recyclingInstructions,
                        contaminationDetail: verifyRes.contaminationDetail,
                    };
                }

            } else if (mode === 'video') {
                if (!file || !videoRef.current || !canvasRef.current) throw new Error("No video loaded");

                // Extract Frames logic roughly
                const video = videoRef.current;
                const canvas = canvasRef.current;
                const ctx = canvas.getContext("2d");
                if (video.readyState < 1) await new Promise(r => video.onloadedmetadata = r); // wait load

                const frames: string[] = [];
                // Capture just 3 frames for speed
                for (let i = 0; i < 3; i++) {
                    video.currentTime = (video.duration / 3) * i;
                    await new Promise(r => video.onseeked = r);
                    ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
                    frames.push(canvas.toDataURL("image/jpeg", 0.6).split(",")[1]);
                }
                currentBase64 = frames[0]; // Use first frame as the main image
                const videoAnalysis = await analyzeVideoAction(frames);

                // ALSO run detailed detection on the first frame to populate the "Smart List"
                const detailRes = await detectWasteAction(currentBase64);
                if (detailRes && detailRes.objects) {
                    setSmartDetections(detailRes.objects);
                }

                analysisResult = {
                    ...videoAnalysis, // Use video summary
                    // But ensure segregation guide is populated if missing
                    segregationGuide: videoAnalysis.segregationGuide || detailRes.objects.map((o: any) => o.recycling_tip).filter(Boolean),
                };

            } else if (mode === 'live') {
                if (!webcamRef.current) throw new Error("Camera not ready");

                // 1. Capture Screenshot ("Freeze")
                const screenshot = webcamRef.current.getScreenshot();
                if (!screenshot) throw new Error("Failed to capture");
                setFrozenFrame(screenshot); // Freeze the UI

                // 2. Prepare for Analysis
                currentBase64 = screenshot.split(',')[1];

                // 3. Detailed Smart Scan (Snap & Solve)
                // Use detectWasteAction for the boxes instead of just verifyWaste
                const detectRes = await detectWasteAction(currentBase64);

                if (detectRes && detectRes.objects) {
                    setSmartDetections(detectRes.objects);

                    // Construct Result with "Proper Detail" using new fields
                    const tips = detectRes.objects.map((o: any) => o.recycling_tip).filter(Boolean);

                    analysisResult = {
                        summary: detectRes.summary || "Multiple items detected.",
                        suggestedBins: ["Check Smart Bins"],
                        analysis: detectRes.objects.map((obj: any) => ({
                            category: obj.category,
                            count: 1,
                            reasoning: obj.recycling_tip || `Detected ${obj.name}`,
                            confidence: obj.confidence,
                            hazardLevel: obj.hazard_level || "Low"
                        })),
                        // Aggregate tips for the guide
                        segregationGuide: tips.length > 0 ? tips : ["Separate by category", "Check local recycling rules"],
                        recyclingInstructions: ["Sort by category"],
                    };
                } else {
                    // Fallback if detection fails
                    const verifyRes = await verifyWaste(currentBase64);
                    analysisResult = {
                        summary: `Live Scan: ${verifyRes.wasteType} detected.`,
                        suggestedBins: ["Recycle"],
                        analysis: [{
                            category: verifyRes.wasteType,
                            count: 1,
                            reasoning: verifyRes.impactAnalysis.environmentalImpact,
                            confidence: verifyRes.confidence,
                            hazardLevel: verifyRes.hazardLevel,
                        }],
                        segregationGuide: verifyRes.segregationGuide,
                        recyclingInstructions: verifyRes.recyclingInstructions,
                        contaminationDetail: verifyRes.contaminationDetail,
                    };
                }
            }

            setResult(analysisResult);
            setBase64Image(currentBase64);
            toast.success("Analysis Complete!");

        } catch (error) {
            console.error(error);
            toast.error("Analysis Failed");
            setFrozenFrame(null); // Unfreeze if error
        } finally {
            setAnalyzing(false);
        }
    };

    // --- RENDER FROZEN BOXES (Static Overlay) ---
    // We can't use the canvas loop because video is hidden. We need a simpler static overlay on the image.
    // Or we can just draw once on a canvas on top of the image.
    useEffect(() => {
        if (frozenFrame && smartDetections.length > 0 && overlayRef.current) {
            const canvas = overlayRef.current;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Ensure canvas matches image aspect ratio (assuming screenshot is 16:9 like video)
            // We'll rely on CSS 'object-cover' or similar, but for boxes coordinates are critical.
            // Ideally we create an Image object to get naturalDims but let's assume standard webcam res (1920x1080 or 1280x720)
            // The screenshot string is usually same resolution as video.

            const img = new Image();
            img.onload = () => {
                canvas.width = img.width;
                canvas.height = img.height;

                ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear COCO

                // Draw Detections
                smartDetections.forEach((obj) => {
                    const category = getWasteCategory(obj.name) || { label: obj.category, color: obj.color || '#4ade80' };
                    const color = obj.color || '#4ade80';

                    if (obj.box_2d) {
                        const [ymin, xmin, ymax, xmax] = obj.box_2d;
                        const x = (xmin / 1000) * canvas.width;
                        const y = (ymin / 1000) * canvas.height;
                        const w = ((xmax - xmin) / 1000) * canvas.width;
                        const h = ((ymax - ymin) / 1000) * canvas.height;

                        ctx.lineWidth = 2; // Thinner lines
                        ctx.strokeStyle = color;
                        ctx.strokeRect(x, y, w, h);

                        // SMALLER Labels
                        ctx.font = 'bold 12px Inter, sans-serif';
                        const text = ` ${obj.name} `;
                        const tw = ctx.measureText(text).width;
                        const th = 16; // fixed height for small text

                        // Draw Label Background (Inside box at top left if fits, else above)
                        // Doing "Above" avoids covering the object
                        const ly = y > 20 ? y - 20 : y;

                        ctx.fillStyle = color;
                        ctx.fillRect(x, ly, tw + 8, 20); // Small padded box

                        ctx.fillStyle = '#1a2e1a'; // Dark text
                        ctx.fillText(text, x + 4, ly + 14); // Centered in the small box
                    }
                });
            };
            img.src = frozenFrame;
        }
    }, [frozenFrame, smartDetections]);


    const handleRetake = () => {
        setFrozenFrame(null);
        setSmartDetections([]);
        setResult(null);
    };

    const handleReportRedirect = () => {
        if (!result) return;
        // Save result and image to localStorage for Report Page
        localStorage.setItem('pendingReport', JSON.stringify({ ...result, image: base64Image }));
        push('/report');
    }

    if (!isClient) return null;

    return (
        <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] font-sans flex flex-col relative">
            {/* Header */}
            <div className="w-full max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center z-50 animate-in slide-in-from-top-4 duration-700 gap-4">
                <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-2xl backdrop-blur-md border border-white/10 shadow-xl">
                            <Upload className="h-5 w-5 text-[#4ade80]" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-white">AI Waste Scanner</h1>
                            <p className="text-[10px] text-[#f0e6d2]/60 uppercase tracking-widest">Multi-Modal Detection</p>
                        </div>
                    </div>
                </div>

                {/* Mode Switcher */}
                <div className="flex bg-black/20 p-1 rounded-xl backdrop-blur-md border border-white/10">
                    {[
                        { id: 'photo', icon: ImageIcon, label: 'Photo' },
                        { id: 'video', icon: Video, label: 'Video' },
                        { id: 'live', icon: Camera, label: 'Live' }
                    ].map((m: any) => (
                        <button
                            key={m.id}
                            onClick={() => { setMode(m.id); setResult(null); setFile(null); setPreviewUrl(null); setFrozenFrame(null); setSmartDetections([]); }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300 ${mode === m.id
                                ? 'bg-[#f0e6d2] text-[#1a2e1a] shadow-lg'
                                : 'text-[#f0e6d2]/60 hover:bg-white/5 hover:text-white'
                                }`}
                        >
                            <m.icon className="h-4 w-4" />
                            {m.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content - 2 Column Grid */}
            <main className="flex-1 w-full max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

                {/* LEFT COLUMN: Camera + Legend */}
                <div className="flex flex-col gap-3">
                    {/* INPUT AREA */}
                    <div className={`relative w-full rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl backdrop-blur-sm group transition-all duration-500 ${mode === 'live' ? 'h-[50vh] md:h-[65vh]' : 'aspect-square md:aspect-video lg:aspect-square'}`}>

                        {/* Dark overlay background */}
                        <div className="absolute inset-0 bg-black/40 pointer-events-none" />

                        {/* Camera Flip Button */}
                        {mode === 'live' && (
                            <button
                                onClick={() => setFacingMode(prev => prev === 'user' ? 'environment' : 'user')}
                                className="absolute top-6 right-6 z-50 p-3 bg-black/60 rounded-full text-white border border-white/20 hover:bg-white/20 transition-all backdrop-blur-md"
                            >
                                <RefreshCw className="h-6 w-6" />
                            </button>
                        )}

                        {/* Photo Upload UI */}
                        {mode === 'photo' && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 z-10">
                                {!previewUrl ? (
                                    <label className="cursor-pointer group flex flex-col items-center">
                                        <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                                        <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border-2 border-dashed border-[#f0e6d2]/30 group-hover:border-[#4ade80] group-hover:scale-110 transition-all duration-300">
                                            <Upload className="h-12 w-12 text-[#f0e6d2]/50 group-hover:text-[#4ade80]" />
                                        </div>
                                        <p className="text-center mt-6 text-[#f0e6d2]/90 font-bold text-lg tracking-wide">Click to Upload Photo</p>
                                        <p className="text-[#f0e6d2]/50 text-sm mt-2">Supports JPG, PNG</p>
                                    </label>
                                ) : (
                                    <div className="relative w-full h-full">
                                        <img src={previewUrl} className="w-full h-full object-contain" />
                                        <button onClick={() => { setPreviewUrl(null); setFile(null); }} className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-red-500/80 transition-colors">
                                            <RefreshCw className="h-5 w-5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Video Upload UI */}
                        {mode === 'video' && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 z-10">
                                {!previewUrl ? (
                                    <label className="cursor-pointer group flex flex-col items-center">
                                        <input type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
                                        <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border-2 border-dashed border-[#f0e6d2]/30 group-hover:border-[#4ade80] group-hover:scale-110 transition-all duration-300">
                                            <Video className="h-12 w-12 text-[#f0e6d2]/50 group-hover:text-[#4ade80]" />
                                        </div>
                                        <p className="text-center mt-6 text-[#f0e6d2]/90 font-bold text-lg tracking-wide">Click to Upload Video</p>
                                        <p className="text-[#f0e6d2]/50 text-sm mt-2">MP4, WebM</p>
                                    </label>
                                ) : (
                                    <div className="relative w-full h-full">
                                        <video ref={videoRef} src={previewUrl} controls className="w-full h-full object-contain" />
                                        <button onClick={() => { setPreviewUrl(null); setFile(null); }} className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-red-500/80 transition-colors">
                                            <RefreshCw className="h-5 w-5" />
                                        </button>
                                        <canvas ref={canvasRef} className="hidden" />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Live Camera UI */}
                        {mode === 'live' && (
                            <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
                                {(!model || !modelReady) && (
                                    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md">
                                        <Loader className="h-10 w-10 text-[#4ade80] animate-spin mb-4" />
                                        <p className="text-[#f0e6d2] tracking-widest text-sm">{modelStatus}</p>
                                    </div>
                                )}
                                {/* Live Camera UI - REPLACED WITH FROZEN IMAGE IF CAPTURED */}
                                {frozenFrame ? (
                                    <img src={frozenFrame} className="absolute inset-0 w-full h-full object-cover z-20" />
                                ) : (
                                    <Webcam
                                        ref={webcamRef}
                                        audio={false}
                                        className="absolute inset-0 w-full h-full object-cover"
                                        videoConstraints={{
                                            facingMode: facingMode,
                                            width: { ideal: 1920 },
                                            height: { ideal: 1080 }
                                        }}
                                        screenshotFormat="image/jpeg"
                                    />
                                )}

                                <canvas
                                    ref={overlayRef}
                                    className="absolute inset-0 w-full h-full pointer-events-none z-30 object-cover"
                                />

                                {/* LIVE FEED BADGE */}
                                <div className="absolute top-6 left-6 flex flex-col items-start gap-2 z-40 pointer-events-none">
                                    <div className="flex items-center gap-2 bg-red-500/20 px-3 py-1 rounded-full border border-red-500/50 backdrop-blur-md">
                                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                        <span className="text-[10px] font-bold text-red-400 tracking-widest">LIVE FEED</span>
                                    </div>
                                    <div className="bg-black/60 px-2 py-1 rounded border border-white/20 text-[10px] text-white font-mono">
                                        {model && modelReady ? "⚡ High-Speed Detection Active" : modelStatus}
                                    </div>
                                </div>

                                {/* MODEL STATUS BADGE */}
                                <div className="absolute top-6 right-6 flex items-center gap-2 bg-green-600/80 px-3 py-1 rounded-full border border-green-400/50 backdrop-blur-md z-40">
                                    <span className="text-[10px] font-bold text-white tracking-widest">
                                        {model && modelReady ? `AI READY` : 'LOADING...'}
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* Analyze Button (FAB) */}
                        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-40">
                            <Button
                                onClick={handleAnalyze}
                                disabled={analyzing || (!file && mode !== 'live')}
                                className="rounded-full h-20 w-20 bg-[#f0e6d2] hover:bg-white text-[#1a2e1a] shadow-[0_0_30px_rgba(240,230,210,0.3)] hover:scale-110 transition-all duration-300 border-4 border-[#1a2e1a] flex flex-col items-center justify-center gap-1"
                            >
                                {analyzing ? <Loader className="animate-spin h-8 w-8" /> : (
                                    <>
                                        <Search className="h-8 w-8" />
                                        <span className="text-[10px] font-bold uppercase tracking-tighter leading-none">Scan</span>
                                    </>
                                )}
                            </Button>
                        </div>

                        {/* RETAKE BUTTON (If Frozen) */}
                        {frozenFrame && (
                            <div className="absolute bottom-6 right-6 z-40">
                                <Button
                                    onClick={handleRetake}
                                    className="rounded-full h-14 w-14 bg-white/20 hover:bg-white text-white hover:text-black backdrop-blur-md border border-white/20 transition-all"
                                >
                                    <RefreshCw className="h-6 w-6" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* WASTE CLASSIFICATION LEGEND - Below Camera */}
                    {mode === 'live' && (
                        <div className="w-full mt-4 mb-4 bg-[#1a2e1a]/80 backdrop-blur-md rounded-2xl border border-[#f0e6d2]/20 p-4">
                            <h3 className="text-xs font-bold text-[#f0e6d2]/60 uppercase tracking-widest mb-3 text-center">Waste Classification Guide</h3>
                            <div className="flex flex-wrap gap-2 justify-center">
                                <div className="flex items-center gap-2 px-3 py-2 bg-red-500/20 rounded-lg border border-red-500/40">
                                    <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Wet / Organic</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/20 rounded-lg border border-blue-500/40">
                                    <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Dry / Recyclable</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-purple-500/20 rounded-lg border border-purple-500/40">
                                    <div className="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(139,92,246,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">E-Waste</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-teal-500/20 rounded-lg border border-teal-500/40">
                                    <div className="w-3 h-3 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Glass</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/20 rounded-lg border border-amber-500/40">
                                    <div className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Paper</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-pink-500/20 rounded-lg border border-pink-500/40">
                                    <div className="w-3 h-3 rounded-full bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Textile</span>
                                </div>
                                <div className="flex items-center gap-2 px-3 py-2 bg-green-500/20 rounded-lg border border-green-500/40">
                                    <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                                    <span className="text-xs font-bold text-white uppercase tracking-wider">Bulky</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div> {/* END LEFT COLUMN */}

                {/* RESULTS AREA */}
                <div className="bg-white/5 rounded-[2.5rem] border border-white/10 p-8 min-h-[500px] flex flex-col relative overflow-hidden backdrop-blur-sm shadow-2xl">
                    {!result ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
                            <div className="w-24 h-24 mb-6 rounded-full border-2 border-dashed border-[#f0e6d2] flex items-center justify-center animate-pulse">
                                <Search className="h-8 w-8 text-[#f0e6d2]" />
                            </div>
                            <h3 className="text-xl font-bold text-[#f0e6d2]">Waiting for Input</h3>
                            <p className="text-sm text-[#f0e6d2]/60 mt-2 max-w-xs">Select a mode and capture raw footage for AI Analysis.</p>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-bottom-10 duration-700 h-full overflow-y-auto custom-scrollbar">
                            {/* Summary Header */}
                            <div className="flex items-center gap-3 mb-6">
                                <div className="bg-[#4ade80]/20 p-2 rounded-lg">
                                    <CheckCircle className="h-6 w-6 text-[#4ade80]" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-white">Analysis Complete</h2>
                                    <p className="text-xs text-[#f0e6d2]/60">Confidence: {result.analysis?.[0]?.confidence ? Math.round(result.analysis[0].confidence * 100) : 95}%</p>
                                </div>
                            </div>

                            <div className="space-y-6 pb-20">
                                {/* Core Findings */}
                                <div className="bg-black/20 rounded-2xl p-6 border border-white/5">
                                    <h3 className="text-xs font-bold text-[#f0e6d2]/40 uppercase tracking-widest mb-4">Detected Waste</h3>
                                    <div className="space-y-4">
                                        {/* DETAILED RESULTS for Smart Scan (Live/Photo/Video) */}
                                        {(smartDetections.length > 0) ? (
                                            smartDetections.map((item, i) => (
                                                <div key={i} className="bg-white/5 rounded-xl p-4 border border-white/5 hover:bg-white/10 transition-colors">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div>
                                                            <p className="text-lg font-bold text-white flex items-center gap-2">
                                                                {item.name}
                                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-white/10" style={{ color: item.color }}>{item.category}</span>
                                                            </p>
                                                            <p className="text-xs text-[#f0e6d2]/50 uppercase tracking-wide mt-1">
                                                                Confidence: {Math.round(item.confidence * 100)}%
                                                            </p>
                                                        </div>
                                                        <span className="text-xs font-bold px-2 py-1 rounded bg-black/40 text-white border border-white/10">
                                                            {item.hazard_level === 'High' ? '⚠️ High Hazard' : '✅ Low Hazard'}
                                                        </span>
                                                    </div>

                                                    {/* Details Grid */}
                                                    <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-[#f0e6d2]/80">
                                                        {item.material_composition && (
                                                            <div className="bg-black/20 p-2 rounded">
                                                                <span className="block text-[#f0e6d2]/40 uppercase text-[9px]">Material</span>
                                                                {item.material_composition}
                                                            </div>
                                                        )}
                                                        {item.impact && (
                                                            <div className="bg-black/20 p-2 rounded">
                                                                <span className="block text-[#f0e6d2]/40 uppercase text-[9px]">Impact</span>
                                                                {item.impact}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Recycling Tip */}
                                                    {item.recycling_tip && (
                                                        <div className="mt-3 p-2 bg-[#facc15]/10 rounded border border-[#facc15]/20 flex items-start gap-2">
                                                            <RefreshCw className="h-3 w-3 text-[#facc15] mt-0.5" />
                                                            <p className="text-xs text-[#f0e6d2]">{item.recycling_tip}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            /* Standard Results (Photo/Video) */
                                            result.analysis.map((item, i) => (
                                                <div key={i} className="flex justify-between items-start border-b border-white/5 pb-4 last:border-0">
                                                    <div>
                                                        <p className="text-lg font-bold text-white">{item.category}</p>
                                                        <p className="text-xs text-[#f0e6d2]/50 mt-1 uppercase tracking-wide">Hazard Level: <span className={item.hazardLevel === 'High' ? 'text-red-400' : 'text-green-400'}>{item.hazardLevel || 'Low'}</span></p>
                                                        <p className="text-sm text-[#f0e6d2]/70 mt-2 leading-relaxed">{item.reasoning}</p>
                                                    </div>
                                                    <span className="text-2xl font-bold text-[#4ade80]">{item.count}x</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                {/* Smart Segregation Guide (New) */}
                                {(result.segregationGuide || result.recyclingInstructions) && (
                                    <div className="bg-[#facc15]/10 rounded-2xl p-6 border border-[#facc15]/20">
                                        <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <RefreshCw className="h-4 w-4" /> Smart Sorting Guide
                                        </h3>
                                        <ul className="space-y-3">
                                            {(result.segregationGuide || result.recyclingInstructions || []).map((step, i) => (
                                                <li key={i} className="flex items-start gap-3 text-sm text-[#f0e6d2]/90">
                                                    <span className="w-5 h-5 rounded-full bg-[#facc15]/20 text-[#facc15] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                                                    <span>{step}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        {result.contaminationDetail && (
                                            <div className="mt-4 p-3 bg-red-500/10 rounded-lg border border-red-500/20 flex items-start gap-3">
                                                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
                                                <p className="text-xs text-red-200"><span className="font-bold text-red-400">Contamination Alert:</span> {result.contaminationDetail}</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Action Items */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-[#3b82f6]/10 rounded-2xl p-5 border border-[#3b82f6]/20">
                                        <h4 className="text-xs font-bold text-[#3b82f6] uppercase mb-2">Suggested Bin</h4>
                                        <p className="text-lg font-bold text-white">{result.suggestedBins?.[0] || "General"}</p>
                                    </div>
                                    <div className="bg-[#eab308]/10 rounded-2xl p-5 border border-[#eab308]/20">
                                        <h4 className="text-xs font-bold text-[#eab308] uppercase mb-2">Reward Pot</h4>
                                        <p className="text-lg font-bold text-white">+50 Pts</p>
                                    </div>
                                </div>
                            </div>

                            {/* Sticky Bottom Action */}
                            <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-[#1a2e1a] via-[#1a2e1a] to-transparent">
                                <Button onClick={handleReportRedirect} className="w-full bg-[#4ade80] hover:bg-[#22c55e] text-[#1a2e1a] font-bold py-6 text-lg rounded-xl shadow-lg shadow-green-900/20 transition-all hover:scale-[1.02]">
                                    Report Incident & Collect
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Modal Removed - Redirects to /report */}
        </div>
    );
}
