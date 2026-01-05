
import { Component, signal, effect, OnInit, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AiService } from '../services/ai.service';

type SubTab = 'profile' | 'bank' | 'custom';
type ModalView = 'card' | 'bank';
type TransactionStatus = 'idle' | 'processing' | 'success';

interface Currency {
  code: string;
  symbol: string;
  rate: number;
  color: string;
}

interface LinkedAsset {
  id: string;
  type: 'card' | 'bank';
  label: string;
  subLabel: string;
  icon: string;
  color: string;
}

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'transfer';
  grossAmount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status: 'completed' | 'processing' | 'failed';
  time: string;
  assetLabel: string;
  targetHandle?: string;
}

@Component({
  selector: 'app-profile',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <div class="p-6 pb-32 min-h-screen relative overflow-hidden" [style.perspective]="'2000px'">
      
      <!-- Sub-Navigation -->
      <div class="flex p-1.5 bg-white/5 backdrop-blur-2xl rounded-[2rem] border border-white/10 mb-8 sticky top-4 z-[100] shadow-2xl translate-z-50">
        @for (tab of subTabs; track tab.id) {
          <button 
            (click)="activeSubTab.set(tab.id)"
            class="flex-1 py-3 px-4 rounded-[1.5rem] text-[9px] font-black uppercase tracking-[0.2em] transition-all duration-500 relative group overflow-hidden"
            [class.text-white]="activeSubTab() === tab.id"
            [class.text-gray-500]="activeSubTab() !== tab.id"
          >
            @if (activeSubTab() === tab.id) {
              <div class="absolute inset-0 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)]"></div>
            }
            <span class="relative z-10">{{ tab.label }}</span>
          </button>
        }
      </div>

      <!-- Background Parallax -->
      <div class="absolute inset-0 pointer-events-none transition-transform duration-1000 ease-out -z-10"
           [style.transform]="bgParallax()">
        <div class="absolute top-1/4 right-0 w-[500px] h-[500px] bg-[var(--primary)] opacity-5 blur-[120px] rounded-full animate-pulse"></div>
        <div class="absolute bottom-1/4 left-0 w-[400px] h-[400px] bg-[var(--accent)] opacity-5 blur-[100px] rounded-full"></div>
      </div>

      <div class="space-y-12 preserve-3d">
        
        @if (activeSubTab() === 'profile') {
          <div class="flex flex-col gap-10 animate-neural-entrance relative preserve-3d">
            @if (!isEditing()) {
              <div class="w-full glass border border-white/10 rounded-[3.5rem] p-10 flex flex-col items-center gap-8 relative overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.5)] transition-all duration-300 ease-out preserve-3d"
                   [style.transform]="cardTilt()">
                <div class="absolute top-0 right-0 w-80 h-80 bg-[var(--primary)] opacity-10 blur-[100px] pointer-events-none -translate-z-10"></div>
                <div class="relative group mt-2 translate-z-40">
                  <div class="w-52 h-52 rounded-[3.5rem] overflow-hidden border-4 border-[var(--primary)] p-1.5 glow-vivid transition-all duration-700 shadow-2xl bg-black/40 relative">
                    <img [src]="profilePic()" class="w-full h-full rounded-[3rem] object-cover transition-all duration-700" [class.blur-xl]="tabSettings().blurPhotos">
                  </div>
                  <div class="absolute -bottom-4 -right-4 px-6 py-2.5 text-black text-[10px] font-black rounded-full tracking-widest border-2 border-white/20 shadow-2xl transition-all duration-500 translate-z-50"
                       [style.backgroundColor]="badgeColor()"
                       [style.boxShadow]="'0 15px 35px ' + badgeColor()">
                    {{ badgeText() }}
                  </div>
                </div>
                <div class="text-center w-full px-4 translate-z-20">
                  <h2 class="text-6xl font-black tracking-tighter uppercase italic leading-none mb-6 bg-clip-text text-transparent bg-gradient-to-br from-[var(--text-color)] to-[var(--text-color)] opacity-90 drop-shadow-2xl">
                    {{ tabSettings().anonMode ? 'ANONYMOUS' : (userProfile()?.alias || 'USER_ALPHA') }}
                  </h2>
                  <div class="relative p-10 bg-white/5 rounded-[2.5rem] border border-white/10 backdrop-blur-3xl shadow-2xl flex flex-col items-center gap-6 translate-z-10">
                    <p class="text-[14px] font-semibold text-[var(--text-color)] italic tracking-wide text-center leading-relaxed opacity-80 max-w-sm">
                      {{ userProfile()?.bio || 'NEURAL IDENTITY ARCHIVE ACTIVE' }}
                    </p>
                    <div class="flex items-center gap-4 px-6 py-2.5 bg-[var(--vivid-emerald)]/10 border border-[var(--vivid-emerald)]/30 rounded-full shadow-xl transition-all">
                      <div class="w-2.5 h-2.5 rounded-full bg-[var(--vivid-emerald)] animate-pulse shadow-[0_0_15px_var(--vivid-emerald)]"></div>
                      <span class="text-[10px] font-black uppercase tracking-[0.4em] text-[var(--vivid-emerald)] italic">Profile Verified</span>
                    </div>
                  </div>
                </div>
                <div class="flex gap-4 translate-z-30">
                  <button (click)="startEdit()" class="px-10 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] hover:bg-white/10 transition-all active:scale-95">
                    Edit Profile
                  </button>
                  <button (click)="logout()" class="px-10 py-4 bg-red-500/10 border border-red-500/30 text-red-500 rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] hover:bg-red-500/20 transition-all flex items-center gap-3 active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    Sign Out
                  </button>
                </div>
              </div>
            } @else {
               <div class="w-full glass border border-white/10 rounded-[3.5rem] p-10 flex flex-col items-center gap-8 animate-fade-in-up">
                  <h2 class="text-3xl font-black italic uppercase text-white tracking-tighter">Edit Neural Profile</h2>
                  <form [formGroup]="profileForm" class="w-full max-w-md space-y-6">
                     <div class="space-y-2">
                        <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-4 italic">Neural Handle</label>
                        <input type="text" formControlName="alias" placeholder="USER_HANDLE" class="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white focus:border-[var(--primary)] outline-none transition-all uppercase italic">
                     </div>
                     <div class="space-y-2">
                        <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-4 italic">Identity Narrative</label>
                        <textarea formControlName="bio" placeholder="WRITE YOUR BIOGRAPHY..." class="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold text-white focus:border-[var(--primary)] outline-none transition-all h-32 resize-none"></textarea>
                     </div>
                  </form>
                  <div class="flex gap-4 w-full max-w-md">
                     <button (click)="cancelEdit()" class="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest text-gray-400 active:scale-95">Cancel</button>
                     <button (click)="saveProfile()" class="flex-[2] py-4 bg-[var(--primary)] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.4em] shadow-lg active:scale-95 hover:brightness-110">Save Identity</button>
                  </div>
               </div>
            }
          </div>
        }

        @if (activeSubTab() === 'bank') {
          <div class="animate-neural-entrance preserve-3d space-y-10">
            <!-- Account Dashboard -->
            <div class="w-full p-10 bg-gradient-to-br from-[#12042d] via-[#22075e] to-[#050208] border border-white/10 rounded-[4rem] relative overflow-hidden shadow-[0_60px_150px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center group translate-z-10 text-center">
              <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_0%,transparent_70%)] opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
              <div class="relative z-10 flex flex-col items-center translate-z-40 w-full">
                <div class="flex items-center justify-center p-1.5 bg-black/40 backdrop-blur-3xl rounded-[2rem] border border-white/10 mb-8 w-fit shadow-2xl">
                  @for (c of availableCurrencies; track c.code) {
                    <button (click)="selectedCurrency.set(c)"
                            class="px-5 py-2.5 rounded-[1.5rem] text-[9px] font-black uppercase tracking-[0.2em] transition-all duration-500 relative overflow-hidden"
                            [class.text-white]="selectedCurrency().code === c.code"
                            [class.text-gray-500]="selectedCurrency().code !== c.code">
                       @if (selectedCurrency().code === c.code) {
                         <div class="absolute inset-0 opacity-40 blur-sm" [style.backgroundColor]="c.color"></div>
                       }
                       <span class="relative z-10">{{ c.code }}</span>
                    </button>
                  }
                </div>
                <span class="text-[10px] font-black text-gray-500 uppercase tracking-[0.6em] mb-4 italic">Available Balance</span>
                <div class="flex items-baseline gap-3 mb-2">
                  <span class="text-[9px] font-black text-[var(--accent)] translate-y-[-1.5rem]">{{ selectedCurrency().symbol }}</span>
                  <span class="text-6xl font-black italic tracking-tighter bg-clip-text text-transparent bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]">
                    {{ convertedBalance() }}
                  </span>
                  <span class="text-sm font-black text-[var(--primary)] drop-shadow-[0_0_15px_var(--primary)]">{{ selectedCurrency().code }}</span>
                </div>
              </div>
            </div>

            <!-- Action Grid -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button (click)="openAddFunds()" class="flex flex-col items-center gap-4 p-8 glass border border-white/5 rounded-[3rem] transition-all hover:translate-z-20 hover:bg-white/5 active:scale-95 group shadow-xl">
                <div class="w-16 h-16 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-2xl flex items-center justify-center group-hover:bg-[var(--accent)] transition-all shadow-[0_0_20px_rgba(0,255,242,0.1)]">
                  <svg class="w-8 h-8 text-[var(--accent)] group-hover:text-black transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3" stroke-linecap="round"></path></svg>
                </div>
                <span class="text-[11px] font-black uppercase tracking-[0.4em] text-white italic">Add Funds</span>
              </button>

              <button (click)="openTransfer()" class="flex flex-col items-center gap-4 p-8 glass border border-white/5 rounded-[3rem] transition-all hover:translate-z-20 hover:bg-white/5 active:scale-95 group shadow-xl">
                <div class="w-16 h-16 bg-[var(--vivid-gold)]/10 border border-[var(--vivid-gold)]/30 rounded-2xl flex items-center justify-center group-hover:bg-[var(--vivid-gold)] transition-all">
                  <svg class="w-8 h-8 text-[var(--vivid-gold)] group-hover:text-black transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" stroke-width="3" stroke-linecap="round"></path></svg>
                </div>
                <span class="text-[11px] font-black uppercase tracking-[0.4em] text-white italic">Transfer</span>
              </button>

              <button (click)="openWithdraw()" class="flex flex-col items-center gap-4 p-8 glass border border-white/5 rounded-[3rem] transition-all hover:translate-z-20 hover:bg-white/5 active:scale-95 group shadow-xl">
                <div class="w-16 h-16 bg-[var(--primary)]/10 border border-[var(--primary)]/30 rounded-2xl flex items-center justify-center group-hover:bg-[var(--primary)] transition-all shadow-[0_0_20px_rgba(255,0,162,0.1)]">
                  <svg class="w-8 h-8 text-[var(--primary)] group-hover:text-black transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 20V4m-8 8h16" stroke-width="3" stroke-linecap="round" class="rotate-45"></path><path d="M15 13l-3 3-3-3" stroke-width="3" stroke-linecap="round"></path></svg>
                </div>
                <span class="text-[11px] font-black uppercase tracking-[0.4em] text-white italic">Withdraw</span>
              </button>
            </div>

            <!-- Registry Sections -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <!-- Linked Assets -->
              <div class="space-y-6">
                <h3 class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-500 ml-6 italic">Verified Assets</h3>
                <div class="space-y-4">
                  @for (asset of linkedAssets(); track asset.id) {
                    <div class="glass p-6 rounded-[2.5rem] border border-white/10 flex items-center justify-between group hover:translate-z-10 transition-all shadow-xl">
                       <div class="flex items-center gap-5">
                          <div class="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-2xl relative overflow-hidden" 
                               [style.backgroundColor]="asset.color + '22'"
                               [style.border]="'1px solid ' + asset.color + '44'">
                             <span class="relative z-10">{{ asset.icon }}</span>
                          </div>
                          <div>
                             <h4 class="text-[12px] font-black uppercase italic text-white">{{ asset.label }}</h4>
                             <p class="text-[9px] font-black text-gray-500 uppercase tracking-widest mt-0.5">{{ asset.subLabel }}</p>
                          </div>
                       </div>
                       <div class="flex items-center gap-2">
                          <div class="w-1.5 h-1.5 rounded-full bg-[var(--vivid-emerald)] animate-pulse shadow-[0_0_8px_var(--vivid-emerald)]"></div>
                       </div>
                    </div>
                  } @empty {
                    <div class="py-10 glass rounded-[2.5rem] border border-dashed border-white/10 flex flex-col items-center justify-center text-center opacity-40">
                       <p class="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 italic">No assets linked</p>
                    </div>
                  }
                </div>
              </div>

              <!-- Transaction Ledger -->
              <div class="space-y-6">
                <h3 class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-500 ml-6 italic">Neural Ledger</h3>
                <div class="space-y-4 overflow-y-auto max-h-[500px] pr-2 no-scrollbar">
                  @for (tx of transactions(); track tx.id) {
                    <div class="glass p-6 rounded-[2.5rem] border border-white/10 flex items-center justify-between group transition-all shadow-md overflow-hidden relative mb-4">
                       <div class="flex items-center gap-4 relative z-10">
                          <div class="w-10 h-10 rounded-xl flex items-center justify-center bg-white/5 border border-white/10">
                             @if (tx.type === 'deposit') { <span class="text-[var(--vivid-emerald)] text-lg italic">LX</span> }
                             @else if (tx.type === 'transfer') { <span class="text-[var(--vivid-gold)] text-lg italic">⇄</span> }
                             @else { <span class="text-[var(--primary)] text-lg italic">OUT</span> }
                          </div>
                          <div>
                             <h4 class="text-[10px] font-black uppercase italic text-white">{{ tx.type }}</h4>
                             <p class="text-[8px] font-black text-gray-600 uppercase tracking-widest mt-0.5 truncate max-w-[120px]">
                                {{ tx.targetHandle ? '@' + tx.targetHandle : tx.assetLabel }}
                             </p>
                          </div>
                       </div>
                       <div class="text-right relative z-10">
                          <p class="text-[12px] font-black uppercase italic" [class.text-[var(--vivid-emerald)]]="tx.type === 'deposit'" [class.text-[var(--primary)]]="tx.type === 'withdrawal'" [class.text-[var(--vivid-gold)]]="tx.type === 'transfer'">
                            {{ tx.type === 'deposit' ? '+' : '-' }}{{ tx.netAmount | number:'1.2-2' }} {{ tx.currency }}
                          </p>
                          <p class="text-[7px] font-black text-gray-700 uppercase mt-0.5 tracking-tighter">Protocol Fee: {{ tx.fee | number:'1.2-2' }}</p>
                       </div>
                       <div class="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                          <span class="text-[8px] font-black uppercase tracking-[0.4em] text-white/40">{{ tx.time }} // SYNTHESIZED</span>
                       </div>
                    </div>
                  } @empty {
                    <div class="py-10 glass rounded-[2.5rem] border border-dashed border-white/10 flex flex-col items-center justify-center text-center opacity-40">
                       <p class="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 italic">Ledger empty</p>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        }

        @if (activeSubTab() === 'custom') {
          <div class="animate-neural-entrance space-y-12">
             <div class="glass p-10 rounded-[4rem] border border-white/10 space-y-10">
                <h2 class="text-4xl font-black italic uppercase text-white tracking-tighter">Vault Aesthetics</h2>
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
                   <!-- Blur Protocol -->
                   <div class="space-y-6">
                      <div class="flex justify-between items-center">
                         <label class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 italic">Neural Blur</label>
                         <span class="text-[11px] font-black text-[var(--primary)] mono">{{ blurValue() }}px</span>
                      </div>
                      <input type="range" min="0" max="64" [(ngModel)]="blurValue" (ngModelChange)="updateVisuals()" class="w-full accent-[var(--primary)]">
                   </div>

                   <!-- Opacity Buffer -->
                   <div class="space-y-6">
                      <div class="flex justify-between items-center">
                         <label class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 italic">Spectral Opacity</label>
                         <span class="text-[11px] font-black text-[var(--accent)] mono">{{ (opacityValue() * 100) | number:'1.0-0' }}%</span>
                      </div>
                      <input type="range" min="0.1" max="1" step="0.05" [(ngModel)]="opacityValue" (ngModelChange)="updateVisuals()" class="w-full accent-[var(--accent)]">
                   </div>

                   <!-- Accent Hue -->
                   <div class="space-y-6">
                      <label class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 italic block mb-4">Accent Core Color</label>
                      <div class="flex flex-wrap gap-4">
                         @for (hue of presetHues; track hue) {
                           <button (click)="accentHue.set(hue); updateVisuals()" 
                                   class="w-12 h-12 rounded-2xl border-2 transition-all hover:scale-110 active:scale-95"
                                   [style.backgroundColor]="hue"
                                   [style.borderColor]="accentHue() === hue ? 'white' : 'transparent'"
                                   [style.boxShadow]="accentHue() === hue ? '0 0 20px ' + hue : 'none'"></button>
                         }
                      </div>
                   </div>

                   <!-- Dark/Light Mode -->
                   <div class="space-y-6">
                      <label class="text-[11px] font-black uppercase tracking-[0.5em] text-gray-400 italic block">Theme Spectrum</label>
                      <div class="flex gap-4 p-1.5 bg-black/40 rounded-3xl border border-white/10">
                         <button (click)="isDarkMode.set(true); updateVisuals()" class="flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95" [class.bg-white/10]="isDarkMode()" [class.text-white]="isDarkMode()" [class.text-gray-600]="!isDarkMode()">Dark Node</button>
                         <button (click)="isDarkMode.set(false); updateVisuals()" class="flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95" [class.bg-black/20]="!isDarkMode()" [class.text-black]="!isDarkMode()" [class.text-gray-400]="isDarkMode()">Light Node</button>
                      </div>
                   </div>
                </div>

                <div class="pt-10 border-t border-white/10">
                   <button (click)="resetVisuals()" class="px-10 py-5 bg-white/5 border border-white/10 rounded-3xl text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 hover:text-white transition-all active:scale-95">Restore Protocols</button>
                </div>
             </div>
          </div>
        }

        <!-- Transfer Modal Interface -->
        @if (isTransferOpen()) {
          <div class="fixed inset-0 z-[1000] flex items-center justify-center p-6">
            <div class="absolute inset-0 bg-black/95 backdrop-blur-[120px] animate-fade-in" (click)="closeTransfer()"></div>
            <div class="w-full max-w-lg glass border border-white/20 rounded-[4rem] p-10 relative z-10 shadow-[0_100px_200px_rgba(0,0,0,1)] overflow-hidden animate-modal-zoom">
               
               @if (txStatus() === 'success') {
                 <div class="absolute inset-0 bg-black/80 backdrop-blur-3xl z-50 flex flex-col items-center justify-center p-10 animate-fade-in">
                    <div class="w-24 h-24 bg-[var(--vivid-emerald)] rounded-full flex items-center justify-center shadow-[0_0_60px_var(--vivid-emerald)] mb-8 animate-success-ping">
                       <svg class="w-12 h-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="4"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    </div>
                    <h4 class="text-4xl font-black italic uppercase tracking-tighter text-white text-center">Transfer<br>Synchronized</h4>
                    <p class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] mt-8">Funds Transmitted Successfully</p>
                 </div>
               }

               <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--vivid-gold)] via-[var(--accent)] to-[var(--primary)]"></div>
               <div class="flex justify-between items-center mb-10">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center shadow-xl">
                       <svg class="w-6 h-6 text-[var(--vivid-gold)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" stroke-width="3" stroke-linecap="round"></path></svg>
                    </div>
                    <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">Peer Transfer</h3>
                  </div>
                  <button (click)="closeTransfer()" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all active:scale-90">
                     <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                  </button>
               </div>

               <div class="space-y-8 animate-fade-in-up">
                  <div class="space-y-3">
                     <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">Target Identity</label>
                     <div class="relative group">
                        <span class="absolute left-7 top-1/2 -translate-y-1/2 text-[var(--vivid-gold)] font-black text-xl transition-transform group-focus-within:scale-125">@</span>
                        <input type="text" [(ngModel)]="transferTarget" placeholder="IDENTIFIER" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] pl-16 pr-10 py-6 text-sm font-black text-white outline-none focus:border-[var(--vivid-gold)] focus:ring-4 focus:ring-[var(--vivid-gold)]/10 transition-all uppercase italic shadow-[inset_0_2px_15px_rgba(0,0,0,0.5)]">
                     </div>
                  </div>

                  <div class="space-y-3">
                     <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-6 italic">Credit Amount ({{ selectedCurrency().code }})</label>
                     <div class="relative group">
                        <input type="number" [(ngModel)]="transferAmountInput" (ngModelChange)="calculateTransferMatrix()" placeholder="0.00" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-10 py-6 text-2xl font-black text-white outline-none focus:border-[var(--vivid-gold)] focus:ring-4 focus:ring-[var(--vivid-gold)]/10 transition-all mono shadow-[inset_0_2px_15px_rgba(0,0,0,0.5)]">
                        <div class="absolute right-8 top-1/2 -translate-y-1/2 flex gap-2">
                           <button (click)="setTransferPercent(1.0)" class="px-5 py-2.5 bg-white/5 border border-white/10 rounded-full text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all active:scale-90 shadow-lg backdrop-blur-md">Full</button>
                        </div>
                     </div>
                  </div>

                  @if (transferAmountInput > 0) {
                    <div class="p-8 bg-white/5 border border-white/5 rounded-[3rem] space-y-4 animate-fade-in shadow-inner">
                        <div class="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                           <span class="text-gray-500 italic">Neural Network Fee (6%)</span>
                           <span class="text-[var(--primary)]">- {{ transferFeeMatrix().fee | number:'1.2-2' }}</span>
                        </div>
                        <div class="h-px bg-white/5"></div>
                        <div class="flex justify-between items-center">
                           <span class="text-[12px] font-black uppercase italic text-white tracking-widest">Net Target Credit</span>
                           <span class="text-[20px] font-black text-[var(--vivid-emerald)] italic">{{ selectedCurrency().symbol }}{{ transferFeeMatrix().net | number:'1.2-2' }}</span>
                        </div>
                    </div>
                  }
               </div>

               <div class="mt-10 pt-10 border-t border-white/10 space-y-4 text-center">
                  <button (click)="finalizeTransfer()" [disabled]="txStatus() === 'processing' || !transferTarget || !transferAmountInput || transferAmountInput <= 0 || transferAmountInput > currentBalanceSignal()"
                          class="w-full py-7 bg-gradient-to-r from-[var(--vivid-gold)] via-[var(--primary)] to-[var(--secondary)] text-black font-black rounded-[2.5rem] text-[15px] uppercase tracking-[0.6em] shadow-[0_25px_60px_rgba(255,204,0,0.4)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-20 flex items-center justify-center gap-4 relative overflow-hidden group">
                    @if (txStatus() === 'processing') {
                      <div class="w-6 h-6 border-[4px] border-black border-t-transparent rounded-full animate-spin"></div>
                      <span class="italic drop-shadow-sm">Synchronizing Signal...</span>
                    } @else {
                      <span class="drop-shadow-lg">Authorize Transfer</span>
                    }
                  </button>
                  <p class="text-[8px] font-black text-gray-700 uppercase tracking-[0.4em] italic">Encrypted via In.xS Chain Pulse</p>
               </div>
            </div>
          </div>
        }

        <!-- Add Funds Modal Interface -->
        @if (isAddFundsOpen()) {
          <div class="fixed inset-0 z-[1000] flex items-center justify-center p-6">
            <div class="absolute inset-0 bg-black/95 backdrop-blur-[120px] animate-fade-in" (click)="closeAddFunds()"></div>
            <div class="w-full max-w-lg glass border border-white/20 rounded-[4rem] p-10 relative z-10 shadow-[0_100px_200px_rgba(0,0,0,1)] overflow-hidden animate-modal-zoom">
               
               @if (txStatus() === 'success') {
                 <div class="absolute inset-0 bg-black/80 backdrop-blur-3xl z-50 flex flex-col items-center justify-center p-10 animate-fade-in">
                    <div class="w-24 h-24 bg-[var(--primary)] rounded-full flex items-center justify-center shadow-[0_0_60px_var(--primary)] mb-8 animate-success-ping">
                       <svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="4"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    </div>
                    <h4 class="text-4xl font-black italic uppercase tracking-tighter text-white text-center">Neural<br>Replenished</h4>
                    <p class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] mt-8">Asset Linked & Funds Credited</p>
                 </div>
               }

               <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--vivid-gold)]"></div>
               <div class="flex justify-between items-center mb-10">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center shadow-xl">
                       <svg class="w-6 h-6 text-[var(--primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 15V3m0 12l-4-4m4 4l4-4" stroke-width="3" stroke-linecap="round"></path></svg>
                    </div>
                    <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">Neural Uplink</h3>
                  </div>
                  <button (click)="closeAddFunds()" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all active:scale-90">
                     <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                  </button>
               </div>
               
               <div class="flex p-1.5 bg-black/40 rounded-[2.5rem] border border-white/10 mb-10 shadow-inner">
                  <button (click)="modalView.set('card')" class="flex-1 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] transition-all relative overflow-hidden active:scale-95" [class.text-white]="modalView() === 'card'" [class.text-gray-500]="modalView() !== 'card'">
                     @if (modalView() === 'card') { <div class="absolute inset-0 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] opacity-90 animate-pulse"></div> }
                     <span class="relative z-10">Credit Card</span>
                  </button>
                  <button (click)="modalView.set('bank')" class="flex-1 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] transition-all relative overflow-hidden active:scale-95" [class.text-white]="modalView() === 'bank'" [class.text-gray-500]="modalView() !== 'bank'">
                     @if (modalView() === 'bank') { <div class="absolute inset-0 bg-gradient-to-r from-[var(--accent)] to-[var(--secondary)] opacity-90 animate-pulse"></div> }
                     <span class="relative z-10">Direct Bank</span>
                  </button>
               </div>

               <div class="min-h-[420px] max-h-[55vh] overflow-y-auto no-scrollbar px-2 pb-6">
                  @if (modalView() === 'card') {
                    <form [formGroup]="cardForm" class="space-y-8 animate-fade-in-up pt-2">
                      <div class="space-y-3">
                        <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">Identity Holder</label>
                        <input type="text" formControlName="name" placeholder="CHOLDER NAME" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all uppercase italic shadow-inner">
                      </div>
                      <div class="space-y-3">
                        <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">Numeric Access Code</label>
                        <input type="text" formControlName="number" placeholder="0000 0000 0000 0000" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all mono tracking-[0.3em] shadow-inner">
                      </div>
                      <div class="grid grid-cols-2 gap-6">
                        <div class="space-y-3">
                          <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">Expiry</label>
                          <input type="text" formControlName="expiry" placeholder="MM/YY" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all text-center mono shadow-inner">
                        </div>
                        <div class="space-y-3">
                          <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">CVC Vault</label>
                          <input type="password" formControlName="cvv" placeholder="•••" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all text-center tracking-[0.5em] shadow-inner">
                        </div>
                      </div>
                    </form>
                  } @else {
                    <div class="space-y-6 animate-fade-in-up pt-2">
                       @if (selectedBank()) {
                         <div class="p-8 bg-black/60 border-2 border-[var(--accent)] rounded-[3.5rem] animate-neural-burst space-y-8 shadow-2xl relative overflow-hidden group">
                            <div class="absolute inset-0 bg-[var(--accent)]/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                            <div class="flex items-center gap-6 border-b border-white/10 pb-6">
                               <div class="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-3xl shadow-xl border border-white/10">{{ selectedBank().logo }}</div>
                               <div class="flex-1">
                                  <h4 class="text-xl font-black uppercase italic text-white tracking-tighter">{{ selectedBank().name }}</h4>
                                  <button (click)="selectedBank.set(null)" class="text-[10px] font-black uppercase text-red-500 hover:text-red-400 transition-colors tracking-[0.2em] mt-2 flex items-center gap-2">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3"></path></svg>
                                    Switch Node
                                  </button>
                               </div>
                            </div>
                            <div class="space-y-3">
                               <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] ml-6 italic">Account Link Key</label>
                               <input type="text" [(ngModel)]="bankAccountNumber" placeholder="IBAN / ACCT_NODE" class="w-full bg-black/80 border border-white/10 rounded-[2.2rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--accent)] transition-all mono italic shadow-inner">
                            </div>
                         </div>
                       } @else {
                         <div class="space-y-4">
                           @for (bank of localBanks(); track bank.name) {
                             <button (click)="selectedBank.set(bank)" class="w-full p-6 bg-white/5 border border-white/10 rounded-[3rem] flex items-center justify-between hover:bg-white/10 hover:border-[var(--accent)]/50 transition-all group shadow-xl active:scale-95">
                               <div class="flex items-center gap-6 text-left">
                                  <div class="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10 text-3xl group-hover:scale-110 transition-transform shadow-lg">{{ bank.logo }}</div>
                                  <div>
                                    <h4 class="text-[15px] font-black italic uppercase text-white group-hover:text-[var(--accent)] transition-colors tracking-tight">{{ bank.name }}</h4>
                                    <p class="text-[10px] text-gray-500 uppercase tracking-[0.2em] mt-2 italic">{{ bank.description }}</p>
                                  </div>
                               </div>
                               <span class="text-[10px] font-black text-[var(--vivid-emerald)] uppercase tracking-widest drop-shadow-[0_0_8px_var(--vivid-emerald)]">{{ bank.reliability }}</span>
                             </button>
                           }
                         </div>
                       }
                    </div>
                  }
               </div>

               <div class="mt-8 pt-10 border-t border-white/10 space-y-6 text-center">
                  <div class="text-[9px] font-black text-gray-700 uppercase tracking-widest italic opacity-60">Neural Uplink Fee (6%) Automatically Deducted</div>
                  <button (click)="finalizeLink()" [disabled]="txStatus() === 'processing' || (modalView() === 'card' && cardForm.invalid) || (modalView() === 'bank' && (!selectedBank() || !bankAccountNumber))"
                          class="w-full py-7 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] text-white font-black rounded-[3rem] text-[15px] uppercase tracking-[0.6em] shadow-[0_30px_70px_rgba(255,0,162,0.4)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-20 flex items-center justify-center gap-4 relative overflow-hidden group">
                    @if (txStatus() === 'processing') {
                      <div class="w-6 h-6 border-[4px] border-white border-t-transparent rounded-full animate-spin"></div>
                      <span class="italic">Verifying Neural Uplink...</span>
                    } @else {
                      <span class="drop-shadow-lg">{{ modalView() === 'card' ? 'Secure Card Uplink' : 'Activate Bank Node' }}</span>
                    }
                  </button>
                  <p class="text-[9px] font-black text-gray-700 uppercase tracking-[0.4em] italic">Protocol Verification v5.2 Active</p>
               </div>
            </div>
          </div>
        }

        <!-- Withdraw Modal Interface -->
        @if (isWithdrawOpen()) {
          <div class="fixed inset-0 z-[1000] flex items-center justify-center p-6">
            <div class="absolute inset-0 bg-black/95 backdrop-blur-[120px] animate-fade-in" (click)="closeWithdraw()"></div>
            <div class="w-full max-w-lg glass border border-white/20 rounded-[4rem] p-10 relative z-10 shadow-[0_100px_200px_rgba(0,0,0,1)] overflow-hidden animate-modal-zoom">
               
               @if (txStatus() === 'success') {
                 <div class="absolute inset-0 bg-black/80 backdrop-blur-3xl z-50 flex flex-col items-center justify-center p-10 animate-fade-in">
                    <div class="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_0_60px_rgba(255,255,255,0.4)] mb-8 animate-success-ping">
                       <svg class="w-12 h-12 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="4"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    </div>
                    <h4 class="text-4xl font-black italic uppercase tracking-tighter text-white text-center">Withdrawal<br>Authorized</h4>
                    <p class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] mt-8">Asset Liquidation Complete</p>
                 </div>
               }

               <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[#000]"></div>
               <div class="flex justify-between items-center mb-10">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center shadow-xl">
                       <svg class="w-6 h-6 text-[var(--primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 20V4m-8 8h16" stroke-width="3" stroke-linecap="round" class="rotate-45"></path><path d="M15 13l-3 3-3-3" stroke-width="3" stroke-linecap="round"></path></svg>
                    </div>
                    <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">Vault Payout</h3>
                  </div>
                  <button (click)="closeWithdraw()" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all active:scale-90">
                     <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                  </button>
               </div>

               <div class="space-y-8 animate-fade-in-up max-h-[55vh] overflow-y-auto no-scrollbar px-2 pb-6">
                  <div class="p-8 bg-black/40 border border-white/10 rounded-[3rem] text-center shadow-[inset_0_2px_15px_rgba(0,0,0,0.4)] relative group">
                     <div class="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-[3rem]"></div>
                     <span class="text-[10px] font-black text-gray-600 uppercase tracking-[0.5em] mb-4 block italic">Vault Liquidity</span>
                     <div class="flex items-baseline justify-center gap-2">
                        <span class="text-[11px] font-black text-[var(--accent)] drop-shadow-[0_0_8px_var(--accent)]">{{ selectedCurrency().symbol }}</span>
                        <h4 class="text-5xl font-black italic tracking-tighter text-white">{{ convertedBalance() }}</h4>
                     </div>
                  </div>

                  <div class="space-y-3">
                     <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-6 italic">Payout Amount ({{ selectedCurrency().code }})</label>
                     <div class="relative group">
                        <input type="number" [(ngModel)]="withdrawAmountInput" (ngModelChange)="calculateFeeMatrix()" placeholder="0.00" class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] px-10 py-6 text-2xl font-black text-white outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10 transition-all mono shadow-inner">
                        <div class="absolute right-8 top-1/2 -translate-y-1/2 flex gap-2">
                           <button (click)="setWithdrawPercent(1.0)" class="px-5 py-2.5 bg-white/5 border border-white/10 rounded-full text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all active:scale-90 shadow-lg backdrop-blur-md">Max</button>
                        </div>
                     </div>
                  </div>

                  @if (withdrawAmountInput > 0) {
                    <div class="p-8 bg-white/5 border border-white/5 rounded-[3rem] space-y-4 animate-fade-in shadow-inner">
                        <div class="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                           <span class="text-gray-500 italic">Protocol Access Fee (6%)</span>
                           <span class="text-[var(--primary)]">- {{ feeMatrix().fee | number:'1.2-2' }}</span>
                        </div>
                        <div class="h-px bg-white/5"></div>
                        <div class="flex justify-between items-center">
                           <span class="text-[12px] font-black uppercase italic text-white tracking-widest">Final Net Disbursement</span>
                           <span class="text-[20px] font-black text-[var(--vivid-emerald)] italic">{{ selectedCurrency().symbol }}{{ feeMatrix().net | number:'1.2-2' }}</span>
                        </div>
                    </div>
                  }

                  <div class="space-y-4">
                     <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-6 italic">Target Disbursement Node</label>
                     <div class="space-y-3">
                        @for (bank of linkedBanks(); track bank.id) {
                          <button (click)="selectedPayoutAsset.set(bank)" 
                                  class="w-full p-6 border-2 rounded-[2.5rem] flex items-center justify-between transition-all group active:scale-95 shadow-xl relative overflow-hidden"
                                  [class.border-[var(--primary)]]="selectedPayoutAsset()?.id === bank.id"
                                  [class.bg-[var(--primary)]]="selectedPayoutAsset()?.id === bank.id"
                                  [class.bg-white/5]="selectedPayoutAsset()?.id !== bank.id"
                                  [class.border-white/10]="selectedPayoutAsset()?.id !== bank.id">
                             <div class="flex items-center gap-5 relative z-10">
                                <div class="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-2xl border border-white/10" [class.bg-black/20]="selectedPayoutAsset()?.id === bank.id">{{ bank.icon }}</div>
                                <div class="text-left">
                                   <h4 class="text-[13px] font-black uppercase italic tracking-tight" [class.text-black]="selectedPayoutAsset()?.id === bank.id" [class.text-white]="selectedPayoutAsset()?.id !== bank.id">{{ bank.label }}</h4>
                                   <p class="text-[9px] font-black uppercase tracking-widest opacity-60" [class.text-black]="selectedPayoutAsset()?.id === bank.id" [class.text-gray-500]="selectedPayoutAsset()?.id !== bank.id">{{ bank.subLabel }}</p>
                                </div>
                             </div>
                             @if (selectedPayoutAsset()?.id === bank.id) {
                               <div class="w-6 h-6 rounded-full bg-black flex items-center justify-center relative z-10 shadow-lg animate-fade-in">
                                  <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="4"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                               </div>
                             }
                          </button>
                        }
                     </div>
                  </div>
               </div>

               <div class="mt-10 pt-10 border-t border-white/10 space-y-4 text-center">
                  <button (click)="finalizeWithdraw()" [disabled]="txStatus() === 'processing' || !selectedPayoutAsset() || !withdrawAmountInput || withdrawAmountInput <= 0 || withdrawAmountInput > currentBalanceSignal()"
                          class="w-full py-7 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[#000] text-white font-black rounded-[3rem] text-[15px] uppercase tracking-[0.6em] shadow-[0_30px_70px_rgba(255,0,162,0.5)] hover:brightness-110 active:scale-95 transition-all disabled:opacity-20 flex items-center justify-center gap-4 relative overflow-hidden group">
                    @if (txStatus() === 'processing') {
                      <div class="w-6 h-6 border-[4px] border-white border-t-transparent rounded-full animate-spin"></div>
                      <span class="italic drop-shadow-sm">Authorizing Liquidation...</span>
                    } @else {
                      <span class="drop-shadow-lg">Execute Vault Payout</span>
                    }
                  </button>
                  <p class="text-[8px] font-black text-gray-700 uppercase tracking-[0.4em] italic">Biometric Authentication Required v1.0</p>
               </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .preserve-3d { transform-style: preserve-3d; }
    .translate-z-10 { transform: translateZ(10px); }
    .translate-z-20 { transform: translateZ(20px); }
    .translate-z-30 { transform: translateZ(30px); }
    .translate-z-40 { transform: translateZ(40px); }
    .translate-z-50 { transform: translateZ(50px); }

    @keyframes neuralEntrance {
      from { opacity: 0; transform: scale(0.92) translateY(80px) rotateX(-25deg); filter: blur(40px); }
      to { opacity: 1; transform: scale(1) translateY(0) rotateX(0); filter: blur(0); }
    }
    @keyframes modalZoom {
      from { opacity: 0; transform: scale(0.85) translateY(20px); filter: blur(20px); }
      to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); }
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes neuralBurst { 0% { opacity: 0; transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
    @keyframes successPing { 0% { transform: scale(0.8); opacity: 0; } 50% { transform: scale(1.1); } 100% { transform: scale(1); opacity: 1; } }
    
    .animate-neural-entrance { animation: neuralEntrance 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-modal-zoom { animation: modalZoom 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-fade-in { animation: fadeIn 0.7s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-neural-burst { animation: neuralBurst 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
    .animate-success-ping { animation: successPing 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }

    .no-scrollbar::-webkit-scrollbar { display: none; }
    .glass {
      border-top: 1px solid rgba(255,255,255,0.2) !important;
      box-shadow: inset 0 0 40px rgba(255,255,255,0.03), 0 25px 50px -12px rgba(0,0,0,0.5) !important;
    }

    input[type='range'] {
      -webkit-appearance: none;
      background: rgba(255, 255, 255, 0.1);
      height: 6px;
      border-radius: 10px;
    }
    input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none;
      height: 20px;
      width: 20px;
      border-radius: 50%;
      background: var(--primary);
      box-shadow: 0 0 15px var(--primary);
      cursor: pointer;
      border: 2px solid white;
    }
  `]
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  aiService = inject(AiService);

  private readonly DEFAULT_SETTINGS = { blur: 32, opacity: 0.65, hue: '#ff00a2' };
  private readonly FEE_PERCENT = 0.06; 
  
  // State Signals
  currentBalanceSignal = signal<number>(parseFloat(localStorage.getItem('xs_wallet_balance') || '1402.50'));
  transactions = signal<Transaction[]>(JSON.parse(localStorage.getItem('xs_transactions') || '[]'));
  platformRevenue = signal<number>(parseFloat(localStorage.getItem('xs_platform_revenue') || '0'));
  linkedAssets = signal<LinkedAsset[]>(JSON.parse(localStorage.getItem('xs_linked_assets') || '[]'));
  
  availableCurrencies: Currency[] = [
    { code: 'LUX', symbol: 'LX', rate: 1.0, color: '#00fff2' },
    { code: 'USD', symbol: '$', rate: 1.25, color: '#00ffa3' },
    { code: 'EUR', symbol: '€', rate: 1.15, color: '#0066ff' },
    { code: 'GBP', symbol: '£', rate: 0.98, color: '#ff00a2' }
  ];

  activeSubTab = signal<SubTab>('profile');
  selectedCurrency = signal<Currency>(this.availableCurrencies[0]);
  
  // Action Modals State
  isAddFundsOpen = signal(false);
  isWithdrawOpen = signal(false);
  isTransferOpen = signal(false);
  
  txStatus = signal<TransactionStatus>('idle');
  modalView = signal<ModalView>('card');
  
  // Form State
  localBanks = signal<any[]>([]);
  selectedBank = signal<any | null>(null);
  selectedPayoutAsset = signal<LinkedAsset | null>(null);
  
  bankAccountNumber = '';
  withdrawAmountInput = 0;
  feeMatrix = signal({ fee: 0, net: 0 });

  transferTarget = '';
  transferAmountInput = 0;
  transferFeeMatrix = signal({ fee: 0, net: 0 });

  linkedBanks = computed(() => this.linkedAssets().filter(a => a.type === 'bank'));

  subTabs = [
    { id: 'profile' as SubTab, label: 'Profile' },
    { id: 'bank' as SubTab, label: 'My Wallet' },
    { id: 'custom' as SubTab, label: 'Aesthetics' }
  ];

  isEditing = signal(false);
  tabSettings = signal({ hideBiometrics: false, anonMode: false, blurPhotos: false, neuralOverdrive: false });

  // Customization State
  blurValue = signal(this.DEFAULT_SETTINGS.blur);
  opacityValue = signal(this.DEFAULT_SETTINGS.opacity);
  accentHue = signal(this.DEFAULT_SETTINGS.hue);
  isDarkMode = signal(true);
  presetHues = ['#ff00a2', '#9d00ff', '#00fff2', '#ffcc00', '#00ffa3', '#ff4d00'];
  
  userProfile = signal<any>(null);
  profileForm: FormGroup;
  cardForm: FormGroup;

  mouseX = signal(0);
  mouseY = signal(0);

  cardTilt = computed(() => `perspective(2000px) rotateY(${this.mouseX() * 0.05}deg) rotateX(${this.mouseY() * -0.05}deg)`);
  bgParallax = computed(() => `translate3d(${this.mouseX() * 0.08}px, ${this.mouseY() * 0.08}px, -100px)`);

  convertedBalance = computed(() => {
    const cur = this.selectedCurrency();
    const val = this.currentBalanceSignal() * cur.rate;
    return val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  });

  badgeText = computed(() => {
    const tier = localStorage.getItem('xs_subscription_tier');
    return tier ? `${tier.toUpperCase()} SUBSCRIBER` : 'FREE USER';
  });

  badgeColor = computed(() => {
    const tier = localStorage.getItem('xs_subscription_tier');
    return tier === 'Pro' || tier === 'Infinite' ? 'var(--vivid-gold)' : 'var(--accent)';
  });

  profilePic = computed(() => {
    const profile = this.userProfile();
    if (profile?.photos?.length) return profile.photos[0];
    return 'https://picsum.photos/seed/profile/600/600';
  });

  constructor() {
    this.profileForm = this.fb.group({
      alias: [''], bio: ['']
    });

    this.cardForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      number: ['', [Validators.required, Validators.pattern(/^[0-9 ]{12,19}$/)]],
      expiry: ['', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/([0-9]{2})$/)]],
      cvv: ['', [Validators.required, Validators.pattern(/^[0-9]{3,4}$/)]]
    });

    effect(() => {
      localStorage.setItem('xs_linked_assets', JSON.stringify(this.linkedAssets()));
      localStorage.setItem('xs_transactions', JSON.stringify(this.transactions()));
      localStorage.setItem('xs_wallet_balance', this.currentBalanceSignal().toString());
      localStorage.setItem('xs_platform_revenue', this.platformRevenue().toString());
    });
  }

  ngOnInit() {
    this.loadPersistedSettings();
    this.loadUserProfile();
    this.loadTabSettings();
    this.updateVisuals();

    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'bank') {
        this.activeSubTab.set('bank');
        if (params['target']) {
          this.transferTarget = params['target'];
          setTimeout(() => this.openTransfer(), 100);
        }
      }
    });
  }

  openAddFunds() {
    this.isAddFundsOpen.set(true);
    this.txStatus.set('idle');
    this.selectedBank.set(null);
    this.fetchBanks();
  }

  closeAddFunds() {
    this.isAddFundsOpen.set(false);
    this.txStatus.set('idle');
    this.cardForm.reset();
  }

  openWithdraw() {
    this.isWithdrawOpen.set(true);
    this.txStatus.set('idle');
    this.selectedPayoutAsset.set(this.linkedBanks()[0] || null);
    this.withdrawAmountInput = 0;
    this.calculateFeeMatrix();
  }

  closeWithdraw() {
    this.isWithdrawOpen.set(false);
    this.txStatus.set('idle');
    this.withdrawAmountInput = 0;
  }

  openTransfer() {
    this.isTransferOpen.set(true);
    this.txStatus.set('idle');
    this.calculateTransferMatrix();
  }

  closeTransfer() {
    this.isTransferOpen.set(false);
    this.txStatus.set('idle');
    this.transferTarget = '';
  }

  setWithdrawPercent(percent: number) {
    this.withdrawAmountInput = parseFloat((this.currentBalanceSignal() * percent).toFixed(2));
    this.calculateFeeMatrix();
  }

  setTransferPercent(percent: number) {
    this.transferAmountInput = parseFloat((this.currentBalanceSignal() * percent).toFixed(2));
    this.calculateTransferMatrix();
  }

  calculateFeeMatrix() {
    const gross = this.withdrawAmountInput || 0;
    const fee = gross * this.FEE_PERCENT;
    const net = gross - fee;
    this.feeMatrix.set({ fee, net });
  }

  calculateTransferMatrix() {
    const gross = this.transferAmountInput || 0;
    const fee = gross * this.FEE_PERCENT;
    const net = gross - fee;
    this.transferFeeMatrix.set({ fee, net });
  }

  async fetchBanks() {
    const location = this.userProfile()?.location || 'London, UK';
    if (this.localBanks().length === 0) {
      const banks = await this.aiService.getLocalBanks(location);
      this.localBanks.set(banks);
    }
  }

  async finalizeLink() {
    if (this.txStatus() === 'processing') return;
    this.txStatus.set('processing');
    await new Promise(r => setTimeout(r, 2000));

    const newAsset: LinkedAsset = this.modalView() === 'card' ? {
      id: Math.random().toString(36).substr(2, 9),
      type: 'card',
      label: 'Secure Neural Card',
      subLabel: `EXPIRES ${this.cardForm.value.expiry}`,
      icon: '💳',
      color: '#ff00a2'
    } : {
      id: Math.random().toString(36).substr(2, 9),
      type: 'bank',
      label: this.selectedBank()?.name || 'Local Bank',
      subLabel: this.bankAccountNumber.length > 8 ? this.bankAccountNumber.replace(/.(?=.{4})/g, '*') : 'Node Active',
      icon: this.selectedBank()?.logo || '🏦',
      color: '#00fff2'
    };

    this.linkedAssets.update(assets => [newAsset, ...assets]);
    
    const grossTopup = 500;
    const fee = grossTopup * this.FEE_PERCENT;
    const netTopup = grossTopup - fee;

    this.currentBalanceSignal.update(b => b + netTopup);
    this.platformRevenue.update(r => r + fee);
    this.addTransaction('deposit', grossTopup, fee, netTopup, newAsset.label);

    this.txStatus.set('success');
    setTimeout(() => this.closeAddFunds(), 2000);
  }

  async finalizeWithdraw() {
    if (this.txStatus() === 'processing' || !this.selectedPayoutAsset()) return;
    if (this.withdrawAmountInput > this.currentBalanceSignal()) return;

    this.txStatus.set('processing');
    await new Promise(r => setTimeout(r, 2500));

    const gross = this.withdrawAmountInput;
    const fee = gross * this.FEE_PERCENT;
    const net = gross - fee;

    this.currentBalanceSignal.update(b => b - gross);
    this.platformRevenue.update(r => r + fee);
    this.addTransaction('withdrawal', gross, fee, net, this.selectedPayoutAsset()!.label);

    this.txStatus.set('success');
    setTimeout(() => this.closeWithdraw(), 2000);
  }

  async finalizeTransfer() {
    if (this.txStatus() === 'processing' || !this.transferTarget || !this.transferAmountInput) return;
    if (this.transferAmountInput > this.currentBalanceSignal()) return;

    this.txStatus.set('processing');
    await new Promise(r => setTimeout(r, 2500));

    const gross = this.transferAmountInput;
    const fee = gross * this.FEE_PERCENT;
    const net = gross - fee;

    this.currentBalanceSignal.update(b => b - gross);
    this.platformRevenue.update(r => r + fee);
    this.addTransaction('transfer', gross, fee, net, 'Peer Transfer', this.transferTarget);

    this.txStatus.set('success');
    setTimeout(() => this.closeTransfer(), 2000);
  }

  private addTransaction(type: 'deposit' | 'withdrawal' | 'transfer', gross: number, fee: number, net: number, label: string, target?: string) {
    const tx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      grossAmount: gross,
      fee,
      netAmount: net,
      currency: 'LUX',
      status: 'completed',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      assetLabel: label,
      targetHandle: target
    };
    this.transactions.update(txs => [tx, ...txs].slice(0, 30));
  }

  updateVisuals() {
    const isDark = this.isDarkMode();
    document.documentElement.style.setProperty('--glass-blur', `${this.blurValue()}px`);
    document.documentElement.style.setProperty('--glass-opacity', String(this.opacityValue()));
    document.documentElement.style.setProperty('--primary', this.accentHue());
    
    if (isDark) {
      document.documentElement.style.setProperty('--bg-color', '#050208');
      document.documentElement.style.setProperty('--text-color', '#ffffff');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(13, 2, 33, var(--glass-opacity))');
    } else {
      document.documentElement.style.setProperty('--bg-color', '#fdfaff');
      document.documentElement.style.setProperty('--text-color', '#0f172a');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(255, 255, 255, var(--glass-opacity))');
    }

    localStorage.setItem('xs_vcore_--glass-blur', this.blurValue().toString());
    localStorage.setItem('xs_vcore_--glass-opacity', this.opacityValue().toString());
    localStorage.setItem('xs_vcore_--primary', this.accentHue());
    localStorage.setItem('xs_vcore_theme_mode', isDark ? 'dark' : 'light');
  }

  resetVisuals() {
    this.blurValue.set(this.DEFAULT_SETTINGS.blur);
    this.opacityValue.set(this.DEFAULT_SETTINGS.opacity);
    this.accentHue.set(this.DEFAULT_SETTINGS.hue);
    this.isDarkMode.set(true);
    this.updateVisuals();
  }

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

  startEdit() {
    const p = this.userProfile();
    this.profileForm.patchValue({ alias: p?.alias || '', bio: p?.bio || '' });
    this.isEditing.set(true);
  }

  cancelEdit() { this.isEditing.set(false); }

  saveProfile() {
    const formVal = this.profileForm.value;
    const current = this.userProfile() || {};
    const updated = { ...current, ...formVal };
    this.userProfile.set(updated);
    localStorage.setItem('xs_user_profile', JSON.stringify(updated));
    this.isEditing.set(false);
  }

  logout() {
    localStorage.clear();
    window.location.reload();
  }

  loadUserProfile() {
    const saved = localStorage.getItem('xs_user_profile');
    if (saved) this.userProfile.set(JSON.parse(saved));
  }

  loadTabSettings() {
    const saved = localStorage.getItem('xs_tab_settings_profile');
    if (saved) {
       try { this.tabSettings.set(JSON.parse(saved)); } catch (e) { console.warn(e); }
    }
  }

  private loadPersistedSettings() {
    const savedBlur = localStorage.getItem('xs_vcore_--glass-blur');
    const savedOpacity = localStorage.getItem('xs_vcore_--glass-opacity');
    const savedHue = localStorage.getItem('xs_vcore_--primary');
    const savedTheme = localStorage.getItem('xs_vcore_theme_mode');
    if (savedBlur) this.blurValue.set(parseInt(savedBlur, 10));
    if (savedOpacity) this.opacityValue.set(parseFloat(savedOpacity));
    if (savedHue) this.accentHue.set(savedHue);
    if (savedTheme) this.isDarkMode.set(savedTheme === 'dark');
  }
}
