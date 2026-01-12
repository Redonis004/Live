import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-limitless',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col items-center justify-center text-center p-8 relative overflow-hidden bg-gradient-to-br from-[#020104] via-[#1a0821] to-[#050208]">
      <div class="absolute inset-0 z-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] mix-blend-overlay"></div>
      
      <div class="relative w-48 h-48 mb-12">
        <div class="absolute inset-0 border-4 border-white/10 rounded-full animate-spin" style="animation-duration: 8s;"></div>
        <div class="absolute inset-4 border-2 border-[var(--primary)]/30 rounded-full animate-spin" style="animation-duration: 6s; animation-direction: reverse;"></div>
        <div class="absolute inset-8 flex items-center justify-center">
          <svg class="w-24 h-24 text-[var(--primary)] animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.428 15.428a8.001 8.001 0 00-14.856 0M19.428 15.428L21 17m-1.572-1.572L18 14m-1.572 1.428L15 17m-3-14v2m0 0V3m0 2v2m0-2h2m-2 0H9m10.572 2.572l-1.414 1.414M4.572 19.428l1.414-1.414m11.142 0l-1.414-1.414M6 14l-1.572 1.572L3 17m1.572-1.572L6 14m0 0l-1.428-1.428" />
          </svg>
        </div>
      </div>

      <h2 class="text-6xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-white/40 mb-4 animate-fade-in-up">
        Limitless
      </h2>
      <p class="text-[11px] font-black uppercase tracking-[0.6em] text-[var(--accent)] italic mb-10 animate-fade-in-up" style="animation-delay: 200ms;">
        Transcend the Grid
      </p>
      <p class="max-w-md text-white/50 font-bold uppercase text-xs tracking-widest leading-relaxed animate-fade-in-up" style="animation-delay: 400ms;">
        The next layer of reality is being synthesized. Access to the Limitless stratum is restricted to elite nodes.
        <br><br>
        <span class="text-[var(--primary)]">Coming Soon.</span>
      </p>
    </div>
  `,
  styles: [`
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .animate-spin { animation: spin linear infinite; }
  `]
})
export class LimitlessComponent {}
