import { Component, signal, effect, OnInit, inject, computed, ChangeDetectionStrategy, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { AiService } from '../services/ai.service';
import { SubscriptionService } from '../services/subscription.service';
import { IndexedDbService, MediaRecord } from '../services/indexed-db.service';
import { AudioService } from '../services/audio.service';

declare var paypal: any;

type SubTab = 'profile' | 'wallet' | 'custom';
type MediaType = 'photo' | 'video';
type WalletAction = 'none' | 'send' | 'request' | 'link_bank' | 'add_funds';

interface MediaFile extends MediaRecord {
  // Inherits id, data, name, type, label from MediaRecord
}

interface UserProfile {
  alias: string;
  age: number;
  height: number;
  weight: number;
  bio: string;
  categories: string[];
  role: string;
  bodyType: string;
  endowment: string;
  lookingFor: string;
  relationshipStatus: string;
  hivStatus: string;
  photos: { id: number; name: string; type: 'photo' }[];
  systemVideos: { id: number; name: string; type: 'video'; label?: string }[];
  [key: string]: any;
}

interface PayPalTransaction {
  id: string;
  type: 'sent' | 'received' | 'added';
  counterparty: string;
  counterpartyAvatar: string;
  date: Date;
  amount: number;
  status: 'Completed' | 'Pending';
  description: string;
}

interface LinkedAccount {
  institution: string;
  detail: string;
  logo?: string;
}

interface VitalField {
  id: string;
  label: string;
  color: string;
  unit: string;
  options: number[];
  getValue: () => number;
  setValue: (val: number) => void;
}

@Component({
  selector: 'app-profile',
  imports: [CommonModule, FormsModule],
  providers: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(contextmenu)': '$event.preventDefault()'
  },
  template: `
    <!-- Account Privacy Shield -->
    <div class="fixed inset-0 z-[5000] bg-black/90 backdrop-blur-[60px] flex flex-col items-center justify-center transition-opacity duration-500 pointer-events-none"
         [class.opacity-0]="isWindowActive()"
         [class.opacity-100]="!isWindowActive()">
       <div class="w-24 h-24 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mb-6 shadow-[0_0_50px_var(--primary)]"></div>
       <p class="text-xs font-black uppercase tracking-[0.5em] text-white italic animate-pulse">Secure Protocol Active</p>
    </div>

    <!-- Modals -->
    @if (isDeleteConfirmOpen()) {
      <div class="fixed inset-0 z-[6000] flex items-center justify-center p-6 animate-fade-in">
        <div class="absolute inset-0 bg-red-950/40 backdrop-blur-xl" (click)="isDeleteConfirmOpen.set(false)"></div>
        <div class="w-full max-w-sm glass border border-red-500/40 rounded-[2rem] p-8 relative z-10 animate-modal-zoom shadow-[0_0_100px_rgba(255,0,0,0.3)] text-center">
           <div class="w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center mx-auto mb-6">
             <svg class="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
           </div>
           <h3 class="text-2xl font-black italic uppercase text-white tracking-tighter mb-2">Terminate?</h3>
           <p class="text-[10px] text-red-200/70 font-bold uppercase tracking-widest leading-relaxed mb-8">This action creates an irreversible void in the grid.</p>
           <div class="flex gap-3">
              <button (click)="isDeleteConfirmOpen.set(false); audioService.playClick()" class="flex-1 py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white transition-all">Cancel</button>
              <button (click)="deleteAccount()" class="flex-1 py-4 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-900/50 transition-all">Confirm</button>
           </div>
        </div>
      </div>
    }

    <!-- Media Viewer -->
    @if (activeMedia()) {
      <div class="fixed inset-0 z-[5500] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-fade-in" (click)="closeViewer()">
        <div class="relative w-full h-full max-w-5xl max-h-screen p-4 flex items-center justify-center">
           @if (viewType() === 'photo') {
             <img [src]="activeMedia()?.data" class="max-w-full max-h-full object-contain rounded-lg shadow-2xl">
           } @else {
             <video [src]="activeMedia()?.data" autoplay loop controls class="max-w-full max-h-full rounded-lg shadow-2xl"></video>
           }
           <button class="absolute top-6 right-6 text-white/50 hover:text-white text-4xl" (click)="closeViewer()">×</button>
        </div>
      </div>
    }

    <!-- Wallet Modals -->
    @if (activeWalletAction() !== 'none') {
      <div class="fixed inset-0 z-[5600] flex items-center justify-center p-4 animate-fade-in">
        <div class="absolute inset-0 bg-black/90 backdrop-blur-3xl" (click)="activeWalletAction.set('none')"></div>
        <div class="w-full max-w-lg glass border border-white/20 rounded-[3rem] p-8 relative z-10 animate-modal-zoom shadow-[0_0_100px_rgba(0,0,0,0.5)]">
          @if (activeWalletAction() === 'add_funds') {
            <h3 class="modal-header">Add Funds</h3>
            @if(isProcessing()) {
              <div class="py-12 flex flex-col items-center justify-center gap-6"><div class="w-16 h-16 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div><p class="modal-status-text">Processing...</p></div>
            } @else {
              <div class="space-y-6">
                <input type="number" [(ngModel)]="addFundsAmount" class="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-center text-4xl font-black italic text-white outline-none focus:border-[var(--primary)] shadow-inner">
                <div class="text-center text-xs font-bold uppercase tracking-widest text-white/40">Fee: {{ addFundsFee() | number:'1.2-2' }} USD</div>
                <div #paypalTopUpContainer></div>
                <button (click)="handleStripeTopUp()" class="w-full py-4 bg-blue-600 text-white rounded-xl font-bold uppercase tracking-widest">Pay with Card (Stripe)</button>
              </div>
            }
          }
          @if (activeWalletAction() === 'link_bank') {
            <h3 class="modal-header">Link Bank Account</h3>
            <p class="text-xs text-white/40 text-center uppercase tracking-widest mb-6">Powered by Gemini AI</p>
            @if(isProcessing()) {
              <div class="py-12 flex flex-col items-center justify-center gap-6"><div class="w-16 h-16 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div><p class="modal-status-text">Fetching Institutions...</p></div>
            } @else {
              <div class="space-y-3 max-h-80 overflow-y-auto no-scrollbar">
                @for(bank of bankList(); track bank.name) {
                  <button (click)="linkBankAccount(bank)" class="w-full p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-4 text-left hover:bg-white/10 transition-colors">
                    <span class="text-2xl">{{bank.logo}}</span>
                    <span class="font-bold text-white">{{bank.name}}</span>
                  </button>
                }
              </div>
            }
          }
        </div>
      </div>
    }

    <!-- Main Account Interface -->
    <div class="relative w-full min-h-full p-4 md:p-6 flex flex-col perspective-2000 overflow-hidden">
      
      <!-- Notification Toast -->
      @if (toastMessage()) {
        <div class="absolute top-6 left-1/2 -translate-x-1/2 z-[2000] px-6 py-3 bg-[var(--primary)] text-white font-black text-[10px] uppercase tracking-[0.3em] rounded-full shadow-[0_0_30px_var(--primary)] animate-fade-in-up">
          {{ toastMessage() }}
        </div>
      }

      <!-- Header -->
       <header class="sticky top-0 z-50 py-4 mb-6">
        <div class="max-w-3xl mx-auto glass rounded-full border border-white/10 p-2 flex items-center gap-4 backdrop-blur-3xl shadow-2xl">
          <div class="relative w-16 h-16 shrink-0">
             <div class="absolute inset-0 bg-gradient-to-tr from-red-500 via-yellow-400 to-blue-500 rounded-full blur-md animate-pulse"></div>
             <img [src]="profilePic()" class="relative w-full h-full rounded-full object-cover border-2 border-white/20 shadow-xl">
          </div>
          <div class="flex-1 min-w-0">
             <h2 class="text-2xl font-black italic uppercase tracking-tighter text-white truncate drop-shadow-md">{{ userProfile()?.alias || 'Unknown_Entity' }}</h2>
             <div class="flex items-center gap-2 mt-1">
                <span class="px-2 py-0.5 rounded-md bg-[var(--primary)]/20 border border-[var(--primary)]/30 text-[8px] font-black uppercase tracking-widest text-[var(--primary)]">{{ subscriptionService.tier() }}</span>
                <span class="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[8px] font-black uppercase tracking-widest text-white/50">{{ userProfile()?.role || 'Verse' }}</span>
                <span class="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[8px] font-black uppercase tracking-widest text-white/50">{{ userProfile()?.hivStatus || 'PrEP' }}</span>
             </div>
          </div>
        </div>
       </header>

      <!-- Sub-Navigation -->
      <nav class="mx-auto mb-8 max-w-md w-full relative z-50">
        <div class="flex justify-center gap-8 border-b border-white/10">
          @for (tab of subTabs; track tab.id) {
            <button 
              (click)="activeSubTab.set(tab.id); audioService.playClick()"
              class="relative py-4 text-[10px] font-black uppercase tracking-[0.2em] italic transition-colors"
              [class.text-white]="activeSubTab() === tab.id"
              [class.text-white/40]="activeSubTab() !== tab.id"
              [class.hover:text-white]="activeSubTab() !== tab.id"
            >
               {{ tab.label }}
               @if (activeSubTab() === tab.id) {
                 <div class="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-1 bg-gradient-to-r from-red-500 via-yellow-500 to-blue-500 rounded-full shadow-[0_0_15px_var(--primary)] animate-fade-in"></div>
               }
            </button>
          }
        </div>
      </nav>

      <!-- Content -->
      <div class="flex-1 flex items-start justify-center">
        <div class="w-full max-w-3xl relative">
          @if (activeSubTab() === 'profile') {
            <div class="animate-fade-in-up space-y-8">
              @if (isEditing()) {
                <div class="flex justify-center gap-4 sticky top-24 z-40 py-2">
                  <button (click)="cancelEdit()" class="px-8 py-3 bg-white/10 text-white font-black rounded-full uppercase text-xs tracking-widest italic">Cancel</button>
                  <button (click)="saveProfile()" class="px-8 py-3 bg-gradient-to-r from-red-500 to-yellow-500 text-white font-black rounded-full uppercase text-xs tracking-widest italic shadow-[0_0_20px_#ff00a2]">Save Changes</button>
                </div>
              } @else {
                 <div class="flex justify-center sticky top-24 z-40 py-2">
                  <button (click)="isEditing.set(true); audioService.playClick()" class="px-8 py-3 bg-white/10 text-white font-black rounded-full uppercase text-xs tracking-widest italic">Edit Profile</button>
                </div>
              }
              
              <!-- Bio Card -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                <h4 class="card-header">Bio</h4>
                @if (isEditing()) {
                  <textarea [(ngModel)]="editProfileData.bio" class="w-full bg-black/30 border border-white/10 rounded-xl p-4 text-white font-bold text-sm outline-none resize-none h-24 placeholder:text-white/20" placeholder="..."></textarea>
                } @else {
                  <p class="text-sm font-bold text-white/80 leading-relaxed uppercase italic">{{userProfile()?.bio || 'No bio yet.'}}</p>
                }
              </div>

              <!-- Stats Cards -->
              <div class="grid grid-cols-3 gap-4">
                @for (vital of numericFields; track vital.id) {
                  <div class="glass p-4 rounded-2xl border text-center" [style.borderColor]="vital.color + '44'">
                    <p class="text-xs font-black uppercase text-white/40 tracking-widest mb-2">{{vital.label}}</p>
                    @if (isEditing()) {
                      <select [ngModel]="vital.getValue()" (ngModelChange)="vital.setValue(+$event)" class="bg-transparent text-2xl font-black italic text-white outline-none text-center w-full appearance-none" [style.color]="vital.color">
                        @for(opt of vital.options; track opt) { <option [value]="opt" class="text-black">{{opt}}</option> }
                      </select>
                    } @else {
                      <p class="text-2xl font-black italic" [style.color]="vital.color">{{vital.getValue()}}</p>
                    }
                  </div>
                }
              </div>

              <!-- Attributes Card -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                <h4 class="card-header">Attributes</h4>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
                  @for (pref of prefDropdowns; track pref.id) {
                    <div class="bg-black/20 p-3 rounded-xl">
                       <p class="text-[9px] font-bold uppercase tracking-wider text-white/30 mb-1">{{ pref.label }}</p>
                       @if(isEditing()) {
                          <select [(ngModel)]="editProfileData[pref.id]" class="bg-transparent text-xs font-black uppercase italic text-white outline-none w-full appearance-none truncate">
                             @for(opt of pref.options; track opt) { <option [value]="opt" class="text-black">{{opt}}</option> }
                          </select>
                       } @else {
                          <p class="text-xs font-black uppercase italic text-white truncate">{{ userProfile()?.[pref.id] || '-' }}</p>
                       }
                    </div>
                  }
                </div>
              </div>

              <!-- Categories (Tag Cloud) -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                 <h4 class="card-header">Classifications</h4>
                 @if (isEditing()) {
                    <input [(ngModel)]="categorySearch" placeholder="Search Tags..." class="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-white/20 outline-none focus:border-[var(--accent)] mb-4">
                    <div class="flex flex-wrap gap-2 max-h-48 overflow-y-auto no-scrollbar p-1">
                       @for (cat of filteredCategories(); track cat) {
                          <button (click)="toggleCategory(cat)" 
                                  class="px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider border transition-all"
                                  [class.bg-gradient-to-r]="hasCategory(cat)" [class.from-red-500]="hasCategory(cat)" [class.to-yellow-500]="hasCategory(cat)"
                                  [class.text-white]="hasCategory(cat)" [class.border-transparent]="hasCategory(cat)"
                                  [class.bg-white/5]="!hasCategory(cat)" [class.text-white/50]="!hasCategory(cat)" [class.border-white/10]="!hasCategory(cat)">
                             {{ cat }}
                          </button>
                       }
                    </div>
                 } @else {
                    <div class="flex flex-wrap gap-2">
                       @for (cat of userCategories(); track cat) {
                          <span class="px-3 py-1.5 rounded-full bg-gradient-to-r from-red-500/20 to-yellow-500/20 border border-yellow-500/30 text-yellow-300 text-[9px] font-black uppercase tracking-wider">{{ cat }}</span>
                       }
                       @if (userCategories().length === 0) { <span class="text-[9px] text-white/20 italic">No tags selected.</span> }
                    </div>
                 }
              </div>
              
              <!-- Media Archives -->
                <div class="glass p-6 rounded-3xl border border-white/10">
                    <div class="flex justify-between items-center mb-4">
                        <h4 class="card-header !mb-0">Media Archives</h4>
                        @if (isEditing()) {
                            <div class="flex gap-4">
                                <span class="text-[9px] font-black uppercase text-white/40">Photos: {{ photoUploads().length }} / {{ subscriptionService.photoLimit() }}</span>
                                <span class="text-[9px] font-black uppercase text-white/40">Videos: {{ systemVideos().length }} / {{ subscriptionService.videoLimit() }}</span>
                            </div>
                        }
                    </div>
                    
                    <h5 class="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 italic mb-3">Photos</h5>
                    <div class="grid grid-cols-3 md:grid-cols-5 gap-3 mb-6">
                        @for (photo of photoUploads(); track photo.id; let i = $index) {
                            <div (click)="openViewer(photo)" class="aspect-square bg-black rounded-lg overflow-hidden relative group cursor-pointer border border-white/10 hover:border-[var(--primary)] transition-all">
                                <img [src]="photo.data" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity">
                                @if (isEditing()) {
                                    <button (click)="$event.stopPropagation(); removeMedia('photo', i)" class="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full text-white flex items-center justify-center text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                                }
                            </div>
                        }
                        @if (isEditing() && photoUploads().length < subscriptionService.photoLimit()) {
                            <button (click)="photoInput.click()" class="aspect-square bg-white/5 border border-dashed border-white/20 rounded-lg flex items-center justify-center text-white/20 hover:text-white hover:bg-white/10 transition-all">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="2"></path></svg>
                            </button>
                            <input #photoInput type="file" (change)="onMediaFileSelected($event, 'photo')" accept="image/*" class="hidden">
                        }
                    </div>

                    <h5 class="text-[10px] font-black uppercase tracking-[0.2em] text-white/40 italic mb-3">Videos</h5>
                    <div class="grid grid-cols-3 md:grid-cols-5 gap-3">
                         @for (video of systemVideos(); track video.id; let i = $index) {
                            <div (click)="openViewer(video)" class="aspect-square bg-black rounded-lg overflow-hidden relative group cursor-pointer border border-white/10 hover:border-[var(--primary)] transition-all">
                                <video [src]="video.data" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"></video>
                                <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <svg class="w-6 h-6 text-white/50" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                                </div>
                                @if (isEditing()) {
                                    <button (click)="$event.stopPropagation(); removeMedia('video', i)" class="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full text-white flex items-center justify-center text-[8px] opacity-0 group-hover:opacity-100 transition-opacity">×</button>
                                }
                            </div>
                        }
                        @if (isEditing() && systemVideos().length < subscriptionService.videoLimit()) {
                            <button (click)="videoInput.click()" class="aspect-square bg-white/5 border border-dashed border-white/20 rounded-lg flex items-center justify-center text-white/20 hover:text-white hover:bg-white/10 transition-all">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="2"></path></svg>
                            </button>
                            <input #videoInput type="file" (change)="onMediaFileSelected($event, 'video')" accept="video/*" class="hidden">
                        }
                    </div>
                </div>
            </div>
          }
          @if (activeSubTab() === 'wallet') {
            <div class="animate-fade-in-up space-y-8">
              <!-- Balance Card -->
              <div class="bg-gradient-to-br from-indigo-900 via-pink-900 to-orange-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl border border-white/10 group">
                  <div class="absolute -top-10 -right-10 w-48 h-48 border-8 border-white/10 rounded-full opacity-50 animate-pulse"></div>
                  <h2 class="text-6xl font-black italic text-white tracking-tighter drop-shadow-lg">{{ payPalBalance() | number:'1.2-2' }} <span class="text-2xl opacity-60">USD</span></h2>
                  <p class="text-sm font-black uppercase tracking-[0.4em] text-white/60 italic mt-2">Available Balance</p>
                  <div class="mt-8 flex gap-3">
                    <button (click)="openWalletAction('add_funds')" class="flex-1 py-3 bg-white text-black font-black uppercase text-[10px] tracking-widest rounded-xl hover:bg-gray-200 transition-colors shadow-lg">Add Funds</button>
                    <button (click)="openWalletAction('send')" class="flex-1 py-3 bg-white/10 text-white font-black uppercase text-[10px] tracking-widest rounded-xl hover:bg-white/20 transition-colors shadow-lg border border-white/10">Send</button>
                  </div>
              </div>

              <!-- Linked Accounts -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                <h4 class="card-header">Funding Sources</h4>
                <div class="space-y-3">
                  @for (account of linkedAccounts(); track $index) {
                     <div class="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                        <div class="flex items-center gap-4">
                           <div class="w-10 h-10 rounded-lg bg-black/40 flex items-center justify-center text-xl font-black border border-white/10">
                              {{ account.logo }}
                           </div>
                           <div>
                              <p class="text-sm font-black uppercase italic text-white">{{ account.institution }}</p>
                              <p class="text-[8px] font-bold uppercase tracking-wider text-white/40">{{ account.detail }}</p>
                           </div>
                        </div>
                        <button (click)="unlinkAccount($index)" class="px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-[8px] font-black uppercase tracking-widest hover:bg-red-500/20">Unlink</button>
                     </div>
                  }
                   <button (click)="openWalletAction('link_bank')" class="w-full p-4 text-center bg-white/5 border-2 border-dashed border-white/10 rounded-2xl text-white/40 text-xs font-black uppercase tracking-widest hover:bg-white/10 hover:border-white/20 transition-all">
                     + Link Bank Account
                   </button>
                </div>
              </div>

              <!-- Recent Activity -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                <h4 class="card-header">Recent Transactions</h4>
                <div class="space-y-3">
                  @for (tx of recentTransactions(); track tx.id) {
                     <div class="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                        <div class="flex items-center gap-3">
                           <div class="w-8 h-8 rounded-lg bg-black/40 flex items-center justify-center text-sm font-black border" [class.border-green-500/30]="tx.amount > 0" [class.border-red-500/30]="tx.amount < 0">
                              {{ tx.type === 'received' || tx.type === 'added' ? '↓' : '↑' }}
                           </div>
                           <div>
                              <p class="text-[10px] font-black uppercase italic text-white">{{ tx.counterparty }}</p>
                              <p class="text-[7px] font-bold uppercase tracking-wider text-white/30">{{ tx.date | date:'short' }}</p>
                           </div>
                        </div>
                        <span class="text-xs font-black italic" [class.text-green-400]="tx.amount > 0" [class.text-red-500]="tx.amount < 0">
                           {{ tx.amount > 0 ? '+' : '' }}{{ tx.amount | number:'1.2-2' }}
                        </span>
                     </div>
                  }
                </div>
              </div>
            </div>
          }
          @if (activeSubTab() === 'custom') {
            <div class="animate-fade-in-up space-y-8">
              <!-- V-Core Matrix -->
              <div class="glass p-6 rounded-3xl border border-white/10">
                <h4 class="card-header">V-Core Matrix</h4>
                <div class="grid md:grid-cols-2 gap-x-8 gap-y-6">
                  <!-- Glassmorphism Engine -->
                  <div>
                    <h5 class="setting-subheader">Glassmorphism</h5>
                    <div class="setting-item">
                      <label class="setting-label">Blur Strength: {{ uiSettings().blur }}px</label>
                      <input type="range" min="0" max="120" step="1" [value]="uiSettings().blur" (input)="updateUI('blur', $event)" class="setting-slider">
                    </div>
                    <div class="setting-item">
                      <label class="setting-label">Glass Opacity: {{ uiSettings().opacity | number:'1.2-2' }}</label>
                      <input type="range" min="0" max="1" step="0.05" [value]="uiSettings().opacity" (input)="updateUI('opacity', $event)" class="setting-slider">
                    </div>
                  </div>
                  <!-- Chromatic Filters -->
                  <div>
                    <h5 class="setting-subheader">Chromatic Filters</h5>
                    <div class="setting-item">
                      <label class="setting-label">Brightness: {{ uiSettings().brightness | number:'1.2-2' }}</label>
                      <input type="range" min="0.5" max="1.5" step="0.05" [value]="uiSettings().brightness" (input)="updateUI('brightness', $event)" class="setting-slider">
                    </div>
                     <div class="setting-item">
                      <label class="setting-label">Contrast: {{ uiSettings().contrast | number:'1.2-2' }}</label>
                      <input type="range" min="0.5" max="2" step="0.05" [value]="uiSettings().contrast" (input)="updateUI('contrast', $event)" class="setting-slider">
                    </div>
                    <div class="setting-item">
                      <label class="setting-label">Saturation: {{ uiSettings().saturation | number:'1.2-2' }}</label>
                      <input type="range" min="0" max="2" step="0.1" [value]="uiSettings().saturation" (input)="updateUI('saturation', $event)" class="setting-slider">
                    </div>
                  </div>
                  <!-- Typography Hub -->
                   <div>
                    <h5 class="setting-subheader">Typography</h5>
                    <div class="flex gap-2">
                       @for(font of ['System', 'Mono', 'Cursive']; track font) {
                          <button (click)="updateUI('font', font)" class="flex-1 py-3 border rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors"
                                  [class.bg-white]="uiSettings().font === font"
                                  [class.text-black]="uiSettings().font === font"
                                  [class.border-transparent]="uiSettings().font === font"
                                  [class.bg-white/5]="uiSettings().font !== font"
                                  [class.border-white/10]="uiSettings().font !== font"
                                  [class.text-white/60]="uiSettings().font !== font"
                                  [class.font-mono]="font === 'Mono'"
                                  [class.font-cursive]="font === 'Cursive'">
                             {{ font }}
                          </button>
                       }
                    </div>
                  </div>
                  <!-- Theme Selector -->
                  <div>
                     <h5 class="setting-subheader">Primary Hue</h5>
                     <div class="grid grid-cols-6 gap-2">
                      @for(h of hueOptions; track h) {
                        <button (click)="updateUI('hue', h)" class="h-10 rounded-lg border-2 transition-all hover:scale-110" [style.backgroundColor]="h" [style.borderColor]="uiSettings().hue === h ? 'white' : 'transparent'"></button>
                      }
                    </div>
                  </div>
                </div>
              </div>

              <!-- Connectivity Hub -->
              <div class="glass p-6 rounded-3xl border border-blue-500/30">
                <h4 class="card-header text-blue-400">Connectivity</h4>
                <div class="setting-item">
                  <div class="flex items-center justify-between p-4 bg-black/30 rounded-xl">
                    <div>
                      <p class="text-sm font-black uppercase italic text-white">Push Notifications</p>
                      <p class="text-[9px] font-bold uppercase tracking-wider" 
                         [class.text-green-400]="notificationPermission() === 'granted'"
                         [class.text-red-400]="notificationPermission() === 'denied'"
                         [class.text-yellow-400]="notificationPermission() === 'default'">
                         Status: {{ notificationPermission() }}
                      </p>
                    </div>
                    @if (pushSupported() && notificationPermission() === 'default') {
                      <button (click)="subscribeToNotifications()" class="px-6 py-3 bg-blue-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest italic hover:bg-blue-500 transition-colors">
                        Enable
                      </button>
                    }
                  </div>
                </div>
                <div class="setting-item">
                    <div class="flex items-center justify-between p-4 bg-black/30 rounded-xl">
                      <div>
                        <p class="text-sm font-black uppercase italic text-white">Interface Sounds</p>
                        <p class="text-[9px] font-bold uppercase tracking-wider"
                           [class.text-green-400]="audioService.soundEnabled()"
                           [class.text-red-400]="!audioService.soundEnabled()">
                           Status: {{ audioService.soundEnabled() ? 'Enabled' : 'Disabled' }}
                        </p>
                      </div>
                      <button (click)="audioService.toggleSound()" class="px-6 py-3 bg-white/10 text-white rounded-full text-[9px] font-black uppercase tracking-widest italic hover:bg-white/20 transition-colors">
                        Toggle
                      </button>
                    </div>
                </div>
              </div>

              <!-- Data Ledger -->
              <div class="glass p-6 rounded-3xl border border-yellow-500/30">
                <h4 class="card-header text-yellow-500">Data Ledger</h4>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                   <button (click)="clearCache()" class="setting-action-btn">Clear Local Cache</button>
                   <button (click)="exportData()" class="setting-action-btn">Export User Data</button>
                   <button (click)="resetUiSettings()" class="setting-action-btn border-yellow-500/40 text-yellow-400 hover:bg-yellow-500/10">Reset UI Settings</button>
                </div>
              </div>

              <!-- Danger Zone -->
              <div class="glass p-6 rounded-3xl border border-red-500/30">
                <h4 class="card-header text-red-500">Danger Zone</h4>
                <button (click)="isDeleteConfirmOpen.set(true); audioService.playDeny()" class="w-full py-4 bg-red-500/10 text-red-400 font-black rounded-2xl uppercase text-xs tracking-widest italic hover:bg-red-500/20 transition-colors">Terminate Account</button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .glass { background: rgba(255, 255, 255, 0.03); }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .card-header { @apply text-xs font-black uppercase tracking-[0.3em] text-white/30 italic mb-4; }
    .setting-label { @apply block text-xs font-black uppercase tracking-widest text-white/50 mb-2 italic; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in-up { animation: fadeInUp 0.5s ease-out forwards; }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.9) translateY(40px); filter: blur(20px); } to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); } }
    .animate-modal-zoom { animation: modalZoom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .modal-header { @apply text-2xl font-black italic uppercase text-white tracking-tighter mb-6 text-center; }
    .modal-status-text { @apply text-xs font-black uppercase tracking-[0.4em] text-white/50 italic; }
    .setting-subheader { @apply text-[10px] font-black uppercase tracking-[0.3em] text-white/40 italic mb-3; }
    .setting-item { @apply mb-4; }
    .setting-slider { @apply w-full accent-[var(--primary)] h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer; }
    .setting-action-btn { @apply w-full py-4 bg-white/5 border border-white/10 rounded-xl text-xs font-black uppercase text-white/80 tracking-widest italic hover:bg-white/10 transition-colors; }
  `]
})
export class ProfileComponent implements OnInit, AfterViewInit {
  private route: ActivatedRoute = inject(ActivatedRoute);
  private aiService: AiService = inject(AiService);
  sanitizer = inject(DomSanitizer);
  router: Router = inject(Router);
  subscriptionService = inject(SubscriptionService);
  private indexedDbService = inject(IndexedDbService);
  audioService = inject(AudioService);

