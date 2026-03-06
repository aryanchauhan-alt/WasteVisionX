import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

if (!apiKey) {
    console.error("Gemini API key is missing. Please set GEMINI_API_KEY in your environment variables.");
}

const genAI = new GoogleGenerativeAI(apiKey!);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

export interface SegregationResult {
    analysis: Array<{
        category: string;
        count: number; // Estimated count
        confidence: number;
        reasoning: string;
        hazardLevel?: "Low" | "Medium" | "High";
    }>;
    suggestedBins: string[]; // e.g., "Blue Bin (Recyclable)", "Green Bin (Organic)"
    summary: string;
    segregationGuide?: string[];
    recyclingInstructions?: string[];
    contaminationDetail?: string;
}

export async function analyzeVideoFrames(frames: string[]): Promise<SegregationResult> {
    // frames is an array of base64 strings
    const prompt = `
    You are an expert Waste Segregation AI.
    You are provided with a sequence of video frames showing waste items.
    
    Task:
    1. Identify all unique waste items visible across the frames. Avoid double-counting if an object appears in multiple frames (track it conceptually).
    2. Categorize each item (e.g., Plastic Bottle, Paper Cup, Apple Core, Metal Can).
    3. Suggest the correct segregation bin for each category (e.g., Recyclable, Organic/Wet, Hazardous, E-Waste).

    Output STRICT JSON only:
    {
      "analysis": [
        { 
          "category": "Plastic Bottle", 
          "count": 2, 
          "confidence": 0.95,
          "reasoning": "Detected clear PET bottles in frames 1 and 3."
        },
        {
          "category": "Banana Peel",
          "count": 1,
          "confidence": 0.98,
          "reasoning": "Organic waste visible in frame 2."
        }
      ],
      "suggestedBins": ["Dry Waste (Recyclable)", "Wet Waste (Organic)"],
      "summary": "Detected 2 plastic bottles and 1 banana peel. Please segregate plastics into Dry Waste and organic into Wet Waste."
    }
    `;

    try {
        const imageParts = frames.map((base64String, index) => ({
            inlineData: {
                mimeType: "image/jpeg",
                data: base64String,
            },
        }));

        const result = await model.generateContent([
            prompt,
            ...imageParts
        ]);

        const response = await result.response;
        const text = response.text();
        const cleanText = text.replace(/```json|```/g, "").trim();

        return JSON.parse(cleanText) as SegregationResult;
    } catch (error) {
        console.error("Video Analysis Failed:", error);
        throw new Error("Failed to analyze video frames");
    }
}
