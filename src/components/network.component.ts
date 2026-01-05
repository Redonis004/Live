
import { Component, signal, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AiService } from '../services/ai.service';

type NetworkTab = 'nearby' | 'looking' | 'matches' | 'friends';

interface NetworkUser {
  id: number;
  name: string;
  distance: number;
  locationName: string;
  online: boolean;
  status: string;
  tag: string;
  vibe: string;
  isAnalyzing: boolean;
  matchScore: number;
  relationship: string;
  mutuals: number;
  interests: string[];
  bio: string;
  isFavorited?: boolean;
  isBuddy?: boolean;
  oinks: number;
  verified: boolean;
  likedMe: boolean; 
}

@Component({
  selector: 'app-network',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="px-6 pt-6 pb-32 overflow-x-hidden min-h-screen selection:bg-[var(--primary)]/30">
      
      <!-- Discovery Header -->
      <div class="flex flex-col gap-6 mb-8">
        <div class="flex justify-between items-start">
          <div class="min-w-0 flex-1">
            <h2 class="text-5xl font-black uppercase tracking-tighter leading-none truncate italic bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/40">Discovery</h2>
            <div class="flex items-center gap-3 mt-3">
              <div class="w-2 h-2 rounded-full bg-[var(--primary)] animate-ping"></div>
              <p class="text-[var(--accent)] text-[10px] font-black uppercase tracking-[0.4em] italic drop-shadow-[0_0_8px_var(--primary)]">
                {{ displaySubtext() }}
              </p>
            </div>
          </div>
          <div class="flex gap-3">
            <button (click)="isSettingsOpen.set(true)" class="flex-none w-14 h-14 bg-white/5 backdrop-blur-3xl rounded-[1.5rem] flex items-center justify-center border border-white/10 shadow-2xl active:scale-90 transition-all hover:border-[var(--primary)]/50 group">
              <svg class="w-6 h-6 text-gray-500 group-hover:text-[var(--primary)] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" stroke-width="2.5"></path><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" stroke-width="2.5"></path></svg>
            </button>
          </div>
        </div>

        <!-- Neural Search -->
        <div class="relative group">
          <input 
            [(ngModel)]="searchQuery" 
            placeholder="Search signals..."
            class="w-full bg-white/5 border border-white/10 rounded-[2rem] px-8 py-5 text-sm font-bold text-white outline-none focus:border-[var(--accent)]/50 transition-all backdrop-blur-2xl shadow-inner group-hover:bg-white/10 italic"
          >
          <div class="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none opacity-40">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke-width="3"></path></svg>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs - Zero Scroll Fit -->
      <div class="flex p-1 bg-black/60 backdrop-blur-[50px] rounded-[2.5rem] border border-white/10 mb-10 sticky top-4 z-[50] shadow-[0_30px_70px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
        @for (tab of tabs; track tab.id) {
          <button 
            (click)="activeTab.set(tab.id)"
            class="flex-1 py-4 rounded-[2rem] text-[8px] font-black uppercase tracking-[0.1em] transition-all duration-700 relative group overflow-hidden"
            [class.text-white]="activeTab() === tab.id"
            [class.text-gray-500]="activeTab() !== tab.id"
          >
            @if (activeTab() === tab.id) {
              <div class="absolute inset-0 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] animate-fade-in"></div>
            }
            <span class="relative z-10 italic">{{ tab.label }}</span>
          </button>
        }
      </div>

      <!-- Dynamic Grid / Bulletin Layout -->
      <div class="grid gap-8 relative" [class.grid-cols-2]="activeTab() !== 'looking'" [class.grid-cols-1]="activeTab() === 'looking'">
        @for (i of filteredUsers(); track i.id) {
          
          <!-- Special "Bulletin" Layout for Ads -->
          @if (activeTab() === 'looking') {
            <div class="relative w-full rounded-[4rem] overflow-hidden border border-white/10 transition-all duration-700 hover:border-[var(--vivid-emerald)]/50 bg-[#080410] shadow-[0_40px_100px_rgba(0,0,0,0.8)] animate-fade-in-up">
              
              <div class="relative aspect-[21/9] w-full overflow-hidden cursor-pointer" (click)="openProfile(i)">
                <img [src]="'https://picsum.photos/seed/' + i.id + '/1200/600'" class="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-1000 grayscale-[30%]">
                <div class="absolute inset-0 bg-gradient-to-t from-[#080410] via-[#080410]/20 to-transparent"></div>
                <div class="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>
                
                <div class="absolute top-8 left-10 flex flex-col gap-2">
                   <div class="px-4 py-1.5 bg-[var(--vivid-emerald)] text-black rounded-full text-[9px] font-black uppercase tracking-[0.3em] italic animate-pulse shadow-[0_0_20px_var(--vivid-emerald)]">
                     Neural Ad Active
                   </div>
                   @if (i.verified) {
                     <div class="px-4 py-1.5 bg-white/5 backdrop-blur-xl border border-white/20 rounded-full text-[8px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                        <div class="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-ping"></div>
                        Verified Signal
                     </div>
                   }
                </div>

                <div class="absolute bottom-6 right-8">
                   <div class="flex items-center gap-2 bg-black/60 backdrop-blur-2xl border border-white/10 px-5 py-2.5 rounded-full shadow-2xl">
                      <svg class="w-3.5 h-3.5 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" stroke-width="3"></path></svg>
                      <span class="text-[10px] font-black uppercase tracking-widest text-white italic">{{ i.locationName }} Node</span>
                      <span class="text-[10px] font-bold text-gray-500">• {{ i.distance }}m</span>
                   </div>
                </div>
              </div>

              <div class="p-8 space-y-6">
                <div class="flex justify-between items-start cursor-pointer" (click)="openProfile(i)">
                   <div class="flex-1">
                      <h4 class="text-3xl font-black italic uppercase tracking-tighter text-white drop-shadow-2xl leading-none mb-4 group-hover:text-[var(--vivid-emerald)] transition-colors">
                        "{{ i.status }}"
                      </h4>
                      <p class="text-[14px] text-gray-400 font-medium leading-relaxed max-w-2xl line-clamp-2">{{ i.bio }}</p>
                   </div>
                   <div class="w-16 h-16 rounded-[1.5rem] bg-white/5 border border-white/10 flex items-center justify-center text-xl font-black text-[var(--primary)] shadow-inner">
                      {{ i.matchScore }}%
                   </div>
                </div>

                <div class="grid grid-cols-4 gap-4 pt-6 border-t border-white/5">
                   <button (click)="toggleFavorite(i)" 
                           class="py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center transition-all active:scale-95 group/btn"
                           [class.bg-[var(--primary)]]="i.isFavorited"
                           [class.border-[var(--primary)]]="i.isFavorited">
                      <svg class="w-5 h-5" [class.text-white]="i.isFavorited" [class.text-white/40]="!i.isFavorited" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                   </button>
                   
                   <button (click)="oinkUser(i)" class="py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-3 transition-all hover:bg-[var(--vivid-gold)] hover:border-[var(--vivid-gold)] active:scale-95 group/btn">
                      <span class="text-2xl group-hover/btn:scale-125 transition-transform">🐷</span>
                      <span class="text-[10px] font-black group-hover/btn:text-black uppercase tracking-widest">{{ i.oinks }} Pulse</span>
                   </button>

                   <button (click)="toggleBuddy(i)" 
                           class="py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center transition-all active:scale-95 group/btn"
                           [class.bg-[var(--vivid-emerald)]]="i.isBuddy"
                           [class.border-[var(--vivid-emerald)]]="i.isBuddy">
                      <svg class="w-5 h-5" [class.text-black]="i.isBuddy" [class.text-white/40]="!i.isBuddy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3" stroke-linecap="round" class="rotate-45" *ngIf="!i.isBuddy"></path><path d="M5 13l4 4L19 7" stroke-width="4" stroke-linecap="round" *ngIf="i.isBuddy"></path></svg>
                   </button>

                   <button (click)="sendDM(i)" class="py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-3 transition-all hover:bg-[var(--accent)] hover:border-[var(--accent)] active:scale-95 group/btn">
                      <svg class="w-5 h-5 text-white group-hover/btn:text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="3" stroke-linecap="round"></path></svg>
                   </button>
                </div>
              </div>
            </div>
          } @else {
            <!-- Standard Grid Layout for other tabs -->
            <div class="relative group aspect-[3/4.8] rounded-[3.5rem] overflow-hidden border border-white/10 transition-all duration-700 hover:border-[var(--primary)]/50 hover:scale-[1.02] shadow-[0_30px_80px_rgba(0,0,0,0.75)] bg-[#080410]">
              <img [src]="'https://picsum.photos/seed/' + i.id + '/400/600'" 
                   class="w-full h-full object-cover grayscale-[40%] group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-110 opacity-70 cursor-pointer"
                   (click)="openProfile(i)">
              <div class="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none"></div>
              
              <div class="absolute top-6 left-6 right-6 flex justify-between items-start z-20 pointer-events-none">
                <div class="flex flex-wrap gap-2">
                  @if (i.isBuddy) {
                    <div class="px-2.5 py-1 bg-[var(--vivid-emerald)]/20 border border-[var(--vivid-emerald)]/40 rounded-full text-white text-[7px] font-black uppercase tracking-widest backdrop-blur-xl animate-fade-in">Buddy</div>
                  }
                  @if (activeTab() === 'matches') {
                    <div class="px-2.5 py-1 bg-[var(--primary)] text-white rounded-full border border-white/20 shadow-xl text-[7px] font-black uppercase tracking-widest italic backdrop-blur-md">MUTUAL</div>
                  }
                </div>
                @if (i.isFavorited) {
                  <div class="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center border border-white/20 shadow-lg animate-neural-burst">
                    <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                  </div>
                }
              </div>

              <div class="absolute bottom-0 left-0 right-0 p-4 z-20">
                <div class="glass p-3 rounded-[2.5rem] border border-white/5 backdrop-blur-[60px] shadow-2xl relative overflow-hidden group/panel">
                  <div (click)="openProfile(i)" class="cursor-pointer mb-2 px-1 text-center">
                    <h4 class="text-base font-black uppercase tracking-tight italic truncate text-white drop-shadow-xl">{{ i.name }}</h4>
                    <div class="flex items-center justify-center gap-1.5 opacity-60">
                      <svg class="w-2.5 h-2.5 text-[var(--accent)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" stroke-width="3"></path></svg>
                      <span class="text-[8px] font-black uppercase tracking-widest text-white">{{ i.locationName }}</span>
                    </div>
                  </div>
                  <div class="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/5">
                     <button (click)="toggleFavorite(i)" class="aspect-square bg-white/5 border border-white/10 rounded-xl flex items-center justify-center transition-all active:scale-90 group/btn" [class.bg-[var(--primary)]]="i.isFavorited" [class.border-[var(--primary)]]="i.isFavorited">
                        <svg class="w-4 h-4" [class.text-white]="i.isFavorited" [class.text-white/40]="!i.isFavorited" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                     </button>
                     <button (click)="oinkUser(i)" class="aspect-square bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center transition-all hover:bg-[var(--vivid-gold)] hover:border-[var(--vivid-gold)] active:scale-90 group/btn">
                        <span class="text-[10px] group-hover/btn:scale-125 transition-transform">🐷</span>
                        <span class="text-[6px] font-black group-hover/btn:text-black mt-[-2px]">{{ i.oinks }}</span>
                     </button>
                     <button (click)="toggleBuddy(i)" class="aspect-square bg-white/5 border border-white/10 rounded-xl flex items-center justify-center transition-all active:scale-90 group/btn" [class.bg-[var(--vivid-emerald)]]="i.isBuddy" [class.border-[var(--vivid-emerald)]]="i.isBuddy">
                        <svg class="w-4 h-4" [class.text-black]="i.isBuddy" [class.text-white/40]="!i.isBuddy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3" stroke-linecap="round" class="rotate-45" *ngIf="!i.isBuddy"></path><path d="M5 13l4 4L19 7" stroke-width="4" stroke-linecap="round" *ngIf="i.isBuddy"></path></svg>
                     </button>
                     <button (click)="sendDM(i)" class="aspect-square bg-white/5 border border-white/10 rounded-xl flex items-center justify-center transition-all hover:bg-[var(--accent)] hover:border-[var(--accent)] active:scale-90 group/btn">
                        <svg class="w-4 h-4 text-white group-hover/btn:text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="3" stroke-linecap="round"></path></svg>
                     </button>
                  </div>
                </div>
              </div>
            </div>
          }

        } @empty {
          <div class="col-span-full py-48 flex flex-col items-center justify-center text-center opacity-40 animate-fade-in">
            <p class="text-[10px] font-black uppercase tracking-[0.5em] text-gray-500 italic">Spectrum Null</p>
            <p class="text-[8px] font-bold text-gray-700 uppercase tracking-widest mt-4 italic">No signals detected in this range.</p>
          </div>
        }
      </div>

      <!-- Unified Settings Overlay -->
      @if (isSettingsOpen()) {
        <div class="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-8">
          <div class="absolute inset-0 bg-black/95 backdrop-blur-3xl animate-fade-in" (click)="isSettingsOpen.set(false)"></div>
          <div class="w-full max-w-lg glass border-t sm:border border-white/20 rounded-t-[4rem] sm:rounded-[4rem] p-10 relative z-10 shadow-[0_50px_150px_rgba(0,0,0,1)] overflow-hidden animate-settings-slide">
             <div class="flex justify-between items-center mb-10">
                <div>
                   <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">{{ activeTab() }} Control</h3>
                   <p class="text-[9px] font-black text-gray-500 uppercase tracking-[0.4em] mt-1">Refine Neural Protocol</p>
                </div>
                <button (click)="isSettingsOpen.set(false)" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all">
                   <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                </button>
             </div>
             
             <div class="space-y-10 max-h-[60vh] overflow-y-auto no-scrollbar pr-2">
                @switch (activeTab()) {
                  @case ('nearby') {
                    <div class="space-y-8">
                      <div class="p-8 bg-gradient-to-br from-[var(--vivid-gold)]/10 to-transparent border border-[var(--vivid-gold)]/20 rounded-[3rem] space-y-4">
                         <div class="flex justify-between items-center">
                            <h4 class="text-[12px] font-black uppercase tracking-widest text-[var(--vivid-gold)] italic">Neural Boost</h4>
                            <span class="px-3 py-1 bg-[var(--vivid-gold)] text-black text-[9px] font-black rounded-full">$1.50 LUX</span>
                         </div>
                         <p class="text-[10px] text-gray-400 font-bold uppercase tracking-tight italic">Expand current signal detection radius.</p>
                         <button (click)="activateBoost()" class="w-full py-4 bg-[var(--vivid-gold)] text-black font-black rounded-2xl text-[11px] uppercase tracking-[0.3em] shadow-xl active:scale-95 transition-all">
                            Activate Boost
                         </button>
                      </div>
                    </div>
                  }
                  @case ('matches') {
                    <div class="space-y-8">
                       <div class="space-y-4">
                          <div class="flex justify-between items-center px-4">
                             <label class="text-[10px] font-black uppercase tracking-[0.5em] text-gray-500 italic">Affinity Threshold</label>
                             <span class="text-[12px] font-black text-[var(--primary)] mono">{{ matchThreshold() }}%</span>
                          </div>
                          <input type="range" min="0" max="100" [(ngModel)]="matchThreshold" class="w-full accent-[var(--primary)]">
                       </div>
                       
                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                          <div>
                             <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Verified Only</h5>
                             <p class="text-[8px] text-gray-500 mt-1 uppercase">Filter for authenticated signals</p>
                          </div>
                          <button (click)="matchesVerifiedOnly.set(!matchesVerifiedOnly())" 
                                  class="w-12 h-6 rounded-full relative transition-all"
                                  [class.bg-[var(--vivid-emerald)]]="matchesVerifiedOnly()"
                                  [class.bg-white/10]="!matchesVerifiedOnly()">
                             <div class="absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-md"
                                  [class.left-7]="matchesVerifiedOnly()"
                                  [class.left-1]="!matchesVerifiedOnly()"></div>
                          </button>
                       </div>

                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                          <div>
                             <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Sort Protocol</h5>
                             <p class="text-[8px] text-gray-500 mt-1 uppercase">{{ matchesSortBy() === 'score' ? 'Affininity Priority' : 'Proximity Priority' }}</p>
                          </div>
                          <div class="flex p-1 bg-black/40 rounded-xl">
                             <button (click)="matchesSortBy.set('score')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="matchesSortBy() === 'score'">Score</button>
                             <button (click)="matchesSortBy.set('dist')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="matchesSortBy() === 'dist'">Dist</button>
                          </div>
                       </div>
                    </div>
                  }
                  @case ('friends') {
                    <div class="space-y-8">
                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                          <div>
                             <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Active Signals Only</h5>
                             <p class="text-[8px] text-gray-500 mt-1 uppercase">Show online buddies only</p>
                          </div>
                          <button (click)="friendsOnlineOnly.set(!friendsOnlineOnly())" 
                                  class="w-12 h-6 rounded-full relative transition-all"
                                  [class.bg-[var(--accent)]]="friendsOnlineOnly()"
                                  [class.bg-white/10]="!friendsOnlineOnly()">
                             <div class="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
                                  [class.left-7]="friendsOnlineOnly()"
                                  [class.left-1]="!friendsOnlineOnly()"></div>
                          </button>
                       </div>

                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10 opacity-50 pointer-events-none">
                          <div>
                             <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Privacy Cloak</h5>
                             <p class="text-[8px] text-gray-500 mt-1 uppercase">Hide my signal from buddies</p>
                          </div>
                          <div class="w-12 h-6 rounded-full bg-white/5 relative">
                             <div class="absolute top-1 left-1 w-4 h-4 rounded-full bg-white/20"></div>
                          </div>
                       </div>

                       <div class="p-8 bg-[var(--accent)]/5 border border-[var(--accent)]/20 rounded-[3rem] space-y-4">
                          <h5 class="text-[10px] font-black text-[var(--accent)] uppercase tracking-widest italic">Proximity Node Alerts</h5>
                          <p class="text-[9px] text-gray-500 uppercase tracking-tight">Receive pings when buddies enter your active district.</p>
                          <button class="w-full py-4 border border-[var(--accent)]/30 text-[var(--accent)] font-black rounded-2xl text-[9px] uppercase tracking-widest active:scale-95 transition-all">Link Alert Node</button>
                       </div>
                    </div>
                  }
                }
             </div>
          </div>
        </div>
      }

      <!-- User Profile Detail -->
      @if (selectedUser(); as user) {
        <div class="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-8">
           <div class="absolute inset-0 bg-black/90 backdrop-blur-[120px] animate-fade-in" (click)="closeProfile()"></div>
           <div class="w-full max-w-2xl bg-[#0a0515] border-t sm:border border-white/20 rounded-t-[4rem] sm:rounded-[4rem] relative z-10 shadow-[0_0_200px_rgba(0,0,0,1)] overflow-hidden animate-neural-entrance flex flex-col h-[90vh] sm:h-auto max-h-[90vh]">
              <div class="relative h-[40%] flex-none">
                 <img [src]="'https://picsum.photos/seed/' + user.id + '/800/600'" class="w-full h-full object-cover">
                 <div class="absolute inset-0 bg-gradient-to-t from-[#0a0515] via-[#0a0515]/30 to-transparent"></div>
                 <button (click)="closeProfile()" class="absolute top-8 right-8 w-12 h-12 bg-black/40 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-all z-50">
                    <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                 </button>
                 <div class="absolute bottom-8 left-10 right-10">
                    <div class="flex items-center gap-4 mb-3">
                       <h3 class="text-4xl font-black italic uppercase text-white drop-shadow-2xl">{{ user.name }}</h3>
                       @if (user.online) {
                         <div class="px-3 py-1 bg-[var(--vivid-emerald)]/20 border border-[var(--vivid-emerald)]/40 rounded-full text-[8px] font-black text-[var(--vivid-emerald)] uppercase tracking-widest italic animate-pulse">Live Signal</div>
                       }
                    </div>
                    <p class="text-[11px] font-black uppercase tracking-[0.4em] text-[var(--accent)] italic">{{ user.locationName }} Node</p>
                 </div>
              </div>
              <div class="p-10 flex-1 overflow-y-auto no-scrollbar space-y-10">
                 <div class="grid grid-cols-2 gap-6">
                    <div class="p-6 bg-white/5 border border-white/10 rounded-[2.5rem] text-center shadow-inner">
                       <span class="text-[9px] font-black text-gray-500 uppercase tracking-widest block mb-2 italic">Affininity</span>
                       <span class="text-2xl font-black text-[var(--primary)]">{{ user.matchScore }}%</span>
                    </div>
                    <div class="p-6 bg-white/5 border border-white/10 rounded-[2.5rem] text-center shadow-inner">
                       <span class="text-[9px] font-black text-gray-500 uppercase tracking-widest block mb-2 italic">Social Heat</span>
                       <span class="text-2xl font-black text-[var(--vivid-gold)] italic">{{ user.oinks }} Pulse</span>
                    </div>
                 </div>
                 <div class="space-y-4">
                    <h5 class="text-[11px] font-black uppercase tracking-[0.6em] text-gray-600 ml-4 italic">Neural Ad Content</h5>
                    <div class="p-8 bg-white/5 border border-white/10 rounded-[3rem] backdrop-blur-2xl">
                       <p class="text-[14px] font-semibold text-[var(--vivid-emerald)] leading-relaxed italic uppercase tracking-tighter">"{{ user.status }}"</p>
                       <p class="text-[12px] text-gray-400 mt-6 leading-relaxed">{{ user.bio }}</p>
                    </div>
                 </div>
              </div>
              <div class="p-8 bg-black/60 border-t border-white/10 backdrop-blur-3xl flex-none">
                 <div class="grid grid-cols-4 gap-4">
                    <button (click)="toggleFavorite(user)" 
                            class="h-16 border rounded-[1.8rem] flex items-center justify-center transition-all active:scale-90 group"
                            [class.bg-[var(--primary)]]="user.isFavorited"
                            [class.border-[var(--primary)]]="user.isFavorited"
                            [class.bg-white/5]="!user.isFavorited"
                            [class.border-white/10]="!user.isFavorited">
                       <svg class="w-6 h-6 transition-transform group-active:scale-125" [class.text-white]="user.isFavorited" [class.text-white/40]="!user.isFavorited" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                    </button>
                    <button (click)="oinkUser(user)" class="h-16 bg-white/5 border border-white/10 rounded-[1.8rem] flex items-center justify-center transition-all hover:bg-[var(--vivid-gold)] active:scale-90 group/btn">
                       <span class="text-2xl group-hover/btn:scale-125 transition-transform">🐷</span>
                    </button>
                    <button (click)="toggleBuddy(user)" 
                            class="h-16 border rounded-[1.8rem] flex items-center justify-center transition-all active:scale-90"
                            [class.bg-[var(--vivid-emerald)]]="user.isBuddy"
                            [class.border-[var(--vivid-emerald)]]="user.isBuddy"
                            [class.bg-white/5]="!user.isBuddy"
                            [class.border-white/10]="!user.isBuddy">
                       <svg class="w-6 h-6" [class.text-black]="user.isBuddy" [class.text-white/40]="!user.isBuddy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3" stroke-linecap="round" class="rotate-45" *ngIf="!user.isBuddy"></path><path d="M5 13l4 4L19 7" stroke-width="4" stroke-linecap="round" *ngIf="user.isBuddy"></path></svg>
                    </button>
                    <button (click)="sendDM(user)" class="h-16 bg-[var(--primary)] text-white font-black rounded-[1.8rem] flex items-center justify-center transition-all hover:brightness-110 active:scale-90 shadow-2xl group">
                       <svg class="w-6 h-6 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    </button>
                 </div>
              </div>
           </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes settingsSlide {
      from { transform: translateY(100%); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    @keyframes neuralEntrance {
      from { opacity: 0; transform: translateY(100px) scale(0.9); filter: blur(40px); }
      to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes neuralBurst { 0% { opacity: 0; transform: scale(0.8); } 100% { opacity: 1; transform: scale(1); } }
    .animate-settings-slide { animation: settingsSlide 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-neural-entrance { animation: neuralEntrance 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-neural-burst { animation: neuralBurst 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    
    input[type='range'] {
      -webkit-appearance: none;
      background: rgba(255, 255, 255, 0.1);
      height: 4px;
      border-radius: 10px;
    }
    input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none;
      height: 18px;
      width: 18px;
      border-radius: 50%;
      background: white;
      box-shadow: 0 0 10px rgba(0,0,0,0.5);
      cursor: pointer;
    }
  `]
})
export class NetworkComponent {
  private aiService = inject(AiService);
  private router = inject(Router);

  activeTab = signal<NetworkTab>('nearby');
  searchQuery = signal<string>('');
  selectedUser = signal<NetworkUser | null>(null);
  isSettingsOpen = signal(false);

  // Global & Tab-Specific Settings
  boostLevel = signal(1);
  nearbyRange = signal(1500);
  
  // Matches Tab Settings
  matchThreshold = signal(75);
  matchesVerifiedOnly = signal(false);
  matchesSortBy = signal<'score' | 'dist'>('score');

  // Friends Tab Settings
  friendsOnlineOnly = signal(false);

  tabs = [
    { id: 'nearby' as NetworkTab, label: 'Nearby' },
    { id: 'looking' as NetworkTab, label: 'Ads' },
    { id: 'matches' as NetworkTab, label: 'Matches' },
    { id: 'friends' as NetworkTab, label: 'Friends' }
  ];

  users: NetworkUser[] = [
    { id: 101, name: 'Axel_9', distance: 250, locationName: 'Soho', online: true, status: 'Looking for mischief at Soho House.', tag: 'Nightlife', vibe: '', isAnalyzing: false, matchScore: 94, relationship: 'Inner Circle', mutuals: 12, interests: ['Nightlife', 'Fashion'], bio: 'Living in the digital pulse of London.', verified: true, oinks: 45, likedMe: true, isBuddy: true },
    { id: 102, name: 'Vortex', distance: 400, locationName: 'Chelsea', online: true, status: 'Need a gym partner. DM me.', tag: 'Fitness', vibe: '', isAnalyzing: false, matchScore: 45, relationship: 'Mutual', mutuals: 3, interests: ['Fitness', 'Travel'], bio: 'Athlete. Adventurer.', verified: false, oinks: 12, likedMe: false, isBuddy: false },
    { id: 103, name: 'Neon_P', distance: 15, locationName: 'Mayfair', online: true, status: 'Hosting an exclusive beat session.', tag: 'Music', vibe: '', isAnalyzing: false, matchScore: 98, relationship: 'Best Friend', mutuals: 45, interests: ['Music', 'Fitness', 'Tech'], bio: 'Syncing frequencies.', verified: true, oinks: 128, likedMe: true, isBuddy: true },
    { id: 104, name: 'Kai_X', distance: 800, locationName: 'Tech City', online: true, status: 'Searching for a co-pilot for a midnight drive.', tag: 'Tech', vibe: '', isAnalyzing: false, matchScore: 62, relationship: 'Mutual', mutuals: 0, interests: ['Tech', 'Gaming'], bio: 'Debugging reality.', verified: false, oinks: 8, likedMe: true, isBuddy: false },
    { id: 105, name: 'Shadow', distance: 1200, locationName: 'Shoreditch', online: false, status: 'Offline', tag: 'Art', vibe: '', isAnalyzing: false, matchScore: 91, relationship: 'Acquaintance', mutuals: 8, interests: ['Art', 'Nightlife'], bio: 'Silent observer.', verified: true, oinks: 52, likedMe: false, isBuddy: false },
    { id: 106, name: 'Rogue', distance: 50, locationName: 'Bond St', online: true, status: 'Shopping spree on Bond St.', tag: 'Fashion', vibe: '', isAnalyzing: false, matchScore: 75, relationship: 'Best Friend', mutuals: 19, interests: ['Fashion', 'Art'], bio: 'Style is constant.', verified: false, oinks: 190, likedMe: true, isBuddy: true },
    { id: 107, name: 'Cipher', distance: 120, locationName: 'Hub 7', online: true, status: 'LAN party at Hub 7. Elite only.', tag: 'Gaming', vibe: '', isAnalyzing: false, matchScore: 88, relationship: 'Mutual', mutuals: 5, interests: ['Gaming', 'Tech'], bio: 'High scores only.', verified: true, oinks: 33, likedMe: false, isBuddy: false },
    { id: 108, name: 'Luna_V', distance: 310, locationName: 'Greenwich', online: true, status: 'Stargazing at the park.', tag: 'Travel', vibe: '', isAnalyzing: false, matchScore: 82, relationship: 'Inner Circle', mutuals: 14, interests: ['Travel', 'Music'], bio: 'Follow the rhythm.', verified: false, oinks: 77, likedMe: true, isBuddy: true },
  ];

  filteredUsers = computed(() => {
    const tab = this.activeTab();
    const query = this.searchQuery().toLowerCase();
    let result = [...this.users];

    // Generic Search
    if (query) {
      result = result.filter(u => u.name.toLowerCase().includes(query) || u.status.toLowerCase().includes(query));
    }

    switch (tab) {
      case 'looking':
        return result.filter(u => u.online && u.status !== 'Offline').sort((a, b) => b.oinks - a.oinks);
      
      case 'matches':
        result = result.filter(u => u.isFavorited && u.likedMe && u.matchScore >= this.matchThreshold());
        if (this.matchesVerifiedOnly()) result = result.filter(u => u.verified);
        
        return result.sort((a, b) => {
          if (this.matchesSortBy() === 'score') return b.matchScore - a.matchScore;
          return a.distance - b.distance;
        });

      case 'friends':
        result = result.filter(u => u.isBuddy);
        if (this.friendsOnlineOnly()) result = result.filter(u => u.online);
        return result.sort((a, b) => b.matchScore - a.matchScore);

      default:
        const range = this.nearbyRange();
        return result.filter(u => u.distance <= range).sort((a, b) => a.distance - b.distance);
    }
  });

  displaySubtext = computed(() => {
    const count = this.filteredUsers().length;
    const tab = this.activeTab();
    switch (tab) {
      case 'looking': return `${count} Active Neural Ads`;
      case 'matches': return `${count} Handshake Matches`;
      case 'friends': return `${count} Linked Buddies`;
      default: return `${count} Spectrum Nodes`;
    }
  });

  oinkUser(user: NetworkUser) { user.oinks++; }
  toggleBuddy(user: NetworkUser) { user.isBuddy = !user.isBuddy; }
  toggleFavorite(user: NetworkUser) { user.isFavorited = !user.isFavorited; }
  openProfile(user: NetworkUser) { this.selectedUser.set(user); }
  closeProfile() { this.selectedUser.set(null); }

  activateBoost() {
    const cost = 1.50;
    const balance = parseFloat(localStorage.getItem('xs_wallet_balance') || '0');
    if (balance < cost) {
      this.router.navigate(['/profile'], { queryParams: { tab: 'bank' } });
      return;
    }
    localStorage.setItem('xs_wallet_balance', (balance - cost).toFixed(2));
    this.boostLevel.update(l => l + 1);
    this.isSettingsOpen.set(false);
  }

  transferFunds(user: NetworkUser) {
    this.router.navigate(['/profile'], { queryParams: { tab: 'bank', target: user.name } });
    this.closeProfile();
  }

  sendDM(user: NetworkUser) {
    this.router.navigate(['/signals'], { queryParams: { dm: user.name } });
    this.closeProfile();
  }
}
