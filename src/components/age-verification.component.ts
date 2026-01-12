import { Component, output, signal, computed, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type AgeStep = 'selection' | 'verifying' | 'complete';

@Component({
  selector: 'app-age-verification',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <div class="h-screen bg-[#020104] flex flex-col items-center justify-center p-6 text-center overflow-hidden relative perspective-2000 select-none">
      
      <!-- Volumetric Background -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <svg class="absolute inset-0 w-full h-full opacity-[0.18] mix-blend-overlay z-[60]">
          <filter id="volumetricNoise">
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="5" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="2" />
          </filter>
          <rect width="100%" height="100%" filter="url(#volumetricNoise)" />
        </svg>

        <div class="absolute w-[1200px] h-[1200px] rounded-full blur-[180px] transition-transform duration-1000 ease-out -top-40 -left-40 mix-blend-screen opacity-20"
             [style.background]="'radial-gradient(circle, #ff00a2 0%, #9d00ff 40%, transparent 70%)'"
             [style.transform]="nebulaTransform()"></div>
        
        <div class="absolute w-[1000px] h-[1000px] rounded-full blur-[160px] transition-transform duration-700 ease-out -bottom-40 -right-40 mix-blend-plus-lighter opacity-20"
             [style.background]="'radial-gradient(circle, #00fff2 0%, #0066ff 50%, transparent 70%)'"
             [style.transform]="orb1Transform()"></div>
      </div>

      <!-- Main Container -->
      <div class="max-w-md w-full glass p-8 md:p-12 rounded-[4rem] border border-white/10 backdrop-blur-[80px] relative z-10 shadow-[0_40px_120px_rgba(0,0,0,0.9)] scale-in overflow-hidden">
        <div class="mb-8 relative group inline-block">
          <div class="absolute inset-0 bg-gradient-to-tr from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-[2.5rem] blur-3xl opacity-50"></div>
          <div class="relative w-20 h-20 bg-black/60 rounded-[2.5rem] overflow-hidden border-2 border-white/20 shadow-2xl flex items-center justify-center">
            <div class="absolute inset-0 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] opacity-95"></div>
            <span class="relative z-10 text-3xl font-black text-white italic tracking-tighter">XS</span>
          </div>
        </div>

        <div class="mb-8">
           <div class="inline-flex items-center gap-3 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full mb-5 backdrop-blur-md">
              <div class="w-2 h-2 rounded-full bg-[#ff00a2] animate-ping"></div>
              <span class="text-[9px] font-black uppercase tracking-[0.4em] text-gray-300">Identity Verification</span>
           </div>
           
           <h1 class="text-4xl md:text-5xl font-black italic tracking-tighter uppercase leading-[0.85] mb-3 bg-clip-text text-transparent bg-gradient-to-br from-white via-white to-white/40">
             Verify Your<br>Age
           </h1>
        </div>

        <div class="space-y-8 relative min-h-[240px] flex flex-col justify-center">
           @if (step() === 'selection') {
             <div class="space-y-10">
               <div class="flex flex-col items-center">
                 <div class="text-[64px] font-black italic tracking-tighter leading-none mb-2" [style.color]="getAgeColor(selectedAge())">
                   {{ selectedAge() }}
                 </div>
                 <span class="text-[10px] font-black text-[#ff00a2] uppercase tracking-[0.5em] animate-pulse">Years Old</span>
               </div>
               
               <div class="mt-10 relative h-20 flex items-center bg-black/50 rounded-[2.5rem] border border-white/10 overflow-hidden shadow-2xl backdrop-blur-xl">
                  <div #dialContainer (scroll)="onScroll($event)" class="flex gap-8 items-center overflow-x-auto no-scrollbar px-[45%] cursor-ew-resize snap-x scroll-smooth h-full">
                    @for (age of ageRange || []; track age) {
                      <button (click)="selectAge(age)" class="flex-none transition-all duration-500 snap-center outline-none" [class.scale-175]="selectedAge() === age" [class.opacity-40]="selectedAge() !== age">
                        <span class="text-sm font-black" [style.color]="getAgeColor(age)">{{ age }}</span>
                      </button>
                    }
                  </div>
               </div>

               <button (click)="startVerifying()" class="w-full py-6 bg-gradient-to-r from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-[2rem] shadow-[0_20px_50px_rgba(255,0,162,0.3)] text-white font-black text-[14px] uppercase tracking-[0.6em]">
                  Confirm Age
               </button>
             </div>
           } @else if (step() === 'verifying') {
             <div class="flex flex-col items-center">
                <div class="relative w-36 h-36 mb-8">
                   <div class="absolute inset-0 border-2 border-[#00dfd8] rounded-full animate-spin opacity-30" style="animation-duration: 4s"></div>
                   <div class="absolute inset-0 flex items-center justify-center">
                      <svg class="w-16 h-16 text-[#00fff2] animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A10.003 10.003 0 0012 3c1.268 0 2.39.675 3 1.7" stroke-width="2.5"></path></svg>
                   </div>
                </div>
                <p class="text-[11px] font-black uppercase tracking-[0.5em] text-[#00fff2]">Verifying...</p>
             </div>
           } @else {
             <div class="flex flex-col items-center py-4">
                <div class="w-32 h-32 bg-gradient-to-br from-[#00fff2] via-[#9d00ff] to-[#ff00a2] rounded-full shadow-[0_0_80px_rgba(255,0,162,0.6)] border-4 border-white/30 flex items-center justify-center mb-10">
                   <svg class="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="5"><path d="M5 13l4 4L19 7" stroke-linecap="round"></path></svg>
                </div>
                <h3 class="text-5xl font-black italic uppercase text-white leading-none tracking-tighter">Verified</h3>
             </div>
           }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .glass { background: rgba(8, 4, 18, 0.5); backdrop-filter: blur(80px); }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .scale-in { animation: scale-in 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes scale-in { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class AgeVerificationComponent {
  onVerified = output<void>();
  step = signal<AgeStep>('selection');
  selectedAge = signal(21);
  ageRange = Array.from({ length: 82 }, (_, i) => i + 18);
  mouseX = signal(0);
  mouseY = signal(0);

  @ViewChild('dialContainer') dialContainer!: ElementRef<HTMLElement>;

  nebulaTransform = computed(() => 'translate3d(' + (this.mouseX() * 0.08) + 'px, ' + (this.mouseY() * 0.08) + 'px, 0) rotate(' + (this.mouseX() * 0.1) + 'deg)');
  orb1Transform = computed(() => 'translate3d(' + (this.mouseX() * 0.05) + 'px, ' + (this.mouseY() * 0.05) + 'px, 0) scale(1.1)');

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

  onScroll(event: Event) {
    const container = event.target as HTMLElement;
    const centerPoint = container.scrollLeft + (container.offsetWidth / 2);
    const children = container.querySelectorAll('button');
    let closestAge = this.selectedAge();
    let minDiff = Infinity;
    children.forEach((btn, idx) => {
      const btnCenter = btn.offsetLeft + (btn.offsetWidth / 2);
      const diff = Math.abs(centerPoint - btnCenter);
      if (diff < minDiff) {
        minDiff = diff;
        closestAge = this.ageRange[idx];
      }
    });
    if (closestAge !== this.selectedAge()) this.selectedAge.set(closestAge);
  }

  selectAge(age: number) { this.selectedAge.set(age); }

  getAgeColor(age: number): string {
    const hue = ((age - 18) / (100 - 18)) * 300;
    return 'hsl(' + hue + ', 100%, 65%)';
  }

  startVerifying() {
    this.step.set('verifying');
    setTimeout(() => {
      this.step.set('complete');
      setTimeout(() => this.onVerified.emit(), 1000);
    }, 2000);
  }
}
