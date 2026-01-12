import { Component, signal, inject, computed, ChangeDetectionStrategy, OnInit, OnDestroy, ElementRef, AfterViewInit, ViewChild, effect } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AiService } from '../services/ai.service';
import { SubscriptionService } from '../services/subscription.service';
import { AudioService } from '../services/audio.service';

declare var paypal: any;

type NotificationType = 'dm' | 'oink' | 'like' | 'match';
type NetworkTab = 'nearby' | 'looking' | 'matches' | 'friends';
type InterestStatus = 'interested' | 'not_interested' | 'none';
type PaymentMethod = 'wallet' | 'card' | 'paypal';

interface LookingAd {
  title: string;
  details: string;
  postedAt: Date;
  expiresAt: Date;
  tags: string[];
  likes: number;
  isLiked: boolean;
}

interface NetworkUser {
  id: number;
  name:string;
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
  lat?: number;
  lon?: number;
  age: number;
  likes: number;
  interestStatus: InterestStatus;
  height: number;
  weight: number;
  role: string;
  lookingFor: string;
  bodyType: string;
  categories: string[];
  photos: {data: string}[];
  ad?: LookingAd;
  oinkedMe: boolean;
  oinkedBack?: boolean;
  oinkReceivedAt?: Date;
  interestInMe?: boolean;
  matchedAt?: Date;
}

