
import { Component, output, signal, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';

type LandingStep = 'idle' | 'authenticating' | 'profile' | 'success' | 'error';
type CalibrationStep = 1 | 2 | 3 | 4;
type Archetype = 'Top' | 'Bottom' | 'Verse' | 'Verse Bottom' | 'Verse Top' | 'Side';

interface ArchetypeTheme {
  primary: string;
  secondary: string;
  glow: string;
}

@Component({
  selector: 'app-landing',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <div class="h-screen bg-[#020104] flex flex-col items-center justify-center p-4 text-center overflow-hidden relative perspective-2000 transition-all duration-1000">
      
      <!-- 5D Volumetric Matrix -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none select-none transition-all duration-1000">
        <!-- Fractal Noise Layer -->
        <svg class="absolute inset-0 w-full h-full opacity-[0.25] mix-blend-overlay z-[5] pointer-events-none">
          <filter id="neuralNoise">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="2" />
          </filter>
          <rect width="100%" height="100%" filter="url(#neuralNoise)" />
        </svg>

        <!-- Deep Nebula Layer -->
        <div class="absolute -top-[20%] -left-[20%] w-[140%] h-[140%] rounded-full blur-[260px] mix-blend-screen transition-all duration-1000 ease-out opacity-20"
             [style.background]="'radial-gradient(circle, ' + stepTheme().primary + ' 0%, transparent 65%)'"
             [style.transform]="nebulaTransform()"></div>

        <!-- Mid-Field Chromatic Orb -->
        <div class="absolute w-[1200px] h-[1200px] rounded-full blur-[220px] mix-blend-plus-lighter transition-all duration-700 ease-in-out -bottom-40 -right-40 opacity-15"
             [style.background]="'radial-gradient(circle, ' + stepTheme().secondary + ' 0%, ' + stepTheme().glow + ' 50%, transparent 80%)'"
             [style.transform]="orb1Transform()"></div>

        <!-- Front-Field Kinetic Orb -->
        <div class="absolute w-[800px] h-[800px] rounded-full blur-[180px] mix-blend-screen transition-all duration-500 ease-out opacity-10"
             [style.background]="'radial-gradient(circle, #fff 0%, ' + stepTheme().primary + ' 30%, transparent 70%)'"
             [style.transform]="orb2Transform()"></div>

        <!-- Neural Light Beam (5D Scanner Effect) -->
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[2px] h-[200vh] blur-[120px] opacity-30 mix-blend-screen"
             [style.backgroundColor]="stepTheme().primary"
             [style.transform]="beamTransform()"></div>
             
        <!-- Vignette Pulsar -->
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] z-[10]"></div>
      </div>

      <!-- Main Container Hub -->
      <div class="glass-v7 p-6 md:p-10 rounded-[4rem] border border-white/20 backdrop-blur-[120px] max-w-md w-full relative z-[100] scale-in shadow-[0_60px_180px_rgba(0,0,0,1)] transition-all duration-700 overflow-hidden preserve-3d"
           [class.max-w-2xl]="step() === 'profile'"
           [style.borderColor]="stepTheme().primary + '55'"
           [style.transform]="containerTransform()">
        
        <!-- Interactive Reflection Overlay -->
        <div class="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none z-[110]"
             [style.transform]="reflectionTransform()"></div>

        @if (step() !== 'success' && step() !== 'error') {
          <div class="absolute top-0 left-0 w-full h-2 transition-all duration-1000 flex z-[120]">
             @for (s of [1, 2, 3, 4]; track s) {
               <div class="flex-1 transition-all duration-700 h-full relative"
                    [style.backgroundColor]="calibrationStep() >= s ? stepTheme().primary : 'rgba(255,255,255,0.05)'"
                    [class.opacity-40]="calibrationStep() < s">
                  @if (calibrationStep() === s) {
                    <div class="absolute inset-0 bg-white animate-pulse"></div>
                  }
               </div>
             }
          </div>
        }

        @if (step() === 'idle') {
          <div class="mb-10 flex flex-col items-center animate-fade-in pt-6">
            <div class="w-28 h-28 relative group mb-10 animate-float">
              <div class="absolute inset-0 bg-gradient-to-tr from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-[2.8rem] blur-3xl opacity-60 group-hover:opacity-100 transition-opacity"></div>
              <div class="relative w-full h-full bg-black/60 rounded-[2.8rem] overflow-hidden border-2 border-white/40 shadow-2xl transition-all duration-700 rotate-12 group-hover:rotate-0 flex items-center justify-center">
                <div class="absolute inset-0 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] opacity-100"></div>
                <span class="text-5xl font-black text-white italic tracking-tighter drop-shadow-2xl">XS</span>
              </div>
            </div>
            <h1 class="text-7xl font-black text-white mb-2 tracking-tighter italic lowercase leading-none drop-shadow-[0_25px_60px_rgba(255,0,162,0.5)]">In.xS</h1>
            <p class="text-[var(--accent)] font-black mb-8 tracking-[0.8em] uppercase text-[11px] animate-pulse">Neural Link Terminal</p>
          </div>
          
          <form [formGroup]="loginForm" class="space-y-8 mb-10 text-left px-2">
            @if (isRegisterMode()) {
              <div class="space-y-2 animate-fade-up">
                <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 bg-clip-text text-transparent bg-gradient-to-r from-[#00fff2] to-[#9d00ff]">User Identifier</label>
                <input type="text" formControlName="alias" placeholder="CHOOSE HANDLE"
                  class="w-full bg-white/5 border border-white/10 rounded-[2.2rem] px-10 py-6 text-sm font-black text-white outline-none focus:border-[#00fff2]/60 transition-all placeholder:text-white/10 shadow-inner">
              </div>
            }
            <div class="space-y-2">
              <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 bg-clip-text text-transparent bg-gradient-to-r from-[#ff00a2] to-[#9d00ff]">
                {{ isRegisterMode() ? 'Electronic Address' : 'Identity Signal' }}
              </label>
              <input type="text" formControlName="email" [placeholder]="isRegisterMode() ? 'EMAIL@CORE.NET' : 'LOGIN_SIGNAL'"
                class="w-full bg-white/5 border border-white/10 rounded-[2.2rem] px-10 py-6 text-sm font-black text-white outline-none focus:border-[#ff00a2]/60 transition-all placeholder:text-white/10 shadow-inner">
            </div>
            <div class="space-y-2 relative">
              <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 bg-clip-text text-transparent bg-gradient-to-r from-[#ff00a2] to-[#ffcc00]">Security Cipher</label>
              <input type="password" formControlName="password" placeholder="••••••••••••"
                class="w-full bg-white/5 border border-white/10 rounded-[2.2rem] px-10 py-6 text-sm font-black text-white outline-none focus:border-[#ff00a2]/60 transition-all placeholder:text-white/10 shadow-inner">
            </div>
          </form>

          <div class="space-y-6">
            <button (click)="submitForm()" [disabled]="isFormInvalid() || isSubmitting()"
              class="w-full py-7 bg-gradient-to-r from-[#ff00a2] to-[#9d00ff] text-white font-black rounded-[2.5rem] shadow-[0_25px_60px_rgba(255,0,162,0.4)] flex items-center justify-center gap-4 text-[15px] tracking-[0.5em] uppercase transition-all active:scale-95 hover:brightness-110 disabled:opacity-20 group relative overflow-hidden">
              @if (isSubmitting()) {
                <span class="relative z-10">Verifying...</span>
              } @else {
                <span class="drop-shadow-lg">{{ isRegisterMode() ? 'Initiate Link' : 'Secure Entry' }}</span>
              }
            </button>
            <button (click)="toggleMode()" [disabled]="isSubmitting()" class="text-[11px] font-black text-gray-500 hover:text-white transition-colors uppercase tracking-[0.5em] flex items-center justify-center gap-4 mx-auto disabled:opacity-20">
              {{ isRegisterMode() ? 'Link Established?' : 'Establish New Link' }}
              <div class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="stepTheme().primary"></div>
            </button>
          </div>

        } @else if (step() === 'authenticating') {
          <div class="flex flex-col items-center py-20 animate-fade-in relative">
             <div class="relative w-48 h-48 mb-16">
               <div class="absolute inset-0 border-4 border-[#ff00a2] border-t-transparent rounded-full animate-spin"></div>
               <div class="absolute inset-6 border-4 border-[#00fff2] border-b-transparent rounded-full animate-reverse-spin-slow"></div>
               <div class="absolute inset-12 border-4 border-[#ffcc00] border-l-transparent rounded-full animate-spin-slow"></div>
               <div class="absolute inset-0 flex items-center justify-center">
                 <div class="w-6 h-6 bg-white rounded-full animate-ping shadow-[0_0_30px_white]"></div>
               </div>
             </div>
             
             <div class="w-full px-12 space-y-6 text-center">
                <h3 class="text-5xl font-black uppercase italic tracking-tighter text-white drop-shadow-2xl">Neural Sync</h3>
                <div class="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/5 relative shadow-inner">
                   <div class="h-full bg-gradient-to-r from-[#ff00a2] via-[#00fff2] to-[#9d00ff] shadow-[0_0_25px_rgba(255,0,162,0.6)] transition-all duration-300"
                        [style.width.%]="submitProgress()"></div>
                </div>
                <p class="text-[12px] font-black text-white italic mono tracking-[0.3em]">{{ submitProgress() }}% SYNC_COMPLETE</p>
             </div>
          </div>

        } @else if (step() === 'profile') {
          <div class="animate-fade-in text-left">
            <div class="flex justify-between items-start mb-10 translate-z-40">
              <div class="space-y-6">
                <div class="flex items-center gap-6">
                   <div class="px-6 py-2 bg-white/5 border border-white/10 rounded-full shadow-2xl backdrop-blur-xl">
                      <span class="text-[11px] font-black uppercase tracking-[0.5em]" [style.color]="stepTheme().primary">Pulse 0{{ calibrationStep() }}</span>
                   </div>
                   <span class="text-[10px] font-black text-white/30 uppercase tracking-[0.5em] italic">Active Calibration</span>
                </div>
                <h2 class="text-4xl md:text-6xl font-black italic uppercase leading-none tracking-tighter bg-clip-text text-transparent bg-gradient-to-r transition-all duration-1000 drop-shadow-2xl"
                    [style.backgroundImage]="'linear-gradient(to right, ' + stepTheme().primary + ', ' + stepTheme().secondary + ', ' + stepTheme().glow + ')'">
                  {{ calibrationStep() === 1 ? 'Neural Physicals' : calibrationStep() === 2 ? 'Identity Role' : calibrationStep() === 3 ? 'Interest Nodes' : 'Identity Seal' }}
                </h2>
              </div>
              
              <div class="w-20 h-20 bg-white/5 border border-white/20 rounded-3xl flex items-center justify-center relative overflow-hidden group shadow-2xl">
                 <div class="absolute inset-0 bg-gradient-to-br opacity-30 group-hover:opacity-60 transition-opacity" [style.backgroundImage]="'linear-gradient(135deg, ' + stepTheme().primary + ', ' + stepTheme().secondary + ')'"></div>
                 <span class="text-2xl font-black italic text-white relative z-10">{{ calibrationStep() }}<span class="text-xs opacity-40">/4</span></span>
              </div>
            </div>

            <div class="max-h-[50vh] overflow-y-auto pr-6 no-scrollbar pb-10 preserve-3d">
              @if (calibrationStep() === 1) {
                <section class="space-y-16 animate-fade-in-up pt-4">
                  <div class="grid grid-cols-1 gap-14">
                    @for (field of numericFields; track field.id) {
                      <div class="space-y-8 group">
                        <div class="flex justify-between items-center px-6">
                           <label class="text-[12px] font-black uppercase tracking-[0.8em] text-white/40 group-hover:text-white/80 transition-colors italic">{{ field.label }} Matrix</label>
                           <div class="flex items-baseline gap-3">
                             <span class="text-5xl font-black italic transition-all duration-500 drop-shadow-[0_0_20px_currentColor]" [style.color]="field.color || stepTheme().primary">{{ field.signal() }}</span>
                             <span class="text-[12px] font-black uppercase text-white/20 mono tracking-widest">{{ field.unit }}</span>
                           </div>
                        </div>
                        <div class="relative h-28 bg-black/50 border border-white/10 rounded-[3.5rem] flex items-center overflow-hidden shadow-[inset_0_4px_25px_rgba(0,0,0,0.6)] group-hover:border-white/20 transition-all backdrop-blur-2xl">
                           <div class="absolute left-1/2 -translate-x-1/2 w-24 h-20 border-2 border-white/30 rounded-[2.2rem] pointer-events-none z-10 shadow-[0_0_60px_rgba(255,255,255,0.2)]"></div>
                           <div class="flex gap-12 items-center overflow-x-auto no-scrollbar px-[45%] h-full cursor-ew-resize snap-x scroll-smooth" (scroll)="onNumericScroll($event, field.signal)">
                             @for (val of field.options || []; track val) {
                               <div class="flex-none snap-center transition-all duration-500" [class.scale-200]="field.signal() === val" [class.opacity-10]="field.signal() !== val">
                                 <span class="text-xl font-black text-white mono tracking-tighter">{{ val }}</span>
                               </div>
                             }
                           </div>
                        </div>
                      </div>
                    }
                  </div>
                </section>
              } 
              @else if (calibrationStep() === 2) {
                <section class="space-y-12 animate-fade-in-up pt-4">
                   <div class="space-y-8">
                      <label class="text-[12px] font-black uppercase tracking-[1em] text-white/40 ml-4 italic">Neural Role Preference</label>
                      <div class="grid grid-cols-2 gap-6">
                        @for (role of archetypes || []; track role) {
                          <button (click)="selectedArchetype.set(role)"
                                  class="relative h-36 rounded-[3.5rem] border-2 transition-all duration-700 overflow-hidden group active:scale-95 shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
                                  [style.borderColor]="selectedArchetype() === role ? archetypeThemes[role].primary : 'rgba(255,255,255,0.05)'"
                                  [style.background]="selectedArchetype() === role ? 'linear-gradient(135deg, ' + archetypeThemes[role].primary + '88, ' + archetypeThemes[role].secondary + '88)' : 'rgba(255,255,255,0.02)'">
                             <div class="relative z-20 flex flex-col items-center justify-center h-full">
                                <span class="text-[16px] font-black uppercase tracking-[0.5em] italic transition-all duration-500 drop-shadow-2xl"
                                      [class.scale-125]="selectedArchetype() === role"
                                      [style.color]="selectedArchetype() === role ? '#fff' : 'rgba(255,255,255,0.2)'">{{ role }}</span>
                             </div>
                             <div class="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                          </button>
                        }
                      </div>
                   </div>
                </section>
              } 
              @else if (calibrationStep() === 3) {
                <section class="space-y-12 animate-fade-in-up pt-4">
                   <div class="space-y-8">
                    <h3 class="text-[12px] font-black text-white/60 uppercase tracking-[1em] ml-4 italic">Neural Signal Tags</h3>
                    <div class="grid grid-cols-2 gap-6">
                      @for (interest of highIntensityInterests || []; track interest) {
                        <button (click)="toggleInterest(interest)"
                          class="p-10 rounded-[3.5rem] border-2 text-[12px] font-black uppercase tracking-[0.4em] transition-all flex flex-col items-center justify-center group shadow-2xl active:scale-95 relative overflow-hidden"
                          [style.borderColor]="selectedInterests().includes(interest) ? stepTheme().primary : 'rgba(255,255,255,0.1)'"
                          [style.backgroundColor]="selectedInterests().includes(interest) ? stepTheme().primary + '44' : 'rgba(255,255,255,0.03)'">
                          <span class="transition-all duration-700 relative z-10 italic" [style.color]="selectedInterests().includes(interest) ? '#fff' : 'rgba(255,255,255,0.4)'">{{ interest }}</span>
                          <div class="absolute inset-0 bg-white opacity-0 group-hover:opacity-5 transition-opacity"></div>
                        </button>
                      }
                    </div>
                  </div>
                </section>
              } 
              @else {
                <section class="space-y-12 animate-fade-in-up pt-6">
                  <div class="p-10 bg-black/50 border-2 border-white/10 rounded-[4rem] mt-10 text-center backdrop-blur-[100px] shadow-[inset_0_4px_30px_rgba(0,0,0,0.5)] group focus-within:border-[var(--vivid-gold)]/50 transition-all">
                     <p class="text-[12px] font-black text-white/40 uppercase tracking-[0.8em] mb-8 group-focus-within:text-[var(--vivid-gold)]/100 transition-colors italic">Identity Narrative</p>
                     <textarea [(ngModel)]="bio" placeholder="DESCRIBE YOUR FREQUENCY..." 
                               class="w-full bg-transparent border-b border-white/10 text-white font-black py-6 focus:outline-none focus:border-[var(--vivid-gold)]/60 transition-all placeholder:text-white/5 resize-none h-36 text-sm italic tracking-widest text-center uppercase mono"></textarea>
                  </div>
                </section>
              }
            </div>

            <div class="flex gap-6 mt-12 translate-z-50 px-2">
              @if (calibrationStep() > 1) {
                <button (click)="prevStep()" [disabled]="isSubmitting()" 
                        class="flex-1 py-7 bg-white/5 border border-white/10 text-white font-black rounded-[2.5rem] uppercase tracking-[0.5em] text-[12px] hover:bg-white/10 transition-all active:scale-95 shadow-2xl backdrop-blur-3xl italic">Back</button>
              }
              @if (calibrationStep() < 4) {
                <button (click)="nextStep()" [disabled]="!isStepValid() || isSubmitting()"
                  class="flex-[2] py-7 bg-white text-black font-black rounded-[2.5rem] uppercase tracking-[0.8em] text-[13px] shadow-[0_30px_70px_rgba(255,255,255,0.2)] transition-all active:scale-95 group relative overflow-hidden italic">
                  Authorize & Next
                </button>
              } @else {
                <button (click)="finalizeRegistration()" [disabled]="!isStepValid() || isSubmitting()"
                  class="flex-[2] py-7 bg-gradient-to-r from-[#ff00a2] via-[#9d00ff] to-[#00fff2] text-white font-black rounded-[2.5rem] uppercase tracking-[0.8em] text-[15px] shadow-[0_35px_80px_rgba(255,0,162,0.5)] transition-all active:scale-95 hover:brightness-110 relative overflow-hidden group italic">
                  <span>Seal Identity</span>
                </button>
              }
            </div>
          </div>

        } @else if (step() === 'success') {
          <div class="bg-[#050208] inset-0 absolute flex flex-col items-center justify-center z-[150] animate-neural-burst p-12">
             <div class="w-40 h-40 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-full flex items-center justify-center shadow-[0_0_150px_rgba(255,0,162,0.9)] mb-12 animate-heartbeat-v2 border-4 border-white/40">
                <svg class="w-20 h-20 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="8"><path d="M5 13l4 4L19 7" stroke-linecap="round"></path></svg>
             </div>
             <h3 class="text-7xl font-black uppercase italic tracking-tighter text-white animate-pulse leading-none text-center drop-shadow-[0_0_40px_rgba(255,255,255,0.5)]">Sync Locked</h3>
             <p class="text-[12px] font-black text-[#00fff2] uppercase tracking-[1em] mt-12 italic">Spectrum Entry Authorized</p>
          </div>
        } @else if (step() === 'error') {
          <div class="bg-[#050208] inset-0 absolute flex flex-col items-center justify-center z-[150] animate-neural-burst p-12">
             <div class="w-36 h-36 bg-red-600/20 border-4 border-red-600 rounded-full flex items-center justify-center shadow-[0_0_120px_rgba(220,38,38,0.6)] mb-12">
                <svg class="w-16 h-16 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="8"><path d="M6 18L18 6M6 6l12 12" stroke-linecap="round"></path></svg>
             </div>
             <h3 class="text-6xl font-black uppercase italic tracking-tighter text-white leading-none text-center">Neural Rejection</h3>
             <p class="text-[12px] font-black text-red-500 uppercase tracking-[0.4em] mt-10 text-center max-w-sm">{{ loginError() }}</p>
             <button (click)="step.set('idle')" class="mt-16 px-12 py-5 bg-white/5 border border-white/10 rounded-full text-[12px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all shadow-2xl backdrop-blur-xl italic">Retry Handshake</button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .glass-v7 {
      background: rgba(8, 4, 18, 0.55);
      backdrop-filter: blur(120px);
      box-shadow: inset 0 0 100px rgba(255, 255, 255, 0.03), 0 60px 180px rgba(0,0,0,1);
      transform-style: preserve-3d;
    }
    .perspective-2000 { perspective: 2000px; }
    @keyframes float { 0%, 100% { transform: translateY(0) rotate(12deg); } 50% { transform: translateY(-30px) rotate(14deg); } }
    @keyframes heartbeat-v2 { 0%, 100% { transform: scale(1); filter: brightness(1); } 50% { transform: scale(1.1); filter: brightness(1.3); } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(50px) translateZ(-100px); } to { opacity: 1; transform: translateY(0) translateZ(0); } }
    @keyframes neural-burst { 0% { transform: scale(0.7); opacity: 0; filter: blur(40px); } 100% { transform: scale(1); opacity: 1; filter: blur(0); } }
    .animate-neural-burst { animation: neural-burst 1s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
    .animate-float { animation: float 10s ease-in-out infinite; }
    .animate-heartbeat-v2 { animation: heartbeat-v2 2s ease-in-out infinite; }
    .animate-fade-in { animation: fadeIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
  `]
})
export class LandingComponent {
  private fb = inject(FormBuilder);
  private aiService = inject(AiService);
  
  onVerify = output<void>();
  step = signal<LandingStep>('idle');
  calibrationStep = signal<CalibrationStep>(1);
  isRegisterMode = signal(false);
  isSubmitting = signal(false);
  submitProgress = signal(0);
  loginError = signal<string | null>(null);
  
  loginForm: FormGroup;
  mouseX = signal(0);
  mouseY = signal(0);
  mouseScreenX = signal(0);
  mouseScreenY = signal(0);

  age = signal(21);
  height = signal(185);
  weight = signal(85);
  bio = signal('');
  selectedArchetype = signal<Archetype>('Top');
  selectedInterests = signal<string[]>(['Nightlife']);
  
  numericFields = [
    { id: 'age', label: 'Age', color: '#ff00a2', signal: this.age, options: Array.from({ length: 82 }, (_, i) => i + 18), unit: 'Y' },
    { id: 'height', label: 'Height', color: '#00fff2', signal: this.height, options: Array.from({ length: 101 }, (_, i) => i + 140), unit: 'CM' },
    { id: 'weight', label: 'Weight', color: '#ffcc00', signal: this.weight, options: Array.from({ length: 121 }, (_, i) => i + 40), unit: 'KG' }
  ];

  archetypes: Archetype[] = ['Top', 'Bottom', 'Verse', 'Verse Bottom', 'Verse Top', 'Side'];
  highIntensityInterests = ['Nightlife', 'Fitness', 'Tech', 'Music', 'Fashion', 'Gaming', 'Art', 'Travel'];
  
  archetypeThemes: Record<Archetype, ArchetypeTheme> = {
    'Top': { primary: '#ff00a2', secondary: '#9d00ff', glow: '#0066ff' },
    'Bottom': { primary: '#00fff2', secondary: '#ffcc00', glow: '#9d00ff' },
    'Verse': { primary: '#9d00ff', secondary: '#050208', glow: '#ff00a2' },
    'Verse Bottom': { primary: '#00dfd8', secondary: '#ffcc00', glow: '#9d00ff' },
    'Verse Top': { primary: '#ff00a2', secondary: '#00dfd8', glow: '#0066ff' },
    'Side': { primary: '#ffcc00', secondary: '#00dfd8', glow: '#0066ff' }
  };

  // 5D Parallax Transforms
  nebulaTransform = computed(() => `translate3d(${this.mouseX() * 0.2}px, ${this.mouseY() * 0.2}px, -200px) scale(1.5) rotate(${this.mouseX() * 0.05}deg)`);
  orb1Transform = computed(() => `translate3d(${this.mouseX() * -0.15}px, ${this.mouseY() * -0.15}px, 0) scale(1.2) rotate(${this.mouseY() * 0.03}deg)`);
  orb2Transform = computed(() => `translate3d(${this.mouseX() * 0.3}px, ${this.mouseY() * -0.3}px, 150px) scale(1.1)`);
  beamTransform = computed(() => `rotate(${45 + (this.mouseX() * 0.2)}deg) translate3d(${this.mouseX() * 5}px, 0, 0)`);
  
  containerTransform = computed(() => {
    const rotateX = this.mouseY() * -0.05;
    const rotateY = this.mouseX() * 0.05;
    const translateZ = Math.abs(this.mouseX()) * 0.1;
    return `perspective(2000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(${40 + translateZ}px)`;
  });

  reflectionTransform = computed(() => `translate3d(${this.mouseX() * 0.8}px, ${this.mouseY() * 0.8}px, 0)`);

  stepTheme = computed(() => {
    const baseHues = [
      { primary: '#ff0055', secondary: '#9d00ff', glow: '#00fff2' },
      { primary: '#00fff2', secondary: '#0066ff', glow: '#9d00ff' },
      { primary: '#9d00ff', secondary: '#ff00a2', glow: '#00fff2' },
      { primary: '#ffcc00', secondary: '#ff0055', glow: '#ff00a2' }
    ];
    return baseHues[this.calibrationStep() - 1] || baseHues[0];
  });

  stepTitle = computed(() => {
    const titles = ['Neural Metrics', 'Calibration', 'Tag Nodes', 'Identity Seal'];
    return titles[this.calibrationStep() - 1];
  });

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required]], 
      password: ['', [Validators.required]],
      alias: ['']
    });
  }

  onNumericScroll(event: Event, targetSignal: any) {
    const container = event.target as HTMLElement;
    const centerPoint = container.scrollLeft + (container.offsetWidth / 2);
    const children = container.querySelectorAll('.flex-none');
    
    let closestVal = targetSignal();
    let minDiff = Infinity;

    children.forEach((child, idx) => {
      const childCenter = (child as HTMLElement).offsetLeft + ((child as HTMLElement).offsetWidth / 2);
      const diff = Math.abs(centerPoint - childCenter);
      if (diff < minDiff) {
        minDiff = diff;
        const field = this.numericFields.find(f => f.signal === targetSignal);
        if (field && field.options) closestVal = field.options[idx];
      }
    });

    if (closestVal !== targetSignal()) targetSignal.set(closestVal);
  }

  toggleInterest(interest: string) {
    this.selectedInterests.update(cur => cur.includes(interest) ? cur.filter(i => i !== interest) : [...cur, interest]);
  }

  isStepValid(): boolean { return true; }
  nextStep() { if (this.calibrationStep() < 4) this.calibrationStep.update(v => (v + 1) as CalibrationStep); }
  prevStep() { if (this.calibrationStep() > 1) this.calibrationStep.update(v => (v - 1) as CalibrationStep); }

  onMouseMove(e: MouseEvent) {
    this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100);
    this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100);
    this.mouseScreenX.set(e.clientX);
    this.mouseScreenY.set(e.clientY);
  }

  onTouchMove(e: TouchEvent) {
    if (e.touches[0]) {
      this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100);
      this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100);
      this.mouseScreenX.set(e.touches[0].clientX);
      this.mouseScreenY.set(e.touches[0].clientY);
    }
  }

  async submitForm() {
    if (this.loginForm.invalid || this.isSubmitting()) return;
    this.isSubmitting.set(true);
    this.submitProgress.set(0);
    if (!this.isRegisterMode()) this.step.set('authenticating');

    let prog = 0;
    const interval = setInterval(() => {
      prog += 5;
      this.submitProgress.set(prog);
      if (prog >= 100) {
        clearInterval(interval);
        this.isSubmitting.set(false);
        if (this.isRegisterMode()) { 
           this.step.set('profile'); 
        } else {
           this.step.set('success');
           setTimeout(() => this.onVerify.emit(), 1500);
        }
      }
    }, 60);
  }

  async finalizeRegistration() {
    if (this.isSubmitting()) return;
    this.isSubmitting.set(true);
    let prog = 0;
    const interval = setInterval(() => {
       prog += 10;
       this.submitProgress.set(prog);
       if (prog >= 100) {
          clearInterval(interval);
          this.saveAndFinish();
       }
    }, 50);
  }

  private saveAndFinish() {
    const data = {
      alias: this.loginForm.value.alias || 'User',
      age: this.age(),
      height: this.height(),
      weight: this.weight(),
      role: this.selectedArchetype(),
      interests: this.selectedInterests(),
      bio: this.bio()
    };
    localStorage.setItem('xs_user_profile', JSON.stringify(data));
    localStorage.setItem('xs_verified', 'true');
    this.isSubmitting.set(false);
    this.step.set('success');
    setTimeout(() => this.onVerify.emit(), 1500);
  }

  toggleMode() { this.isRegisterMode.update(v => !v); }
  isFormInvalid() { return this.loginForm.invalid; }
}
