import { Component, signal, inject, computed, AfterViewInit, ViewChild, ElementRef, ChangeDetectorRef, ChangeDetectionStrategy, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';

declare var particlesJS: any;

interface ChatMessage {
  text: string;
  isUser: boolean;
  isProactive?: boolean;
}

@Component({
  selector: 'app-xs',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.light-mode]': 'isLightMode()',
  },
  template: `
    <div id="particles-js" class="absolute inset-0 top-0 left-0 w-full h-full"></div>
    <div class="container relative z-[1] max-w-7xl mx-auto p-5">
        <header class="flex justify-between items-center border-b-[1px] border-[var(--electric-blue)] pb-2.5">
            <h1 class="bg-gradient-to-r from-[var(--neon-pink)] to-[var(--electric-blue)] bg-clip-text text-transparent">Nexus AI Hub</h1>
            <div class="theme-toggle">
                <button id="theme-btn" (click)="toggleTheme()">{{ isLightMode() ? 'Toggle Dark Mode' : 'Toggle Light Mode' }}</button>
            </div>
        </header>

        <div id="avatar-container">
            <div class="avatar-glow"></div>
        </div>

        <div class="dashboard">
            <aside class="quick-access">
                <h2>Quick Fixes</h2>
                @for(issue of quickFixes; track issue) {
                  <div class="bubble" (click)="handleBubbleClick(issue)">{{ issue }}</div>
                }
            </aside>

            <main class="chat-window">
                <div #chatMessagesEl id="chat-messages">
                    @for(msg of messages(); track $index) {
                      <div [class.user-msg]="msg.isUser" 
                           [class.ai-msg]="!msg.isUser"
                           [class.proactive-msg]="msg.isProactive">{{ msg.text }}</div>
                    }
                </div>
                <div class="input-area">
                    <input type="text" id="user-input" placeholder="Ask Nova anything..." [(ngModel)]="userInput" (keyup.enter)="sendMessage()">
                    <button id="send-btn" (click)="sendMessage()">Send</button>
                    <button id="voice-btn" (click)="startVoiceRecognition()">🎤 Voice</button>
                    <label for="image-upload" class="upload-btn">📷</label>
                    <input type="file" id="image-upload" accept="image/*" class="hidden" (change)="onImageUpload($event)">
                </div>
                 @if(uploadedImage()) {
                    <div class="relative w-24 h-24 mt-2 p-1 border border-[var(--glowing-green)] rounded-lg">
                        <img [src]="uploadedImage()" class="w-full h-full object-cover rounded-md">
                        <button (click)="uploadedImage.set(null)" class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs font-bold">X</button>
                    </div>
                 }
                <div id="points-display">Nova Points: {{ novaPoints() }}</div>
            </main>

            <aside class="fun-zone">
                <h2>Fun Zone</h2>
                <div id="entertainment-carousel">
                    @for(item of funZoneItems(); track item) {
                      <div class="fun-item">{{ item }}</div>
                    }
                </div>
                <button id="feedback-btn" (click)="giveFeedback()">Give Feedback</button>
            </aside>
        </div>

        <footer>
            <p>Powered by Gemini • © 2026</p>
        </footer>
    </div>
  `,
  styles: [`
    :host {
        --electric-blue: #00f2ff;
        --neon-pink: #ff00e6;
        --glowing-green: #00ff85;
        --fiery-orange: #ff6b00;
        display: block;
        font-family: 'Arial', sans-serif;
        background: #0a0a0a;
        color: #fff;
        overflow: hidden;
        height: 100%;
        overflow-y: auto;
    }

    .container {
        position: relative;
        z-index: 1;
        max-width: 1200px;
        margin: 0 auto;
        padding: 20px;
    }

    header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid var(--electric-blue);
        padding-bottom: 10px;
    }

    h1 {
        background: linear-gradient(45deg, var(--neon-pink), var(--electric-blue));
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }

    .theme-toggle button {
        background: var(--glowing-green);
        border: none;
        padding: 8px 16px;
        border-radius: 20px;
        cursor: pointer;
        transition: transform 0.3s;
        color: #000;
    }

    .theme-toggle button:hover {
        transform: scale(1.05);
        box-shadow: 0 0 15px var(--glowing-green);
    }

    #particles-js {
        position: absolute;
        width: 100%;
        height: 100%;
        top: 0;
        left: 0;
        z-index: 0;
    }

    #avatar-container {
        width: 200px;
        height: 200px;
        margin: 20px auto;
        border: 2px solid var(--neon-pink);
        border-radius: 50%;
        overflow: hidden;
        box-shadow: 0 0 20px var(--neon-pink);
        display: flex;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle, rgba(255,0,230,0.2) 0%, rgba(10,10,10,0) 70%);
    }

    .avatar-glow {
        width: 80px;
        height: 80px;
        background: radial-gradient(circle, var(--electric-blue) 0%, rgba(0,242,255,0) 70%);
        border-radius: 50%;
        box-shadow: 0 0 30px var(--electric-blue);
        animation: pulse 2s infinite ease-in-out;
    }

    @keyframes pulse {
        0% { transform: scale(0.9); opacity: 0.7; }
        50% { transform: scale(1.1); opacity: 1; }
        100% { transform: scale(0.9); opacity: 0.7; }
    }

    .dashboard {
        display: grid;
        grid-template-columns: 1fr 2fr 1fr;
        gap: 20px;
    }

    .quick-access, .fun-zone {
        background: rgba(255, 255, 255, 0.1);
        padding: 20px;
        border-radius: 15px;
        box-shadow: 0 0 15px var(--electric-blue);
    }

    .bubble {
        background: linear-gradient(45deg, var(--fiery-orange), var(--neon-pink));
        color: #fff;
        padding: 10px 20px;
        margin: 10px 0;
        border-radius: 50px;
        cursor: pointer;
        text-align: center;
        transition: all 0.3s;
    }

    .bubble:hover {
        transform: translateY(-5px);
        box-shadow: 0 5px 15px var(--fiery-orange);
    }

    .chat-window {
        background: rgba(0, 0, 0, 0.5);
        padding: 20px;
        border-radius: 15px;
        display: flex;
        flex-direction: column;
    }

    #chat-messages {
        margin-bottom: 10px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-right: 10px;
    }

    .user-msg {
        align-self: flex-end;
        background: var(--electric-blue);
        color: #000;
        padding: 10px 15px;
        border-radius: 20px 20px 5px 20px;
        max-width: 80%;
    }

    .ai-msg {
        align-self: flex-start;
        background: rgba(255, 255, 255, 0.2);
        padding: 10px 15px;
        border-radius: 20px 20px 20px 5px;
        max-width: 80%;
    }
    
    .proactive-msg {
        background: rgba(0, 255, 133, 0.2);
        border-left: 3px solid var(--glowing-green);
    }

    .input-area {
        display: flex;
        gap: 10px;
        align-items: center;
    }

    #user-input {
        flex: 1;
        padding: 10px;
        border: 1px solid var(--glowing-green);
        border-radius: 20px;
        background: transparent;
        color: #fff;
    }

    button, .upload-btn {
        background: var(--electric-blue);
        border: none;
        padding: 10px 20px;
        border-radius: 20px;
        cursor: pointer;
        transition: box-shadow 0.3s;
        color: #000;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .upload-btn {
        background: var(--glowing-green);
    }

    button:hover, .upload-btn:hover {
        box-shadow: 0 0 15px var(--electric-blue);
    }
    .upload-btn:hover {
        box-shadow: 0 0 15px var(--glowing-green);
    }
    
    #entertainment-carousel .fun-item {
        background: linear-gradient(45deg, var(--glowing-green), var(--fiery-orange));
        padding: 10px;
        margin: 5px 0;
        border-radius: 10px;
    }
    
    #points-display {
      text-align: center;
      margin-top: 10px;
      font-size: 1em;
      font-weight: bold;
      color: var(--neon-pink);
    }

    #feedback-btn {
        background: var(--fiery-orange);
        border: none;
        padding: 10px 20px;
        border-radius: 20px;
        cursor: pointer;
        margin-top: 20px;
        width: 100%;
        transition: transform 0.3s;
    }
    #feedback-btn:hover {
      transform: scale(1.05);
      box-shadow: 0 0 15px var(--fiery-orange);
    }

    :host(.light-mode) { background: #f0f0f0; color: #000; }
    :host(.light-mode) .quick-access, :host(.light-mode) .fun-zone { background: rgba(0, 0, 0, 0.1); }
    :host(.light-mode) .chat-window { background: rgba(255,255,255,0.7); }
    :host(.light-mode) #user-input { color: #000; }
    :host(.light-mode) .ai-msg { background: rgba(0,0,0,0.1); }
    :host(.light-mode) h1 { color: #000; }
    
    footer { text-align: center; margin-top: 20px; opacity: 0.5; }

    @keyframes glow { 0% { text-shadow: 0 0 10px var(--neon-pink); } 50% { text-shadow: 0 0 20px var(--neon-pink); } 100% { text-shadow: 0 0 10px var(--neon-pink); } }
    h2 { animation: glow 2s infinite; }

    @media (max-width: 1024px) {
      .dashboard {
        grid-template-columns: 1fr 1fr;
      }
      .chat-window {
        grid-column: 1 / -1;
        order: 1;
      }
      .quick-access {
        order: 2;
      }
      .fun-zone {
        order: 3;
      }
    }
    @media (max-width: 768px) {
      .dashboard {
        grid-template-columns: 1fr;
      }
      .chat-window, .quick-access, .fun-zone {
        grid-column: auto;
        order: initial;
      }
    }
  `]
})
export class XsComponent implements OnInit, AfterViewInit, OnDestroy {
  private aiService = inject(AiService);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('chatMessagesEl') private chatMessagesEl!: ElementRef<HTMLDivElement>;
  
