import { GoogleGenAI, Type } from "@google/genai";
import { Demographic, SCRIPT_SCHEMA, Language, AspectRatio } from "../types";

// Helper to ensure API Key is present
const getClient = async (): Promise<GoogleGenAI> => {
  // Check for Veo key requirement
  const win = window as any;
  if (win.aistudio) {
    const hasKey = await win.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await win.aistudio.openSelectKey();
    }
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Helper to strip data URI prefix if present
const stripBase64Prefix = (base64: string): string => {
  if (base64.includes(',')) {
    return base64.split(',')[1];
  }
  return base64;
};

// Retry utility for handling 429 (Rate Limit) and 503 (Service Unavailable)
const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  retries = 5, // Increased retries
  initialDelay = 5000 // Start with 5s delay
): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    // Check for rate limit (429) or temporary server error (503)
    const isRateLimit = error?.status === 429 || error?.code === 429 || error?.message?.includes('429') || error?.message?.includes('quota');
    const isServerOverload = error?.status === 503 || error?.code === 503;

    if (retries > 0 && (isRateLimit || isServerOverload)) {
      const waitTime = initialDelay * (Math.random() + 1); // Add jitter
      console.warn(`[AdGen] Rate limit hit. Retrying in ${Math.round(waitTime)}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      // Exponential backoff
      return retryWithBackoff(fn, retries - 1, initialDelay * 2);
    }
    throw error;
  }
};

/**
 * Step 1: Analyze product and generate 5 storyboard prompts.
 */
export const generateStoryboardScript = async (
  imageBase64: string,
  mimeType: string,
  demographic: Demographic,
  language: Language
): Promise<Array<{ narrative: string; visualPrompt: string }>> => {
  const ai = await getClient();

  const langInstruction = {
    'en': 'English',
    'zh': 'Simplified Chinese',
    'vi': 'Vietnamese',
    'th': 'Thai'
  }[language];

  const prompt = `
    You are a luxury commercial director. 
    Analyze the attached product image. 
    Create a 5-shot storyboard for a 20-second commercial.
    
    CRITICAL VISUAL CONSTRAINTS:
    1. **Demographic**: The model MUST be an **Asian** ${demographic}. This is mandatory for all shots featuring a person.
    2. **Consistency**: You must choose ONE specific background setting (e.g., "A sun-drenched minimalist beige living room" or "A vibrant summer garden") and strictly apply it to EVERY shot to ensure continuity. Do not change locations.
    3. **Shot Distribution**:
       - Shots 1, 3, 4, 5 MUST feature the Asian ${demographic} interacting with the product.
       - Shot 2 should be a high-quality close-up of the product details (no model).
    4. **Narrative Language**: The 'narrative' field MUST be written in ${langInstruction}.
    5. **Visual Prompt Language**: The 'visualPrompt' field MUST be written in English.

    The storyboard sequence:
    1. Intro (Asian model with product, establishing the consistent scene)
    2. Close-up (Product texture/details, same lighting/environment)
    3. Usage (Asian model using/holding product naturally)
    4. Lifestyle (Asian model in the environment, emotional connection)
    5. Branding End (Asian model with product, clean high-impact final shot)

    Return ONLY a JSON array of 5 objects.
  `;

  return retryWithBackoff(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType, data: stripBase64Prefix(imageBase64) } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: SCRIPT_SCHEMA
      }
    });

    const text = response.text;
    if (!text) throw new Error("No script generated");
    
    return JSON.parse(text);
  });
};

/**
 * Step 2: Generate High-Fidelity Image using Nano Banana (gemini-2.5-flash-image)
 * We use the original image as a reference to preserve product identity (Editing/Variation workflow).
 */
export const generateSceneImage = async (
  originalImageBase64: string,
  originalMimeType: string,
  visualPrompt: string
): Promise<string> => {
  const ai = await getClient();

  // We explicitly ask to replace the background and integrate the product.
  // Nano banana (gemini-2.5-flash-image) is excellent at following these instructions.
  const finalPrompt = `${visualPrompt}. Photorealistic, 4k advertising standard. Ensure the product from the input image is preserved but placed in this new context. High fidelity.`;

  return retryWithBackoff(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // NANO BANANA
      contents: {
        parts: [
          { inlineData: { mimeType: originalMimeType, data: stripBase64Prefix(originalImageBase64) } },
          { text: finalPrompt }
        ]
      },
      // Note: No aspect ratio config needed as we default to 1:1 or native, 
      // but Veo accepts varied inputs. 1:1 is safe for flash-image.
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image generated");
  });
};

/**
 * Step 3: Generate Video using Veo 3.1 Fast
 */
export const generateSceneVideo = async (
  sceneImageBase64: string, // The generated scene from Step 2
  prompt: string,
  aspectRatio: AspectRatio
): Promise<string> => {
  const ai = await getClient();
  
  const cleanBase64 = stripBase64Prefix(sceneImageBase64);
  
  // Extract mimetype from data URI if present, otherwise default to png (standard for these generations)
  let mimeType = 'image/png';
  if (sceneImageBase64.startsWith('data:')) {
      mimeType = sceneImageBase64.substring(sceneImageBase64.indexOf(':') + 1, sceneImageBase64.indexOf(';'));
  }

  // Strong instruction for silent video
  const silentPrompt = `${prompt}. Cinematic commercial camera motion, slow smooth pan, 720p. Mute audio, silent video, no sound.`;

  return retryWithBackoff(async () => {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview', // VEO 3.1 FAST
      image: {
        imageBytes: cleanBase64,
        mimeType: mimeType,
      },
      prompt: silentPrompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio 
      }
    });

    // Poll for completion - Increased wait time to 10s to be safe and avoid rate limits/premature checks
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000)); 
      
      // We also need to wrap the get operation call itself in a mini-retry because polling can also rate limit
      operation = await retryWithBackoff(async () => {
          return await ai.operations.getVideosOperation({ operation: operation });
      }, 3, 2000); // Less aggressive retry for polling
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed: No URI returned.");

    // Fetch the actual video blob
    // Note: Check if videoUri already has query params to append key correctly
    const separator = videoUri.includes('?') ? '&' : '?';
    const videoRes = await fetch(`${videoUri}${separator}key=${process.env.API_KEY}`);
    
    if (!videoRes.ok) {
       throw new Error(`Failed to download video: ${videoRes.statusText}`);
    }

    const videoBlob = await videoRes.blob();
    return URL.createObjectURL(videoBlob);
  }, 5, 10000); // More aggressive backoff for Video generation start (starts with 10s delay on fail)
};