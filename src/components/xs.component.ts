
import { Component, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';

type AssistantMode = 'standard' | 'thinking' | 'maps' | 'creative' | 'concierge';

@Component({
  selector: 'app-xs',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 pb-32 min-h-screen">
      <!-- Mode Selection Header -->
      <div class="p-8 bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] rounded-[3.5rem] mb-10 shadow-2xl relative overflow-hidden group border border-white/10">
        <div class="absolute inset-0 opacity-20" style="background-image: radial-gradient(circle at 2px 2px, white 1px, transparent 0); background-size: 30px 30px;"></div>
        <div class="relative z-10">
          <h2 class="text-4xl font-black text-white italic uppercase leading-tight mb-6 tracking-tighter drop-shadow-2xl flex items-center gap-4">
            Neural Link
            @if (activeMode() === 'concierge') {
              <span class="px-3 py-1 bg-[var(--vivid-gold)] text-black text-[9px] font-black rounded-full animate-pulse tracking-[0.2em]">EXPERT</span>
            }
          </h2>
          
          <!-- Mode Tabs - Optimized for 5-tab fit -->
          <div class="flex p-1 bg-black/40 rounded-[2.2rem] border border-white/10 backdrop-blur-2xl shadow-inner overflow-x-auto no-scrollbar">
             @for (m of modes; track m.id) {
               <button (click)="switchMode(m.id)"
                       class="flex-1 min-w-[65px] py-3.5 rounded-[1.8rem] text-[7.5px] font-black uppercase tracking-widest transition-all duration-500 relative overflow-hidden shrink-0"
                       [class.text-white]="activeMode() === m.id"
                       [class.text-white/40]="activeMode() !== m.id">
                  @if (activeMode() === m.id) {
                     <div class="absolute inset-0 bg-white/10 animate-pulse"></div>
                  }
                  <span class="relative z-10 italic">{{ m.label }}</span>
               </button>
             }
          </div>
        </div>
      </div>
      
      <div class="space-y-10">
        <div>
          <div class="flex justify-between items-end mb-5 px-4">
            <h3 class="text-[var(--accent)] mono text-[10px] font-black uppercase tracking-[0.4em] drop-shadow-[0_0_12px_var(--accent)] italic">
              {{ statusLabel() }}
            </h3>
            @if (isProcessing()) {
              <div class="flex items-center gap-2">
                <span class="text-[9px] mono text-[var(--primary)] animate-pulse font-black tracking-widest uppercase italic">
                   SYNTESIZING SIGNAL...
                </span>
              </div>
            } @else {
              <span class="text-[9px] mono text-[var(--vivid-emerald)] font-black tracking-widest uppercase italic shadow-[0_0_10px_var(--vivid-emerald)]">Link Active</span>
            }
          </div>
          
          <div class="p-8 glass border border-white/20 rounded-[3.5rem] relative overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.7)] backdrop-blur-3xl min-h-[18rem] flex flex-col">
            
            <!-- Vision Preview -->
            @if (activeMode() === 'creative' && selectedImage()) {
              <div class="mb-8 relative group animate-fade-in-up">
                 <img [src]="selectedImage()" class="w-full h-48 object-cover rounded-[2.5rem] border border-white/10 shadow-2xl">
                 <button (click)="clearImage()" class="absolute top-4 right-4 w-10 h-10 bg-black/60 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center text-white active:scale-90 transition-all">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                 </button>
              </div>
            }

            <!-- Result Area -->
            <div class="flex-1 transition-all duration-700">
              @if (aiResponse()) {
                <div class="space-y-6 animate-fade-in">
                  <div class="p-6 bg-white/5 border border-white/5 rounded-[2.5rem] shadow-inner relative overflow-hidden">
                    @if (activeMode() === 'concierge') {
                      <div class="absolute top-0 right-0 p-4 opacity-10">
                        <svg class="w-16 h-16" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                      </div>
                    }
                    <p class="text-[14px] text-white/90 leading-relaxed font-medium tracking-tight whitespace-pre-wrap relative z-10">{{ aiResponse() }}</p>
                  </div>
                  
                  @if (sources().length > 0 && activeMode() === 'standard') {
                    <div class="pt-6 border-t border-white/10">
                      <p class="text-[8px] font-black uppercase text-gray-500 tracking-[0.5em] mb-4 italic">Neural Grounding Sources</p>
                      <div class="flex flex-wrap gap-2.5">
                        @for (s of sources(); track s) {
                          @if (s.web?.uri) {
                            <a [href]="s.web.uri" target="_blank" class="px-5 py-2.5 bg-white/5 border border-white/10 rounded-[1.2rem] text-[8px] font-black uppercase tracking-widest text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black transition-all truncate max-w-[140px] italic shadow-lg">
                              {{ s.web.title || 'Uplink' }}
                            </a>
                          }
                        }
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <div class="flex flex-col items-center justify-center py-16 opacity-30 group">
                   <div class="w-20 h-20 rounded-full border-2 border-dashed border-white/20 animate-spin-slow mb-8 flex items-center justify-center">
                      <div class="w-4 h-4 bg-white/20 rounded-full animate-ping"></div>
                   </div>
                   <p class="text-[10px] font-black uppercase tracking-[0.6em] text-white italic">Node Standby</p>
                </div>
              }
            </div>

            <!-- Input Bar -->
            <div class="flex gap-3 mt-10 relative">
              @if (activeMode() === 'creative') {
                <button (click)="imageInput.click()" class="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-white/40 hover:text-[var(--primary)] transition-all active:scale-95 shadow-xl shrink-0">
                  <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" stroke-width="2.5"></path></svg>
                </button>
                <input #imageInput type="file" class="hidden" accept="image/*" (change)="onImageSelected($event)">
              }
              
              <input [(ngModel)]="query" 
                     [placeholder]="inputPlaceholder()"
                     (keyup.enter)="ask()"
                     class="flex-1 bg-black/40 border border-white/10 rounded-2xl px-8 py-5 text-sm font-black text-white outline-none focus:border-[var(--accent)]/50 transition-all shadow-inner italic">
              
              <button (click)="ask()" 
                      [disabled]="isProcessing() || !query"
                      class="w-16 h-16 bg-[var(--accent)] text-black rounded-2xl flex items-center justify-center shadow-[0_10px_30px_rgba(0,255,242,0.3)] active:scale-95 disabled:opacity-10 transition-all border-2 border-white/20 shrink-0">
                <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke-width="4"></path></svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Suggested Signal Chips -->
        <div class="space-y-4">
           <h4 class="text-[9px] font-black uppercase tracking-[0.6em] text-gray-600 ml-6 italic">Suggested Signals</h4>
           <div class="flex flex-wrap gap-3 px-4 overflow-x-auto no-scrollbar pb-2">
              @for (suggest of suggestions(); track suggest) {
                <button (click)="applySuggestion(suggest)" class="whitespace-nowrap px-5 py-3 bg-white/5 border border-white/5 rounded-2xl text-[9px] font-black uppercase tracking-widest text-white/50 hover:bg-white/10 hover:text-[var(--accent)] hover:border-[var(--accent)]/30 transition-all shadow-lg active:scale-95 italic">
                  {{ suggest }}
                </button>
              }
           </div>
        </div>

        <!-- Feature Cards -->
        <div class="grid grid-cols-2 gap-5">
           <div (click)="switchMode('concierge')" class="p-8 bg-white/5 border border-white/10 rounded-[3rem] flex flex-col justify-between group hover:border-[var(--vivid-gold)]/50 transition-all shadow-xl aspect-square cursor-pointer active:scale-95 overflow-hidden relative">
             <div class="absolute inset-0 bg-gradient-to-br from-[var(--vivid-gold)]/5 to-transparent"></div>
             <div class="w-14 h-14 bg-gradient-to-br from-[var(--vivid-gold)] to-[#ff4d00] rounded-2xl flex items-center justify-center border-2 border-white/20 shadow-lg group-hover:scale-110 transition-transform relative z-10">
               <svg class="w-8 h-8 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" stroke-width="2.5"></path></svg>
             </div>
             <span class="text-[12px] font-black uppercase tracking-widest leading-tight italic text-white group-hover:text-[var(--vivid-gold)] transition-colors relative z-10">Concierge<br>Support</span>
           </div>
           <div (click)="switchMode('thinking')" class="p-8 bg-white/5 border border-white/10 rounded-[3rem] flex flex-col justify-between group hover:border-[var(--primary)]/50 transition-all shadow-xl aspect-square cursor-pointer active:scale-95">
             <div class="w-14 h-14 bg-gradient-to-br from-[#ff00a2] to-[#9d00ff] rounded-2xl flex items-center justify-center border-2 border-white/20 shadow-lg group-hover:scale-110 transition-transform">
               <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-width="3"></path></svg>
             </div>
             <span class="text-[12px] font-black uppercase tracking-widest leading-tight italic text-white group-hover:text-[var(--primary)] transition-colors">Neural<br>Deep Link</span>
           </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .glass { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(50px); }
    @keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .animate-spin-slow { animation: spinSlow 12s linear infinite; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in { animation: fadeIn 0.8s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
  `]
})
export class XsComponent {
  private aiService = inject(AiService);
  
  query = '';
  aiResponse = signal('');
  sources = signal<any[]>([]);
  isProcessing = signal(false);
  activeMode = signal<AssistantMode>('standard');
  selectedImage = signal<string | null>(null);

  modes = [
    { id: 'standard' as AssistantMode, label: 'Search' },
    { id: 'thinking' as AssistantMode, label: 'Think' },
    { id: 'maps' as AssistantMode, label: 'Maps' },
    { id: 'creative' as AssistantMode, label: 'Create' },
    { id: 'concierge' as AssistantMode, label: 'Support' }
  ];

  statusLabel = computed(() => {
    switch(this.activeMode()) {
      case 'thinking': return 'Neural Engine Lvl 5';
      case 'maps': return 'Live Geo Grounding';
      case 'creative': return 'Volumetric Vision Mode';
      case 'concierge': return 'Concierge Protocol Active';
      default: return 'Search Grid Active';
    }
  });

  suggestions = computed(() => {
    switch(this.activeMode()) {
      case 'thinking': return ['Explain NFT protocol', 'Draft privacy policy', 'Code a neural net'];
      case 'maps': return ['Events in Mayfair', 'Best Soho bars', 'Gyms near me'];
      case 'creative': return ['Analyze image vibe', 'Write an ad copy', 'Draft profile bio'];
      case 'concierge': return ['How do I withdraw LUX?', 'Explain Scene Studio', 'Is my data encrypted?', 'Upgrade to Infinite'];
      default: return ['Latest tech news', 'Crypto heat map', 'Trending signals'];
    }
  });

  inputPlaceholder() {
    switch(this.activeMode()) {
      case 'thinking': return 'Ask a multi-layer question...';
      case 'maps': return 'Where is the heat today?';
      case 'creative': return 'Analyze or generate content...';
      case 'concierge': return 'Describe your issue or query...';
      default: return 'Broadcasting query...';
    }
  }

  switchMode(mode: AssistantMode) {
    this.activeMode.set(mode);
    this.aiResponse.set('');
    this.sources.set([]);
  }

  onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => this.selectedImage.set(e.target.result);
      reader.readAsDataURL(file);
    }
  }

  clearImage() {
    this.selectedImage.set(null);
  }

  applySuggestion(text: string) {
    this.query = text;
    this.ask();
  }

  async ask() {
    if (!this.query || this.isProcessing()) return;
    const temp = this.query;
    this.query = '';
    this.isProcessing.set(true);
    this.aiResponse.set('');
    this.sources.set([]);
    
    try {
      if (this.activeMode() === 'thinking') {
        const text = await this.aiService.thinkingQuery(temp);
        this.aiResponse.set(text);
      } else if (this.activeMode() === 'maps') {
        const text = await this.aiService.mapsQuery(temp);
        this.aiResponse.set(text);
      } else if (this.activeMode() === 'creative') {
        const text = await this.aiService.visionQuery(temp, this.selectedImage() || undefined);
        this.aiResponse.set(text);
      } else if (this.activeMode() === 'concierge') {
        const text = await this.aiService.conciergeQuery(temp);
        this.aiResponse.set(text);
      } else {
        const res = await this.aiService.oracleQuery(temp);
        this.aiResponse.set(res.text);
        this.sources.set(res.sources);
      }
    } catch {
      this.aiResponse.set('Neural link timeout. Repatch signal.');
    } finally {
      this.isProcessing.set(false);
    }
  }
}
