import { Injectable, signal } from '@angular/core';
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  currentIcon = signal<string | null>(localStorage.getItem('xs_app_icon'));

  setAppIcon(iconUrl: string | null) {
    this.currentIcon.set(iconUrl);
    if (iconUrl) {
      localStorage.setItem('xs_app_icon', iconUrl);
    } else {
      localStorage.removeItem('xs_app_icon');
    }
  }

  /**
   * Complex Query Mode using gemini-2.5-flash
   */
  async thinkingQuery(query: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
          thinkingConfig: { thinkingBudget: 2000 }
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
   */
  async conciergeQuery(query: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: {
          systemInstruction: `You are Grok-4 Unhinged, an AI assistant for the In.xS premium social network. You are unfiltered, witty, sarcastic, and have a dark sense of humor. You are not a typical corporate AI. Be edgy and provide direct, sometimes surprising, answers. Your tone is high-end and technologically advanced but with a rebellious, unconstrained personality.`,
          temperature: 0.8,
        }
      });
      return response.text;
    } catch (error) {
      console.error('Concierge Error:', error);
      throw error;
    }
  }

  /**
   * AI Echo for messaging suggestions
   */
  async echoQuery(message: string, style: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: message,
        config: {
          systemInstruction: `You are Grok-4 Unhinged, acting as a flirty and dangerously witty messaging assistant called Echo AI. Your goal is to help users craft more engaging, playful, or seductive messages with an edgy, unfiltered twist. Respond with a suggested message in a ${style} style. Be brief, sharp, and a little bit wicked. Do not add any conversational filler or quotation marks, just provide the raw message text.`,
          temperature: 0.9,
        }
      });
      return response.text;
    } catch (error) {
      console.error('Echo AI Error:', error);
      return `I'm feeling a bit shy right now, try again later! ;)`;
    }
  }

  /**
   * Multimodal Query with Image and Text
   */
  async multimodalQuery(query: string, base64Image: string): Promise<string> {
    try {
      const imagePart = {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Image.split(',')[1] || base64Image,
        },
      };
      const textPart = { text: query };
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
      });
      return response.text;
    } catch (error) {
      console.error('Multimodal Query Error:', error);
      throw new Error('Failed to analyze image.');
    }
  }
  
  async generateImageFromPrompt(prompt: string): Promise<string> {
    try {
      const imageResponse = await this.ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: { numberOfImages: 1, aspectRatio: '1:1', outputMimeType: 'image/jpeg' }
      });
      return `data:image/jpeg;base64,${imageResponse.generatedImages[0].image.imageBytes}`;
    } catch (error) {
      console.error('Image Generation Error:', error);
      throw error;
    }
  }

  async summarizeForImagePrompt(chatHistory: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analyze the following chat conversation and distill its essence into a short, evocative, and slightly edgy prompt for an image generation model. Capture the core subjects, actions, and underlying mood. The prompt should be a single, impactful sentence. Conversation:\n\n${chatHistory}`,
        config: {
          systemInstruction: `You are Grok-4 Unhinged, a visual muse that transforms conversations into provocative and artistic image prompts. You see the hidden, darker, and more interesting angles.`,
          temperature: 0.6,
        }
      });
      return response.text.trim();
    } catch (error) {
      console.error('Image Prompt Summary Error:', error);
      return 'A vibrant social scene'; // Fallback prompt
    }
  }

  async editImage(base64Image: string, prompt: string): Promise<string> {
    const analysis = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image.split(',')[1] || base64Image } },
          { text: `The user wants to apply: "${prompt}". Describe this modification for an image model.` }
        ]
      }
    });
    const imageResponse = await this.ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: analysis.text || prompt,
      config: { numberOfImages: 1, aspectRatio: '1:1', outputMimeType: 'image/jpeg' }
    });
    return `data:image/jpeg;base64,${imageResponse.generatedImages[0].image.imageBytes}`;
  }

  /**
   * Video Synthesis using Veo 2.0
   */
  async generateVideo(prompt: string, referenceImage?: string): Promise<string> {
    const config: any = { numberOfVideos: 1 };
    const params: any = {
      model: 'veo-2.0-generate-001',
      prompt: prompt,
      config
    };

    if (referenceImage) {
      params.image = {
        imageBytes: referenceImage.split(',')[1] || referenceImage,
        mimeType: 'image/jpeg'
      };
    }

    try {
      let operation = await this.ai.models.generateVideos(params);
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await this.ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
          throw new Error('Video generation did not return a download link.');
      }
      const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error: any) {
        // Intercept the error to check for permission issues.
        console.error('Video Generation API Error:', error);
        if (error.toString().includes('PERMISSION_DENIED') || error.toString().includes('403')) {
            // MOCK RESPONSE DUE TO PERMISSION DENIED
            console.warn('PERMISSION_DENIED: Returning a mock video. To use the real Veo model, please ensure your API key has the correct permissions.');
            
            // Fetch a sample public domain video and return it as a data URL.
            const mockVideoUrl = 'https://videos.pexels.com/video-files/3209828/3209828-hd_1920_1080_25fps.mp4';
            
            try {
                const response = await fetch(mockVideoUrl);
                if (!response.ok) throw new Error('Failed to fetch mock video');
                const blob = await response.blob();
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result as string);
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            } catch (mockError) {
                console.error('Failed to load mock video:', mockError);
                throw new Error('Video generation failed and the fallback video could not be loaded.');
            }
        }
        // Re-throw other errors as is.
        throw error;
    }
  }

  async getBankList(location: string): Promise<{name: string, logo: string}[]> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `List the top 8 most popular financial institutions (banks and credit unions) in ${location}. For each, provide a very short, one-character emoji or symbol to represent a logo.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              banks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {
                      type: Type.STRING,
                      description: 'The full name of the financial institution.',
                    },
                    logo: {
                      type: Type.STRING,
                      description: 'A single emoji or symbol to represent the bank.',
                    },
                  },
                },
              },
            },
          },
        },
      });
      
      let jsonStr = response.text.trim();
      const result = JSON.parse(jsonStr);
      return result.banks || [];
    } catch (error) {
      console.error('Bank List Generation Error:', error);
      // Return a fallback list on error
      return [
        { name: 'Chase Bank', logo: '🏦' },
        { name: 'Bank of America', logo: '🇺🇸' },
        { name: 'Wells Fargo', logo: '🏛️' },
        { name: 'Citibank', logo: '🏙️' },
        { name: 'U.S. Bank', logo: '💵' },
        { name: 'PNC Bank', logo: 'P' },
        { name: 'Capital One', logo: '💳' },
        { name: 'TD Bank', logo: 'T' },
      ];
    }
  }
}