  isLightMode = signal(false);
  userInput = signal('');
  messages = signal<ChatMessage[]>([]);
  uploadedImage = signal<string | null>(null);

  novaPoints = signal(0);
  
  quickFixes = ['App Crashes', 'Account Help', 'Network Issues'];
  funZoneItems = signal<string[]>([]);
  
  private onlineHandler = () => this.checkNetworkStatus();
  private offlineHandler = () => this.checkNetworkStatus();

  ngOnInit() {
    this.loadState();
    this.checkNetworkStatus();
    this.checkBattery();
    window.addEventListener('online', this.onlineHandler);
    window.addEventListener('offline', this.offlineHandler);
  }

  ngAfterViewInit() {
    this.initParticles();
    if (this.messages().length === 0) {
      this.addMessage({ text: 'Nova: Welcome to the Nexus AI Hub. How can I assist you?', isUser: false });
    }
    this.refreshFunZone();
    this.scrollToBottom();
  }
  
  ngOnDestroy() {
      window.removeEventListener('online', this.onlineHandler);
      window.removeEventListener('offline', this.offlineHandler);
  }
  
  private initParticles() {
      if (typeof particlesJS !== 'undefined') {
        particlesJS('particles-js', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: ['#00f2ff', '#ff00e6', '#00ff85', '#ff6b00'] },
                shape: { type: 'circle' },
                opacity: { value: 0.5, random: true },
                size: { value: 3, random: true },
                line_linked: { enable: true, distance: 150, color: '#ffffff', opacity: 0.4, width: 1 },
                move: { enable: true, speed: 6, direction: 'none', random: false, straight: false, out_mode: 'out', bounce: false }
            },
            interactivity: {
                detect_on: 'canvas',
                events: { onhover: { enable: true, mode: 'repulse' }, onclick: { enable: true, mode: 'push' }, resize: true },
                modes: { repulse: { distance: 100, duration: 0.4 }, push: { particles_nb: 4 } }
            },
            retina_detect: true
        });
    }
  }

  toggleTheme() { this.isLightMode.update(v => !v); }

  private addMessage(message: ChatMessage) {
    this.messages.update(msgs => [...msgs, message]);
    this.saveState();
    if (!message.isUser) {
      this.speak(message.text);
    }
    this.cdr.detectChanges();
    this.scrollToBottom();
  }

  async sendMessage() {
    const query = this.userInput().trim();
    const image = this.uploadedImage();
    if (!query && !image) return;

    this.addMessage({ text: query || 'Analyzing image...', isUser: true });
    this.userInput.set('');
    this.uploadedImage.set(null);

    try {
        const response = image
            ? await this.aiService.multimodalQuery(query || 'What do you see in this image?', image)
            : await this.aiService.conciergeQuery(query);

        this.addMessage({ text: `Nova: ${response}`, isUser: false });
        this.awardPoints(image ? 20 : 10);
    } catch (error) {
        this.addMessage({ text: 'Nova: I encountered an error. Please try again.', isUser: false });
    }

    if(Math.random() > 0.7) {
        this.addMessage({ text: 'Nova: Fun fact: The term "bug" was popularized when a real moth got stuck in a computer relay!', isUser: false, isProactive: true });
    }
    this.refreshFunZone();
  }
  
  onImageUpload(event: any) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e: any) => {
        this.uploadedImage.set(e.target.result);
        this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  handleBubbleClick(issue: string) {
    this.userInput.set(issue);
    this.sendMessage();
  }
  
  startVoiceRecognition() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.addMessage({ text: 'Nova: Voice recognition is not supported in this browser.', isUser: false, isProactive: true });
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        this.userInput.set(transcript);
        this.sendMessage();
    };
    recognition.onerror = () => {
        this.addMessage({ text: 'Nova: I had trouble hearing that. Please try again.', isUser: false, isProactive: true });
    };
    recognition.start();
  }
  
  private speak(text: string) {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel(); // Clear queue
      const utterance = new SpeechSynthesisUtterance(text.replace('Nova: ', ''));
      speechSynthesis.speak(utterance);
    }
  }
  
  private awardPoints(points: number) {
    const oldPoints = this.novaPoints();
    const newPoints = oldPoints + points;
    this.novaPoints.set(newPoints);
    if (Math.floor(oldPoints / 100) < Math.floor(newPoints / 100)) {
        this.addMessage({text: 'Nova: Congratulations! You can redeem points for perks in the future.', isUser: false, isProactive: true });
    }
    this.saveState();
  }
  
  giveFeedback() {
    const feedback = prompt('How was your experience with Nova? (1-5)');
    if (feedback) {
        this.addMessage({ text: `Nova: Thank you for your feedback of ${feedback}!`, isUser: false });
        this.awardPoints(5);
    }
  }
  
  private checkNetworkStatus() {
    if (!navigator.onLine) {
        this.addMessage({text: 'Nova: Network connection is offline. Some features may be limited.', isUser: false, isProactive: true});
    }
  }
  
  private async checkBattery() {
    if ('getBattery' in navigator) {
      try {
        const battery = await (navigator as any).getBattery();
        if (battery.level < 0.2 && !battery.charging) {
            this.addMessage({text: 'Nova: Your battery is low. Consider enabling low power mode.', isUser: false, isProactive: true});
        }
      } catch(e) { /* Silently fail if permission denied */ }
    }
  }

  private refreshFunZone() {
    const funItems = [
        'Joke: Why did the AI go to school? To improve its "learning" algorithms!',
        'Trivia: xAI was founded by Elon Musk.',
        'Meme: [A funny AI-generated meme appears here]',
        'Joke: What do you call an AI that sings? A-dell!',
        'Trivia: The first chatbot, ELIZA, was created in 1966.'
    ];
    this.funZoneItems.set(funItems.sort(() => 0.5 - Math.random()).slice(0, 3));
  }
  
  private saveState() {
    localStorage.setItem('novaPoints', this.novaPoints().toString());
    localStorage.setItem('chatHistory', JSON.stringify(this.messages()));
  }

  private loadState() {
    this.novaPoints.set(parseInt(localStorage.getItem('novaPoints') || '0', 10));
    const history = localStorage.getItem('chatHistory');
    if (history) {
        this.messages.set(JSON.parse(history));
    }
  }

  private scrollToBottom(): void {
    try {
        if (this.chatMessagesEl) {
            this.chatMessagesEl.nativeElement.scrollTop = this.chatMessagesEl.nativeElement.scrollHeight;
        }
    } catch(err) { /* Fails gracefully if element not ready */ }
  }
}
