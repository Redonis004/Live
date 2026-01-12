import { Component, output, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <div class="h-screen bg-[#020104] flex flex-col items-center justify-center p-4 md:p-6 text-center overflow-hidden relative perspective-2000">
      
      <!-- Volumetric Neural Background -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute w-[1600px] h-[1600px] rounded-full blur-[200px] transition-transform duration-[2s] -top-80 -left-80 mix-blend-screen opacity-15 bg-[radial-gradient(circle,#ff00a2,transparent_70%)]"
             [style.transform]="nebulaTransform()"></div>
        <div class="absolute w-[1400px] h-[1400px] rounded-full blur-[180px] transition-transform duration-[1.5s] -bottom-80 -right-80 mix-blend-plus-lighter opacity-15 bg-[radial-gradient(circle,#00fff2,transparent_70%)]"
             [style.transform]="orb1Transform()"></div>
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.95)_100%)]"></div>
      </div>

      <!-- About Hub -->
      <div class="max-w-2xl w-full glass p-8 md:p-12 rounded-[4.5rem] border border-white/10 backdrop-blur-[120px] relative z-10 shadow-[0_80px_200px_rgba(0,0,0,1)] animate-modal-zoom overflow-hidden flex flex-col h-[90dvh]">
        
        <!-- Signal Header -->
        <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--secondary)]"></div>
        <div class="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
           <div class="w-1.5 h-1.5 rounded-full bg-[var(--vivid-emerald)] animate-ping"></div>
           <span class="text-[8px] font-black uppercase tracking-[0.5em] text-white/30 italic">Signal Integrity: Absolute</span>
        </div>

        <!-- Identity Icon -->
        <div class="mb-6 md:mb-10 relative group inline-block mx-auto shrink-0 pt-4">
          <div class="absolute inset-0 bg-gradient-to-tr from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-[2.5rem] blur-3xl opacity-40 group-hover:opacity-80 transition-all duration-1000"></div>
          <div class="relative w-20 h-20 md:w-24 md:h-24 bg-black/60 rounded-[2.5rem] md:rounded-[3rem] overflow-hidden border-2 border-white/20 shadow-2xl flex items-center justify-center rotate-6 group-hover:rotate-0 transition-all duration-700">
            <div class="absolute inset-0 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] opacity-100"></div>
            <span class="text-4xl md:text-5xl font-black text-white italic tracking-tighter drop-shadow-2xl">XS</span>
          </div>
        </div>

        <!-- Manifesto Narrative -->
        <div class="space-y-6 md:space-y-8 flex-1 overflow-hidden flex flex-col">
           <div class="space-y-2 shrink-0">
             <h2 class="text-3xl md:text-6xl font-black italic tracking-tighter uppercase leading-[0.8] text-white drop-shadow-2xl">About In.xS</h2>
             <p class="text-[10px] md:text-[12px] font-black uppercase tracking-[0.8em] text-[var(--accent)] italic animate-pulse">Bareback Connection Redefined</p>
           </div>
           
           <div class="h-px w-32 bg-white/10 mx-auto my-4 shrink-0"></div>

           <div class="overflow-y-auto no-scrollbar pr-4 space-y-8 text-left pb-10">
             <section class="space-y-4">
                <h4 class="text-[11px] font-black uppercase tracking-[0.4em] text-[var(--primary)] italic border-l-2 border-[var(--primary)] pl-4">Our Mission</h4>
                <p class="text-sm md:text-base font-bold text-gray-400 leading-relaxed uppercase tracking-tight italic">
                  in.xs is a dedicated, no-compromises platform built exclusively for men who choose bareback sex as their preferred way of connecting. We exist to make raw, skin-to-skin encounters easier to find, safer to pursue, and more satisfying to experience. This is not a generic hookup app—we are purposefully and unapologetically focused on barebacking.
                </p>
                <p class="text-sm md:text-base font-bold text-gray-400 leading-relaxed uppercase tracking-tight italic">
                  We prioritize real desire over endless swiping, honest health transparency over vague status fields, and direct connections over algorithmic games.
                </p>
             </section>

             <section class="space-y-6">
                <h4 class="text-[11px] font-black uppercase tracking-[0.4em] text-[var(--accent)] italic border-l-2 border-[var(--accent)] pl-4">Core Principles</h4>
                
                <div class="space-y-6">
                   <div class="space-y-2">
                      <p class="text-[13px] font-black text-white uppercase italic tracking-tight">Explicit Preference Matching</p>
                      <p class="text-[12px] text-gray-500 font-bold uppercase italic tracking-tight leading-relaxed">We center barebacking in every part of the experience. Detailed specific categories (Bareback Only, Breeder, Cum Dump, Anon Loads, Group Play) enable exact matching without guesswork.</p>
                   </div>
                   
                   <div class="space-y-2">
                      <p class="text-[13px] font-black text-white uppercase italic tracking-tight">Health Transparency Without Shame</p>
                      <p class="text-[12px] text-gray-500 font-bold uppercase italic tracking-tight leading-relaxed">Open disclosure of HIV status, PrEP use, viral load, and last test date is normalized. Science-backed safety (U=U) is a celebrated part of the connection.</p>
                   </div>

                   <div class="space-y-2">
                      <p class="text-[13px] font-black text-white uppercase italic tracking-tight">Privacy and Discretion First</p>
                      <p class="text-[12px] text-gray-500 font-bold uppercase italic tracking-tight leading-relaxed">All data is end-to-end encrypted. Face pics remain private until you share. We do not sell data or push outing notifications. Your activity stays between you and your nodes.</p>
                   </div>

                   <div class="space-y-2">
                      <p class="text-[13px] font-black text-white uppercase italic tracking-tight">Community-Driven Features</p>
                      <ul class="grid grid-cols-1 gap-1 text-[11px] text-gray-500 font-bold uppercase italic tracking-tight">
                         <li>• Verified load-sharing galleries</li>
                         <li>• Bareback-friendly event listings</li>
                         <li>• Direct party planning tools</li>
                         <li>• Reputation systems for hosts/guests</li>
                      </ul>
                   </div>
                </div>
             </section>

             <section class="space-y-6 pt-4">
                <h4 class="text-[11px] font-black uppercase tracking-[0.4em] text-[var(--vivid-gold)] italic border-l-2 border-[var(--vivid-gold)] pl-4">Achievable Goals</h4>
                <div class="grid grid-cols-1 gap-4">
                  @for (goal of goals; track goal.id) {
                    <div class="flex items-start gap-4 p-4 bg-white/5 border border-white/5 rounded-3xl">
                      <span class="text-[var(--vivid-gold)] font-black italic">{{ goal.id }}.</span>
                      <p class="text-[11px] font-bold text-gray-300 uppercase italic tracking-tight leading-relaxed">{{ goal.text }}</p>
                    </div>
                  }
                </div>
             </section>

             <div class="text-center py-10 space-y-4">
                <p class="text-xl md:text-3xl font-black text-white italic uppercase tracking-tighter">Breed freely. Connect boldly. Stay safe.</p>
                <div class="flex justify-center gap-2">
                   <div class="w-2 h-2 rounded-full bg-[var(--primary)]"></div>
                   <div class="w-2 h-2 rounded-full bg-[var(--accent)]"></div>
                   <div class="w-2 h-2 rounded-full bg-[var(--secondary)]"></div>
                </div>
             </div>
           </div>
        </div>

        <!-- Action Matrix -->
        <div class="space-y-6 shrink-0 pt-4">
          <button (click)="proceed()" 
                  [disabled]="isSyncing()"
                  class="w-full py-6 md:py-8 bg-white text-black font-black rounded-[2.5rem] md:rounded-[3rem] uppercase tracking-[0.8em] text-[12px] md:text-[14px] italic shadow-[0_30px_70px_rgba(255,255,255,0.15)] active:scale-95 transition-all flex items-center justify-center gap-4 group">
            @if (isSyncing()) {
              <div class="w-6 h-6 border-4 border-black border-t-transparent rounded-full animate-spin"></div>
              <span>Calibrating Identity...</span>
            } @else {
              Proceed
              <svg class="w-5 h-5 transition-transform group-hover:translate-x-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 8l4 4m0 0l-4 4m4-4H3" stroke-width="3" stroke-linecap="round"></path></svg>
            }
          </button>
        </div>
      </div>

      <p class="absolute bottom-4 text-[9px] font-black uppercase tracking-[0.6em] text-white/10 italic">Secure Socket Layer: ABSOLUTE // Grid Status: OPTIMAL</p>
    </div>
  `,
  styles: [`
    .glass { background: rgba(8, 4, 18, 0.75); backdrop-filter: blur(120px); }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.92) translateY(60px); filter: blur(40px); } to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); } }
    .animate-modal-zoom { animation: modalZoom 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
  `]
})
export class AboutComponent {
  onContinue = output<void>();
  isSyncing = signal(false);
  mouseX = signal(0);
  mouseY = signal(0);

  goals = [
    { id: '01', text: 'Become the most trusted and targeted platform for bareback connections worldwide.' },
    { id: '02', text: 'Foster a sex-positive space where bareback preference is celebrated, not hidden.' },
    { id: '03', text: 'Provide tools that reduce risk through transparency while maximizing pleasure through precision matching.' },
    { id: '04', text: 'Grow a vibrant, respectful community that self-moderates and supports harm reduction.' }
  ];

  // FIX: Replaced template literals with string concatenation to avoid parsing errors.
  nebulaTransform = computed(() => 'translate3d(' + (this.mouseX() * 0.04) + 'px, ' + (this.mouseY() * 0.04) + 'px, 0) rotate(' + (this.mouseX() * 0.02) + 'deg)');
  orb1Transform = computed(() => 'translate3d(' + (this.mouseX() * -0.04) + 'px, ' + (this.mouseY() * -0.04) + 'px, 0) rotate(' + (this.mouseY() * -0.02) + 'deg)');

  onMouseMove(e: MouseEvent) {
    this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100);
    this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100);
  }

  onTouchMove(e: TouchEvent) {
    if (e.touches[0]) {
      this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100);
      this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100);
    }
  }

  proceed() {
    this.isSyncing.set(true);
    // Simulate a neural handshake
    setTimeout(() => {
      this.onContinue.emit();
    }, 1800);
  }
}