  toastMessage = signal<string | null>(null);
  isWindowActive = signal(true);
  isDeleteConfirmOpen = signal(false);

  // Push Notification properties
  private readonly VAPID_PUBLIC_KEY = 'BPhg_xR-2F_yZ6sZftT_4o-gS8z8-wJ3E9p_tX_yZqA-8Q...'; // IMPORTANT: Replace with your actual VAPID public key
  pushSupported = signal(false);
  notificationPermission = signal<NotificationPermission>('default');

  // Wallet Logic
  activeWalletAction = signal<WalletAction>('none');
  payPalBalance = signal<number>(parseFloat(localStorage.getItem('xs_paypal_balance') || '2450.75'));
  recentTransactions = signal<PayPalTransaction[]>([]);
  linkedAccounts = signal<LinkedAccount[]>([]);
  isProcessing = signal(false);
  bankList = signal<{name: string, logo: string}[]>([]);
  addFundsAmount = signal<number>(50);
  addFundsFee = computed(() => this.addFundsAmount() * 0.03 + 0.5);
  
  activeSubTab = signal<SubTab>('profile');
  isEditing = signal(false);
  
  activeMedia = signal<MediaFile | null>(null);
  viewType = signal<MediaType>('photo');

  userProfile = signal<UserProfile | null>(null);
  editProfileData: Partial<UserProfile> = {};
  categorySearch = '';
  
