// Transformers.js Object Detection Service
// Uses DETR (Detection Transformer) - Much more accurate than COCO-SSD
// Runs 100% locally in browser - no API calls!

import { pipeline, env } from '@huggingface/transformers';

// Configure for browser usage
env.allowLocalModels = false;
env.useBrowserCache = true;

// Detection result interface
export interface DetectionResult {
    label: string;
    score: number;
    box: {
        xmin: number;
        ymin: number;
        xmax: number;
        ymax: number;
    };
}

// Waste category mapping
export interface WasteCategory {
    label: string;
    color: string;
}

// Singleton detector instance
let detector: any = null;
let isLoading = false;

// Map DETR/COCO labels to waste categories
export const getWasteCategoryFromLabel = (label: string): WasteCategory => {
    const lowerLabel = label.toLowerCase();

    // Wet/Organic Waste (Red)
    const wetWaste = ['banana', 'apple', 'orange', 'broccoli', 'carrot', 'pizza',
        'hot dog', 'donut', 'cake', 'sandwich', 'food', 'fruit'];

    // E-Waste (Purple)
    const eWaste = ['cell phone', 'laptop', 'keyboard', 'mouse', 'remote', 'tv',
        'television', 'monitor', 'computer', 'phone', 'microwave',
        'oven', 'toaster', 'clock'];

    // Glass (Teal)
    const glassWaste = ['wine glass', 'cup', 'bowl', 'vase', 'bottle'];

    // Textile (Pink)
    const textileWaste = ['backpack', 'handbag', 'suitcase', 'tie', 'umbrella'];

    // Paper (Amber)
    const paperWaste = ['book'];

    // Bulky (Green)
    const bulkyWaste = ['chair', 'couch', 'bed', 'dining table', 'toilet',
        'bicycle', 'car', 'motorcycle', 'truck'];

    if (wetWaste.some(w => lowerLabel.includes(w))) return { label: 'Wet Waste', color: '#ef4444' };
    if (eWaste.some(w => lowerLabel.includes(w))) return { label: 'E-Waste', color: '#8b5cf6' };
    if (glassWaste.some(w => lowerLabel.includes(w))) return { label: 'Glass', color: '#14b8a6' };
    if (textileWaste.some(w => lowerLabel.includes(w))) return { label: 'Textile', color: '#ec4899' };
    if (paperWaste.some(w => lowerLabel.includes(w))) return { label: 'Paper', color: '#f59e0b' };
    if (bulkyWaste.some(w => lowerLabel.includes(w))) return { label: 'Bulky', color: '#22c55e' };

    return { label: 'Dry Waste', color: '#3b82f6' };
};

// Initialize the detector (call this once on component mount)
export const initDetector = async (
    onProgress?: (progress: number, status: string) => void
): Promise<boolean> => {
    if (detector) return true;
    if (isLoading) return false;

    try {
        isLoading = true;
        onProgress?.(0, 'Loading DETR model...');

        // Use DETR-ResNet-50 - highly accurate object detection
        // Alternative models:
        // - 'Xenova/yolos-tiny' (faster, less accurate)
        // - 'Xenova/detr-resnet-50' (balanced)
        // - 'Xenova/detr-resnet-101' (most accurate, slower)

        detector = await pipeline('object-detection', 'Xenova/detr-resnet-50', {
            progress_callback: (progress: any) => {
                if (progress.status === 'downloading') {
                    const pct = Math.round((progress.loaded / progress.total) * 100);
                    onProgress?.(pct, `Downloading model: ${pct}%`);
                } else if (progress.status === 'loading') {
                    onProgress?.(95, 'Initializing model...');
                }
            }
        });

        onProgress?.(100, 'Model ready!');
        console.log('✅ DETR Object Detection model loaded successfully!');
        isLoading = false;
        return true;
    } catch (error) {
        console.error('Failed to load detection model:', error);
        isLoading = false;
        return false;
    }
};

// Run detection on an image
export const detectObjects = async (
    imageSource: string | HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
    threshold: number = 0.5
): Promise<DetectionResult[]> => {
    if (!detector) {
        console.warn('Detector not initialized. Call initDetector() first.');
        return [];
    }

    try {
        const results = await detector(imageSource, { threshold });

        // Filter out 'person' and map to our format
        return results
            .filter((r: any) => r.label.toLowerCase() !== 'person')
            .map((r: any) => ({
                label: r.label,
                score: r.score,
                box: r.box
            }));
    } catch (error) {
        console.error('Detection error:', error);
        return [];
    }
};

// Check if detector is ready
export const isDetectorReady = (): boolean => {
    return detector !== null;
};

// Get detector status
export const getDetectorStatus = (): string => {
    if (detector) return 'ready';
    if (isLoading) return 'loading';
    return 'not_loaded';
};
