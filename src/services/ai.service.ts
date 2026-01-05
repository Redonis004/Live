
import { Injectable, signal } from '@angular/core';
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  currentIcon = signal<string | null>(localStorage.getItem('xs_app_icon'));

  /**
   * Complex Query Mode using gemini-2.5-flash with high thinking budget for robustness.
   */
  async thinkingQuery(query: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
          thinkingConfig: { thinkingBudget: 2000 } // Increased for more robust "thinking"
        }
      });
      return response.text;
    } catch (error) {
      console.error('Thinking Error:', error);
      throw error;
    }
  }

  /**
   * Platform Expert Mode: Concierge. 
   * Provides comprehensive support for app features and user issues.
   */
  async conciergeQuery(query: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
          systemInstruction: `You are the In.xS Concierge, a robust AI assistant for the In.xS premium social network. 
          You have full access to knowledge about:
          1. Scene (Visual Studio): AI-powered image generation and editing.
          2. Discovery (Network): Finding nearby users, handshake matches, and buddies.
          3. Signals (Encrypted Chat): Secure end-to-end messaging.
          4. Bank (Wallet): LUX currency, deposits, withdrawals, and peer transfers.
          5. Limitless (Subscriptions): Lite, Pro, and Infinite tiers.
          
          Your tone is high-end, helpful, and technologically advanced. 
          Help users with any technical queries, financial explanations, or feature walkthroughs. 
          If you don't know a specific platform status, advise them to check the Neural Link (current status).`,
          temperature: 0.7,
        }
      });
      return response.text;
    } catch (error) {
      console.error('Concierge Error:', error);
      throw error;
    }
  }

  /**
   * Multi-modal Vision Query
   */
  async visionQuery(prompt: string, base64Image?: string): Promise<string> {
    try {
      const parts: any[] = [{ text: prompt }];
      
      if (base64Image) {
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image.split(',')[1] || base64Image
          }
        });
      }

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ parts }]
      });
      return response.text;
    } catch (error) {
      console.error('Vision Error:', error);
      throw error;
    }
  }

  /**
   * Advanced Image Generation with model imagen-4.0-generate-001
   */
  async generateProImage(prompt: string, aspectRatio: string): Promise<string> {
    try {
      const response = await this.ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `A high-end, premium masterpiece. ${prompt}. Cinematic lighting, 8k, professional photography.`,
        config: {
          numberOfImages: 1,
          aspectRatio: aspectRatio as any,
          outputMimeType: 'image/jpeg'
        }
      });
      
      if (!response.generatedImages?.[0]?.image?.imageBytes) {
        throw new Error('Image generation failed.');
      }

      return `data:image/jpeg;base64,${response.generatedImages[0].image.imageBytes}`;
    } catch (error) {
      console.error('Pro Image Gen Error:', error);
      throw error;
    }
  }

  /**
   * Grounding using gemini-2.5-flash and googleSearch tool
   */
  async mapsQuery(query: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      return response.text;
    } catch (error) {
      console.error('Search Grounding Error:', error);
      throw error;
    }
  }

  async generateAppIcon(customTheme: string = ''): Promise<string> {
    try {
      const basePrompt = 'A high-performance minimalist app icon. Elegant modern typography with high-performance digital circuitry elements.';
      const styleDirectives = '5D volumetric depth, liquid chrome metal, visceral textures, and a profound inner holographic pulse. Photorealistic 8k render, cinematic lighting, deep obsidian background.';
      
      const themePrompt = customTheme 
        ? `COLOR THEME: ${customTheme}.`
        : 'COLOR THEME: Vivid, ultra-saturated chromatic theme featuring electric pink (#ff00a2), vibrant purple (#9d00ff), and intense cyan (#00fff2). High-contrast finish with glowing luminescence.';

      const response = await this.ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `${basePrompt} ${themePrompt} ${styleDirectives}`,
        config: { 
          numberOfImages: 1, 
          aspectRatio: '1:1', 
          outputMimeType: 'image/jpeg' 
        }
      });
      
      if (!response.generatedImages?.[0]?.image?.imageBytes) {
        throw new Error('Icon generation failed.');
      }

      const iconData = `data:image/jpeg;base64,${response.generatedImages[0].image.imageBytes}`;
      this.currentIcon.set(iconData);
      localStorage.setItem('xs_app_icon', iconData);
      return iconData;
    } catch (error) {
      console.error('Icon Gen Error:', error);
      return '';
    }
  }

  async getLocalBanks(location: string): Promise<any[]> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `List 5 major banks operating in the city/region: "${location}". Return as JSON array of objects with name, reliability, description, logo.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                reliability: { type: Type.STRING },
                description: { type: Type.STRING },
                logo: { type: Type.STRING }
              },
              required: ["name", "reliability", "description", "logo"]
            }
          }
        }
      });
      return JSON.parse(response.text);
    } catch (error) {
      return [
        { name: 'Global Nexus', reliability: '99.9%', description: 'Worldwide access', logo: '🌐' },
        { name: 'Apex Reserve', reliability: '98.5%', description: 'High-tier security', logo: '🏔️' }
      ];
    }
  }

  async oracleQuery(query: string): Promise<{ text: string, sources: any[] }> {
    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: query,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });
    return {
      text: response.text,
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  }

  async analyzeVibe(userName: string, tag: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Describe the digital "aura" of user ${userName} with status "${tag}". Max 20 words.`,
    });
    return response.text;
  }

  async editImage(base64Image: string, prompt: string): Promise<string> {
    const analysis = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image.split(',')[1] || base64Image } },
          { text: `The user wants to apply: "${prompt}". Describe this modification for an image model.` }
        ]
      }]
    });
    const imageResponse = await this.ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: analysis.text || prompt,
      config: { numberOfImages: 1, aspectRatio: '1:1', outputMimeType: 'image/jpeg' }
    });
    return `data:image/jpeg;base64,${imageResponse.generatedImages[0].image.imageBytes}`;
  }
}
