
import { Component, signal, computed, inject, ChangeDetectionStrategy, ElementRef, ViewChild, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

type VerifyStep = 'intro' | 'scanning' | 'validation' | 'ledger' | 'complete';

@Component({
  selector: 'app-verification',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-screen bg-[#020104] flex flex-col items-center justify-center p-6 text-center overflow-hidden relative select-none">
      
      <!-- Volumetric Matrix -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute w-[1400px] h-[1400px] rounded-full blur-[200px] transition-transform duration-1000 -top-60 -left-60 mix-blend-screen opacity-10 bg-[radial-gradient(circle,#ff00a2,transparent_70%)]"></div>
        <div class="absolute w-[1200px] h-[1200px] rounded-full blur-[180px] transition-transform duration-700 -bottom-60 -right-60 mix-blend-plus-lighter opacity-10 bg-[radial-gradient(circle,#00fff2,transparent_70%)]"></div>
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]"></div>
      </div>

      <!-- Verification Hub -->
      <main class="max-w-xl w-full glass p-10 md:p-16 rounded-[4.5rem] border border-white/10 backdrop-blur-[100px] relative z-10 shadow-[0_50px_150px_rgba(0,0,0,1)] scale-in overflow-hidden">
        
        <!-- Step Indicator -->
        <div class="absolute top-0 left-0 w-full h-1.5 flex transition-all duration-700">
           @for (s of ['intro', 'scanning', 'validation', 'ledger']; track s; let i = index) {
             <div class="flex-1 h-full transition-all duration-1000"
                  [style.backgroundColor]="isStepActive(s as VerifyStep) ? 'var(--primary)' : 'rgba(255,255,255,0.05)'"></div>
           }
        </div>

        @if (step() === 'intro') {
          <section class="animate-fade-in space-y-10">
            <div class="w-24 h-24 bg-gradient-to-tr from-[var(--primary)] to-[var(--secondary)] rounded-[2.5rem] mx-auto flex items-center justify-center shadow-[0_0_50px_rgba(255,0,162,0.4)] rotate-3">
              <svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" stroke-linecap="round" stroke-linejoin="round"></path></svg>
            </div>
            <div class="space-y-4">
              <h2 class="text-5xl font-black italic uppercase tracking-tighter text-white leading-[0.85]">Neural<br>Validation</h2>
              <p class="text-[10px] font-black uppercase tracking-[0.6em] text-gray-500 italic">Verify Identity Node #ALPHA</p>
            </div>
            <div class="space-y-6 pt-6">
              <p class="text-xs font-bold text-gray-400 leading-relaxed max-w-sm mx-auto uppercase tracking-wider italic">To secure your node and access premium pulses, we require a three-phase biological and cognitive handshake.</p>
              <button (click)="step.set('scanning')" class="w-full py-7 bg-white text-black font-black rounded-[2.5rem] uppercase tracking-[0.8em] text-[13px] italic shadow-2xl active:scale-95 transition-all">Initialize Alignment</button>
            </div>
          </section>
        }

        @else if (step() === 'scanning') {
          <section class="animate-fade-in space-y-12">
             <div class="relative w-full aspect-square bg-black/60 rounded-[3rem] border border-white/10 overflow-hidden flex items-center justify-center">
                <!-- Simulated Scanner Overlay -->
                <div class="absolute inset-0 bg-gradient-to-b from-transparent via-[var(--primary)]/20 to-transparent h-1/4 animate-scan pointer-events-none border-y border-[var(--primary)]/30"></div>
                
                @if (cameraActive()) {
                   <video #videoElement autoplay playsinline class="w-full h-full object-cover grayscale opacity-40"></video>
                } @else {
                   <div class="flex flex-col items-center gap-6 opacity-20">
                      <div class="w-16 h-16 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                      <p class="text-[8px] font-black uppercase tracking-[0.5em] text-white italic">Syncing Optic Signal...</p>
                   </div>
                }

                <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                   <div class="w-64 h-64 border border-white/10 rounded-full flex items-center justify-center">
                      <div class="w-48 h-48 border border-white/20 rounded-full animate-pulse"></div>
                   </div>
                </div>
             </div>

             <div class="space-y-4">
               <h3 class="text-3xl font-black italic uppercase text-white tracking-tighter">Bio-Alignment</h3>
               <p class="text-[10px] font-black uppercase tracking-[0.4em] text-[var(--primary)] animate-pulse">Scanning Neural Geometry...</p>
             </div>

             <div class="flex gap-4">
                <button (click)="step.set('intro')" class="flex-1 py-5 bg-white/5 border border-white/10 rounded-[2rem] text-[10px] font-black uppercase tracking-widest text-white italic">Abort</button>
                <button (click)="proceedToValidation()" class="flex-[2] py-5 bg-white text-black rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] italic shadow-2xl">Capture Signal</button>
             </div>
          </section>
        }

        @else if (step() === 'validation') {
          <section class="animate-fade-in space-y-10 py-10">
             <div class="relative flex flex-col items-center">
                <div class="w-32 h-32 relative mb-12">
                   <div class="absolute inset-0 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" style="animation-duration: 3s"></div>
                   <div class="absolute inset-0 flex items-center justify-center">
                      <div class="w-6 h-6 bg-[var(--accent)] rounded-full animate-ping"></div>
                   </div>
                </div>
                <h3 class="text-4xl font-black italic uppercase text-white tracking-tighter mb-4">Cognitive Sync</h3>
                <p class="text-[10px] font-black uppercase tracking-[0.5em] text-[var(--accent)] italic mb-10">Select Your Neural Key</p>
                
                <div class="grid grid-cols-2 gap-4 w-full">
                   @for (key of neuralKeys; track key) {
                     <button (click)="selectKey(key)"
                             class="py-6 rounded-3xl border-2 transition-all duration-500 text-[10px] font-black uppercase italic tracking-widest"
                             [class.border-[var(--accent)]]="selectedKey() === key"
                             [class.bg-[var(--accent)]]="selectedKey() === key"
                             [class.text-black]="selectedKey() === key"
                             [class.border-white/5]="selectedKey() !== key"
                             [class.bg-white/5]="selectedKey() !== key"
                             [class.text-white/40]="selectedKey() !== key">
                       {{ key }}
                     </button>
                   }
                </div>
             </div>
             
             <button [disabled]="!selectedKey()" (click)="step.set('ledger')" 
                     class="w-full py-6 bg-gradient-to-r from-[var(--accent)] to-[var(--secondary)] text-white font-black rounded-[2.5rem] uppercase tracking-[0.8em] text-[12px] shadow-2xl italic disabled:opacity-20 transition-all mt-8">
               Finalize Sync
             </button>
          </section>
        }

        @else if (step() === 'ledger') {
           <section class="animate-fade-in space-y-12 py-10">
              <div class="space-y-6">
                @for (log of ledgerLogs(); track log) {
                  <div class="flex items-center gap-4 animate-fade-in-up">
                    <div class="w-1.5 h-1.5 rounded-full bg-[var(--vivid-emerald)] shadow-[0_0_10px_var(--vivid-emerald)]"></div>
                    <p class="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--vivid-emerald)] italic">{{ log }}</p>
                  </div>
                }
              </div>

              @if (ledgerLogs().length === 4) {
                <div class="pt-10 animate-neural-burst">
                   <button (click)="completeVerification()" class="w-full py-7 bg-[var(--vivid-emerald)] text-black font-black rounded-[2.5rem] uppercase tracking-[1em] text-[14px] italic shadow-[0_20px_60px_rgba(0,255,163,0.4)]">Seal Ledger</button>
                </div>
              }
           </section>
        }

        @else if (step() === 'complete') {
           <section class="animate-neural-burst flex flex-col items-center justify-center py-20">
              <div class="w-32 h-32 bg-[var(--vivid-emerald)] rounded-full flex items-center justify-center shadow-[0_0_100px_rgba(0,255,163,0.8)] mb-12 border-4 border-white/20">
                 <svg class="w-16 h-16 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="8"><path d="M5 13l4 4L19 7" stroke-linecap="round"></path></svg>
              </div>
              <h3 class="text-6xl font-black italic uppercase text-white tracking-tighter leading-none mb-4">Node Sealed</h3>
              <p class="text-[11px] font-black uppercase tracking-[0.6em] text-[var(--vivid-emerald)] italic animate-pulse">Verification Absolute</p>
           </section>
        }
      </main>
    </div>
  `,
  styles: [`
    .glass { background: rgba(8, 4, 18, 0.65); backdrop-filter: blur(100px); }
    @keyframes scan { 0% { top: 0; } 100% { top: 75%; } }
    .animate-scan { animation: scan 2s ease-in-out infinite alternate; }
    @keyframes neuralBurst { 0% { transform: scale(0.8); opacity: 0; filter: blur(30px); } 100% { transform: scale(1); opacity: 1; filter: blur(0); } }
    .animate-neural-burst { animation: neuralBurst 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in-up { animation: fadeInUp 0.4s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .scale-in { animation: scale-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes scale-in { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  `]
})
export class VerificationComponent implements OnDestroy {
  router: Router = inject(Router);
  step = signal<VerifyStep>('intro');
  cameraActive = signal(false);
  selectedKey = signal<string | null>(null);
  ledgerLogs = signal<string[]>([]);
  
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  private stream: MediaStream | null = null;

  neuralKeys = ['Alpha', 'Gamma', 'Sigma', 'Prime'];

  constructor() {
    effect(() => {
      const currentStep = this.step();
      if (currentStep === 'scanning') {
        this.startCamera();
      } else {
        this.stopCamera();
      }

      if (currentStep === 'ledger') {
        this.startLedgerSync();
      }
    });
  }

  async startCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.cameraActive.set(true);
      if (this.videoElement) {
        this.videoElement.nativeElement.srcObject = this.stream;
      }
    } catch (err) {
      console.error('Camera Access Failed', err);
      this.cameraActive.set(true); // Fallback to simulated UI
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.cameraActive.set(false);
  }

  ngOnDestroy() {
    this.stopCamera();
  }

  proceedToValidation() {
    this.step.set('validation');
  }

  selectKey(key: string) {
    this.selectedKey.set(key);
  }

  startLedgerSync() {
    const logs = [
      'GEO_METRIC: ALIGNED',
      'FREQ_KEY: SYNCHRONIZED',
      'LEDGER_HASH: GENERATED',
      'PROTOCOL: HANDSHAKE_FINAL'
    ];
    this.ledgerLogs.set([]);
    logs.forEach((log, i) => {
      setTimeout(() => {
        this.ledgerLogs.update(prev => [...prev, log]);
      }, i * 600);
    });
  }

  completeVerification() {
    this.step.set('complete');
    
    const saved = localStorage.getItem('xs_user_profile');
    if (saved) {
      const p = JSON.parse(saved);
      p.verified = true;
      localStorage.setItem('xs_user_profile', JSON.stringify(p));
    }
    localStorage.setItem('xs_verified_status', 'true');

    setTimeout(() => {
      this.router.navigate(['/profile'], { queryParams: { tab: 'profile' } });
    }, 2500);
  }

  isStepActive(target: VerifyStep): boolean {
    const steps: VerifyStep[] = ['intro', 'scanning', 'validation', 'ledger', 'complete'];
    return steps.indexOf(target) <= steps.indexOf(this.step());
  }
}
