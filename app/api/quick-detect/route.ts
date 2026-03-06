import { NextRequest, NextResponse } from 'next/server';
import { quickDetectWaste } from '@/utils/ai/GeminiScanner';

export async function POST(request: NextRequest) {
    try {
        const { imageBase64 } = await request.json();

        if (!imageBase64) {
            return NextResponse.json({ error: 'No image provided' }, { status: 400 });
        }

        // Remove data URL prefix if present
        const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

        const result = await quickDetectWaste(cleanBase64);

        return NextResponse.json(result);
    } catch (error: any) {
        console.error('Quick detect error:', error);
        return NextResponse.json({
            objects: [],
            summary: 'Detection failed: ' + error.message
        }, { status: 500 });
    }
}
