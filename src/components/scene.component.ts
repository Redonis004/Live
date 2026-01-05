
import { Component, signal, inject, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AiService } from '../services/ai.service';

type StudioMode = 'edit' | 'create';
type ViewTab = 'studio' | 'wall';
type WallSort = 'recent' | 'trending' | 'affinity';
type WallDensity = 'standard' | 'compact';
type MediaType = 'image' | 'video' | 'audio' | 'music';

interface WallItem {
  id: string;
  creator: string;
  prompt: string;
  image: string; // Used as thumbnail/cover for all types
  mediaUrl?: string;
  mediaType: MediaType;
  likes: number;
  reactions: Record<string, number>;
  hasLiked: boolean;
  time: string;
  viewers: number;
}

@Component({
  selector: 'app-scene',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col h-[calc(100vh-12rem)] w-full overflow-hidden relative">
      
      <!-- View Sub-Navigation -->
      <div class="flex-none p-6 pb-0">
        <div class="flex items-center gap-4">
          <div class="flex-1 flex p-1.5 bg-black/40 backdrop-blur-3xl rounded-[2.5rem] border border-white/10 shadow-2xl ring-1 ring-white/5">
            @for (tab of viewTabs; track tab.id) {
              <button 
                (click)="activeViewTab.set(tab.id)"
                class="flex-1 py-4 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.3em] transition-all duration-700 relative group overflow-hidden"
                [class.text-white]="activeViewTab() === tab.id"
                [class.text-gray-500]="activeViewTab() !== tab.id"
              >
                @if (activeViewTab() === tab.id) {
                  <div class="absolute inset-0 bg-gradient-to-r from-[var(--vivid-emerald)] via-[var(--accent)] to-[var(--secondary)] animate-fade-in opacity-90"></div>
                }
                <span class="relative z-10 italic">{{ tab.label }}</span>
              </button>
            }
          </div>
          
          <!-- Matrix Protocol (Settings) Trigger -->
          <button (click)="isSettingsOpen.set(true)" 
                  class="w-14 h-14 flex-none glass border border-white/10 rounded-[1.8rem] flex items-center justify-center text-gray-400 hover:text-white transition-all active:scale-90 group relative overflow-hidden shadow-xl">
             <div class="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
             <svg class="w-6 h-6 relative z-10 transition-transform group-hover:rotate-90 duration-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" stroke-width="2.5"></path>
                <circle cx="12" cy="12" r="3" stroke-width="2.5"></circle>
             </svg>
          </button>
        </div>
      </div>

      <!-- Settings Portal Overlay -->
      @if (isSettingsOpen()) {
        <div class="fixed inset-0 z-[1000] flex items-center justify-center p-6">
           <div class="absolute inset-0 bg-black/95 backdrop-blur-[120px] animate-fade-in" (click)="isSettingsOpen.set(false)"></div>
           <div class="w-full max-w-lg glass-obsidian border border-white/10 rounded-[4rem] p-10 relative z-10 shadow-[0_100px_200px_rgba(0,0,0,1)] animate-modal-zoom overflow-hidden">
              <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--vivid-emerald)] via-[var(--accent)] to-[var(--secondary)]"></div>
              
              <div class="flex justify-between items-center mb-10">
                 <div>
                    <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">{{ activeViewTab() }} Protocols</h3>
                    <p class="text-[9px] font-black text-gray-500 uppercase tracking-[0.4em] mt-1 italic">Neural Matrix Refinement</p>
                 </div>
                 <button (click)="isSettingsOpen.set(false)" class="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all active:scale-90">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                 </button>
              </div>

              <div class="space-y-10">
                @if (activeViewTab() === 'studio') {
                  <div class="space-y-8">
                     <div class="space-y-4">
                        <label class="text-[10px] font-black uppercase tracking-[0.5em] text-gray-500 italic ml-4">Synthesis Depth</label>
                        <div class="flex p-1.5 bg-black/40 rounded-[2rem] border border-white/10">
                           @for (depth of ['Lite', 'Normal', 'Ultra']; track depth) {
                             <button (click)="studioDepth.set(depth)" 
                                     class="flex-1 py-3 rounded-[1.5rem] text-[9px] font-black uppercase tracking-widest transition-all"
                                     [class.bg-[var(--accent)]]="studioDepth() === depth"
                                     [class.text-black]="studioDepth() === depth"
                                     [class.text-gray-500]="studioDepth() !== depth">{{ depth }}</button>
                           }
                        </div>
                     </div>
                     <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                        <div>
                           <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Neural Auto-Archive</h5>
                           <p class="text-[8px] text-gray-500 mt-1 uppercase">Save every synthesis to vault</p>
                        </div>
                        <button (click)="studioAutoArchive.set(!studioAutoArchive())" 
                                class="w-14 h-7 rounded-full relative transition-all shadow-inner"
                                [class.bg-[var(--primary)]]="studioAutoArchive()"
                                [class.bg-white/10]="!studioAutoArchive()">
                           <div class="absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow-xl" [class.left-8]="studioAutoArchive()" [class.left-1]="!studioAutoArchive()"></div>
                        </button>
                     </div>
                  </div>
                } @else {
                  <div class="space-y-8">
                    <div class="space-y-4">
                        <label class="text-[10px] font-black uppercase tracking-[0.5em] text-gray-500 italic ml-4">Frequency Sort</label>
                        <div class="flex p-1.5 bg-black/40 rounded-[2rem] border border-white/10">
                           @for (sort of wallSortTabs; track sort.id) {
                             <button (click)="wallSort.set(sort.id)" 
                                     class="flex-1 py-3 rounded-[1.5rem] text-[9px] font-black uppercase tracking-widest transition-all"
                                     [class.bg-[var(--vivid-emerald)]]="wallSort() === sort.id"
                                     [class.text-black]="wallSort() === sort.id"
                                     [class.text-gray-500]="wallSort() !== sort.id">{{ sort.label }}</button>
                           }
                        </div>
                     </div>
                     <div class="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/10">
                        <div>
                           <h5 class="text-[10px] font-black text-white uppercase tracking-widest italic">Node Density</h5>
                           <p class="text-[8px] text-gray-500 mt-1 uppercase">{{ wallDensity() === 'standard' ? 'Immersive 5D' : 'Neural Matrix' }}</p>
                        </div>
                        <div class="flex p-1 bg-black/40 rounded-xl">
                          <button (click)="wallDensity.set('standard')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="wallDensity() === 'standard'">Std</button>
                          <button (click)="wallDensity.set('compact')" class="px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all" [class.bg-white/10]="wallDensity() === 'compact'">Mat</button>
                        </div>
                     </div>
                  </div>
                }
              </div>
              
              <div class="mt-12 pt-8 border-t border-white/5">
                 <button (click)="isSettingsOpen.set(false)" class="w-full py-6 bg-white text-black font-black rounded-3xl text-[11px] uppercase tracking-[0.4em] shadow-xl active:scale-95 transition-all italic">Synchronize Protocols</button>
              </div>
           </div>
        </div>
      }

      <!-- Add Post Portal Overlay -->
      @if (isPostModalOpen()) {
        <div class="fixed inset-0 z-[1200] flex items-center justify-center p-6">
           <div class="absolute inset-0 bg-black/95 backdrop-blur-[100px] animate-fade-in" (click)="closePostModal()"></div>
           <div class="w-full max-w-xl glass border border-white/20 rounded-[4rem] p-10 relative z-10 shadow-[0_100px_200px_rgba(0,0,0,1)] animate-modal-zoom overflow-hidden">
              <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--vivid-emerald)]"></div>
              
              <div class="flex justify-between items-center mb-8">
                 <div>
                    <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">Neural Broadcast</h3>
                    <p class="text-[9px] font-black text-gray-500 uppercase tracking-[0.4em] mt-1">Direct Synchronization to Wall</p>
                 </div>
                 <button (click)="closePostModal()" class="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                 </button>
              </div>

              <!-- Media Selector Matrix -->
              <div class="flex gap-3 mb-8">
                @for (type of mediaTypes; track type.id) {
                  <button (click)="setMediaType(type.id)" 
                          class="flex-1 aspect-square rounded-[1.8rem] border flex flex-col items-center justify-center gap-2 transition-all relative overflow-hidden"
                          [class.border-[var(--primary)]]="newPostType() === type.id"
                          [class.bg-[var(--primary)]]="newPostType() === type.id"
                          [class.bg-white/5]="newPostType() !== type.id"
                          [class.border-white/10]="newPostType() !== type.id">
                    <span class="text-2xl">{{ type.icon }}</span>
                    <span class="text-[8px] font-black uppercase tracking-widest" [class.text-black]="newPostType() === type.id" [class.text-white/40]="newPostType() !== type.id">{{ type.label }}</span>
                    @if (newPostType() === type.id) {
                      <div class="absolute inset-0 bg-white/10 animate-pulse"></div>
                    }
                  </button>
                }
              </div>

              <!-- Media Preview/Input Area -->
              <div class="aspect-video bg-black/40 rounded-[2.5rem] border-2 border-dashed border-white/10 mb-8 flex items-center justify-center relative group overflow-hidden shadow-inner">
                @if (newPostMedia()) {
                  <div class="absolute inset-0 flex items-center justify-center">
                    @if (newPostType() === 'image') {
                      <img [src]="newPostMedia()" class="w-full h-full object-cover">
                    } @else if (newPostType() === 'video') {
                      <video [src]="newPostMedia()" class="w-full h-full object-cover" autoplay loop muted></video>
                    } @else if (newPostType() === 'audio') {
                      <div class="flex flex-col items-center gap-4">
                        <div class="w-20 h-20 bg-[var(--accent)] rounded-full flex items-center justify-center shadow-[0_0_30px_var(--accent)]">
                          <svg class="w-10 h-10 text-black" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
                        </div>
                        <p class="text-[10px] font-black uppercase tracking-[0.4em] text-[var(--accent)]">Voice Node Captured</p>
                      </div>
                    }
                    <button (click)="clearNewMedia()" class="absolute top-4 right-4 w-10 h-10 bg-black/60 rounded-full border border-white/20 flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 transition-opacity">
                      <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
                    </button>
                  </div>
                } @else {
                  <div class="flex flex-col items-center gap-6">
                    @if (isRecording()) {
                      <div class="flex items-center gap-4">
                        @for (bar of [1,2,3,4,5]; track bar) {
                          <div class="w-1 bg-[var(--primary)] rounded-full animate-bounce" [style.height.px]="15 + (bar * 5)" [style.animation-delay]="bar * 0.1 + 's'"></div>
                        }
                      </div>
                      <button (click)="stopRecording()" class="px-8 py-3 bg-red-600 text-white font-black rounded-2xl text-[9px] uppercase tracking-widest animate-pulse">End Capture</button>
                    } @else {
                      <div (click)="triggerMediaInput()" class="flex flex-col items-center gap-4 cursor-pointer hover:scale-105 transition-transform">
                        <div class="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center border border-white/10 group-hover:bg-white/10">
                          <svg class="w-8 h-8 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="3" stroke-linecap="round"></path></svg>
                        </div>
                        <p class="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 italic">Upload Media Segment</p>
                      </div>
                      @if (newPostType() === 'audio') {
                        <button (click)="startRecording()" class="px-8 py-3 bg-[var(--accent)] text-black font-black rounded-2xl text-[9px] uppercase tracking-widest active:scale-95 transition-all">Start Voice Node</button>
                      }
                    }
                  </div>
                }
              </div>

              <!-- Message Input -->
              <div class="space-y-3 mb-8">
                 <label class="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] ml-6 italic">Neural Frequency</label>
                 <textarea [(ngModel)]="newPostPrompt" placeholder="DESCRIBE YOUR SYNC..." class="w-full bg-black/40 border border-white/10 rounded-[2.5rem] p-8 text-sm font-bold text-white outline-none focus:border-[var(--primary)] transition-all h-32 resize-none italic shadow-inner"></textarea>
              </div>

              <div class="flex gap-4">
                 <button (click)="closePostModal()" class="flex-1 py-6 bg-white/5 border border-white/10 text-gray-500 rounded-[2.5rem] text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Cancel</button>
                 <button (click)="broadcastPost()" [disabled]="isBroadcasting() || !newPostMedia() || !newPostPrompt()" 
                         class="flex-[2] py-6 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] text-white font-black rounded-[2.5rem] text-[12px] uppercase tracking-[0.5em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-4 disabled:opacity-20 relative overflow-hidden group">
                    @if (isBroadcasting()) {
                      <div class="w-5 h-5 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span class="italic">Synthesizing...</span>
                    } @else {
                      <span>Authorize Sync</span>
                    }
                 </button>
              </div>
              
              <input #mediaInput type="file" class="hidden" (change)="onMediaFileSelected($event)">
           </div>
        </div>
      }

      <!-- Response Portal -->
      @if (respondingTo(); as target) {
        <div class="fixed inset-0 z-[1100] flex items-center justify-center p-6">
           <div class="absolute inset-0 bg-black/90 backdrop-blur-[100px] animate-fade-in" (click)="respondingTo.set(null)"></div>
           <div class="w-full max-w-md glass border border-white/10 rounded-[3.5rem] p-10 relative z-10 shadow-[0_80px_160px_rgba(0,0,0,1)] animate-modal-zoom">
              <div class="flex items-center gap-6 mb-10">
                 <div class="w-16 h-16 rounded-2xl overflow-hidden border border-white/10 shadow-xl">
                    <img [src]="target.image" class="w-full h-full object-cover">
                 </div>
                 <div>
                    <h3 class="text-2xl font-black italic uppercase tracking-tighter text-white leading-none">Signal Terminal</h3>
                    <p class="text-[9px] font-black text-gray-500 uppercase tracking-[0.2em] mt-2 italic">Direct Frequency to @{{ target.creator }}</p>
                 </div>
              </div>
              
              <textarea [(ngModel)]="responseMessage" 
                        placeholder="SEND A NEURAL FREQUENCY..." 
                        class="w-full bg-black/40 border border-white/10 rounded-[2rem] p-8 text-sm font-bold text-white outline-none focus:border-[var(--accent)] transition-all h-40 resize-none italic shadow-inner"></textarea>
              
              <div class="mt-10 flex gap-4">
                 <button (click)="respondingTo.set(null)" class="flex-1 py-5 bg-white/5 border border-white/10 text-gray-500 rounded-3xl text-[10px] font-black uppercase tracking-widest active:scale-95 transition-all">Cancel</button>
                 <button (click)="sendResponse()" class="flex-[2] py-5 bg-[var(--accent)] text-black rounded-3xl text-[10px] font-black uppercase tracking-[0.4em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path></svg>
                    Transmit
                 </button>
              </div>
           </div>
        </div>
      }

      <!-- Scrollable Content Hub -->
      <div class="flex-1 overflow-y-auto no-scrollbar p-6 pb-32">
        
        <!-- MODE 1: THE NEURAL WALL -->
        @if (activeViewTab() === 'wall') {
          <div class="space-y-10 animate-fade-in-up">
            <div class="flex justify-between items-end px-4">
               <div>
                  <h3 class="text-[10px] font-black uppercase tracking-[0.5em] text-[var(--vivid-emerald)] italic mb-2">Neural Wall</h3>
                  <p class="text-3xl font-black italic uppercase text-white tracking-tighter">Community Synthetics</p>
               </div>
               
               <!-- Add Post Button -->
               <button (click)="isPostModalOpen.set(true)" class="w-16 h-16 bg-gradient-to-tr from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] rounded-[1.8rem] flex items-center justify-center shadow-[0_15px_40px_rgba(255,0,162,0.4)] active:scale-90 transition-all hover:brightness-110">
                  <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-width="4" stroke-linecap="round"></path></svg>
               </button>
            </div>

            <div class="grid gap-8" [class.grid-cols-1]="wallDensity() === 'standard'" [class.md:grid-cols-2]="wallDensity() === 'standard'" [class.grid-cols-2]="wallDensity() === 'compact'" [class.md:grid-cols-4]="wallDensity() === 'compact'">
               @for (item of sortedWallFeed(); track item.id) {
                 <div class="group relative bg-[#080410] border border-white/10 rounded-[3.5rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] transition-all duration-700 hover:border-[var(--accent)]/40 hover:scale-[1.01]">
                    <div class="aspect-[3/4] relative overflow-hidden">
                       
                       <!-- Media Rendering -->
                       @if (item.mediaType === 'image') {
                          <img [src]="item.image" class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-80 group-hover:opacity-100">
                       } @else if (item.mediaType === 'video') {
                          <video [src]="item.mediaUrl" class="w-full h-full object-cover opacity-80 group-hover:opacity-100" autoplay loop muted playsinline></video>
                       } @else {
                          <div class="w-full h-full bg-gradient-to-br from-black to-zinc-900 flex items-center justify-center">
                             <div class="relative w-40 h-40 flex items-center justify-center">
                                <div class="absolute inset-0 bg-[var(--accent)] rounded-full opacity-5 animate-ping"></div>
                                <span class="text-6xl">{{ item.mediaType === 'audio' ? '🎙️' : '🎵' }}</span>
                             </div>
                             @if (item.mediaUrl) {
                               <audio #audioPlayer [src]="item.mediaUrl" class="hidden"></audio>
                             }
                          </div>
                       }

                       <div class="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent"></div>
                       
                       <div class="absolute top-6 left-8 right-8 flex justify-between items-start pointer-events-none">
                          <div class="px-4 py-2 bg-black/60 backdrop-blur-xl border border-white/10 rounded-full flex items-center gap-3">
                             <div class="w-2 h-2 rounded-full bg-[var(--vivid-emerald)] animate-pulse shadow-[0_0_10px_var(--vivid-emerald)]"></div>
                             <span class="text-[9px] font-black uppercase tracking-widest text-white italic">@{{ item.creator }}</span>
                          </div>
                          <div class="flex items-center gap-3">
                             <div class="px-3 py-1.5 bg-red-600/40 border border-red-500/50 rounded-full flex items-center gap-2 backdrop-blur-md">
                                <div class="w-1.5 h-1.5 rounded-full bg-white animate-ping"></div>
                                <span class="text-[8px] font-black text-white italic uppercase">{{ item.viewers }} Live</span>
                             </div>
                             <span class="text-[8px] font-black text-white/40 italic uppercase mono">{{ item.time }}</span>
                          </div>
                       </div>

                       <!-- Media Type Badge -->
                       <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <div class="w-20 h-20 bg-white/10 backdrop-blur-2xl rounded-full border border-white/20 flex items-center justify-center text-4xl shadow-2xl">
                             {{ item.mediaType === 'image' ? '🖼️' : item.mediaType === 'video' ? '📹' : item.mediaType === 'audio' ? '🎙️' : '🎵' }}
                          </div>
                       </div>

                       <div class="absolute bottom-8 left-8 right-8 translate-y-4 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500">
                          <div class="p-6 glass border border-white/10 rounded-[2.5rem] backdrop-blur-3xl shadow-2xl space-y-4">
                             <p class="text-[11px] text-white/80 font-medium leading-relaxed italic line-clamp-2">"{{ item.prompt }}"</p>
                             <div class="flex gap-3">
                                <button (click)="remixItem(item)" class="flex-1 py-3 bg-[var(--accent)] text-black rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-90 transition-all">Remix Node</button>
                                <button (click)="respondingTo.set(item)" class="flex-1 py-3 bg-white/10 border border-white/10 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-90 transition-all">Respond</button>
                             </div>
                          </div>
                       </div>
                    </div>
                    
                    <div class="p-6 flex flex-col gap-6 border-t border-white/5 relative z-20">
                       <div class="flex justify-between items-center">
                          <button (click)="toggleWallLike(item)" class="flex items-center gap-4 group/heart">
                             <div class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center transition-all group-hover/heart:bg-red-500/20 group-hover/heart:border-red-500/40"
                                  [class.bg-red-500/10]="item.hasLiked" [class.border-red-500/40]="item.hasLiked">
                                <svg class="w-5 h-5 transition-transform" [class.text-red-500]="item.hasLiked" [class.text-white/40]="!item.hasLiked" [class.scale-125]="item.hasLiked" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                                </svg>
                             </div>
                             <span class="text-[10px] font-black text-gray-500 uppercase tracking-widest">{{ item.likes + (item.hasLiked ? 1 : 0) }} Signal Hearts</span>
                          </button>
                          <button (click)="uplinkItem(item)" class="text-[10px] font-black text-[var(--accent)] uppercase tracking-widest italic hover:animate-pulse">Uplink Code</button>
                       </div>

                       <!-- Neural Reactions Row -->
                       <div class="flex gap-2.5 overflow-x-auto no-scrollbar py-2">
                          @for (react of reactionTypes; track react.emoji) {
                            <button (click)="reactToItem(item, react.label)"
                                    class="px-4 py-2 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-3 transition-all active:scale-90 hover:bg-white/10 shadow-lg">
                               <span class="text-sm">{{ react.emoji }}</span>
                               <span class="text-[9px] font-black text-white/40 uppercase">{{ (item.reactions[react.label] || 0) }}</span>
                            </button>
                          }
                       </div>
                    </div>
                 </div>
               }
            </div>
          </div>
        }

        <!-- MODE 2: THE STUDIO VISUAL MATRIX -->
        @if (activeViewTab() === 'studio') {
          <div class="flex flex-col gap-8 animate-fade-in-up">
            <div class="flex justify-between items-center">
              <div>
                <h2 class="text-4xl font-black text-white italic uppercase tracking-tighter leading-none">Studio</h2>
                <p class="text-[#ff0080] text-[10px] font-black uppercase tracking-[0.2em] mt-2 italic">Visual Matrix</p>
              </div>
              <div class="flex p-1 bg-black/40 rounded-2xl border border-white/10 shadow-xl backdrop-blur-xl">
                 <button (click)="studioMode.set('create')" 
                         class="px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
                         [class.bg-[#ff0080]]="studioMode() === 'create'"
                         [class.text-black]="studioMode() === 'create'"
                         [class.text-gray-500]="studioMode() !== 'create'">Create</button>
                 <button (click)="studioMode.set('edit')" 
                         class="px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
                         [class.bg-[#ff0080]]="studioMode() === 'edit'"
                         [class.text-black]="studioMode() === 'edit'"
                         [class.text-gray-500]="studioMode() !== 'edit'">Edit</button>
              </div>
            </div>

            <div class="relative w-full bg-zinc-950 rounded-[4rem] overflow-hidden border border-white/10 flex items-center justify-center group shadow-[0_50px_100px_rgba(0,0,0,0.8)]"
                 [style.aspectRatio]="activeRatio()">
              @if (currentImage()) {
                <img [src]="currentImage()" class="w-full h-full object-cover transition-all duration-700" [class.blur-md]="isLoading()">
                
                @if (!isLoading()) {
                   <div class="absolute bottom-10 left-10 right-10 flex gap-4 animate-fade-in">
                      <button (click)="shareToWall()" 
                              class="flex-1 py-5 bg-gradient-to-r from-[#ff00a2] via-[#9d00ff] to-[#00fff2] text-white font-black rounded-3xl text-[11px] uppercase tracking-[0.4em] shadow-[0_20px_60px_rgba(255,0,162,0.5)] active:scale-95 transition-all flex items-center justify-center gap-3">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" stroke-width="3"></path></svg>
                        Share to Wall
                      </button>
                      <button (click)="currentImage.set(null)" 
                              class="w-20 h-20 bg-black/60 backdrop-blur-3xl border border-white/20 rounded-[2.5rem] flex items-center justify-center text-white active:scale-90 transition-all shadow-xl">
                        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3"></path></svg>
                      </button>
                   </div>
                }

              } @else {
                <div class="flex flex-col items-center gap-6 text-gray-700 animate-pulse">
                  <div class="w-24 h-24 rounded-[2.5rem] bg-white/5 flex items-center justify-center border border-white/5 shadow-inner">
                    <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                    </svg>
                  </div>
                  <p class="text-[11px] font-black uppercase tracking-widest italic">Synthesizer Ready</p>
                  @if (studioMode() === 'edit') {
                    <button (click)="fileInput.click()" class="px-10 py-4 bg-[#ff0080] text-black rounded-full text-[11px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-90">
                      Select Base Node
                    </button>
                  }
                </div>
              }

              @if (isLoading()) {
                <div class="absolute inset-0 flex flex-col items-center justify-center bg-black/85 backdrop-blur-3xl z-[100] animate-fade-in">
                  <div class="relative w-24 h-24 mb-10">
                    <div class="absolute inset-0 border-4 border-[#ff0080] border-t-transparent rounded-full animate-spin"></div>
                    <div class="absolute inset-4 border-4 border-[var(--accent)] border-b-transparent rounded-full animate-spin-slow"></div>
                  </div>
                  <p class="text-[11px] font-black uppercase tracking-[0.8em] text-[#ff0080] italic">Neural Mapping...</p>
                </div>
              }

              @if (isSharing()) {
                <div class="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-3xl z-[150] animate-fade-in">
                   <div class="w-32 h-32 bg-[var(--vivid-emerald)] rounded-full flex items-center justify-center shadow-[0_0_100px_var(--vivid-emerald)] animate-ping-slow">
                      <svg class="w-16 h-16 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="4"><path d="M5 13l4 4L19 7" stroke-linecap="round"></path></svg>
                   </div>
                   <p class="text-[12px] font-black uppercase tracking-[0.8em] text-[var(--vivid-emerald)] italic mt-10">Synchronizing to Wall...</p>
                </div>
              }

              <input #fileInput type="file" class="hidden" accept="image/*" (change)="onFileSelected($event)">
            </div>

            @if (!currentImage()) {
              <div class="flex flex-col gap-6">
                <div class="flex gap-4 p-2 bg-black/40 border border-white/10 rounded-[3rem] shadow-inner backdrop-blur-2xl">
                  <input 
                    [(ngModel)]="promptText"
                    [placeholder]="studioMode() === 'create' ? 'Describe the masterpiece...' : 'Describe modification...'"
                    class="flex-1 bg-transparent px-8 py-6 text-[14px] font-bold text-white focus:outline-none italic placeholder:text-white/20"
                    [disabled]="isLoading() || (studioMode() === 'edit' && !currentImage())"
                    (keyup.enter)="processStudio()"
                  >
                  <button 
                    (click)="processStudio()"
                    [disabled]="isLoading() || !promptText() || (studioMode() === 'edit' && !currentImage())"
                    class="w-20 h-20 bg-[#ff0080] disabled:opacity-20 text-black rounded-[2.5rem] flex items-center justify-center transition-all shadow-2xl active:scale-95 group"
                  >
                    <svg class="w-10 h-10 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                  </button>
                </div>

                @if (history().length > 0) {
                  <div class="mt-4">
                    <div class="flex justify-between items-center mb-6 px-4">
                      <h3 class="text-[10px] font-black uppercase tracking-[0.5em] text-gray-600 italic">Neural Archive</h3>
                      <button (click)="history.set([])" class="text-[9px] font-black uppercase text-red-500/50 hover:text-red-500 transition-colors tracking-widest">Wipe Memory</button>
                    </div>
                    <div class="grid grid-cols-4 gap-4">
                      @for (img of history(); track img) {
                        <div class="aspect-square rounded-3xl overflow-hidden border border-white/10 cursor-pointer hover:border-[#ff0080]/50 transition-all active:scale-95 shadow-2xl relative group" (click)="restoreFromHistory(img)">
                          <img [src]="img" class="w-full h-full object-cover">
                          <div class="absolute inset-0 bg-[#ff0080]/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .no-scrollbar::-webkit-scrollbar { display: none; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.9) translateY(20px); filter: blur(20px); } to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); } }
    .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-spin-slow { animation: spinSlow 4s linear infinite; }
    .animate-modal-zoom { animation: modalZoom 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .glass {
      background: rgba(255, 255, 255, 0.03);
      backdrop-filter: blur(40px);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    .glass-obsidian {
      background: rgba(8, 4, 18, 0.9);
      backdrop-filter: blur(80px);
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }
    @keyframes pingSlow {
      0% { transform: scale(0.9); opacity: 0.6; }
      100% { transform: scale(1.4); opacity: 0; }
    }
    .animate-ping-slow { animation: pingSlow 2s cubic-bezier(0, 0, 0.2, 1) infinite; }
  `]
})
export class SceneComponent {
  private aiService = inject(AiService);
  private router = inject(Router);

  @ViewChild('mediaInput') mediaInput!: ElementRef<HTMLInputElement>;

  activeViewTab = signal<ViewTab>('wall');
  studioMode = signal<StudioMode>('create');
  currentImage = signal<string | null>(null);
  promptText = signal<string>('');
  lastUsedPrompt = signal<string>('');
  isLoading = signal(false);
  isSharing = signal(false);
  isSettingsOpen = signal(false);
  
  // Post Creation signals
  isPostModalOpen = signal(false);
  isBroadcasting = signal(false);
  // Fixed: newPostPrompt was mistakenly a plain string while used as a callable in template/code
  newPostPrompt = signal('');
  newPostMedia = signal<string | null>(null);
  newPostType = signal<MediaType>('image');
  isRecording = signal(false);
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];

  respondingTo = signal<WallItem | null>(null);
  // Fixed: Using signal for consistency and to avoid potential 'String' call signature errors
  responseMessage = signal('');
  history = signal<string[]>([]);
  activeRatio = signal('1:1');

  // Protocols
  studioDepth = signal('Normal');
  studioAutoArchive = signal(true);
  wallSort = signal<WallSort>('trending');
  wallDensity = signal<WallDensity>('standard');

  viewTabs = [
    { id: 'wall' as ViewTab, label: 'Wall' },
    { id: 'studio' as ViewTab, label: 'Studio' }
  ];

  wallSortTabs = [
    { id: 'recent' as WallSort, label: 'Recent' },
    { id: 'trending' as WallSort, label: 'Hot' },
    { id: 'affinity' as WallSort, label: 'Neural' }
  ];

  mediaTypes = [
    { id: 'image' as MediaType, label: 'Image', icon: '🖼️' },
    { id: 'video' as MediaType, label: 'Video', icon: '📹' },
    { id: 'audio' as MediaType, label: 'Voice', icon: '🎙️' },
    { id: 'music' as MediaType, label: 'Music', icon: '🎵' }
  ];

  reactionTypes = [
    { emoji: '🔥', label: 'flame' },
    { emoji: '✨', label: 'sparkle' },
    { emoji: '🧠', label: 'insight' },
    { emoji: '💖', label: 'heart' }
  ];

  wallFeed = signal<WallItem[]>([
    { 
      id: 'w1', 
      creator: 'NEON_BREEDER', 
      prompt: 'A liquid chrome cyborg face with iridescent holographic neural wiring in deep obsidian space.', 
      image: 'https://picsum.photos/seed/cyber/800/1200', 
      mediaType: 'image',
      likes: 124, 
      reactions: { flame: 42, sparkle: 12 },
      hasLiked: false, 
      time: '2 MIN AGO',
      viewers: 12
    },
    { 
      id: 'w2', 
      creator: 'VORTEX_99', 
      prompt: '5D volumetric architecture of a floating cathedral made of glowing cyan glass and dark matter.', 
      image: 'https://picsum.photos/seed/arch/800/1200', 
      mediaType: 'image',
      likes: 89, 
      reactions: { insight: 104 },
      hasLiked: true, 
      time: '15 MIN AGO',
      viewers: 5
    }
  ]);

  sortedWallFeed = computed(() => {
    const feed = [...this.wallFeed()];
    const sort = this.wallSort();
    if (sort === 'trending') return feed.sort((a, b) => {
      const bSum = b.likes + Object.values(b.reactions).reduce((acc: number, val: number) => acc + val, 0);
      const aSum = a.likes + Object.values(a.reactions).reduce((acc: number, val: number) => acc + val, 0);
      return bSum - aSum;
    });
    if (sort === 'affinity') return feed.sort((a, b) => b.viewers - a.viewers);
    return feed; // Default recent
  });

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const result = e.target.result;
        this.currentImage.set(result as string);
        if (this.studioAutoArchive()) {
          this.history.update(h => [result as string, ...h.slice(0, 11)]);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  async processStudio() {
    if (!this.promptText()) return;
    // Signals must be called as functions. This fixes potential 'String' call issues.
    if (this.studioMode() === 'edit' && !this.currentImage()) return;

    this.isLoading.set(true);
    const usedPrompt = this.promptText();
    try {
      let result: string;
      if (this.studioMode() === 'create') {
        result = await this.aiService.generateProImage(usedPrompt, this.activeRatio());
      } else {
        result = await this.aiService.editImage(this.currentImage()!, usedPrompt);
      }
      
      if (this.studioAutoArchive()) {
        this.history.update(h => [result, ...h.slice(0, 11)]);
      }
      this.currentImage.set(result);
      this.lastUsedPrompt.set(usedPrompt);
      this.promptText.set('');
    } catch (e) {
      alert('Neural failure. Repatch link.');
    } finally {
      this.isLoading.set(false);
    }
  }

  // Wall Tab Logic
  closePostModal() {
    this.isPostModalOpen.set(false);
    this.clearNewMedia();
    this.newPostPrompt.set('');
  }

  setMediaType(type: MediaType) {
    this.newPostType.set(type);
    this.clearNewMedia();
  }

  triggerMediaInput() {
    this.mediaInput.nativeElement.click();
  }

  onMediaFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => this.newPostMedia.set(e.target.result as string);
      reader.readAsDataURL(file);
    }
  }

  clearNewMedia() {
    this.newPostMedia.set(null);
    this.stopRecording();
  }

  async startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];
      this.mediaRecorder.ondataavailable = (event) => this.audioChunks.push(event.data);
      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.onload = (e: any) => this.newPostMedia.set(e.target.result as string);
        reader.readAsDataURL(audioBlob);
      };
      this.mediaRecorder.start();
      this.isRecording.set(true);
    } catch (err) {
      alert('Neural failure: Microphone access denied.');
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.isRecording()) {
      this.mediaRecorder.stop();
      this.isRecording.set(false);
      this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  }

  async broadcastPost() {
    if (!this.newPostMedia() || !this.newPostPrompt()) return;
    this.isBroadcasting.set(true);

    // Neural delay simulation
    await new Promise(r => setTimeout(r, 2000));

    const userProfileString = localStorage.getItem('xs_user_profile');
    const userProfile = userProfileString ? JSON.parse(userProfileString) : {};
    const newItem: WallItem = {
      id: 'COMMUNITY_SYNTH_' + Math.random().toString(36).substring(2, 9),
      creator: userProfile.alias || 'USER_SYNTH',
      prompt: this.newPostPrompt(),
      image: this.newPostType() === 'image' ? this.newPostMedia()! : 'https://picsum.photos/seed/media/800/1200',
      mediaUrl: this.newPostType() !== 'image' ? this.newPostMedia()! : undefined,
      mediaType: this.newPostType(),
      likes: 0,
      reactions: {},
      hasLiked: false,
      time: 'JUST NOW',
      viewers: 1
    };

    this.wallFeed.update(feed => [newItem, ...feed]);
    this.isBroadcasting.set(false);
    this.closePostModal();
  }

  async shareToWall() {
    if (!this.currentImage()) return;
    
    this.isSharing.set(true);
    await new Promise(r => setTimeout(r, 1500));

    const userProfileString = localStorage.getItem('xs_user_profile');
    const userProfile = userProfileString ? JSON.parse(userProfileString) : {};
    const newItem: WallItem = {
      id: 'USER_SYNTH_' + Math.random().toString(36).substring(2, 9),
      creator: userProfile.alias || 'USER_SYNTH',
      prompt: this.lastUsedPrompt() || 'Neural Synthesis Masterpiece',
      image: this.currentImage()!,
      mediaType: 'image',
      likes: 0,
      reactions: {},
      hasLiked: false,
      time: 'JUST NOW',
      viewers: 1
    };

    this.wallFeed.update(feed => [newItem, ...feed]);
    this.isSharing.set(false);
    this.activeViewTab.set('wall');
  }

  restoreFromHistory(img: string) {
    this.currentImage.set(img);
  }

  toggleWallLike(item: WallItem) {
    item.hasLiked = !item.hasLiked;
  }

  reactToItem(item: WallItem, type: string) {
    const current = item.reactions[type] || 0;
    item.reactions[type] = current + 1;
  }

  sendResponse() {
    if (!this.responseMessage() || !this.respondingTo()) return;
    const target = this.respondingTo()!;
    // Redirect to chat with pre-filled context
    this.router.navigate(['/signals'], { 
      queryParams: { 
        dm: target.creator, 
        text: `Regarding your Neural Wall post "${target.id}": ${this.responseMessage()}` 
      } 
    });
    this.respondingTo.set(null);
    this.responseMessage.set('');
  }

  remixItem(item: WallItem) {
    this.activeViewTab.set('studio');
    this.studioMode.set('create');
    this.promptText.set(item.prompt);
    this.currentImage.set(null);
  }

  uplinkItem(item: WallItem) {
    alert(`Neural Uplink Initialized. Node copy synced to your local vault.`);
  }
}