@Component({
  selector: 'app-network',
  imports: [CommonModule, FormsModule, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <div class="no-scrollbar selection:bg-[var(--primary)]/30 relative" [style.transform]="containerTilt()">
      <div class="absolute inset-0 z-[-1] bg-gradient-to-br from-[#050208] via-[#1a0821] to-[#050208] animate-gradient-pan" style="background-size: 200% 200%;"></div>

      <!-- Notification Toast -->
      @if (toastMessage()) {
        <div class="fixed top-8 left-1/2 -translate-x-1/2 z-[5500] px-6 py-3 bg-[var(--vivid-emerald)] text-black font-black text-[10px] uppercase tracking-[0.4em] rounded-full shadow-[0_0_40px_rgba(0,255,163,0.4)] animate-modal-zoom italic text-center">
            {{ toastMessage() }}
        </div>
      }

      <div class="px-6 pt-6 min-h-full relative z-10">
        
        <!-- Discovery Header -->
        <header class="flex flex-col gap-6 mb-8">
          <div class="flex justify-between items-start">
            <div class="min-w-0 flex-1">
              <h2 class="text-4xl font-black uppercase tracking-tighter leading-none truncate italic bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--vivid-emerald)]">Network Scan</h2>
              <div class="flex items-center gap-3 mt-3">
                <div class="w-2.5 h-2.5 rounded-full bg-[var(--primary)] animate-ping"></div>
                <p class="text-[var(--accent)] text-[10px] font-black uppercase tracking-[0.4em] italic drop-shadow-[0_0_8px_var(--primary)]">
                  {{ isCalculating() ? 'Synthesizing Frequencies...' : displaySubtext() }}
                </p>
              </div>
            </div>
            <div class="flex gap-3">
              <button (click)="isSettingsOpen.set(true)" class="flex-none w-14 h-14 bg-white/5 backdrop-blur-3xl rounded-xl flex items-center justify-center border border-white/10 shadow-2xl active:scale-90 transition-all hover:border-[var(--primary)]/50 group">
                <svg class="w-6 h-6 text-gray-500 group-hover:text-[var(--primary)] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826 3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" stroke-width="2.5"></path><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" stroke-width="2.5"></path></svg>
              </button>
            </div>
          </div>

          <!-- Neural Search (Debounced) -->
          <div class="flex items-center gap-3">
            <div class="relative group flex-1">
              <input 
                [ngModel]="searchQuery()"
                (ngModelChange)="onSearchInput($event)"
                placeholder="Search Options..."
                class="w-full bg-white/5 border border-white/10 rounded-full px-8 py-4 text-sm font-bold text-white outline-none focus:border-[var(--accent)]/50 transition-all backdrop-blur-2xl shadow-inner group-hover:bg-white/10 italic"
              >
              @if (searchQuery()) {
                <div class="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-2">
                   <div class="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-ping"></div>
                </div>
              }
            </div>
            <button (click)="isSearchOptionsOpen.set(true)" class="flex-none w-14 h-14 bg-white/5 backdrop-blur-3xl rounded-full flex items-center justify-center border border-white/10 shadow-xl active:scale-90 transition-all group">
              <svg class="w-6 h-6 text-white/40 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 6h16M4 12h16M4 18h7"></path></svg>
            </button>
          </div>
        </header>

        <!-- Navigation Tabs -->
        <nav class="flex p-1 bg-black/60 backdrop-blur-[50px] rounded-full border border-white/10 mb-10 sticky top-0 z-[50] shadow-[0_30px_70px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
          @for (tab of tabs; track tab.id) {
            <button 
              (click)="activeTab.set(tab.id)"
              class="flex-1 py-3 rounded-full text-[8px] font-black uppercase tracking-[0.1em] transition-all duration-500 relative group overflow-hidden"
              [class.text-white]="activeTab() === tab.id"
              [class.text-gray-500]="activeTab() !== tab.id"
            >
              @if (activeTab() === tab.id) {
                <div class="absolute inset-0 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)]"></div>
              }
              <span class="relative z-10 italic">{{ tab.label }}</span>
            </button>
          }
        </nav>

        <!-- Virtual Neural Grid Viewport / Looking Ads -->
        <main [style.height.px]="listContentHeight()" class="relative w-full">
           @if (activeTab() === 'looking') {
              <div class="space-y-6">
                 @for (user of filteredUsers(); track user.id) {
                   <div class="glass p-4 rounded-[2rem] border animate-fade-in-up relative" 
                        [style.background]="'radial-gradient(circle at 100% 0, hsl(' + (user.id * 13) + ', 80%, 15%), transparent 70%), #110f19'"
                        [style.borderColor]="'hsl(' + (user.id * 13) + ', 80%, 25%)'">
                      
                      <div class="absolute top-4 right-4 px-3 py-1 bg-black/50 border border-white/10 rounded-full text-[7px] font-black uppercase tracking-[0.2em] text-white/70 italic">{{ timeRemaining(user.ad!.expiresAt) }}</div>

                      <!-- Ad Header -->
                      <div class="flex items-center gap-3 mb-4">
                         <img [src]="(user.photos && user.photos.length > 0) ? user.photos[0].data : 'https://picsum.photos/seed/' + user.id + '/100/100'" 
                              alt="User" class="w-10 h-10 rounded-full object-cover border-2 border-white/20">
                         <div>
                            <h4 class="text-sm font-black uppercase text-white italic tracking-tight">{{ user.name }}, {{ user.age }}</h4>
                            <p class="text-[9px] font-bold text-white/40 uppercase tracking-widest">{{ user.locationName }}</p>
                         </div>
                         <p class="ml-auto text-[9px] font-black text-white/30 uppercase tracking-widest self-start">{{ timeSince(user.ad!.postedAt) }}</p>
                      </div>
                      <!-- Ad Content -->
                      <div class="pl-12 space-y-4">
                         <div>
                            <h5 class="text-base font-black text-[var(--primary)] italic uppercase tracking-tighter">{{ user.ad!.title }}</h5>
                            <p class="text-[11px] text-white/70 font-bold uppercase tracking-wide mt-1 leading-relaxed">{{ user.ad!.details }}</p>
                         </div>
                         <div class="flex flex-wrap gap-2">
                           @for(tag of user.ad!.tags; track tag) {
                              <span class="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[8px] font-black uppercase tracking-widest text-white/60 italic">{{tag}}</span>
                           }
                         </div>
                         <!-- Ad Actions -->
                         <div class="grid grid-cols-5 gap-2 pt-4 border-t border-white/10">
                            <button (click)="sendOink(user)" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-lg transition-all active:scale-90 shadow-lg">🐷</button>
                            <button (click)="likeAd(user)" class="relative aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90 shadow-lg" [class.bg-[var(--primary)]]="user.ad!.isLiked">
                              @if (user.ad!.likes > 0) {
                                 <span class="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 bg-red-600 text-white text-[8px] font-black rounded-full shadow-lg">{{ user.ad!.likes }}</span>
                              }
                              <svg class="w-5 h-5" [class.text-white]="user.ad!.isLiked" [class.text-white/40]="!user.ad!.isLiked" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                           </button>
                            <button (click)="sendDM(user)" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90 shadow-lg">
                              <svg class="w-5 h-5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="2.5" stroke-linecap="round"></path></svg>
                           </button>
                            <button (click)="setInterest(user, 'not_interested')" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90 shadow-lg" [class.bg-red-500/50]="user.interestStatus === 'not_interested'">
                              <svg class="w-5 h-5 text-white/40" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round"><path d="M6 18L18 6M6 6l12 12"/></svg>
                           </button>
                            <button (click)="setInterest(user, 'interested')" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90 shadow-lg" [class.bg-green-500/50]="user.interestStatus === 'interested'">
                              <svg class="w-5 h-5 text-white/40" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg>
                           </button>
                         </div>
                      </div>
                   </div>
                 }
              </div>
           } @else if (activeTab() === 'matches') {
              <div class="animate-fade-in-up">
                  <div class="px-4 mb-8">
                      <h3 class="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--vivid-emerald)] italic uppercase tracking-tighter drop-shadow-[0_0_10px_var(--primary)]">
                          {{ filteredUsers().length }} New Oinks
                      </h3>
                      <p class="text-[9px] font-bold text-white/40 uppercase tracking-[0.3em] mt-1">Signals awaiting your response</p>
                  </div>
                  <div class="space-y-6">
                      @for (user of filteredUsers(); track user.id) {
                          <div class="p-1 rounded-[2rem] transition-all duration-300 hover:scale-[1.02] shadow-lg"
                              [style.background]="'linear-gradient(135deg, hsl(' + (user.id * 37) + ', 90%, 40%), hsl(' + (user.id * 37 + 60) + ', 90%, 40%))'"
                              [style.boxShadow]="'0 20px 50px -10px hsl(' + (user.id * 37) + ', 90%, 20%)'">
                              <div class="bg-gradient-to-br from-[#110511] to-black p-4 rounded-[1.9rem] flex items-center gap-4">
                                  <div class="relative group cursor-pointer" (click)="openProfileViewer(user)">
                                      <img [src]="(user.photos && user.photos.length > 0) ? user.photos[0].data : 'https://picsum.photos/seed/' + user.id + '/100/100'"
                                          alt="User"
                                          class="w-16 h-16 rounded-2xl object-cover transition-all duration-300 group-hover:opacity-80 border-2 border-white/10 group-hover:border-white/30">
                                      <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                                          <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                                      </div>
                                  </div>
                                  <div class="flex-1 min-w-0">
                                      <h4 class="font-black text-white italic uppercase tracking-tight truncate">{{user.name}}, {{user.age}}</h4>
                                      <p class="text-xs text-white/50 font-bold uppercase tracking-widest">{{ timeSince(user.oinkReceivedAt!) }}</p>
                                  </div>
                                  <div class="flex gap-2 shrink-0">
                                      <button (click)="sendDM(user)" class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-blue-500/20 hover:border-blue-400 group" title="Send Direct Message">
                                          <svg class="w-5 h-5 text-white/60 group-hover:text-blue-300 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="2" stroke-linecap="round"></path></svg>
                                      </button>
                                      <button (click)="oinkBack(user)" [disabled]="user.oinkedBack" 
                                              class="w-12 h-12 rounded-full flex items-center justify-center text-2xl transition-all active:scale-90 disabled:opacity-40 disabled:cursor-not-allowed group"
                                              [class.bg-green-500/20]="user.oinkedBack"
                                              [class.border-green-400]="user.oinkedBack"
                                              [class.shadow-lg]="user.oinkedBack"
                                              [class.shadow-green-500/30]="user.oinkedBack"
                                              [class.bg-[var(--primary)]/10]="!user.oinkedBack"
                                              [class.border-[var(--primary)]/30]="!user.oinkedBack"
                                              [class.hover:bg-[var(--primary)]/20]="!user.oinkedBack"
                                              [class.hover:border-[var(--primary)]]="!user.oinkedBack"
                                              [class.border]="true"
                                              title="Oink Back">
                                          <span class="transition-transform group-hover:scale-125">🐷</span>
                                      </button>
                                  </div>
                              </div>
                          </div>
                      }
                      @if (filteredUsers().length === 0) {
                        <div class="text-center py-24 opacity-40">
                          <p class="text-6xl mb-4">💨</p>
                          <p class="text-sm font-black uppercase tracking-[0.4em] text-white/50 italic">No New Oinks</p>
                        </div>
                      }
                  </div>
              </div>
           } @else if (activeTab() === 'friends') {
              <div class="animate-fade-in-up">
                <div class="px-4 mb-6">
                    <h3 class="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] italic uppercase tracking-tighter">
                        {{ filteredUsers().length }} Mutual Matches
                    </h3>
                </div>
                <div class="space-y-4">
                    @for (user of filteredUsers(); track user.id) {
                        <div class="glass p-4 rounded-2xl flex items-center gap-4 border shadow-lg"
                             [style.background]="'radial-gradient(circle at 0% 100%, hsl(' + (user.id * 17) + ', 90%, 20%), transparent 80%), #110f19'"
                             [style.borderColor]="'hsl(' + (user.id * 17) + ', 90%, 30%)'">
                            <img [src]="(user.photos && user.photos.length > 0) ? user.photos[0].data : 'https://picsum.photos/seed/' + user.id + '/100/100'"
                                (click)="openProfileViewer(user)"
                                alt="User"
                                class="w-16 h-16 rounded-xl object-cover cursor-pointer transition-transform hover:scale-105 border-2 border-white/20">
                            <div class="flex-1 min-w-0">
                                <h4 class="font-black text-white italic uppercase tracking-tight truncate">{{user.name}}, {{user.age}}</h4>
                                <div class="flex items-center gap-2">
                                    <div class="w-2 h-2 rounded-full shadow-sm" [class.bg-green-400]="user.online" [class.bg-gray-600]="!user.online" [class.shadow-[0_0_5px_theme(colors.green.400)]]="user.online"></div>
                                    <p class="text-xs text-white/50 font-bold uppercase tracking-widest">Matched {{ timeSince(user.matchedAt!) }}</p>
                                </div>
                            </div>
                            <div class="flex gap-2 shrink-0">
                                <button (click)="sendDM(user)" class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-white/10" title="Send Direct Message">
                                    <svg class="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="2" stroke-linecap="round"></path></svg>
                                </button>
                                <button (click)="sendOink(user)" class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-xl transition-all active:scale-90 hover:bg-white/10" title="Send Oink">
                                    🐷
                                </button>
                                <button (click)="sendWave(user)" class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-xl transition-all active:scale-90 hover:bg-white/10" title="Send Wave">
                                    👋
                                </button>
                            </div>
                        </div>
                    }
                </div>
              </div>
           } @else {
              <div [style.transform]="viewportTransform()" 
                  class="grid gap-6 relative w-full grid-cols-3">
              
              @for (i of visibleUsers(); track i.id; let idx = $index) {
                  <div class="relative group aspect-[3/4] rounded-2xl overflow-hidden border transition-all duration-700 hover:scale-[1.02] shadow-[0_30px_80px_rgba(0,0,0,0.75)] bg-[#080410] animate-float"
                       [style.animationDelay]="(idx * 150) + 'ms'"
                       [class.border-white/10]="!isMatch(i.id)"
                       [class.border-[var(--vivid-gold)]/50]="isMatch(i.id)">
                    <img [src]="(i.photos && i.photos.length > 0) ? i.photos[0].data : 'https://picsum.photos/seed/' + i.id + '/400/600'" 
                        loading="lazy"
                        alt="Identity Frame"
                        class="w-full h-full object-cover grayscale-[40%] group-hover:grayscale-0 transition-all duration-1000 opacity-70 cursor-pointer" (click)="openProfileViewer(i)">
                    
                    <div class="absolute top-4 right-4 p-2 bg-black/60 backdrop-blur-xl rounded-full text-[9px] font-black text-white italic tracking-widest border border-white/10 shadow-lg">
                        {{ (i.id === currentUserProfile()?.id) ? 'YOU' : ((i.distance / 1000) | number:'1.1-1') + ' km' }}
                    </div>

                    <div class="absolute bottom-0 left-0 right-0 p-3 z-20">
                      <div class="glass p-3 rounded-xl border border-white/5 backdrop-blur-[60px] shadow-2xl relative overflow-hidden group/panel">
                        <div (click)="openProfileViewer(i)" class="cursor-pointer mb-2 px-1 text-center">
                          <h4 class="text-sm font-black uppercase tracking-tight italic truncate text-white flex items-center justify-center gap-2">
                            @if (i.id !== currentUserProfile()?.id) {
                              <div class="w-1.5 h-1.5 rounded-full" 
                                  [class.bg-green-400]="i.online" 
                                  [class.shadow-[0_0_5px_theme(colors.green.400)]]="i.online"
                                  [class.bg-gray-600]="!i.online"></div>
                            }
                            <span>{{ i.name }}, {{ i.age }}</span>
                          </h4>
                          <p class="text-[8px] font-black uppercase tracking-widest" [class.text-green-400]="i.online" [class.text-gray-500]="!i.online">{{ i.online ? 'Online' : 'Offline' }}</p>
                        </div>

                        @if (i.id !== currentUserProfile()?.id) {
                          <div class="space-y-1 pt-2 border-t border-white/5">
                            <div class="grid grid-cols-3 gap-1">
                                <button (click)="sendOink(i)" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-[10px] transition-all active:scale-90">🐷</button>
                                <button (click)="likeProfile(i)" class="relative aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90" [class.bg-[var(--primary)]]="i.isFavorited">
                                  @if (i.likes > 0) {
                                      <span class="absolute -top-1 -right-1 px-1.5 py-0.5 bg-red-600 text-white text-[8px] font-black rounded-full shadow-lg">{{ i.likes }}</span>
                                  }
                                  <svg class="w-4 h-4" [class.text-white]="i.isFavorited" [class.text-white/40]="!i.isFavorited" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                                </button>
                                <button (click)="sendDM(i)" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90">
                                  <svg class="w-4 h-4 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="2.5" stroke-linecap="round"></path></svg>
                                </button>
                            </div>
                            <div class="grid grid-cols-3 gap-1">
                                <button (click)="setInterest(i, 'not_interested')" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90" [class.bg-red-500/50]="i.interestStatus === 'not_interested'">
                                  <svg class="w-4 h-4 text-white/40" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round"><path d="M6 18L18 6M6 6l12 12"/></svg>
                                </button>
                                <button (click)="setInterest(i, 'interested')" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90" [class.bg-green-500/50]="i.interestStatus === 'interested'">
                                  <svg class="w-4 h-4 text-white/40" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="3" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg>
                                </button>
                                <button (click)="openWalletInteraction(i)" class="aspect-square bg-white/5 border border-white/10 rounded-lg flex items-center justify-center transition-all active:scale-90 text-white/40">
                                   <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
                                </button>
                            </div>
                          </div>
                        } @else {
                          <div class="grid grid-cols-2 gap-1 pt-2 border-t border-white/5">
                              <button (click)="openProfileViewer(currentUserProfile()!)" class="py-2.5 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center gap-2 text-[8px] transition-all active:scale-90 text-white/60 hover:text-white uppercase font-black tracking-widest italic">
                                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                                  <span>View</span>
                              </button>
                              <button (click)="navigateToProfileEdit()" class="py-2.5 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center gap-2 text-[8px] transition-all active:scale-90 text-white/60 hover:text-white uppercase font-black tracking-widest italic">
                                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z"></path></svg>
                                  <span>Edit</span>
                              </button>
                          </div>
                        }
                      </div>
                    </div>
                  </div>
              }
            </div>
           }
          
           <!-- Boost CTA for Free Users -->
          @if (showBoostCTA()) {
             <div class="absolute w-full" [style.top.px]="totalHeight()">
                 <div class="p-8 mt-8 bg-gradient-to-br from-[var(--primary)]/20 to-transparent border border-[var(--primary)]/30 rounded-3xl text-center space-y-6 animate-fade-in-up shadow-2xl">
                    <h4 class="text-2xl font-black italic uppercase text-white tracking-tighter">Page Limit Reached</h4>
                    <p class="text-xs text-white/60 font-bold uppercase tracking-widest max-w-sm mx-auto">Boost your scan to see <b class="text-[var(--primary)]">10 more guys</b> or subscribe for unlimited access.</p>
                    <button (click)="isPaymentModalOpen.set(true)" class="px-10 py-5 bg-[var(--primary)] text-white font-black rounded-full text-xs uppercase tracking-[0.4em] italic shadow-[0_10px_30px_rgba(255,0,162,0.4)] active:scale-95 transition-all">
                       Boost for $1.50
                    </button>
                 </div>
             </div>
          }
        </main>
      </div>

       <!-- Wallet Interaction Modal -->
      @if (walletInteractionUser()) {
        <div class="fixed inset-0 z-[5000] flex items-center justify-center p-4 md:p-8 animate-fade-in">
          <div class="absolute inset-0 bg-black/90 backdrop-blur-3xl" (click)="walletInteractionUser.set(null)"></div>
          <div class="w-full max-w-md glass border border-white/20 rounded-3xl p-8 md:p-12 relative z-10 animate-modal-zoom shadow-[0_0_100px_rgba(0,0,0,0.8)] text-center">
              <img [src]="(walletInteractionUser()!.photos && walletInteractionUser()!.photos.length > 0) ? walletInteractionUser()!.photos[0].data : 'https://picsum.photos/seed/' + walletInteractionUser()!.id + '/200/200'" 
                   alt="User" class="w-24 h-24 rounded-full object-cover border-4 border-white/20 mx-auto mb-6">
              <h3 class="text-3xl font-black italic uppercase text-white tracking-tighter mb-4">
                {{ walletInteractionUser()?.name }}
              </h3>
              <p class="text-sm text-white/70 font-bold uppercase tracking-tight leading-relaxed mb-8">
                Open a direct transaction channel.
              </p>
              <div class="grid grid-cols-2 gap-4">
                  <button (click)="navigateToWalletAction('send')" class="py-8 bg-white/5 border border-white/10 rounded-2xl text-center transition-all hover:bg-white/10 active:scale-95 shadow-2xl">
                    <span class="text-sm font-black uppercase tracking-[0.3em] italic text-white">Send</span>
                  </button>
                  <button (click)="navigateToWalletAction('request')" class="py-8 bg-white/5 border border-white/10 rounded-2xl text-center transition-all hover:bg-white/10 active:scale-95 shadow-2xl">
                    <span class="text-sm font-black uppercase tracking-[0.3em] italic text-white">Request</span>
                  </button>
              </div>
          </div>
        </div>
      }

      <!-- Payment Modal for Boost -->
      @if (isPaymentModalOpen()) {
        <div class="fixed inset-0 z-[5000] flex items-center justify-center p-4 md:p-8 animate-fade-in">
          <div class="absolute inset-0 bg-black/90 backdrop-blur-3xl" (click)="isPaymentModalOpen.set(false)"></div>
          <div class="w-full max-w-lg glass border border-[var(--primary)]/30 rounded-3xl p-8 md:p-12 relative z-10 animate-modal-zoom shadow-[0_0_150px_rgba(255,0,162,0.5)]">
            @if (isProcessingPayment()) {
              <div class="py-12 flex flex-col items-center gap-8">
                  <div class="relative w-24 h-24">
                    <div class="absolute inset-0 border-4 border-[var(--primary)]/10 rounded-full"></div>
                    <div class="absolute inset-0 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <p class="text-[10px] font-black uppercase tracking-[0.4em] text-[var(--primary)] animate-pulse italic">Processing Payment...</p>
              </div>
            } @else {
              <div class="text-center">
                <div class="mb-8">
                    <div class="w-24 h-24 rounded-full bg-[var(--primary)]/10 border-4 border-[var(--primary)]/30 flex items-center justify-center mx-auto shadow-inner">
                      <svg class="w-12 h-12 text-[var(--primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                    </div>
                </div>
                <h3 class="text-3xl font-black italic uppercase text-white tracking-tighter mb-4">Boost Signal</h3>
                <p class="text-sm text-white/70 font-bold uppercase tracking-tight leading-relaxed">Unlock <b class="text-[var(--primary)]">10 more profiles</b> for 24 hours. Cost: <b class="text-[var(--primary)]">$1.50</b>.</p>
              </div>

              <div class="my-8 space-y-4">
                <div class="flex p-1 bg-black/40 rounded-full border border-white/10">
                  <button (click)="paymentMethod.set('wallet')" class="flex-1 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors" [class.bg-white]="paymentMethod() === 'wallet'" [class.text-black]="paymentMethod() === 'wallet'">Wallet</button>
                  <button (click)="paymentMethod.set('card')" class="flex-1 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors" [class.bg-white]="paymentMethod() === 'card'" [class.text-black]="paymentMethod() === 'card'">Card</button>
                  <button (click)="paymentMethod.set('paypal')" class="flex-1 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors" [class.bg-white]="paymentMethod() === 'paypal'" [class.text-black]="paymentMethod() === 'paypal'">PayPal</button>
                </div>
                
                @if (paymentError()) {
                  <p class="text-red-500 text-xs font-bold uppercase tracking-wide text-center pt-2">{{ paymentError() }}</p>
                }

                @if(paymentMethod() === 'wallet') {
                  <div class="p-4 bg-black/40 border border-white/10 rounded-2xl text-center">
                    <p class="text-[8px] font-black uppercase tracking-widest text-white/40">Current Balance</p>
                    <p class="text-2xl font-black italic text-white">{{ walletBalance() | number:'1.2-2' }} USD</p>
                  </div>
                  <button (click)="processWalletPayment()" [disabled]="walletBalance() < 1.5" class="w-full py-5 bg-[var(--primary)] border border-pink-400 text-white font-black rounded-full uppercase tracking-[0.6em] text-[12px] italic active:scale-95 transition-all shadow-[0_10px_40px_rgba(255,0,162,0.4)] disabled:opacity-30 disabled:cursor-not-allowed">
                    Confirm & Pay
                  </button>
                }
                @if(paymentMethod() === 'card') {
                  <button (click)="processCardPayment()" class="w-full py-5 bg-blue-600 text-white font-black rounded-full uppercase tracking-[0.6em] text-[12px] italic active:scale-95 transition-all shadow-[0_10px_40px_rgba(59,130,246,0.4)]">
                    Pay with Card (Stripe)
                  </button>
                }
                @if(paymentMethod() === 'paypal') {
                  <div #paypalContainer class="w-full max-w-sm mx-auto pt-4"></div>
                }
              </div>
              <button (click)="isPaymentModalOpen.set(false)" class="w-full text-center text-[10px] text-white/40 font-black uppercase tracking-widest">Cancel</button>
            }
          </div>
        </div>
      }

      <!-- Full Profile Viewer Modal -->
      @if (viewingProfile()) {
        <div class="fixed inset-0 z-[2000] animate-fade-in">
          <div class="absolute inset-0 bg-black/90 backdrop-blur-3xl" (click)="closeProfileViewer()"></div>
          <div class="absolute inset-0 overflow-y-auto no-scrollbar" (click)="closeProfileViewer()">
             <div class="max-w-2xl mx-auto my-12 glass rounded-3xl p-6 relative animate-modal-zoom" (click)="$event.stopPropagation()">
                <button (click)="closeProfileViewer()" class="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/40 z-50">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3"></path></svg>
                </button>
                
                <div class="flex flex-col items-center gap-8">
                  <div class="w-36 h-36 rounded-3xl overflow-hidden border-4 border-[var(--primary)] p-1.5 shadow-[0_20px_40px_rgba(255,0,162,0.3)] bg-black/40">
                    <img [src]="(viewingProfile()?.photos && viewingProfile()!.photos.length > 0) ? viewingProfile()?.photos[0].data : 'https://picsum.photos/seed/' + viewingProfile()?.id + '/600/600'" class="w-full h-full rounded-2xl object-cover">
                  </div>
                  <div class="text-center space-y-2">
                    <h2 class="text-5xl font-black tracking-tighter uppercase italic text-white">{{ viewingProfile()?.name }}</h2>
                    <p class="text-[10px] font-black uppercase tracking-[1em] text-[var(--accent)] italic">{{ viewingProfile()?.tag }}</p>
                  </div>
                </div>

                @if(viewingProfile() && viewingProfile()?.id !== currentUserProfile()?.id) {
                  <div class="my-8 px-4 space-y-4">
                      <button (click)="openWalletInteraction(viewingProfile()!)" class="w-full py-5 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-4 text-sm font-black uppercase text-white tracking-widest italic hover:bg-white/10 transition-colors">
                         <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
                         <span>Wallet Actions</span>
                      </button>
                      <div class="grid grid-cols-5 gap-4">
                          <button (click)="setInterest(viewingProfile()!, 'not_interested')" class="aspect-square bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg hover:bg-red-500/20 group" [class.bg-red-500/50]="viewingProfile()!.interestStatus === 'not_interested'">
                              <svg class="w-8 h-8 text-white/60 group-hover:text-white" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round"><path d="M6 18L18 6M6 6l12 12"/></svg>
                          </button>
                          <button (click)="sendOink(viewingProfile()!)" class="aspect-square bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-4xl transition-all active:scale-90 shadow-lg hover:bg-white/10 group">
                              <span>🐷</span>
                          </button>
                          <button (click)="likeProfile(viewingProfile()!)" class="relative aspect-square bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg hover:bg-pink-500/20 group" [class.bg-[var(--primary)]]="viewingProfile()!.isFavorited">
                              <svg class="w-8 h-8 group-hover:text-white" [class.text-white]="viewingProfile()!.isFavorited" [class.text-white/60]="!viewingProfile()!.isFavorited" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                          </button>
                          <button (click)="sendDM(viewingProfile()!)" class="aspect-square bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg hover:bg-blue-500/20 group">
                              <svg class="w-8 h-8 text-white/60 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="2" stroke-linecap="round"></path></svg>
                          </button>
                          <button (click)="setInterest(viewingProfile()!, 'interested')" class="aspect-square bg-white/5 border border-white/10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-lg hover:bg-green-500/20 group" [class.bg-green-500/50]="viewingProfile()!.interestStatus === 'interested'">
                              <svg class="w-8 h-8 text-white/60 group-hover:text-white" stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg>
                          </button>
                      </div>
                  </div>
                }

                <div class="space-y-12">
                   <section class="p-8 bg-black/40 border border-white/5 rounded-2xl text-center">
                      <p class="text-[9px] font-black uppercase tracking-[0.8em] text-white/20 italic mb-4">bio broadcast</p>
                      <p class="text-[14px] font-bold text-white/80 italic leading-relaxed uppercase tracking-tight">{{ viewingProfile()?.bio || 'BROADCAST SIGNAL SILENT' }}</p>
                   </section>

                   <section class="space-y-6">
                      <div class="flex items-center gap-4 ml-4"><h3 class="text-[10px] font-black uppercase tracking-[1em] text-white/40 italic">Stats</h3></div>
                      <div class="grid grid-cols-3 gap-3">
                         <div class="p-6 bg-black/40 border border-white/5 rounded-2xl text-center"><p class="text-[8px] font-black uppercase text-white/30 italic mb-2 tracking-widest">Age</p><p class="text-3xl font-black italic text-white tracking-tighter">{{ viewingProfile()?.age }}</p></div>
                         <div class="p-6 bg-black/40 border border-white/5 rounded-2xl text-center"><p class="text-[8px] font-black uppercase text-white/30 italic mb-2 tracking-widest">Height</p><p class="text-3xl font-black italic text-white tracking-tighter">{{ viewingProfile()?.height }}</p></div>
                         <div class="p-6 bg-black/40 border border-white/5 rounded-2xl text-center"><p class="text-[8px] font-black uppercase text-white/30 italic mb-2 tracking-widest">Weight</p><p class="text-3xl font-black italic text-white tracking-tighter">{{ viewingProfile()?.weight }}</p></div>
                      </div>
                   </section>

                   <section class="space-y-6">
                      <div class="flex items-center gap-4 ml-4"><h3 class="text-[10px] font-black uppercase tracking-[1em] text-white/40 italic">Classifications</h3></div>
                      <div class="flex flex-wrap gap-3">
                        @for(cat of viewingProfile()?.categories ?? []; track cat) {
                           <div class="px-5 py-3 bg-gradient-to-br from-[var(--vivid-emerald)]/20 to-transparent border border-[var(--vivid-emerald)]/40 rounded-full text-[var(--vivid-emerald)] text-[10px] font-black uppercase tracking-widest italic">{{ cat }}</div>
                        }
                      </div>
                   </section>
                </div>
             </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { perspective: 2000px; }
    @keyframes gradient-pan { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
    .animate-gradient-pan { animation: gradient-pan 15s ease infinite; }
    @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
    .animate-float { animation: float 8s ease-in-out infinite; }
    .animate-settings-slide { animation: settingsSlide 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes settingsSlide { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    .animate-modal-zoom { animation: modalZoom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.9) translateY(40px); filter: blur(20px); } to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); } }
    .no-scrollbar::-webkit-scrollbar { display: none; }
  `]
})
export class NetworkComponent implements OnInit, OnDestroy, AfterViewInit {
  private subscriptionService = inject(SubscriptionService);
  private router: Router = inject(Router);
  private elementRef = inject(ElementRef);
  private audioService = inject(AudioService);
  private scrollContainer: HTMLElement | null = null;
  private scrollListener = this.onScroll.bind(this);

  @ViewChild('paypalContainer') paypalContainer?: ElementRef;

  activeTab = signal<NetworkTab>('nearby');
  searchQuery = signal<string>('');
  isSettingsOpen = signal(false);
  isSearchOptionsOpen = signal(false);
  isCalculating = signal(false);
  
  boostedProfilesUnlocked = signal(0);
  isPaymentModalOpen = signal(false);
  walletBalance = signal(parseFloat(localStorage.getItem('xs_paypal_balance') || '0'));
  isProcessingPayment = signal(false);
  toastMessage = signal<string | null>(null);
  paymentMethod = signal<PaymentMethod>('wallet');
  paymentError = signal<string | null>(null);
  
  currentUserLocation = signal<{ latitude: number; longitude: number } | null>(null);
  currentUserProfile = signal<NetworkUser | null>(null);

  // Interaction State
  viewingProfile = signal<NetworkUser | null>(null);
  walletInteractionUser = signal<NetworkUser | null>(null);
  interests = signal(new Map<number, InterestStatus>());
  matches = signal<number[]>([]);
  oinks = signal<number[]>([]);

  // 5D Effect State
  mouseX = signal(0);
  mouseY = signal(0);
  containerTilt = computed(() => 'rotateY(' + (this.mouseX() * 0.02) + 'deg) rotateX(' + (this.mouseY() * -0.02) + 'deg)');

  scrollTop = signal(0);
  itemHeight = 420; 
  viewportHeight = 1200; 
  
  // Search options state
  nearbyRange = signal(1500);
  filterOnlineOnly = signal(false);
  filterAgeRange = signal({ min: 18, max: 99 });
  filterRole = signal<string | null>(null);
  filterBodyType = signal<string | null>(null);
  filterLookingFor = signal<string | null>(null);
  filterHeightRange = signal({ min: 140, max: 220 });
  filterWeightRange = signal({ min: 40, max: 150 });

  // Looking settings
  lookingPostAgeFilter = signal<string>('any');
  lookingAgeOptions = [{id: '1h', label: '1 HR'}, {id: '6h', label: '6 HR'}, {id: '24h', label: '24 HR'}, {id: 'any', label: 'Any'}];
  lookingTagFilter = signal<string[]>([]);
  adTags = ['Hosting', 'Bareback', 'Now', 'Public', 'Cruising'];

  // Oinks settings
  oinksSortBy = signal<'newest' | 'distance'>('newest');
  oinksShowOinkedBack = signal(true);
  oinksSortOptions = [{id: 'newest' as const, label: 'Newest'}, {id: 'distance' as const, label: 'Distance'}];

  // Matches settings
  matchesSortBy = signal<'newest' | 'distance' | 'online'>('newest');
  matchesShowOnlineOnly = signal(false);
  matchesSortOptions = [
      {id: 'newest' as const, label: 'Newest'}, 
      {id: 'distance' as const, label: 'Distance'},
      {id: 'online' as const, label: 'Online'}
  ];

  // Search option values
  roleOptions = ['Top', 'Verse', 'Bottom'];
  bodyTypeOptions = ['Slim', 'Athletic', 'Muscle', 'Bear'];
  lookingForOptions = ['Right Now', 'Chat', 'Dates', 'Relationship'];

  private searchTimeout: any;
  users = signal<NetworkUser[]>([]);

  tabs = [
    { id: 'nearby' as NetworkTab, label: 'Nearby' },
    { id: 'looking' as NetworkTab, label: 'Looking' },
    { id: 'matches' as NetworkTab, label: 'Oinks' },
    { id: 'friends' as NetworkTab, label: 'Matches' }
  ];

  filteredUsers = computed(() => {
    const tab = this.activeTab();
    const query = this.searchQuery().toLowerCase();
    let result = this.users().filter(u => u.id !== this.currentUserProfile()?.id);

    if (query) result = result.filter(u => u.name.toLowerCase().includes(query) || u.status.toLowerCase().includes(query));
    
    switch (tab) {
      case 'friends':
        let matchesResult = result.filter(u => this.matches().includes(u.id));
        if (this.matchesShowOnlineOnly()) {
            matchesResult = matchesResult.filter(u => u.online);
        }
        if (this.matchesSortBy() === 'distance') {
            matchesResult.sort((a, b) => a.distance - b.distance);
        } else if (this.matchesSortBy() === 'online') {
            matchesResult.sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0));
        } else { // newest
            matchesResult.sort((a, b) => (b.matchedAt?.getTime() ?? 0) - (a.matchedAt?.getTime() ?? 0));
        }
        return matchesResult;
      case 'looking':
        let lookingResult = result.filter(u => !!u.ad);
        const now = Date.now();
        if (this.lookingPostAgeFilter() !== 'any') {
            const hours = parseInt(this.lookingPostAgeFilter());
            lookingResult = lookingResult.filter(u => u.ad!.postedAt && (now - u.ad!.postedAt.getTime()) < hours * 3600 * 1000);
        }
        if (this.lookingTagFilter().length > 0) {
            lookingResult = lookingResult.filter(u => this.lookingTagFilter().every(tag => u.ad!.tags.includes(tag)));
        }
        return lookingResult.sort((a, b) => b.ad!.postedAt.getTime() - a.ad!.postedAt.getTime());
      
      case 'matches':
        let oinksResult = result.filter(u => u.oinkedMe);
        if (!this.oinksShowOinkedBack()) {
            oinksResult = oinksResult.filter(u => !u.oinkedBack);
        }
        if (this.oinksSortBy() === 'distance') {
            oinksResult.sort((a, b) => a.distance - b.distance);
        } else {
            oinksResult.sort((a, b) => (b.oinkReceivedAt?.getTime() ?? 0) - (a.oinkReceivedAt?.getTime() ?? 0));
        }
        return oinksResult;

      default: // 'nearby'
        let nearbyResult = result.filter(u => u.distance <= this.nearbyRange());
        if (this.filterOnlineOnly()) nearbyResult = nearbyResult.filter(u => u.online);
        
        const ageRange = this.filterAgeRange();
        nearbyResult = nearbyResult.filter(u => u.age >= ageRange.min && u.age <= ageRange.max);
        
        const heightRange = this.filterHeightRange();
        nearbyResult = nearbyResult.filter(u => u.height >= heightRange.min && u.height <= heightRange.max);

        const weightRange = this.filterWeightRange();
        nearbyResult = nearbyResult.filter(u => u.weight >= weightRange.min && u.weight <= weightRange.max);
        
        if(this.filterRole()) nearbyResult = nearbyResult.filter(u => u.role === this.filterRole());
        if(this.filterBodyType()) nearbyResult = nearbyResult.filter(u => u.bodyType === this.filterBodyType());
        if(this.filterLookingFor()) nearbyResult = nearbyResult.filter(u => u.lookingFor === this.filterLookingFor());
        
        return nearbyResult.sort((a, b) => a.distance - b.distance);
    }
  });

  displayableUsers = computed(() => {
    let all = this.filteredUsers();
    
    if (this.activeTab() === 'nearby') {
      if (!this.subscriptionService.isElite()) {
        const limit = 20 + this.boostedProfilesUnlocked();
        all = all.slice(0, limit);
      }
      if (this.currentUserProfile()) {
        return [this.currentUserProfile()!, ...all];
      }
    }
    return all;
  });

  showBoostCTA = computed(() => {
    if (this.activeTab() !== 'nearby' || this.subscriptionService.isElite()) return false;
    const allCount = this.users().filter(u => u.distance <= this.nearbyRange()).length;
    const limit = 20 + this.boostedProfilesUnlocked();
    return allCount > limit;
  });
  
  visibleUsers = computed(() => {
    const all = this.displayableUsers();
    const cols = this.activeTab() === 'nearby' ? 3 : 1;
    if (this.activeTab() === 'looking' || this.activeTab() === 'matches' || this.activeTab() === 'friends') return all;
    
    const startRow = Math.floor(this.scrollTop() / this.itemHeight);
    const startIndex = Math.max(0, startRow * cols - (cols * 2)); 
    const itemsToShow = Math.ceil(this.viewportHeight / this.itemHeight) * cols + (cols * 4); 
    return all.slice(startIndex, startIndex + itemsToShow);
  });

  totalHeight = computed(() => {
    if (this.activeTab() === 'looking' || this.activeTab() === 'matches' || this.activeTab() === 'friends') return 0;
    const cols = this.activeTab() === 'nearby' ? 3 : 2;
    return Math.ceil(this.displayableUsers().length / cols) * this.itemHeight;
  });

  listContentHeight = computed(() => {
    if (this.activeTab() === 'looking' || this.activeTab() === 'matches' || this.activeTab() === 'friends') return null;
    const boostCardHeight = 250;
    return this.totalHeight() + (this.showBoostCTA() ? boostCardHeight : 0);
  });

  viewportTransform = computed(() => 'translate3d(0, ' + Math.max(0, Math.floor(this.scrollTop() / this.itemHeight) * this.itemHeight - this.itemHeight) + 'px, 0)');
  displaySubtext = computed(() => this.filteredUsers().length + ' guys detected');
  
  isMatch = (id: number) => this.matches().includes(id);
  
  constructor() {
    effect(() => {
      if(this.isPaymentModalOpen() && this.paymentMethod() === 'paypal') {
          this.renderPayPalButton();
      }
    });
  }

  ngOnInit() {
    const boostExpiry = localStorage.getItem('xs_boost_expiry');
    if (boostExpiry && Date.now() > parseInt(boostExpiry, 10)) {
        localStorage.removeItem('xs_boost_expiry');
        localStorage.removeItem('xs_boosted_profiles');
        this.boostedProfilesUnlocked.set(0);
        this.showToast('Your boost has expired.');
    } else {
        const boostedCount = parseInt(localStorage.getItem('xs_boosted_profiles') || '0', 10);
        this.boostedProfilesUnlocked.set(boostedCount);
    }

    this.activateGps();
    this.scrollContainer = this.elementRef.nativeElement.closest('main.overflow-y-auto');
    if (this.scrollContainer) this.scrollContainer.addEventListener('scroll', this.scrollListener);
  }

  ngAfterViewInit() {
    // This will trigger the effect to render PayPal button if modal is opened with PayPal selected initially
  }

  ngOnDestroy() { if (this.scrollContainer) this.scrollContainer.removeEventListener('scroll', this.scrollListener); }
  
  onMouseMove(e: MouseEvent) { this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100); }
  onTouchMove(e: TouchEvent) { if (e.touches[0]) { this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100); } }
  
  onScroll(event: Event) {
    if (event.target) {
      this.scrollTop.set((event.target as HTMLElement).scrollTop);
    }
  }

  private activateGps() {
    navigator.geolocation.getCurrentPosition(
      p => this.handleLocation(p.coords), 
      () => this.handleLocation({ latitude: 37.77, longitude: -122.41 })
    );
  }

  private handleLocation(coords: { latitude: number; longitude: number; }) {
      this.currentUserLocation.set(coords);
      this.generateInitialGrid();
  }

  private calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => Math.acos(Math.sin(lat1*Math.PI/180)*Math.sin(lat2*Math.PI/180) + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.cos((lon2-lon1)*Math.PI/180)) * 6371e3;

  private generateInitialGrid() {
    this.isCalculating.set(true);
    const { latitude, longitude } = this.currentUserLocation()!;
    const savedProfile = JSON.parse(localStorage.getItem('xs_user_profile') || '{}');
    this.currentUserProfile.set({
      id: 0, name: savedProfile.alias || 'YOU', age: savedProfile.age || 25,
      distance: 0, locationName: 'Your Location', online: true, status: 'Online',
      tag: 'You', vibe: '', isAnalyzing: false, matchScore: 100, relationship: 'Self',
      mutuals: 0, interests: [], bio: savedProfile.bio || 'Your bio.', verified: true, oinks: 0, likedMe: false,
      likes: 0, interestStatus: 'none', height: savedProfile.height || 180, weight: savedProfile.weight || 80,
      role: savedProfile.role || 'Verse', lookingFor: savedProfile.lookingFor || 'Right Now', bodyType: savedProfile.bodyType || 'Athletic',
      categories: savedProfile.categories || [],
      photos: savedProfile.photos || [],
      oinkedMe: false
    });

    const roles = ['Top', 'Verse', 'Bottom'];
    const bodyTypes = ['Slim', 'Athletic', 'Muscle', 'Bear', 'Average'];
    const lookingForOptions = ['Right Now', 'Chat', 'Dates', 'Relationship'];
    const adTitles = ['Hosting Now', 'Looking for Top', 'Inexperienced Bottom', 'Public Fun?', 'Need to Breed'];
    const adDetails = ['Got a place to myself. Looking for a hung top to come over and use me.', 'Looking for a hot, masc top for fun. Can travel.', 'New to this, looking for someone patient to show me the ropes.', 'Feeling adventurous. Anyone up for some cruising or public play?', 'Overdue for a load. Come fill me up.'];
    const locationNames = ['Downtown Core', 'West End', 'The Valley', 'North District', 'Bayview', 'Midtown', 'Uptown', 'The Heights'];
    
    const newUsers: NetworkUser[] = Array.from({ length: 150 }, (_, i) => {
        const id = i + 1;
        const randomLat = latitude + (Math.random() - 0.5) * 0.1; // ~10km radius
        const randomLon = longitude + (Math.random() - 0.5) * 0.1;
        const distance = this.calculateDistance(latitude, longitude, randomLat, randomLon);
        const hasAd = Math.random() < 0.2;
        const oinkedMe = Math.random() < 0.15;
        const matched = Math.random() < 0.1;

        // FIX: The returned object was incomplete, causing a type error.
        // The object now includes all required properties from the NetworkUser interface.
        return {
            id,
            name: 'User_' + id,
            distance,
            locationName: locationNames[id % locationNames.length],
            online: Math.random() < 0.6,
            status: 'Looking for fun',
            tag: 'Tag_' + id,
            vibe: 'Chill',
            isAnalyzing: false,
            matchScore: Math.floor(Math.random() * 50) + 50,
            relationship: 'Single',
            mutuals: Math.floor(Math.random() * 5),
            interests: ['Music', 'Movies', 'Gaming'],
            bio: 'Bio for User_' + id + '. Just a regular guy looking for some fun.',
            isFavorited: Math.random() < 0.2,
            isBuddy: Math.random() < 0.1,
            oinks: Math.floor(Math.random() * 10),
            verified: Math.random() < 0.8,
            likedMe: Math.random() < 0.3,
            lat: randomLat,
            lon: randomLon,
            age: Math.floor(Math.random() * 30) + 18,
            likes: Math.floor(Math.random() * 100),
            interestStatus: 'none' as InterestStatus,
            height: Math.floor(Math.random() * 40) + 150, // 150-190 cm
            weight: Math.floor(Math.random() * 40) + 60, // 60-100 kg
            role: roles[id % roles.length],
            lookingFor: lookingForOptions[id % lookingForOptions.length],
            bodyType: bodyTypes[id % bodyTypes.length],
            categories: ['Bareback', 'NSA', 'Right Now'],
            photos: [{data: 'https://picsum.photos/seed/' + id + '/400/600'}],
            ad: hasAd ? {
                title: adTitles[id % adTitles.length],
                details: adDetails[id % adDetails.length],
                postedAt: new Date(Date.now() - Math.random() * 86400000), // within last 24h
                expiresAt: new Date(Date.now() + Math.random() * 86400000),
                tags: ['Hosting', 'Now'],
                likes: Math.floor(Math.random() * 20),
                isLiked: false
            } : undefined,
            oinkedMe: oinkedMe,
            oinkedBack: oinkedMe ? Math.random() < 0.5 : false,
            oinkReceivedAt: oinkedMe ? new Date(Date.now() - Math.random() * 86400000) : undefined,
            interestInMe: Math.random() < 0.25,
            matchedAt: matched ? new Date(Date.now() - Math.random() * 86400000 * 3) : undefined
        };
    });
    this.users.set(newUsers);
    this.matches.set(newUsers.filter(u => u.matchedAt).map(u => u.id));
    this.oinks.set(newUsers.filter(u => u.oinkedMe).map(u => u.id));
    this.isCalculating.set(false);
  }

  onSearchInput(query: string) {
    this.searchQuery.set(query);
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      // a search function could be called here if needed, but computed property handles it.
    }, 300);
  }

  updateAgeRange() {
    // ensure min is not greater than max
    if (this.filterAgeRange().min > this.filterAgeRange().max) {
      this.filterAgeRange.update(r => ({ ...r, min: r.max }));
    }
  }

  updateHeightRange() {
    if (this.filterHeightRange().min > this.filterHeightRange().max) {
      this.filterHeightRange.update(r => ({ ...r, min: r.max }));
    }
  }

  updateWeightRange() {
    if (this.filterWeightRange().min > this.filterWeightRange().max) {
      this.filterWeightRange.update(r => ({ ...r, min: r.max }));
    }
  }

  toggleLookingTag(tag: string) {
    this.lookingTagFilter.update(tags => {
      if (tags.includes(tag)) {
        return tags.filter(t => t !== tag);
      } else {
        return [...tags, tag];
      }
    });
  }

  timeSince(date: Date): string {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return Math.floor(seconds) + "s ago";
  }

  timeRemaining(date: Date): string {
    const seconds = Math.floor((date.getTime() - new Date().getTime()) / 1000);
    if (seconds < 0) return 'Expired';
    let interval = seconds / 86400;
    if (interval > 1) return 'in ' + Math.floor(interval) + 'd';
    interval = seconds / 3600;
    if (interval > 1) return 'in ' + Math.floor(interval) + 'h';
    interval = seconds / 60;
    if (interval > 1) return 'in ' + Math.floor(interval) + 'm';
    return 'in ' + Math.floor(seconds) + 's';
  }

  sendOink(user: NetworkUser) { 
    this.showToast('Oink sent to ' + user.name); 
    this.audioService.playInteraction();
  }
  likeAd(user: NetworkUser) {
    this.audioService.playClick();
    this.users.update(users => users.map(u => {
      if (u.id === user.id && u.ad) {
        return { ...u, ad: { ...u.ad, isLiked: !u.ad.isLiked, likes: u.ad.isLiked ? u.ad.likes - 1 : u.ad.likes + 1 }};
      }
      return u;
    }));
  }
  sendDM(user: NetworkUser) {
    this.router.navigate(['/signals'], { queryParams: { dm: user.id, name: user.name } });
  }
  setInterest(user: NetworkUser, status: InterestStatus) {
    if (user.interestStatus === status) {
        status = 'none'; // Toggle off
    }
    if (status === 'not_interested') {
        this.audioService.playDeny();
    } else {
        this.audioService.playClick();
    }
    this.users.update(users => users.map(u => u.id === user.id ? { ...u, interestStatus: status } : u));
  }
  oinkBack(user: NetworkUser) {
    this.audioService.playInteraction();
    this.users.update(users => users.map(u => u.id === user.id ? { ...u, oinkedBack: true } : u));
    this.showToast('Oinked back at ' + user.name);
  }
  sendWave(user: NetworkUser) { 
    this.showToast('Wave sent to ' + user.name);
    this.audioService.playInteraction(); 
  }
  likeProfile(user: NetworkUser) {
    this.audioService.playConfirm();
    this.users.update(users => users.map(u => u.id === user.id ? { ...u, isFavorited: !u.isFavorited, likes: u.isFavorited ? u.likes - 1 : u.likes + 1 } : u));
  }
  openWalletInteraction(user: NetworkUser) { this.walletInteractionUser.set(user); }

  openProfileViewer(user: NetworkUser) { this.viewingProfile.set(user); }
  closeProfileViewer() { this.viewingProfile.set(null); }
  navigateToProfileEdit() { this.router.navigate(['/profile']); }
  
  navigateToWalletAction(action: 'send' | 'request') {
    const user = this.walletInteractionUser();
    if (user) {
      this.router.navigate(['/profile'], { queryParams: { tab: 'wallet', walletAction: action, recipient: user.name } });
      this.walletInteractionUser.set(null);
    }
  }

  private applyBoost() {
    this.boostedProfilesUnlocked.update(v => v + 10);
    localStorage.setItem('xs_boosted_profiles', this.boostedProfilesUnlocked().toString());
    const expiryTime = Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem('xs_boost_expiry', expiryTime.toString());
    this.isProcessingPayment.set(false);
    this.isPaymentModalOpen.set(false);
    this.showToast('Boost Activated! 10 profiles unlocked for 24 hours.');
  }

  processWalletPayment() {
    this.paymentError.set(null);
    if (this.walletBalance() < 1.5) {
        this.paymentError.set('Insufficient funds. Add funds in your profile wallet.');
        return;
    }
    this.isProcessingPayment.set(true);
    setTimeout(() => {
        this.walletBalance.update(b => b - 1.5);
        localStorage.setItem('xs_paypal_balance', this.walletBalance().toString());
        this.applyBoost();
    }, 1500);
  }

  processCardPayment() {
      this.paymentError.set(null);
      this.isProcessingPayment.set(true);
      setTimeout(() => {
          this.applyBoost();
      }, 2000);
  }

  private renderPayPalButton() {
    if (typeof paypal === 'undefined' || !this.paypalContainer?.nativeElement) {
      setTimeout(() => this.renderPayPalButton(), 100);
      return;
    }
    this.paypalContainer.nativeElement.innerHTML = '';
    paypal.Buttons({
      createOrder: (data: any, actions: any) => {
        return actions.order.create({
          purchase_units: [{
            description: 'In.xS Profile Boost',
            amount: { value: '1.50', currency_code: 'USD' }
          }]
        });
      },
      onApprove: async (data: any, actions: any) => {
        this.isProcessingPayment.set(true);
        await actions.order.capture();
        this.applyBoost();
      },
      onError: (err: any) => {
        console.error('PayPal Error:', err);
        this.paymentError.set('An error occurred with PayPal. Please try again.');
        this.isProcessingPayment.set(false);
      }
    }).render(this.paypalContainer.nativeElement);
  }

  private showToast(message: string) {
    this.toastMessage.set(message);
    setTimeout(() => this.toastMessage.set(null), 2500);
  }
}
