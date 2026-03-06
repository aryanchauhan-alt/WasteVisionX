"use client";

import { useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { Loader, Camera, Check, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VerificationScannerProps {
    onCapture: (imageBase64: string) => void;
    isVerifying?: boolean;
}

export default function VerificationScanner({ onCapture, isVerifying = false }: VerificationScannerProps) {
    const webcamRef = useRef<Webcam>(null);
    const [imgSrc, setImgSrc] = useState<string | null>(null);
    const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
    const [cameraError, setCameraError] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const capture = useCallback(() => {
        if (webcamRef.current) {
            const image = webcamRef.current.getScreenshot();
            if (image) {
                setImgSrc(image);
            }
        }
    }, [webcamRef]);

    const handleConfirm = () => {
        if (imgSrc) {
            // strip prefix if present
            const base64 = imgSrc.split(',')[1];
            onCapture(base64);
        }
    };

    const handleRetake = () => {
        setImgSrc(null);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = e.target?.result as string;
                setImgSrc(result);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="relative w-full h-full bg-black rounded-3xl overflow-hidden flex flex-col items-center justify-center">
            {/* Camera Feed or Captured Image */}
            {imgSrc ? (
                <img src={imgSrc} alt="Captured" className="absolute inset-0 w-full h-full object-cover" />
            ) : (
                <>
                    {!cameraError ? (
                        <Webcam
                            ref={webcamRef}
                            className="absolute inset-0 w-full h-full object-cover"
                            videoConstraints={{ facingMode: facingMode }}
                            audio={false}
                            screenshotFormat="image/jpeg"
                            onUserMediaError={() => setCameraError(true)}
                        />
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50 space-y-4">
                            <p>Camera Not Available</p>
                            <Button onClick={() => fileInputRef.current?.click()} variant="outline">Upload Image</Button>
                        </div>
                    )}
                </>
            )}

            {/* Overlay UI */}
            <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-6">
                {/* Top Status */}
                <div className="bg-black/50 backdrop-blur-md px-4 py-2 rounded-full self-center border border-white/10 flex gap-4 pointer-events-auto">
                    <p className="text-white font-bold text-sm tracking-widest uppercase self-center">
                        {imgSrc ? "Review Photo" : "Live Capture"}
                    </p>
                    {!imgSrc && !cameraError && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-white/70 hover:text-white"
                            onClick={() => setFacingMode(prev => prev === 'user' ? 'environment' : 'user')}
                        >
                            <RotateCcw className="h-4 w-4" />
                        </Button>
                    )}
                </div>

                {/* Bottom Controls */}
                <div className="pointer-events-auto flex items-center justify-center gap-6 pb-8">
                    {imgSrc ? (
                        <>
                            <Button
                                onClick={handleRetake}
                                disabled={isVerifying}
                                className="h-14 w-14 rounded-full bg-white/20 hover:bg-white/40 text-white border border-white/20 p-0"
                            >
                                <RotateCcw className="h-6 w-6" />
                            </Button>
                            <Button
                                onClick={handleConfirm}
                                disabled={isVerifying}
                                className="h-20 w-20 rounded-full bg-[#4ade80] hover:bg-[#22c55e] text-[#1a2e1a] shadow-lg shadow-green-500/30 p-0 flex flex-col items-center justify-center"
                            >
                                {isVerifying ? (
                                    <Loader className="h-8 w-8 animate-spin" />
                                ) : (
                                    <Check className="h-10 w-10 font-bold" />
                                )}
                            </Button>
                        </>
                    ) : (
                        <div className="flex gap-4 items-center">
                            {/* Upload Button */}
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                            <Button
                                onClick={() => fileInputRef.current?.click()}
                                className="h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white p-0"
                            >
                                <Camera className="h-5 w-5" />
                            </Button>

                            {/* Shutter Button */}
                            <Button
                                onClick={capture}
                                disabled={cameraError}
                                className="h-20 w-20 rounded-full bg-white border-4 border-[#1a2e1a] outline outline-2 outline-white shadow-xl hover:scale-105 transition-transform"
                            >
                            </Button>

                            {/* Spacer for balance */}
                            <div className="w-12" />
                        </div>
                    )}
                </div>
            </div>

            {/* Guide Text */}
            {!imgSrc && !cameraError && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none opacity-50">
                    <div className="w-64 h-64 border-2 border-dashed border-white/50 rounded-2xl mb-4" />
                    <p className="text-white/80 text-sm font-bold shadow-black drop-shadow-md">Align Area Here</p>
                </div>
            )}
        </div>
    );
}
