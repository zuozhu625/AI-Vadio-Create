import { Schema, Type } from "@google/genai";

export type Language = 'en' | 'zh' | 'vi' | 'th';
export type AspectRatio = '16:9' | '9:16';

export enum Demographic {
  YOUNG_FEMALE = "Young Female",
  YOUNG_MALE = "Young Male",
  CHILD_FEMALE = "Child Female",
  CHILD_MALE = "Child Male",
  MIDDLE_AGED_FEMALE = "Middle-aged Female",
  MIDDLE_AGED_MALE = "Middle-aged Male",
  ELDERLY_FEMALE = "Elderly Female",
  ELDERLY_MALE = "Elderly Male",
}

export interface StoryboardFrame {
  id: number;
  description: string; // The narrative description
  visualPrompt: string; // The detailed prompt for the image generator
  status: 'pending' | 'generating_image' | 'image_ready' | 'generating_video' | 'video_ready' | 'error';
  imageUrl?: string;
  videoUrl?: string;
}

export type AppStep = 'upload' | 'config' | 'processing' | 'result';

export interface CommercialConfig {
  demographic: Demographic;
  aspectRatio: AspectRatio;
  productImage: string; // Base64
  productMimeType: string;
}

export const SCRIPT_SCHEMA: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      narrative: { type: Type.STRING, description: "The story beat for this clip." },
      visualPrompt: { type: Type.STRING, description: "Detailed visual description for image generation including lighting, demographic, and background." }
    },
    required: ["narrative", "visualPrompt"],
    propertyOrdering: ["narrative", "visualPrompt"]
  }
};