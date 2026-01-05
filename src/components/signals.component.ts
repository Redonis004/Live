
import { Component, signal, inject, OnInit, computed, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AiService } from '../services/ai.service';

type ChatSubTab = 'dms' | 'rooms' | 'pings';
type PingType = 'oink' | 'like' | 'smile' | 'tip';

interface ChatMessage {
  id: number;
  sender: string;
  text: string;
  isMe: boolean;
  time: string;
  unread?: boolean;
}

interface RoomMetadata {
  id: string;
  lastMessageAt: number;
  unreadCount: number;
}

interface LiveUser {
  id: string;
  userName: string;
  avatar: string;
  isMe: boolean;
  stream?: MediaStream;
}

interface SocialPing {
  id: number;
  userName: string;
  type: PingType;
  time: string;
  read: boolean;
  amount?: number;
}

@Component({
  selector: 'app-signals',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col h-[calc(100vh-12rem)] w-full overflow-hidden">
      
      <!-- Primary Header & Sub-Tabs -->
      <div class="flex-none p-4 pb-0 flex items-center gap-3">
        <div class="flex-1 flex p-1 bg-white/5 backdrop-blur-2xl rounded-[2rem] border border-white/10 shadow-2xl">
          @for (tab of tabs; track tab.id) {
            <button 
              (click)="setActiveTab(tab.id)"
              class="flex-1 py-3 px-4 rounded-[1.5rem] text-[9px] font-black uppercase tracking-[0.2em] transition-all duration-500 relative group overflow-hidden"
              [class.text-white]="activeSubTab() === tab.id"
              [class.text-gray-500]="activeSubTab() !== tab.id"
            >
              @if (activeSubTab() === tab.id) {
                <div class="absolute inset-0 bg-gradient-to-r from-[var(--vivid-emerald)] via-[var(--accent)] to-[var(--secondary)] animate-fade-in"></div>
              }
              <span class="relative z-10">{{ tab.label }}</span>
            </button>
          }
        </div>
        
        <!-- Contextual Settings Toggle -->
        <button (click)="isSettingsOpen.set(true)" 
                class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-gray-500 hover:text-white transition-all active:scale-90 shadow-xl shrink-0 group">
           <svg class="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" stroke-width="2.5"></path>
             <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" stroke-width="2.5"></path>
           </svg>
        </button>
      </div>

      <!-- Settings Overlay Modal -->
      @if (isSettingsOpen()) {
        <div class="fixed inset-0 z-[1000] flex items-end justify-center">
          <div class="absolute inset-0 bg-black/95 backdrop-blur-3xl animate-fade-in" (click)="isSettingsOpen.set(false)"></div>
          <div class="w-full max-w-xl glass border-t border-white/20 rounded-t-[4rem] p-10 relative z-10 shadow-[0_50px_150px_rgba(0,0,0,1)] animate-settings-slide">
             <div class="flex justify-between items-center mb-10">
                <div>
                   <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">{{ activeSubTab() }} Neural Protocols</h3>
                   <p class="text-[9px] font-black text-gray-500 uppercase tracking-[0.4em] mt-1">Refine Channel Management</p>
                </div>
                <button (click)="isSettingsOpen.set(false)" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 hover:bg-white/10 transition-all">
                   <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                </button>
             </div>
             
             <div class="space-y-8 max-h-[60vh] overflow-y-auto no-scrollbar pb-10">
                @switch (activeSubTab()) {
                  @case ('dms') {
                    <div class="space-y-6">
                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10 group transition-all hover:bg-white/10">
                          <div>
                             <h5 class="text-[11px] font-black text-white uppercase tracking-widest italic">Neural Stealth Mode</h5>
                             <p class="text-[9px] text-gray-500 mt-1 uppercase">Hides your online presence from DMs</p>
                          </div>
                          <button (click)="dmStealth.set(!dmStealth())" class="w-14 h-7 rounded-full relative transition-all shadow-inner" [class.bg-[var(--primary)]]="dmStealth()" [class.bg-white/10]="!dmStealth()">
                             <div class="absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow-xl" [class.left-8]="dmStealth()" [class.left-1]="!dmStealth()"></div>
                          </button>
                       </div>
                    </div>
                  }
                  @case ('rooms') {
                    <div class="space-y-6">
                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10 group transition-all hover:bg-white/10">
                          <div>
                             <h5 class="text-[11px] font-black text-white uppercase tracking-widest italic">Public Discovery</h5>
                             <p class="text-[9px] text-gray-500 mt-1 uppercase">Allow others to see your active rooms</p>
                          </div>
                          <button (click)="roomsDiscovery.set(!roomsDiscovery())" class="w-14 h-7 rounded-full relative transition-all shadow-inner" [class.bg-[var(--vivid-emerald)]]="roomsDiscovery()" [class.bg-white/10]="!roomsDiscovery()">
                             <div class="absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow-xl" [class.left-8]="roomsDiscovery()" [class.left-1]="!roomsDiscovery()"></div>
                          </button>
                       </div>
                    </div>
                  }
                  @case ('pings') {
                    <div class="space-y-6">
                       <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                          <div>
                             <h5 class="text-[11px] font-black text-white uppercase tracking-widest italic">Filter Protocol</h5>
                             <p class="text-[9px] text-gray-500 mt-1 uppercase">{{ pingsFilter() === 'all' ? 'Showing All Interactions' : 'Oinks Only' }}</p>
                          </div>
                          <div class="flex p-1 bg-black/40 rounded-xl">
                             <button (click)="pingsFilter.set('all')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="pingsFilter() === 'all'">All</button>
                             <button (click)="pingsFilter.set('oinks')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="pingsFilter() === 'oinks'">Oinks</button>
                          </div>
                       </div>
                       <button (click)="clearPings()" class="w-full py-5 border border-white/10 bg-white/5 rounded-3xl text-gray-500 text-[10px] font-black uppercase tracking-[0.4em] hover:text-white transition-all">Clear Social Ledger</button>
                    </div>
                  }
                }
             </div>
          </div>
        </div>
      }

      <!-- Directory vs Chat View Logic -->
      <div class="flex-1 overflow-hidden relative">
        
        <!-- View 1: Conversations / Pings Directory -->
        @if (!currentActiveRoom()) {
          <div class="h-full overflow-y-auto no-scrollbar p-5 space-y-4 animate-fade-in pb-20">
            
            <!-- Room/DM Header Summary (For DMs) -->
            @if (activeSubTab() === 'dms') {
              <div class="p-6 bg-gradient-to-br from-[var(--primary)]/10 via-black/40 to-transparent border border-white/10 rounded-[2.5rem] mb-6 shadow-2xl flex items-center justify-between">
                <div>
                  <h3 class="text-[10px] font-black uppercase tracking-[0.5em] text-[var(--primary)] italic mb-1">Direct Signal Inbox</h3>
                  <p class="text-white text-xl font-black italic uppercase tracking-tighter">Inflow Terminal</p>
                </div>
                <div class="flex items-center gap-4">
                  <div class="text-right">
                    <p class="text-[8px] font-black text-gray-600 uppercase tracking-widest">Unread Total</p>
                    <p class="text-2xl font-black italic text-white">{{ totalDMUnread() }}</p>
                  </div>
                  <div class="w-12 h-12 rounded-full bg-[var(--primary)] flex items-center justify-center shadow-[0_0_20px_var(--primary)] animate-pulse border border-white/20">
                    <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" stroke-width="2.5"></path></svg>
                  </div>
                </div>
              </div>
            }

            <!-- Room/DM List -->
            @if (activeSubTab() === 'rooms' || activeSubTab() === 'dms') {
              <div class="space-y-4">
                @for (room of filteredRooms(); track room) {
                  <div class="relative group">
                    <button (click)="openRoom(room)" 
                            class="w-full p-6 glass border border-white/10 rounded-[2.5rem] flex items-center justify-between transition-all active:scale-95 shadow-xl hover:border-[var(--accent)]/50">
                      <div class="flex items-center gap-5 min-w-0">
                        <div class="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center overflow-hidden shadow-inner group-hover:scale-110 transition-transform shrink-0">
                          @if (room.startsWith('@')) {
                            <div class="w-full h-full flex items-center justify-center text-2xl">👤</div>
                          } @else {
                            <img [src]="getRoomAvatar(room)" class="w-full h-full object-cover">
                          }
                        </div>
                        <div class="text-left min-w-0 overflow-hidden">
                          <h4 class="text-[14px] font-black uppercase italic tracking-tighter text-white truncate">{{ room }}</h4>
                          <p class="text-[10px] text-gray-500 font-bold truncate mt-1">
                            {{ getSnippet(room) }}
                          </p>
                        </div>
                      </div>
                      
                      <div class="flex flex-col items-end gap-2 shrink-0">
                        <span class="text-[8px] font-black text-gray-700 uppercase">{{ getRecency(room) }}</span>
                        @if (getUnreadCount(room); as count) {
                          <div class="px-2.5 py-1 bg-[var(--primary)] text-white text-[9px] font-black rounded-full shadow-[0_0_15px_var(--primary)] animate-pulse">
                            {{ count }}
                          </div>
                        }
                      </div>
                    </button>

                    <!-- Interaction Matrix Overlay (Context Menu on Hover) -->
                    <div class="absolute -right-2 top-1/2 -translate-y-1/2 flex flex-col gap-2 translate-x-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 z-10 pointer-events-none group-hover:pointer-events-auto">
                        <button (click)="openRoom(room)" class="w-10 h-10 bg-[var(--accent)] rounded-full border border-white/20 flex items-center justify-center shadow-xl active:scale-75 text-black">
                           <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" stroke-width="3"></path></svg>
                        </button>
                        <button (click)="oinkAction(room)" class="w-10 h-10 bg-[var(--vivid-gold)] rounded-full border border-white/20 flex items-center justify-center shadow-xl active:scale-75 text-black">
                           <span class="text-lg">🐷</span>
                        </button>
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Pings Ledger (Oinks, Likes, Smiles, Tips) -->
            @if (activeSubTab() === 'pings') {
               <div class="space-y-6 pb-24">
                 <div class="p-6 bg-white/5 border border-white/10 rounded-[2.5rem] flex items-center justify-between shadow-2xl overflow-hidden relative">
                    <div class="absolute inset-0 bg-gradient-to-r from-[var(--vivid-gold)]/5 to-transparent"></div>
                    <div>
                       <h3 class="text-[9px] font-black uppercase tracking-[0.4em] text-[var(--vivid-gold)] italic mb-1">Social Pulse Registry</h3>
                       <p class="text-white text-xl font-black italic uppercase tracking-tighter">Engagement Ledger</p>
                    </div>
                    <div class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                       <span class="text-2xl animate-pulse">🔥</span>
                    </div>
                 </div>

                 <div class="grid grid-cols-1 gap-4">
                    @for (ping of filteredPings(); track ping.id) {
                      <div class="relative group">
                        <div class="p-6 glass border rounded-[3rem] flex items-center justify-between transition-all duration-500 hover:bg-white/5 shadow-xl"
                             [class.border-white/10]="ping.read"
                             [class.border-[var(--accent)]/30]="!ping.read">
                           
                           <div class="flex items-center gap-5">
                              <!-- Ping Icon Visual -->
                              <div class="w-16 h-16 rounded-[1.8rem] flex items-center justify-center text-3xl shadow-inner relative group-hover:scale-105 transition-transform overflow-hidden"
                                   [style.backgroundColor]="getPingColor(ping.type) + '11'"
                                   [style.border]="'1px solid ' + getPingColor(ping.type) + '22'">
                                 <div class="absolute inset-0 opacity-10 animate-pulse" [style.backgroundColor]="getPingColor(ping.type)"></div>
                                 <span class="relative z-10">{{ getPingIcon(ping.type) }}</span>
                                 @if (!ping.read) {
                                   <div class="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--accent)] animate-ping"></div>
                                 }
                              </div>
                              
                              <div class="text-left">
                                 <h4 class="text-[13px] font-black uppercase italic tracking-tighter text-white">{{ ping.userName }}</h4>
                                 <p class="text-[9px] font-black text-gray-500 uppercase tracking-widest mt-1">
                                    {{ getPingDescription(ping) }}
                                 </p>
                                 <p class="text-[7px] font-bold text-gray-700 mt-1 mono">{{ ping.time }} // SYNCHRONIZED</p>
                              </div>
                           </div>

                           <!-- Managed Actions Toolbar -->
                           <div class="flex items-center gap-2">
                              <button (click)="replyToPing(ping)" class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group/btn hover:bg-[var(--accent)] transition-all active:scale-75 shadow-lg">
                                 <svg class="w-4 h-4 text-gray-400 group-hover/btn:text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                              </button>
                              <button (click)="oinkBack(ping)" class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group/btn hover:bg-[var(--vivid-gold)] transition-all active:scale-75 shadow-lg">
                                 <span class="text-lg group-hover/btn:scale-125 transition-transform">🐷</span>
                              </button>
                              <button (click)="ignorePing(ping.id)" class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group/btn hover:bg-red-500 transition-all active:scale-75 shadow-lg">
                                 <svg class="w-4 h-4 text-gray-400 group-hover/btn:text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                              </button>
                           </div>
                        </div>

                        <!-- Hover Reveal Utility Bar -->
                        <div class="absolute -bottom-2 right-12 translate-y-4 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 z-50">
                           <div class="flex p-1.5 bg-black/80 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl gap-2">
                              <button (click)="tipPing(ping)" class="px-3 py-1.5 rounded-xl bg-[var(--vivid-gold)] text-black text-[8px] font-black uppercase tracking-widest active:scale-90">Tip LUX</button>
                              <button (click)="linkBuddyPing(ping)" class="px-3 py-1.5 rounded-xl bg-[var(--vivid-emerald)] text-black text-[8px] font-black uppercase tracking-widest active:scale-90">Link Node</button>
                           </div>
                        </div>
                      </div>
                    } @empty {
                      <div class="py-24 flex flex-col items-center justify-center opacity-30 text-center animate-fade-in">
                         <div class="w-20 h-20 rounded-full border border-dashed border-white/20 flex items-center justify-center mb-6">
                            <span class="text-3xl grayscale">📭</span>
                         </div>
                         <p class="text-[10px] font-black uppercase tracking-[0.5em] italic">Spectrum Null</p>
                         <p class="text-[8px] font-bold text-gray-700 uppercase tracking-widest mt-2">No active engagement signals in ledger.</p>
                      </div>
                    }
                 </div>
               </div>
            }
          </div>
        }

        <!-- View 2: Immersive Room Interface -->
        @if (currentActiveRoom(); as activeRoom) {
          <div class="h-full flex flex-col bg-[#050208] relative z-[500] animate-slide-up">
             
             <!-- Unified Room Header -->
             <div class="flex-none p-5 flex items-center gap-4 bg-black/60 backdrop-blur-3xl border-b border-white/10 shadow-2xl">
                <button (click)="closeChat()" class="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 active:scale-90 transition-all">
                   <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" stroke-width="3"></path></svg>
                </button>
                <div class="flex-1 min-w-0">
                   <h3 class="text-xl font-black italic uppercase tracking-tighter text-white truncate">{{ activeRoom }}</h3>
                   <div class="flex items-center gap-2">
                      <div class="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping"></div>
                      <span class="text-[8px] font-black text-[var(--accent)] uppercase tracking-widest">Spectrum Live</span>
                   </div>
                </div>
                <!-- Interactive Action Matrix for Room -->
                <div class="flex gap-2">
                   <button (click)="pulseCheck()" class="w-10 h-10 rounded-xl bg-[var(--vivid-emerald)]/10 border border-[var(--vivid-emerald)]/30 flex items-center justify-center text-lg active:scale-75 transition-all">⚡</button>
                   <button (click)="dropLux()" class="w-10 h-10 rounded-xl bg-[var(--vivid-gold)]/10 border border-[var(--vivid-gold)]/30 flex items-center justify-center text-[10px] font-black active:scale-75 transition-all">LX</button>
                   <div class="w-10 h-10 rounded-xl overflow-hidden border border-white/20 shadow-xl ml-2">
                      @if (activeRoom.startsWith('@')) {
                        <div class="w-full h-full flex items-center justify-center text-lg bg-white/5">👤</div>
                      } @else {
                        <img [src]="getRoomAvatar(activeRoom)" class="w-full h-full object-cover">
                      }
                   </div>
                </div>
             </div>

             <!-- THE LIVE STAGE: Designated Section for Live Users -->
             <div class="flex-none p-5 bg-black/40 border-b border-white/5 overflow-x-auto no-scrollbar scroll-smooth flex gap-6 items-center">
                <!-- Go Live Button -->
                <button (click)="toggleLive()" 
                        class="flex-none w-20 h-20 rounded-full border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-1 group relative overflow-hidden transition-all active:scale-90"
                        [class.border-[var(--primary)]]="isUserLive()">
                   @if (isUserLive()) {
                      <video #localVideo autoplay playsinline muted class="absolute inset-0 w-full h-full object-cover rounded-full rotate-180"></video>
                      <div class="absolute inset-0 bg-[var(--primary)]/20 animate-pulse"></div>
                   } @else {
                      <span class="text-2xl group-hover:scale-125 transition-transform">📹</span>
                   }
                   <span class="text-[7px] font-black uppercase tracking-widest text-white/40 group-hover:text-white transition-colors">
                      {{ isUserLive() ? 'LIVE' : 'GO LIVE' }}
                   </span>
                </button>

                <!-- Peer Live Feed Directory -->
                @for (live of activeLiveUsers(); track live.id) {
                  <button class="flex-none flex flex-col items-center gap-2 group">
                     <div class="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-[var(--primary)] to-[var(--accent)] relative shadow-2xl animate-neural-burst">
                        <div class="absolute inset-0 rounded-full animate-ping bg-[var(--primary)] opacity-20"></div>
                        <div class="w-full h-full rounded-full bg-zinc-900 border-2 border-black overflow-hidden relative">
                           <img [src]="live.avatar" class="w-full h-full object-cover opacity-80 group-hover:scale-110 transition-transform">
                           <div class="absolute bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-red-600 rounded-full text-[6px] font-black text-white shadow-lg italic">LIVE</div>
                        </div>
                     </div>
                     <span class="text-[8px] font-black uppercase text-white/60 tracking-tighter italic">{{ live.userName }}</span>
                  </button>
                }
             </div>

             <!-- Message Ledger -->
             <div class="flex-1 overflow-y-auto p-5 space-y-4 no-scrollbar scroll-smooth">
                @for (msg of activeMessages(); track msg.id) {
                  <div class="flex flex-col" [class.items-end]="msg.isMe">
                    <div class="flex items-center gap-2 mb-1" [class.flex-row-reverse]="msg.isMe">
                       <span class="text-[9px] font-black uppercase italic" 
                             [class.text-[var(--primary)]]="!msg.isMe && msg.sender !== 'ORACLE' && msg.sender !== 'SYSTEM'"
                             [class.text-gray-500]="msg.sender === 'SYSTEM'">{{ msg.sender }}</span>
                       <span class="text-[8px] text-gray-600 mono">{{ msg.time }}</span>
                    </div>
                    <div class="max-w-[85%] p-4 rounded-[1.8rem]" 
                         [class.rounded-tr-none]="msg.isMe"
                         [class.rounded-tl-none]="!msg.isMe"
                         [class.bg-[var(--primary)]]="msg.isMe" 
                         [class.text-white]="msg.isMe" 
                         [class.font-black]="msg.isMe"
                         [class.bg-white/5]="!msg.isMe"
                         [class.border]="!msg.isMe"
                         [class.border-white/10]="!msg.isMe">
                      <p class="text-[13px] leading-relaxed break-words">{{ msg.text }}</p>
                    </div>
                  </div>
                }
             </div>

             <!-- Input Pulse -->
             <div class="p-5 bg-black/60 backdrop-blur-3xl border-t border-white/5">
                <div class="flex gap-3 items-center glass p-2 rounded-[2.5rem] border border-white/10 shadow-inner">
                   <button class="w-12 h-12 flex-none flex items-center justify-center bg-white/5 border border-white/10 rounded-full text-white active:scale-90 transition-all">
                      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3"></path></svg>
                   </button>
                   <input [(ngModel)]="currentText" 
                          (keyup.enter)="send()"
                          [placeholder]="inputPlaceholder()"
                          class="flex-1 min-w-0 bg-transparent px-3 py-2 text-[13px] text-white focus:outline-none italic font-bold placeholder:text-white/20">
                   <button (click)="send()" 
                           [disabled]="!currentText"
                           class="w-12 h-12 flex-none bg-[var(--primary)] text-white rounded-full flex items-center justify-center shadow-lg active:scale-90 disabled:opacity-20 transition-all">
                      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" stroke-width="3"></path></svg>
                   </button>
                </div>
             </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .no-scrollbar::-webkit-scrollbar { display: none; }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    @keyframes neuralBurst { 0% { transform: scale(0.9); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-neural-burst { animation: neuralBurst 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes settingsSlide { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
    .animate-settings-slide { animation: settingsSlide 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  `]
})
export class SignalsComponent implements OnInit, OnDestroy {
  private aiService = inject(AiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  @ViewChild('localVideo') localVideo!: ElementRef<HTMLVideoElement>;

  activeSubTab = signal<ChatSubTab>('rooms');
  currentActiveRoom = signal<string | null>(null);
  currentText = '';
  isBotTyping = signal(false);
  isSettingsOpen = signal(false);
  isUserLive = signal(false);
  localStream: MediaStream | null = null;

  activeLiveUsers = signal<LiveUser[]>([
    { id: 'l1', userName: 'VORTEX_69', avatar: 'https://picsum.photos/seed/l1/100/100', isMe: false },
    { id: 'l2', userName: 'NEON_BREEDER', avatar: 'https://picsum.photos/seed/l2/100/100', isMe: false },
    { id: 'l3', userName: 'RAW_ALPHA', avatar: 'https://picsum.photos/seed/l3/100/100', isMe: false }
  ]);

  // Settings
  dmStealth = signal(false);
  dmEncryption = signal(100);
  roomsDiscovery = signal(true);
  pingsFilter = signal<'all' | 'oinks'>('all');

  tabs = [
    { id: 'dms' as ChatSubTab, label: 'DMs' },
    { id: 'rooms' as ChatSubTab, label: 'Rooms' },
    { id: 'pings' as ChatSubTab, label: 'Pings' }
  ];

  socialPings = signal<SocialPing[]>([
    { id: 1, userName: 'AXEL_9', type: 'oink', time: '21:15', read: false },
    { id: 2, userName: 'NEON_P', type: 'like', time: '20:45', read: true },
    { id: 3, userName: 'VORTEX_69', type: 'smile', time: '22:10', read: false },
    { id: 4, userName: 'KAI_X', type: 'tip', time: '23:05', read: false, amount: 25.00 },
    { id: 5, userName: 'SHADOW', type: 'oink', time: '00:15', read: true }
  ]);
  
  // THEMED ROOMS
  chatRooms = signal(['BAREBACK_FUCKERS', 'BREEDING_ZONE', 'RAW_ALPHA_HUB', 'VULNERABLE_SYNC']);
  
  roomMessages = signal<Record<string, ChatMessage[]>>({
    'BAREBACK_FUCKERS': [
      { id: 1, sender: 'SYSTEM', text: 'End-to-end encrypted connection established in BAREBACK_FUCKERS.', isMe: false, time: '21:14' },
      { id: 2, sender: 'VORTEX_69', text: 'Who is live in the hub tonight? 📹', isMe: false, time: '21:15' },
    ],
    'BREEDING_ZONE': [],
    'RAW_ALPHA_HUB': [],
    'VULNERABLE_SYNC': []
  });

  roomMetadata = signal<Record<string, RoomMetadata>>({
    'BAREBACK_FUCKERS': { id: 'BAREBACK_FUCKERS', lastMessageAt: Date.now() - 100000, unreadCount: 0 },
    'BREEDING_ZONE': { id: 'BREEDING_ZONE', lastMessageAt: Date.now() - 2000, unreadCount: 1 }
  });

  filteredRooms = computed(() => {
    const isDM = this.activeSubTab() === 'dms';
    const rooms = this.chatRooms().filter(r => isDM ? r.startsWith('@') : !r.startsWith('@'));
    return rooms;
  });

  totalDMUnread = computed(() => {
    const meta = this.roomMetadata();
    return Object.keys(meta)
      .filter(k => k.startsWith('@'))
      .reduce((acc, k) => acc + (meta[k]?.unreadCount || 0), 0);
  });

  filteredPings = computed(() => {
    const filter = this.pingsFilter();
    const pings = this.socialPings();
    if (filter === 'oinks') return pings.filter(p => p.type === 'oink');
    return pings;
  });

  activeMessages = computed(() => {
    const room = this.currentActiveRoom();
    return room ? (this.roomMessages()[room] || []) : [];
  });

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const dmTarget = params['dm'];
      if (dmTarget) {
        this.quickDM(dmTarget);
      }
    });
  }

  ngOnDestroy() {
    this.stopLive();
  }

  setActiveTab(tab: ChatSubTab) {
    this.activeSubTab.set(tab);
    this.currentActiveRoom.set(null);
    this.isSettingsOpen.set(false);
  }

  openRoom(room: string) {
    this.currentActiveRoom.set(room);
    this.roomMetadata.update(rmeta => ({
      ...rmeta,
      [room]: { ...rmeta[room], unreadCount: 0 }
    }));
  }

  closeChat() {
    this.currentActiveRoom.set(null);
    this.stopLive();
  }

  getRoomAvatar(room: string): string {
    const seeds: Record<string, string> = {
      'BAREBACK_FUCKERS': 'bbhub',
      'BREEDING_ZONE': 'breed',
      'RAW_ALPHA_HUB': 'rawnet',
      'VULNERABLE_SYNC': 'sync'
    };
    const seed = seeds[room] || 'default';
    return `https://picsum.photos/seed/${seed}/200/200`;
  }

  // --- Ping Utility Helpers ---
  getPingIcon(type: PingType): string {
    const icons: Record<PingType, string> = {
      'oink': '🐷',
      'like': '❤️',
      'smile': '😊',
      'tip': '💰'
    };
    return icons[type];
  }

  getPingColor(type: PingType): string {
    const colors: Record<PingType, string> = {
      'oink': 'var(--vivid-gold)',
      'like': 'var(--primary)',
      'smile': 'var(--accent)',
      'tip': 'var(--vivid-emerald)'
    };
    return colors[type];
  }

  getPingDescription(ping: SocialPing): string {
    switch (ping.type) {
      case 'oink': return 'Transmitted a Social Oink Pulse';
      case 'like': return 'Favorited your Neural Signal';
      case 'smile': return 'Sent a Friendly Smile Signal';
      case 'tip': return `Authorized a LUX Tip Node: ${ping.amount} LX`;
      default: return 'Engagement Signal Detected';
    }
  }

  // --- Ping Actions ---
  replyToPing(ping: SocialPing) {
    this.quickDM(ping.userName);
    this.markPingRead(ping.id);
  }

  oinkBack(ping: SocialPing) {
    alert(`Oink Signal Broadcast returned to ${ping.userName}! 🐷`);
    this.markPingRead(ping.id);
  }

  ignorePing(id: number) {
    this.socialPings.update(pings => pings.filter(p => p.id !== id));
  }

  tipPing(ping: SocialPing) {
    this.router.navigate(['/profile'], { queryParams: { tab: 'bank', target: ping.userName } });
    this.markPingRead(ping.id);
  }

  linkBuddyPing(ping: SocialPing) {
     alert(`Neural Handshake: ${ping.userName} added to linked nodes.`);
     this.markPingRead(ping.id);
  }

  private markPingRead(id: number) {
    this.socialPings.update(pings => pings.map(p => p.id === id ? { ...p, read: true } : p));
  }

  // --- Neural Live Stage Protocols ---
  async toggleLive() {
    if (this.isUserLive()) {
      this.stopLive();
    } else {
      try {
        this.localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        this.isUserLive.set(true);
        setTimeout(() => {
           if (this.localVideo) {
              this.localVideo.nativeElement.srcObject = this.localStream;
           }
        }, 100);
      } catch (err) {
        alert('Neural Link Hardware Error: Camera/Mic Access Denied.');
      }
    }
  }

  stopLive() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
    }
    this.localStream = null;
    this.isUserLive.set(false);
  }

  // --- Interactive Actions ---
  pulseCheck() {
    const room = this.currentActiveRoom();
    if (!room) return;
    alert(`NEURAL PULSE CHECK initialized in ${room}! Everyone pinged. ⚡`);
  }

  dropLux() {
    alert('LUX Rain established. Peer-to-peer distribution active. 💰');
  }

  oinkAction(room: string) {
    alert(`Oink Signal Broadcast to ${room}! 🐷`);
  }

  getSnippet(room: string) {
    const msgs = this.roomMessages()[room];
    if (!msgs || msgs.length === 0) return 'Signal Node Active';
    const last = msgs[msgs.length - 1];
    return `${last.isMe ? 'You: ' : ''}${last.text}`;
  }

  getRecency(room: string) {
    const meta = this.roomMetadata()[room];
    if (!meta) return 'LIVE';
    return 'NOW';
  }

  getUnreadCount(room: string) {
    return this.roomMetadata()[room]?.unreadCount || 0;
  }

  clearDMs() {
    this.chatRooms.update(rooms => rooms.filter(r => !r.startsWith('@')));
    this.setActiveTab('dms');
  }

  clearPings() {
    this.socialPings.set([]);
  }

  quickDM(userName: string) {
    const roomName = `@${userName}`.toUpperCase();
    if (!this.chatRooms().includes(roomName)) {
      this.chatRooms.update(rooms => [...rooms, roomName]);
      this.roomMessages.update(rms => ({
        ...rms,
        [roomName]: [{ id: Date.now(), sender: 'SYSTEM', text: `Private Link Established.`, isMe: false, time: this.getTime() }]
      }));
    }
    this.roomMetadata.update(meta => ({
      ...meta,
      [roomName]: { id: roomName, lastMessageAt: Date.now(), unreadCount: 0 }
    }));
    this.activeSubTab.set('dms');
    this.currentActiveRoom.set(roomName);
  }

  inputPlaceholder() {
    return 'Transmit Signal...';
  }

  private getTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  async send() {
    if (!this.currentText || !this.currentActiveRoom()) return;
    const msgText = this.currentText;
    const currentRoom = this.currentActiveRoom()!;
    this.roomMessages.update(rms => {
      const messages = rms[currentRoom] || [];
      return { ...rms, [currentRoom]: [...messages, { id: Date.now(), sender: 'Me', text: msgText, isMe: true, time: this.getTime() }] };
    });
    this.currentText = '';
  }
}
