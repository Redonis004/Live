import { Component, output, signal, inject, computed, ChangeDetectionStrategy, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';
import { SubscriptionService } from '../services/subscription.service';
import { IndexedDbService } from '../services/indexed-db.service';

type LandingStep = 'idle' | 'authenticating' | 'profile' | 'registering' | 'error';
type CalibrationStep = 1 | 2 | 3 | 4 | 5;
type Archetype = 'Top' | 'Bottom' | 'Verse' | 'Verse Bottom' | 'Verse Top' | 'Side';
type LandingMode = 'signin' | 'register' | 'forgot';

interface MediaFile {
  id?: number;
  data: string;
  name: string;
  type: 'photo' | 'video';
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
    <div class="h-[100dvh] w-full bg-[#020104] overflow-y-auto overflow-x-hidden relative transition-all duration-1000 no-scrollbar">
      
      @if (toastMessage()) {
        <div class="fixed top-8 left-1/2 -translate-x-1/2 z-[2000] px-6 py-3 bg-red-500/80 text-white font-black text-[10px] uppercase tracking-[0.4em] rounded-full shadow-[0_0_40px_rgba(255,0,0,0.4)] animate-modal-zoom italic text-center">
          {{ toastMessage() }}
        </div>
      }

      <!-- 5D Volumetric Background -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none select-none transition-all duration-1000 fixed h-full">
        <svg class="absolute inset-0 w-full h-full opacity-[0.25] mix-blend-overlay z-[5] pointer-events-none">
          <filter id="neuralNoise">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="2" />
          </filter>
          <rect width="100%" height="100%" filter="url(#neuralNoise)" />
        </svg>
        <div class="absolute -top-[20%] -left-[20%] w-[140%] h-[140%] rounded-full blur-[260px] mix-blend-screen transition-all duration-1000 ease-out opacity-20"
             [style.background]="'radial-gradient(circle, ' + stepTheme().primary + ' 0%, transparent 65%)'"
             [style.transform]="nebulaTransform()"></div>
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] z-[10]"></div>
      </div>

      <!-- Scrollable Container Content -->
      <div class="min-h-full flex flex-col items-center justify-center p-4 py-12 relative z-[100]">
        
        <!-- Registration Hub -->
        <div class="glass p-6 md:p-10 rounded-[2.5rem] border border-white/20 backdrop-blur-[120px] max-w-md w-full relative scale-in shadow-[0_60px_180px_rgba(0,0,0,1)] transition-all duration-700"
             [class.max-w-3xl]="step() === 'profile'"
             [style.borderColor]="stepTheme().primary + '55'"
             [style.transform]="containerTransform()">
          
          @if (step() !== 'error' && step() !== 'authenticating' && step() !== 'registering') {
            <div class="absolute top-0 left-0 w-full h-1.5 transition-all duration-1000 flex z-[120] rounded-t-[2.5rem] overflow-hidden">
               @for (s of [1, 2, 3, 4, 5]; track s) {
                 <div class="flex-1 transition-all duration-700 h-full relative"
                      [style.backgroundColor]="calibrationStep() >= s ? stepTheme().primary : 'rgba(255,255,255,0.05)'">
                    @if (calibrationStep() === s) { <div class="absolute inset-0 bg-white/50 animate-pulse"></div> }
                 </div>
               }
            </div>
          }

          @if (step() === 'idle') {
            <div class="mb-8 flex flex-col items-center pt-6">
              <div class="w-20 h-20 md:w-24 md:h-24 relative group mb-6 animate-float">
                <div class="relative w-full h-full bg-black/60 rounded-3xl border-2 border-white/40 shadow-2xl flex items-center justify-center overflow-hidden">
                  <div class="absolute inset-0 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2]"></div>
                  <span class="text-3xl md:text-4xl font-black text-white italic tracking-tighter drop-shadow-2xl relative z-10">XS</span>
                </div>
              </div>
              <h1 class="text-5xl md:text-6xl font-black text-white mb-2 tracking-tighter italic lowercase leading-none drop-shadow-2xl">In.xS</h1>
              <p class="text-[var(--accent)] font-black mb-6 tracking-[0.8em] uppercase text-[10px] italic animate-pulse">access terminal</p>
            </div>
            
            @if (mode() === 'forgot') {
              <div class="animate-fade-in-up">
                <h2 class="text-xl font-black text-white/80 mb-6 tracking-tighter italic uppercase text-center">Reset Password</h2>
                <form (submit)="handleForgotPassword($event)" class="space-y-6 text-left px-2">
                   <div class="space-y-2">
                      <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 text-white/50 italic">Email</label>
                      <input type="email" name="forgotEmail" [(ngModel)]="forgotEmail" placeholder="ENTER YOUR EMAIL" required class="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-sm font-bold text-white outline-none focus:border-[#ff00a2]/60 transition-all shadow-inner placeholder:text-white/20">
                   </div>
                   @if (forgotPasswordMessage()) {
                      <div class="my-4 p-4 bg-green-500/10 border border-green-500/30 rounded-2xl text-green-400 text-[10px] font-black uppercase tracking-widest italic text-center">
                         {{ forgotPasswordMessage() }}
                      </div>
                   }
                   <div class="space-y-4 pt-2">
                      <button type="submit" [disabled]="isSubmitting() || !forgotEmail" class="w-full py-5 bg-gradient-to-r from-[#ff00a2] to-[#9d00ff] text-white font-black rounded-full shadow-[0_20px_50px_rgba(255,0,162,0.3)] tracking-[0.6em] uppercase transition-all active:scale-95 italic disabled:opacity-20 text-xs">
                        Send Reset Link
                      </button>
                      <button (click)="mode.set('signin')" type="button" class="text-[10px] font-black text-gray-500 hover:text-white transition-colors uppercase tracking-[0.4em] italic mx-auto block">
                        Back to Sign In
                      </button>
                   </div>
                </form>
              </div>
            } @else {
              <form [formGroup]="loginForm" class="space-y-5 text-left px-2">
                @if (mode() === 'register') {
                  <div class="space-y-2">
                    <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 text-white/50 italic">username</label>
                    <input type="text" formControlName="alias" placeholder="CHOOSE HANDLE" class="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-sm font-bold text-white outline-none focus:border-[#00fff2]/60 transition-all shadow-inner placeholder:text-white/20">
                  </div>
                }
                <div class="space-y-2">
                  <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 text-white/50 italic">email</label>
                  <input type="text" formControlName="email" [placeholder]="mode() === 'register' ? 'EMAIL ADDRESS' : 'EMAIL'" class="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-sm font-bold text-white outline-none focus:border-[#ff00a2]/60 transition-all shadow-inner placeholder:text-white/20">
                </div>
                <div class="space-y-2">
                  <label class="text-[10px] font-black uppercase tracking-[0.5em] ml-6 text-white/50 italic">password</label>
                  <input type="password" formControlName="password" placeholder="••••••••" class="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-sm font-bold text-white outline-none focus:border-[#ff00a2]/60 transition-all shadow-inner placeholder:text-white/20">
                </div>
              </form>

              @if (error()) {
                <div class="my-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-[10px] font-black uppercase tracking-widest italic animate-fade-in-up text-center">
                  {{ error() }}
                </div>
              }

              <div class="space-y-4 mt-10">
                <button (click)="submitForm()" [disabled]="loginForm.invalid || isSubmitting()"
                  class="w-full py-5 bg-gradient-to-r from-[#ff00a2] to-[#9d00ff] text-white font-black rounded-full shadow-[0_20px_50px_rgba(255,0,162,0.3)] tracking-[0.5em] uppercase transition-all active:scale-95 italic disabled:opacity-20 text-xs">
                  {{ mode() === 'register' ? 'register' : 'sign in' }}
                </button>
                <div class="flex justify-center items-center gap-6 pt-2">
                  <button (click)="toggleMode()" class="text-[10px] font-black text-gray-500 hover:text-white transition-colors uppercase tracking-[0.4em] italic">
                    {{ mode() === 'register' ? 'Sign In' : 'Register' }}
                  </button>
                  @if (mode() === 'signin') {
                    <button (click)="mode.set('forgot')" class="text-[10px] font-black text-gray-500 hover:text-white transition-colors uppercase tracking-[0.4em] italic">
                      Forgot Password?
                    </button>
                  }
                </div>
              </div>
            }

          } @else if (step() === 'profile') {
            <div class="animate-neural-entrance text-left w-full">
              <div class="mb-8 pl-2">
                 <span class="text-[10px] font-black uppercase tracking-[0.4em]" [style.color]="stepTheme().primary">Pulse 0{{ calibrationStep() }}</span>
                 <h2 class="text-4xl md:text-5xl font-black italic uppercase leading-none tracking-tighter text-white">Identity</h2>
              </div>

              <div class="w-full">
                @if (calibrationStep() === 1) {
                  <section class="space-y-10 animate-fade-in-up py-4">
                    @for (field of numericFields; track field.id) {
                      <div class="space-y-4">
                        <div class="flex justify-between items-center px-4">
                           <label class="text-[10px] font-black uppercase tracking-[0.6em] text-white/50 italic">{{ field.label }}</label>
                           <span class="text-3xl font-black italic" [style.color]="field.color" [style.textShadow]="'0 0 20px ' + field.color">{{ field.signal() }} <span class="text-sm opacity-60 ml-1">{{ field.unit }}</span></span>
                        </div>
                        <div class="relative h-20 bg-black/40 border border-white/10 rounded-2xl flex items-center overflow-x-auto no-scrollbar px-[40%] snap-x cursor-ew-resize hover:border-white/20 transition-colors" (scroll)="onNumericScroll($event, field.signal)">
                           <div class="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                           <div class="absolute inset-y-0 left-1/2 w-0.5 bg-white/50 -translate-x-1/2 z-10 h-10 top-5 rounded-full shadow-[0_0_10px_white]"></div>
                           @for (val of field.options; track val) {
                             <div class="flex-none snap-center w-14 text-center text-lg font-black italic transition-all duration-300" [class.text-white]="field.signal() === val" [class.opacity-30]="field.signal() !== val" [class.scale-150]="field.signal() === val">{{ val }}</div>
                           }
                        </div>
                      </div>
                    }
                  </section>
                } @else if (calibrationStep() === 2) {
                  <section class="animate-fade-in-up w-full">
                    <div class="max-h-[55vh] overflow-y-auto no-scrollbar p-1">
                      <div class="grid md:grid-cols-3 gap-x-8 gap-y-6 pt-2">
                        @for (pref of prefMatrices; track pref.id) {
                          <div class="space-y-3">
                              <label class="text-[10px] font-black uppercase tracking-[0.6em] text-white/50 ml-1 italic">{{ pref.label }}</label>
                              <div class="flex flex-wrap gap-2">
                                @for (opt of pref.options; track opt) {
                                  <button (click)="pref.signal.set(opt)" class="px-4 py-2.5 rounded-xl border transition-all text-[10px] font-black uppercase italic tracking-wider flex-grow text-center"
                                          [style.backgroundColor]="pref.signal() === opt ? stepTheme().primary : 'rgba(255,255,255,0.03)'"
                                          [style.borderColor]="pref.signal() === opt ? 'transparent' : 'rgba(255,255,255,0.1)'"
                                          [style.boxShadow]="pref.signal() === opt ? '0 0 20px ' + stepTheme().primary + '66' : 'none'"
                                          [class.text-black]="pref.signal() === opt"
                                          [class.text-white/60]="pref.signal() !== opt"
                                          [class.hover:bg-white/10]="pref.signal() !== opt">
                                    {{ opt }}
                                  </button>
                                }
                              </div>
                          </div>
                        }
                      </div>
                    </div>
                  </section>
                } @else if (calibrationStep() === 3) {
                   <section class="space-y-6 pt-2 animate-fade-in-up w-full">
                      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-1">
                        <label class="text-[10px] font-black uppercase tracking-[0.6em] text-white/50 italic">Classifications</label>
                        <span class="text-[9px] font-black text-[var(--accent)] tracking-widest italic bg-[var(--accent)]/10 px-3 py-1 rounded-full border border-[var(--accent)]/20">{{selectedCategories().length}} selected</span>
                      </div>
                      <div class="relative group">
                        <input 
                          [ngModel]="categorySearch()"
                          (ngModelChange)="categorySearch.set($event)"
                          placeholder="Search tags..."
                          class="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:border-[var(--accent)]/50 transition-all shadow-inner group-hover:bg-white/5 italic placeholder:text-white/20"
                        >
                        <svg class="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                      </div>
                      <div class="flex flex-wrap gap-2.5 max-h-[45vh] overflow-y-auto no-scrollbar content-start h-full pb-4">
                         @for (cat of filteredCategories(); track cat) {
                           <button (click)="toggleCategory(cat)" 
                                   class="px-5 py-2.5 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest italic hover:scale-105 active:scale-95 flex-grow md:flex-grow-0 text-center"
                                   [style.backgroundColor]="selectedCategories().includes(cat) ? stepTheme().primary : 'rgba(255,255,255,0.03)'"
                                   [style.borderColor]="selectedCategories().includes(cat) ? 'transparent' : 'rgba(255,255,255,0.1)'"
                                   [style.boxShadow]="selectedCategories().includes(cat) ? '0 0 25px ' + stepTheme().primary + '88' : 'none'"
                                   [class.text-black]="selectedCategories().includes(cat)"
                                   [class.text-white/50]="!selectedCategories().includes(cat)"
                                   [class.hover:bg-white/10]="!selectedCategories().includes(cat)">
                              {{ cat }}
                           </button>
                         }
                         @if (filteredCategories().length === 0) {
                            <div class="w-full text-center py-8 text-white/30 text-xs italic">No matching tags found.</div>
                         }
                      </div>
                   </section>
                } @else if (calibrationStep() === 4) {
                   <section class="space-y-8 pt-6 animate-fade-in-up w-full">
                     <div class="p-8 bg-black/40 border border-white/5 rounded-[2rem] text-center relative group">
                        <div class="absolute top-4 left-4 flex gap-2">
                           <div class="w-2 h-2 rounded-full bg-red-500/50"></div>
                           <div class="w-2 h-2 rounded-full bg-yellow-500/50"></div>
                           <div class="w-2 h-2 rounded-full bg-green-500/50"></div>
                        </div>
                        <label class="block mb-6 text-[10px] font-black uppercase tracking-[0.6em] text-white/30 italic">Bio Signal</label>
                        <textarea [(ngModel)]="bio" placeholder="INITIATE FREQUENCY BROADCAST..." class="w-full bg-transparent border-b-2 border-white/10 text-white font-bold py-4 focus:outline-none focus:border-[var(--primary)] h-48 resize-none text-center uppercase tracking-widest italic text-sm mono placeholder:text-white/10 transition-colors"></textarea>
                     </div>
                   </section>
                } @else {
                   <section class="animate-fade-in-up w-full">
                      <div class="max-h-[55vh] overflow-y-auto no-scrollbar -m-2 p-2">
                        <div class="space-y-12 pt-4">
                          <!-- Photos -->
                          <div class="space-y-6">
                              <div class="flex justify-between items-center px-2">
                                <label class="text-[10px] font-black uppercase tracking-[0.6em] text-white/50 italic">Photo Archives</label>
                                <span class="text-[9px] font-black uppercase text-white/30 italic tracking-widest bg-white/5 px-3 py-1 rounded-lg">{{ photoUploads().length }} / {{ sub.photoLimit() }}</span>
                              </div>
                              <div class="grid grid-cols-3 md:grid-cols-4 gap-4">
                                @for (photo of photoUploads(); track $index) {
                                  <div class="relative aspect-square rounded-2xl overflow-hidden border border-white/20 group shadow-lg hover:border-white/50 transition-all">
                                     <img [src]="photo.data" class="w-full h-full object-cover">
                                     <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <button (click)="removeMedia('photo', $index)" class="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform">×</button>
                                     </div>
                                  </div>
                                }
                                @if (photoUploads().length < sub.photoLimit()) {
                                  <button (click)="photoInput.click()" class="aspect-square border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center bg-white/2 hover:bg-white/5 hover:border-white/30 transition-all gap-2 group">
                                    <svg class="w-6 h-6 text-white/20 group-hover:text-white/60 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="2.5"></path></svg>
                                    <span class="text-[8px] font-black uppercase text-white/20 group-hover:text-white/60">Add</span>
                                  </button>
                                }
                                <input #photoInput type="file" (change)="onMediaFileSelected($event, 'photo')" accept="image/*" class="hidden">
                              </div>
                          </div>

                          <!-- Videos -->
                          <div class="space-y-6">
                              <div class="flex justify-between items-center px-2">
                                <label class="text-[10px] font-black uppercase tracking-[0.6em] text-white/50 italic">Video Signals</label>
                                <span class="text-[9px] font-black uppercase text-white/30 italic tracking-widest bg-white/5 px-3 py-1 rounded-lg">{{ videoUploads().length }} / {{ sub.videoLimit() }}</span>
                              </div>
                              <div class="grid grid-cols-3 md:grid-cols-4 gap-4">
                                @for (vid of videoUploads(); track $index) {
                                  <div class="relative aspect-square rounded-2xl overflow-hidden border border-white/20 group shadow-lg bg-black hover:border-white/50 transition-all">
                                     <video [src]="vid.data" class="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity"></video>
                                     <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                                       <svg class="w-6 h-6 text-white/60" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                                     </div>
                                     <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-auto">
                                        <button (click)="removeMedia('video', $index)" class="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:scale-110 transition-transform">×</button>
                                     </div>
                                  </div>
                                }
                                @if (videoUploads().length < sub.videoLimit()) {
                                  <button (click)="videoInput.click()" class="aspect-square border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center bg-white/2 hover:bg-white/5 hover:border-white/30 transition-all gap-2 group">
                                    <svg class="w-6 h-6 text-white/20 group-hover:text-white/60 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="2.5"></path></svg>
                                    <span class="text-[8px] font-black uppercase text-white/20 group-hover:text-white/60">Add</span>
                                  </button>
                                }
                                <input #videoInput type="file" (change)="onMediaFileSelected($event, 'video')" accept="video/*" class="hidden">
                              </div>
                          </div>
                        </div>
                      </div>
                   </section>
                }
              </div>

              <div class="flex gap-4 mt-10">
                @if (calibrationStep() > 1) {
                  <button (click)="prevStep()" class="flex-1 py-5 bg-white/5 border border-white/10 text-white font-black rounded-full uppercase tracking-[0.4em] text-[10px] italic hover:bg-white/10 transition-colors">Back</button>
                }
                <button (click)="calibrationStep() < 5 ? nextStep() : finalizeRegistration()" 
                        class="flex-[2] py-5 text-black font-black rounded-full uppercase tracking-[0.5em] text-[11px] italic active:scale-95 transition-all hover:brightness-110 shadow-lg"
                        [style.background]="'linear-gradient(to right, ' + stepTheme().primary + ', ' + stepTheme().secondary + ')'"
                        [style.boxShadow]="'0 10px 40px ' + stepTheme().primary + '44'">
                  {{ calibrationStep() < 5 ? 'Next Step' : 'Seal Identity' }}
                </button>
              </div>
            </div>
          } @else if (step() === 'registering' || step() === 'authenticating') {
            <div class="py-24 flex flex-col items-center gap-10">
               <div class="flex items-center justify-center space-x-3">
                  <div class="w-3 h-12 bg-[var(--primary)] rounded-full animate-syncing" style="animation-delay: -0.3s;"></div>
                  <div class="w-3 h-16 bg-[var(--accent)] rounded-full animate-syncing" style="animation-delay: -0.15s;"></div>
                  <div class="w-3 h-12 bg-[var(--secondary)] rounded-full animate-syncing"></div>
              </div>
               <p class="text-[10px] font-black uppercase tracking-[0.8em] text-white/50 italic animate-pulse">
                  {{ mode() === 'register' ? 'Registering...' : 'Authenticating...' }}
               </p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .glass { background: rgba(8, 4, 18, 0.65); backdrop-filter: blur(120px); }
    @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-15px); } }
    .animate-float { animation: float 6s ease-in-out infinite; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    @keyframes neuralEntrance { from { opacity: 0; transform: scale(0.96) translateY(40px); filter: blur(20px); } to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); } }
    .animate-neural-entrance { animation: neuralEntrance 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in-up { animation: fadeInUp 0.4s ease-out forwards; }
    @keyframes syncing {
      0%, 40%, 100% { transform: scaleY(0.4); opacity: 0.5; }
      20% { transform: scaleY(1.0); opacity: 1; }
    }
    .animate-syncing { animation: syncing 1.2s infinite ease-in-out; }
  `]
})
export class LandingComponent {
  private fb: FormBuilder = inject(FormBuilder);
  sub = inject(SubscriptionService);
  private indexedDbService = inject(IndexedDbService);
  onVerify = output<void>();
  
  step = signal<LandingStep>('idle');
  calibrationStep = signal<CalibrationStep>(1);
  mode = signal<LandingMode>('signin');
  isSubmitting = signal(false);
  error = signal<string | null>(null);
  forgotEmail = '';
  forgotPasswordMessage = signal<string | null>(null);
  toastMessage = signal<string | null>(null);
  
  loginForm: FormGroup;
  mouseX = signal(0);
  mouseY = signal(0);

  age = signal(21);
  height = signal(185);
  weight = signal(85);
  bio = signal('');
  ethnicity = signal('Caucasian');
  bodyType = signal('Average');
  relationshipStatus = signal('Single');
  endowment = signal('Average');
  selectedRole = signal<Archetype>('Verse');
  foreskin = signal('Cut');
  hivStatus = signal('Negative (PrEP)');
  pronouns = signal('He/Him');
  zodiac = signal('Aries');
  lookingFor = signal('Right Now');
  cumInMouth = signal('Negotiable');
  cumInAss = signal('Negotiable');
  sexualPreference = signal('Ask Me');

  selectedCategories = signal<string[]>([]);
  photoUploads = signal<MediaFile[]>([]);
  videoUploads = signal<MediaFile[]>([]);
  categorySearch = signal('');

  numericFields = [
    { id: 'age', label: 'Age', color: '#ff00a2', signal: this.age, options: Array.from({ length: 82 }, (_, i) => i + 18), unit: 'Y' },
    { id: 'height', label: 'Height', color: '#00fff2', signal: this.height, options: Array.from({ length: 101 }, (_, i) => i + 140), unit: 'CM' },
    { id: 'weight', label: 'Weight', color: '#ffcc00', signal: this.weight, options: Array.from({ length: 121 }, (_, i) => i + 40), unit: 'KG' }
  ];

  prefMatrices = [
    { id: 'ethnicity', label: 'Ethnicity', signal: this.ethnicity, options: ['Caucasian', 'Black', 'Latin', 'Asian', 'Middle Eastern', 'Mixed', 'Native', 'Pacific Islander'] },
    { id: 'bodyType', label: 'Body Type', signal: this.bodyType, options: ['Average', 'Muscle', 'Slim', 'Athletic', 'Stocky', 'Bear', 'Chub', 'Dad Bod', 'Twink'] },
    { id: 'relationshipStatus', label: 'Status', signal: this.relationshipStatus, options: ['Single', 'Relationship', 'Married', 'Open', 'Poly', 'Dating'] },
    { id: 'pronouns', label: 'Pronouns', signal: this.pronouns, options: ['He/Him', 'He/They', 'They/Them', 'She/Her'] },
    { id: 'zodiac', label: 'Zodiac', signal: this.zodiac, options: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] },
    { id: 'lookingFor', label: 'Looking For', signal: this.lookingFor, options: ['Chat', 'Dates', 'Friends', 'Hook Ups', 'Networking', 'Relationship', 'Right Now', 'Video Chat'] },
    { id: 'endowment', label: 'Dick Size', signal: this.endowment, options: ['Compact', 'Average', 'Large', 'Huge', 'Monster'] },
    { id: 'role', label: 'Sexual Role', signal: this.selectedRole, options: ['Top', 'Bottom', 'Verse', 'Verse Bottom', 'Verse Top', 'Side'] },
    { id: 'foreskin', label: 'Foreskin', signal: this.foreskin, options: ['Cut', 'Uncut'] },
    { id: 'hivStatus', label: 'Health', signal: this.hivStatus, options: ['Negative', 'Negative (PrEP)', 'Undetectable', 'Positive', 'Untested'] },
    { id: 'cumInMouth', label: 'Cum In Mouth', signal: this.cumInMouth, options: ['Love It', 'Need It', 'Yes Please', 'Negotiable', 'Hell No'] },
    { id: 'cumInAss', label: 'Cum In Ass', signal: this.cumInAss, options: ['Love It', 'Need It', 'Yes Please', 'Negotiable', 'Hell No'] },
    { id: 'sexualPreference', label: 'Sexual Preferences', signal: this.sexualPreference, options: ['Bareback', 'On PrEP', 'Condoms', 'Doesn\'t Matter', 'Ask Me'] }
  ];

  availableCategories = [
    '420 Friendly', 'Abs', 'Active', 'Adventurous', 'After Hours', 'Age Play', 'Alpha', 'Alt', 'Anal Play', 'Androgynous', 'Anime', 'Anon', 
    'Armpits', 'Art', 'Artist', 'Asian', 'Asphyxiation', 'Athlete', 'BDSM', 'Ball Gag', 'Bareback', 'Bareback Only', 'Bathhouse', 'Bear', 'Bearded', 'Beefy', 'Beer', 
    'Beta', 'Biker', 'Bisexual', 'Black', 'Blindfold', 'Blonde', 'Board Games', 'Blue Collar', 'Bodybuilder', 'Bondage', 'Bottom', 'Boxers', 
    'boy', 'Brat', 'Breath Play', 'Breeder', 'Breeding Kink', 'Briefs', 'Bro', 'Brunette', 'Bubble Butt', 'Buddies', 'Bull', 'Business', 'CBT', 'Caged', 'Camming', 'Camping', 
    'Car Play', 'Cars', 'Casual', 'Cattle', 'Chaser', 'Chastity', 'Chat', 'Chems', 'Chill', 'Choking', 'Chub', 'Cigar', 'Circuit', 'Clean', 'Clubbing', 'CNC',
    'Coach', 'Cock Ring', 'Coffee', 'College', 'Commando', 'Concerts', 'Condoms Only', 'Construction Worker', 'Cooking', 'Cop', 'Corporate', 'Cosplay', 'Country', 'Couple', 'Creative', 'Crossdress', 
    'Cruising', 'Cub', 'Cuddle', 'Cultured', 'Cum Dump', 'Cyber', 'Daddy', 'Dance', 'Dark Room', 'Dating', 'Deep Throat', 'Degradation', 'Denim', 'Design', 
    'Diapers', 'Dilf', 'Discrete', 'DIY', 'Dog', 'Dom', 'Dominant', 'Double Penetration (DP)', 'Drag', 'Drinker', 'Drugs', 'Early Bird', 'Edge Play', 'Edging', 'Edible Play', 'Educated', 'Electro-Stim', 'Enema', 'Engineer', 'Entrepreneur',
    'Exhibitionist', 'Extrovert', 'Face Sitting', 'Family Oriented', 'Fashion', 'Father', 'Feet', 'Fem', 'Fetish', 'Film', 
    'Finance', 'Findom', 'Firefighter', 'Fisting', 'Fitness', 'Flex', 'Foodie', 'Football', 'Foreskin', 'Free Use', 'Friends', 'Furry', 'Gag', 'Gamer', 'Gangbang', 'Gardening', 'Gas Mask', 'Gaymer', 'Gear', 'Geek', 'Generous', 'Ginger', 'Gloryhole', 'Go-Go', 'Goth', 'Group', 'Group Sex', 'Gym Rat', 'Hairy', 
    'Hardcore', 'Headphones', 'Health', 'Hiking', 'History', 'Hitchhiker', 'Homebody', 'Hood', 'Hoods', 'Hookup', 'Hospitality', 'Host', 'Hot', 'Humiliation', 'Hung', 'Hunter', 
    'Husband', 'Hypno', 'Impact Play', 'Infantilism', 'Interracial', 'Introvert', 'Jock', 'Jockstrap', 'Kink', 'Kissing', 'Languages', 'Latex', 'Latino', 'Leather', 'Leftist', 'Legal', 'Legs', 
    'Liberal', 'Long Term', 'Looks', 'Lycra', 'Masc', 'Masochism', 'Massage', 'Master', 'Mature', 'Medical', 'Medical Play', 'Military', 'Mind Control', 'Mixed', 'Marketing',
    'Model', 'Monogamous', 'Morning', 'Motorcycle', 'Movie Buff', 'Mummification', 'Muscle', 'Music', 'Musician', 'Nature', 'Needle Play', 'Nerdy', 
    'Networking', 'Night Owl', 'Non-Binary', 'Non-monogamy', 'NSA', 'Nudist', 'Older', 'Open', 'Oral', 'Orgy', 'Otter', 'Outdoors', 'Painter', 
    'Party', 'Pet Play', 'Photography', 'Piercings', 'Pig', 'Pilot', 'Playful', 'Plumber', 'PnP', 'Podcasts', 'Poet', 'Politics', 'Poly', 'Pool', 'Poppers', 
    'Positive', 'Poz', 'Power Bottom', 'PrEP', 'Primal Play', 'Professional', 'Public', 'Public Service', 'Punk', 'Pup', 'Puppy', 'Queer', 'Quiet', 'Race Play', 'Raver', 
    'Raw', 'Raw Sex', 'Reader', 'Redneck', 'Relationship', 'Relaxed', 'Retail', 'Right Now', 'Rim', 'Roleplay', 'Romantic', 'Rope Bondage', 'Rough', 'Rubber', 
    'Rugby', 'Runner', 'Sadism', 'Safe', 'Sailor', 'Scat', 'School', 'Sci-Fi', 'Scruff', 'Semen Play', 'Sensory Deprivation', 'Service', 'Shaved', 'Side', 'Single', 'Sir', 'Skater', 
    'Slave', 'Sleek', 'Slim', 'Smart', 'Smoker', 'Smooth', 'Sneakers', 'Sober', 'Soccer', 'Social', 'Soft', 'Soldier', 
    'Son', 'Sounding', 'Spanking', 'Speedo', 'Spiritual', 'Spirituality', 'Spit', 'Sports', 'Stocky', 'Straight Acting', 'Student', 'Sub', 'Suit', 'Summer', 
    'Surfer', 'Suspension', 'Swimmer', 'Switch', 'Tall', 'Tattoos', 'Teacher', 'Techie', 'Theater', 'Thick', 'Threesome', 'Tickling', 'Top', 'Total Top', 
    'Trade', 'Trades', 'Trainer', 'Trans', 'Travel', 'Trucker', 'TTRPGs', 'Twink', 'Twunk', 'U=U', 'Uniform', 'Vanilla', 'Vegan', 'Vegetarian', 
    'Verse', 'Video', 'Vintage', 'Voice', 'Volunteering', 'Voyeur', 'Watersports', 'Wax Play', 'Wine', 'Wrestling', 'Writer', 'Yoga', 'Younger', 'Zaddy'
  ].sort();

  filteredCategories = computed(() => {
    const search = this.categorySearch().toLowerCase().trim();
    if (!search) {
      return this.availableCategories;
    }
    return this.availableCategories.filter(cat => cat.toLowerCase().includes(search));
  });

  nebulaTransform = computed(() => 'translate3d(' + (this.mouseX() * 0.1) + 'px, ' + (this.mouseY() * 0.1) + 'px, -100px)');
  containerTransform = computed(() => 'perspective(2000px) rotateX(' + (this.mouseY() * -0.05) + 'deg) rotateY(' + (this.mouseX() * 0.05) + 'deg)');

  stepTheme = computed(() => {
    const themes = [
      { primary: '#ff00a2', secondary: '#9d00ff' },
      { primary: '#00fff2', secondary: '#0066ff' },
      { primary: '#00ffa3', secondary: '#00fff2' },
      { primary: '#9d00ff', secondary: '#ff00a2' },
      { primary: '#ffcc00', secondary: '#ff00a2' }
    ];
    return themes[this.calibrationStep() - 1] || themes[0];
  });

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]], 
      password: ['', [Validators.required, Validators.minLength(8)]],
      alias: ['']
    });

    const lastEmail = localStorage.getItem('xs_last_login_email');
    if (lastEmail) {
      this.loginForm.patchValue({ email: lastEmail });
    }
  }

  onNumericScroll(event: Event, targetSignal: WritableSignal<any>) {
    const el = event.target as HTMLElement;
    const center = el.scrollLeft + (el.offsetWidth / 2);
    const btns = el.querySelectorAll('.flex-none');
    let best = targetSignal();
    let minD = Infinity;
    btns.forEach((btn, i) => {
      const bCenter = (btn as HTMLElement).offsetLeft + ((btn as HTMLElement).offsetWidth / 2);
      const d = Math.abs(center - bCenter);
      if (d < minD) { minD = d; const field = this.numericFields.find(f => f.signal === targetSignal); if (field) best = field.options[i]; }
    });
    if (best !== targetSignal()) targetSignal.set(best);
  }

  nextStep() { this.calibrationStep.update(v => (v + 1) as CalibrationStep); }
  prevStep() { this.calibrationStep.update(v => (v - 1) as CalibrationStep); }

  toggleCategory(cat: string) {
    const current = this.selectedCategories();
    if (current.includes(cat)) {
      this.selectedCategories.set(current.filter(c => c !== cat));
    } else {
      this.selectedCategories.set([...current, cat]);
    }
  }

  onMouseMove(e: MouseEvent) { this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100); }
  onTouchMove(e: TouchEvent) { if (e.touches[0]) { this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100); } }

  async submitForm() {
    this.error.set(null);
    this.isSubmitting.set(true);
    this.step.set('authenticating');

    await new Promise(r => setTimeout(r, 1500)); 

    if (this.mode() === 'register') {
        this.step.set('profile');
        this.isSubmitting.set(false);
    } else {
        const storedProfile = localStorage.getItem('xs_user_profile');
        if (!storedProfile) {
            this.error.set('No profile found. Please register.');
            this.step.set('idle');
            this.isSubmitting.set(false);
            return;
        }

        const profile = JSON.parse(storedProfile);
        const formEmail = this.loginForm.value.email;
        const formPassword = this.loginForm.value.password;

        if (formEmail.toLowerCase() === profile.email.toLowerCase() && formPassword === profile.password) {
            localStorage.setItem('xs_verified', 'true');
            localStorage.setItem('xs_last_login_email', formEmail.toLowerCase());
            this.onVerify.emit();
        } else {
            this.error.set('Invalid credentials. Please try again.');
            this.step.set('idle');
            this.isSubmitting.set(false);
        }
    }
  }

  async handleForgotPassword(event: Event) {
    event.preventDefault();
    this.forgotPasswordMessage.set(null);
    this.isSubmitting.set(true);
    await new Promise(r => setTimeout(r, 1200));
    this.forgotPasswordMessage.set('If an account with that email exists, a reset link has been sent.');
    this.isSubmitting.set(false);
    this.forgotEmail = '';
  }

  private showToast(message: string) {
    this.toastMessage.set(message);
    setTimeout(() => this.toastMessage.set(null), 2500);
  }

  async onMediaFileSelected(event: any, type: 'photo' | 'video') {
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'photo' && this.photoUploads().length >= this.sub.photoLimit()) {
      this.showToast('Photo limit reached (' + this.sub.photoLimit() + ')');
      return;
    }
    if (type === 'video' && this.videoUploads().length >= this.sub.videoLimit()) {
      this.showToast('Video limit reached (' + this.sub.videoLimit() + ')');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e: any) => { 
      const mediaData = e.target.result;
      const mediaItem = { data: mediaData, name: file.name, type };
      
      try {
        const id = await this.indexedDbService.addMedia(mediaItem);
        const newMediaFile: MediaFile = { ...mediaItem, id };

        if (type === 'photo') {
          this.photoUploads.update(p => [...p, newMediaFile]); 
        } else {
          this.videoUploads.update(p => [...p, newMediaFile]); 
        }
      } catch (error) {
        console.error('Failed to save media to IndexedDB', error);
      }
    };
    reader.readAsDataURL(file);
  }

  async removeMedia(type: 'photo' | 'video', index: number) { 
    if (type === 'photo') {
      const mediaToRemove = this.photoUploads()[index];
      if (mediaToRemove.id) await this.indexedDbService.deleteMedia(mediaToRemove.id);
      this.photoUploads.update(p => p.filter((_, i) => i !== index)); 
    } else {
      const mediaToRemove = this.videoUploads()[index];
      if (mediaToRemove.id) await this.indexedDbService.deleteMedia(mediaToRemove.id);
      this.videoUploads.update(p => p.filter((_, i) => i !== index)); 
    }
  }

  finalizeRegistration() {
    this.step.set('registering');
    
    // Prepare media metadata for storage, removing large data strings.
    const photoMetadata = this.photoUploads().map(({id, name, type}) => ({id, name, type}));
    const videoMetadata = this.videoUploads().map(({id, name, type}) => ({id, name, type}));

    // Exhaustive Persistence Protocol
    const data = {
      alias: this.loginForm.value.alias || 'User',
      email: this.loginForm.value.email,
      password: this.loginForm.value.password,
      age: this.age(),
      height: this.height(),
      weight: this.weight(),
      ethnicity: this.ethnicity(),
      bodyType: this.bodyType(),
      relationshipStatus: this.relationshipStatus(),
      endowment: this.endowment(),
      role: this.selectedRole(),
      foreskin: this.foreskin(),
      hivStatus: this.hivStatus(),
      pronouns: this.pronouns(),
      zodiac: this.zodiac(),
      lookingFor: this.lookingFor(),
      cumInMouth: this.cumInMouth(),
      cumInAss: this.cumInAss(),
      sexualPreference: this.sexualPreference(),
      categories: this.selectedCategories(),
      bio: this.bio(),
      photos: photoMetadata,
      systemVideos: videoMetadata,
      verified: true
    };
    
    localStorage.setItem('xs_user_profile', JSON.stringify(data));
    localStorage.setItem('xs_verified', 'true');
    
    setTimeout(() => this.onVerify.emit(), 2000);
  }

  toggleMode() {
    this.mode.set(this.mode() === 'signin' ? 'register' : 'signin');
    this.error.set(null);
    this.loginForm.reset();
    const aliasControl = this.loginForm.get('alias');
    if (this.mode() === 'register') {
        aliasControl?.setValidators(Validators.required);
    } else { // 'signin'
        aliasControl?.clearValidators();
    }
    aliasControl?.updateValueAndValidity();
  }
}