  photoUploads = signal<MediaFile[]>([]);
  systemVideos = signal<MediaFile[]>([]);

  privacySettings = signal({
    stealth: localStorage.getItem('xs_privacy_stealth') === 'true',
    online: localStorage.getItem('xs_privacy_online') !== 'false'
  });

  uiSettings = signal({
    blur: 32,
    opacity: 0.65,
    hue: '#ff00a2',
    saturation: 1,
    brightness: 1,
    contrast: 1,
    font: 'System',
  });

  hueOptions = ['#ff00a2', '#9d00ff', '#00fff2', '#00ffa3', '#ffcc00', '#ff4d00'];
  
  subTabs = [
    { id: 'profile' as SubTab, label: 'Profile' },
    { id: 'wallet' as SubTab, label: 'Wallet' },
    { id: 'custom' as SubTab, label: 'Customize' }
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

  numericFields: VitalField[] = [
    { id: 'age', label: 'Age', color: '#ff00a2', unit: 'Y', options: Array.from({ length: 82 }, (_, i) => i + 18), getValue: () => this.isEditing() ? this.editProfileData.age! : (this.userProfile()?.['age'] || 0), setValue: (val) => this.editProfileData.age = +val },
    { id: 'height', label: 'Height', color: '#00fff2', unit: 'CM', options: Array.from({ length: 101 }, (_, i) => i + 140), getValue: () => this.isEditing() ? this.editProfileData.height! : (this.userProfile()?.['height'] || 0), setValue: (val) => this.editProfileData.height = +val },
    { id: 'weight', label: 'Weight', color: '#ffcc00', unit: 'KG', options: Array.from({ length: 121 }, (_, i) => i + 40), getValue: () => this.isEditing() ? this.editProfileData.weight! : (this.userProfile()?.['weight'] || 0), setValue: (val) => this.editProfileData.weight = +val }
  ];

  prefDropdowns = [
    { id: 'role', label: 'Role', options: ['Top', 'Verse', 'Bottom', 'Verse Top', 'Verse Bottom', 'Side'] },
    { id: 'bodyType', label: 'Body Type', options: ['Slim', 'Athletic', 'Average', 'Muscle', 'Stocky', 'Bear', 'Chub'] },
    { id: 'endowment', label: 'Endowment', options: ['Compact', 'Average', 'Large', 'Huge', 'Monster'] },
    { id: 'lookingFor', label: 'Looking For', options: ['Chat', 'Dates', 'Friends', 'Hook Ups', 'Networking', 'Relationship', 'Right Now'] },
    { id: 'relationshipStatus', label: 'Status', options: ['Single', 'In Relationship', 'Married', 'Open Relationship', 'Poly'] },
    { id: 'hivStatus', label: 'Health', options: ['Negative', 'Negative (PrEP)', 'Undetectable', 'Positive', 'Untested'] }
  ];

  mouseX = signal(0);
  mouseY = signal(0);

  @ViewChild('paypalTopUpContainer', { static: false }) paypalTopUpContainer?: ElementRef;
  
  profilePic = computed(() => {
    if (this.photoUploads().length > 0) return this.photoUploads()[0].data;
    return 'https://picsum.photos/seed/xs_profile/600/600';
  });
  userCategories = computed(() => this.userProfile()?.['categories'] || []);
  profileMedia = computed(() => this.photoUploads().length > 0 ? this.photoUploads()[0] : null);
  
  filteredCategories = computed(() => {
     const search = this.categorySearch.toLowerCase();
     return this.availableCategories.filter(c => c.toLowerCase().includes(search));
  });

  constructor() {
     effect(() => {
      if(this.activeWalletAction() === 'add_funds' && this.paypalTopUpContainer?.nativeElement) {
        this.renderPayPalButtons();
      }
    });
  }
  
  ngAfterViewInit() {
    // Initial render if the tab is already active
    if(this.activeWalletAction() === 'add_funds') {
      this.renderPayPalButtons();
    }
  }

  ngOnInit() {
    this.loadProfile();
    this.loadMedia();
    this.loadWalletData();
    
    this.route.queryParams.subscribe(params => {
      const tab = params['tab'];
      if (tab && ['profile', 'wallet', 'custom'].includes(tab)) {
        this.activeSubTab.set(tab as SubTab);
      }
    });

    window.addEventListener('blur', () => this.isWindowActive.set(false));
    window.addEventListener('focus', () => this.isWindowActive.set(true));

    this.pushSupported.set('serviceWorker' in navigator && 'PushManager' in window);
    if (this.pushSupported()) {
        this.notificationPermission.set(Notification.permission);
    }
  }
  
  async loadProfile() {
    const savedProfile = localStorage.getItem('xs_user_profile');
    if (savedProfile) {
      this.userProfile.set(JSON.parse(savedProfile));
    }
  }

  async loadMedia() {
    const profile = this.userProfile();
    if (profile && profile['photos'] && profile['photos'].length > 0) {
      const mediaPromises = profile['photos'].map((meta: any) => this.indexedDbService.getMedia(meta.id));
      const photos = (await Promise.all(mediaPromises)).filter(p => p) as MediaFile[];
      this.photoUploads.set(photos);
    }
     if (profile && profile['systemVideos'] && profile['systemVideos'].length > 0) {
      const mediaPromises = profile['systemVideos'].map((meta: any) => this.indexedDbService.getMedia(meta.id));
      const videos = (await Promise.all(mediaPromises)).filter(v => v) as MediaFile[];
      this.systemVideos.set(videos);
    }
  }
  
  loadWalletData() {
    const linked = localStorage.getItem('xs_linked_accounts');
    if (linked) this.linkedAccounts.set(JSON.parse(linked));
    
    this.recentTransactions.set([
      {id: '1', type: 'received', counterparty: 'Signal_42', counterpartyAvatar: 'https://picsum.photos/seed/42/100', date: new Date(Date.now() - 3600000), amount: 50.00, status: 'Completed', description: 'For the vibes'},
      {id: '2', type: 'sent', counterparty: 'Signal_12', counterpartyAvatar: 'https://picsum.photos/seed/12/100', date: new Date(Date.now() - 86400000 * 2), amount: -20.00, status: 'Completed', description: 'Drinks'},
      {id: '3', type: 'added', counterparty: 'Chase Bank', counterpartyAvatar: '🏦', date: new Date(Date.now() - 86400000 * 5), amount: 500.00, status: 'Completed', description: 'Funds added'},
    ]);
  }

  cancelEdit() {
    this.isEditing.set(false);
    this.editProfileData = {};
    this.audioService.playClick();
  }

  async saveProfile() {
    this.userProfile.set({ ...this.userProfile(), ...this.editProfileData } as UserProfile);
    localStorage.setItem('xs_user_profile', JSON.stringify(this.userProfile()));
    this.isEditing.set(false);
    this.showToast('Profile Updated');
    this.audioService.playConfirm();
  }
  
  onMouseMove(e: MouseEvent) { this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100); }
  onTouchMove(e: TouchEvent) { if (e.touches[0]) { this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100); } }

  async onMediaFileSelected(event: any, type: MediaType) {
    this.audioService.playClick();
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'photo' && this.photoUploads().length >= this.subscriptionService.photoLimit()) { this.showToast('Photo limit reached'); return; }
    if (type === 'video' && this.systemVideos().length >= this.subscriptionService.videoLimit()) { this.showToast('Video limit reached'); return; }

    const reader = new FileReader();
    reader.onload = async (e: any) => {
      const mediaData = e.target.result;
      const mediaItem = { data: mediaData, name: file.name, type };
      
      const id = await this.indexedDbService.addMedia(mediaItem);
      const newMediaFile = { ...mediaItem, id };

      if (type === 'photo') this.photoUploads.update(p => [...p, newMediaFile]);
      else this.systemVideos.update(v => [...v, newMediaFile]);
      
      this.updateProfileMediaLinks();
    };
    reader.readAsDataURL(file);
  }

  async removeMedia(type: MediaType, index: number) {
    this.audioService.playDeny();
    if (type === 'photo') {
      const media = this.photoUploads()[index];
      if (media.id) await this.indexedDbService.deleteMedia(media.id);
      this.photoUploads.update(p => p.filter((_, i) => i !== index));
    } else {
      const media = this.systemVideos()[index];
      if (media.id) await this.indexedDbService.deleteMedia(media.id);
      this.systemVideos.update(v => v.filter((_, i) => i !== index));
    }
    this.updateProfileMediaLinks();
  }
  
  updateProfileMediaLinks() {
    const photoMetadata = this.photoUploads().map(p => ({ id: p.id, name: p.name, type: p.type }));
    const videoMetadata = this.systemVideos().map(v => ({ id: v.id, name: v.name, type: v.type, label: v.label }));
    this.editProfileData.photos = photoMetadata;
    this.editProfileData.systemVideos = videoMetadata;
  }

  openViewer(media: MediaFile | null) { if (media) { this.activeMedia.set(media); this.viewType.set(media.type); } }
  closeViewer() { this.activeMedia.set(null); }
  
  togglePrivacy(setting: string, event: Event) {
    event.preventDefault();
    const key = 'xs_privacy_' + setting;
    const currentValue = localStorage.getItem(key) === 'true';
    localStorage.setItem(key, String(!currentValue));
    this.privacySettings.update(s => ({...s, [setting]: !currentValue}));
  }

  updateUI(key: string, value: any) {
    if (event && event.target) {
      value = (event.target as HTMLInputElement).value;
    }
    this.uiSettings.update(s => ({...s, [key]: value}));
    
    let propName = '--app-' + key;
    let propValue = String(value);

    switch(key) {
        case 'blur': propName = '--glass-blur'; propValue += 'px'; break;
        case 'opacity': propName = '--glass-opacity'; break;
        case 'hue': propName = '--primary'; break;
        case 'font': propName = '--font-main'; break;
    }

    if (key !== 'font') {
      document.documentElement.style.setProperty(propName, propValue);
    } else {
      let fontStack = "'Inter', sans-serif";
      if (value === 'Mono') fontStack = "'JetBrains Mono', monospace";
      if (value === 'Cursive') fontStack = "'Great Vibes', cursive";
      document.body.style.fontFamily = fontStack;
    }
    localStorage.setItem('xs_vcore_' + propName, String(value));
    this.audioService.playClick();
  }

  hasCategory(cat: string) { return this.editProfileData.categories?.includes(cat); }
  toggleCategory(cat: string) {
    const current = this.editProfileData.categories || [];
    if (current.includes(cat)) {
      this.editProfileData.categories = current.filter((c: string) => c !== cat);
    } else {
      this.editProfileData.categories = [...current, cat];
    }
    this.audioService.playClick();
  }

  showToast(message: string) { this.toastMessage.set(message); setTimeout(() => this.toastMessage.set(null), 2500); }
  
  deleteAccount() {
    this.audioService.playDeny();
    localStorage.clear();
    window.location.reload();
  }

  async openWalletAction(action: WalletAction) {
    this.audioService.playClick();
    this.activeWalletAction.set(action);
    if(action === 'link_bank') {
      this.isProcessing.set(true);
      this.bankList.set([]);
      const banks = await this.aiService.getBankList('the USA');
      this.bankList.set(banks);
      this.isProcessing.set(false);
    }
  }

  async linkBankAccount(bank: {name: string, logo: string}) {
    this.audioService.playClick();
    this.isProcessing.set(true);
    await new Promise(r => setTimeout(r, 1500)); // Simulate linking
    const newAccount: LinkedAccount = {
      institution: bank.name,
      detail: '**** **** **** ' + Math.floor(1000 + Math.random() * 9000),
      logo: bank.logo
    };
    this.linkedAccounts.update(accs => [...accs, newAccount]);
    localStorage.setItem('xs_linked_accounts', JSON.stringify(this.linkedAccounts()));
    this.isProcessing.set(false);
    this.activeWalletAction.set('none');
    this.showToast(`${bank.name} Linked`);
  }

  unlinkAccount(index: number) {
    this.audioService.playDeny();
    this.linkedAccounts.update(accs => accs.filter((_, i) => i !== index));
    localStorage.setItem('xs_linked_accounts', JSON.stringify(this.linkedAccounts()));
    this.showToast('Account Unlinked');
  }

  handleStripeTopUp() {
    this.isProcessing.set(true);
    setTimeout(() => {
      this.payPalBalance.update(b => b + this.addFundsAmount());
      localStorage.setItem('xs_paypal_balance', this.payPalBalance().toString());
      this.isProcessing.set(false);
      this.activeWalletAction.set('none');
      this.showToast('Funds Added via Stripe');
      this.audioService.playConfirm();
    }, 2000);
  }

  renderPayPalButtons() {
    if (typeof paypal === 'undefined' || !this.paypalTopUpContainer) return;
    this.paypalTopUpContainer.nativeElement.innerHTML = '';
    paypal.Buttons({
      createOrder: (data: any, actions: any) => actions.order.create({
        purchase_units: [{ amount: { value: this.addFundsAmount().toFixed(2) } }]
      }),
      onApprove: async (data: any, actions: any) => {
        this.isProcessing.set(true);
        await actions.order.capture();
        this.payPalBalance.update(b => b + this.addFundsAmount());
        localStorage.setItem('xs_paypal_balance', this.payPalBalance().toString());
        this.isProcessing.set(false);
        this.activeWalletAction.set('none');
        this.showToast('Funds Added via PayPal');
        this.audioService.playConfirm();
      }
    }).render(this.paypalTopUpContainer.nativeElement);
  }

  private urlB64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async subscribeToNotifications() {
    if (!this.pushSupported()) {
      this.showToast('Push notifications not supported.');
      return;
    }

    let currentPermission = this.notificationPermission();
    if (currentPermission === 'granted') {
      this.showToast('Notifications are already enabled.');
      return;
    }
    if (currentPermission === 'denied') {
      this.showToast('Notification permission was denied.');
      return;
    }
    
    currentPermission = await Notification.requestPermission();
    this.notificationPermission.set(currentPermission);
    
    if (currentPermission !== 'granted') {
      this.showToast('Notification permission was not granted.');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlB64ToUint8Array(this.VAPID_PUBLIC_KEY)
      });

      // In a real app, you would send this to your server
      console.log('Push Subscription successful:', subscription);
      this.showToast('Push Notifications Enabled!');
      this.audioService.playConfirm();

    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      this.showToast('Failed to enable notifications.');
      this.audioService.playDeny();
    }
  }

  clearCache() { this.audioService.playConfirm(); this.showToast('Cache Cleared (Simulated)'); }
  exportData() { this.audioService.playConfirm(); this.showToast('Data Exported (Simulated)'); }
  resetUiSettings() { this.audioService.playConfirm(); this.showToast('UI Settings Reset (Simulated)'); }
}
