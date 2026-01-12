import { Component, signal, inject, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AiService } from '../services/ai.service';
import { WarpBubbleDirective } from '../directives/warp-bubble.directive';
import { AudioService } from '../services/audio.service';

declare var particlesJS: any;
declare var Peer: any;

// Interfaces
type ChatSubTab = 'dms' | 'rooms';
interface ChatUser { id: string; name: string; peerId?: string; avatarUrl?: string; }
interface ChatMessage { text?: string; isUser: boolean; imageUrl?: string; location?: { lat: number; lng: number; address: string }; }
interface ChatRoom { id: string; name: string; members: number; topic: string; imageUrl: string; }
interface LiveStream { id: string; name: string; viewers: number; peerId: string; }

@Component({
  selector: 'app-signals',
  imports: [CommonModule, FormsModule, WarpBubbleDirective],
  template: `
    <div id="particles-js" class="fixed inset-0 z-[-1]"></div>

    <!-- AR Overlay -->
    @if (isJoiningLive() || isLive()) {
      <div class="ar-overlay">
        <video #remoteVideo autoplay playsinline class="remote-video"></video>
        <video #localVideo autoplay muted playsinline class="local-video-preview"></video>
        <div class="ar-controls">
           <h3 class="font-black text-white italic uppercase tracking-widest text-lg">Live Stream</h3>
           <button (click)="closeLiveView()">End Stream</button>
        </div>
      </div>
    }
    
    <!-- Live Members Modal -->
    @if (isLiveModalOpen()) {
      <div class="fixed inset-0 z-[1001] flex items-center justify-center p-4 animate-fade-in">
        <div class="absolute inset-0 bg-black/80 backdrop-blur-md" (click)="isLiveModalOpen.set(false)"></div>
        <div class="glass w-full max-w-2xl rounded-3xl p-8 relative z-10 animate-modal-zoom">
          <h3 class="text-2xl font-black italic uppercase text-white tracking-tighter mb-6">
            Live in {{ activeChatRoom()?.name }}
          </h3>
          <div class="space-y-4 max-h-64 overflow-y-auto no-scrollbar pr-2">
            @for(stream of liveMembersInRoom(); track stream.id) {
              <div class="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between">
                <div>
                  <p class="font-bold text-white">{{ stream.name }}'s Stream</p>
                  <p class="text-xs text-white/50">👥 {{ stream.viewers }} watching</p>
                </div>
                <button (click)="joinLive(stream)" class="live-btn">Join</button>
              </div>
            } @empty {
              <div class="text-center py-8 text-white/30">
                <p class="font-bold">No one is live right now.</p>
              </div>
            }
          </div>
          <button (click)="initiateMyStream()" class="w-full mt-6 py-4 bg-[var(--neon-pink)] rounded-2xl font-bold uppercase tracking-widest">
            Start Your Own Stream
          </button>
        </div>
      </div>
    }

    <div class="container mx-auto p-5 flex flex-col text-white">
        <!-- Header -->
        <header class="flex justify-between items-center border-b border-[var(--accent)] pb-4 flex-none">
            <h1 class="text-3xl font-black bg-gradient-to-r from-[var(--neon-pink)] to-[var(--accent)] bg-clip-text text-transparent">PULSE</h1>
            <div class="sub-tabs flex-1 flex justify-center gap-2">
                @for (tab of tabs; track tab.id) {
                    <button (click)="activeSubTab.set(tab.id)"
                            [class.active]="activeSubTab() === tab.id">
                        {{ tab.label }}
                    </button>
                }
            </div>
             <div class="status-bar">
                <button (click)="toggleHapticMode()">🔊 Haptic: {{ hapticModeOn() ? 'ON' : 'OFF' }}</button>
                <button (click)="toggleAmbientSound()">🎵 Ambient: {{ ambientAudioOn() ? 'ON' : 'OFF' }}</button>
            </div>
        </header>

        <!-- Main Content -->
        <main class="flex-1 flex flex-col gap-5 mt-5">
            <div class="flex-1 flex flex-col gap-5">
                <!-- HORIZONTAL LIST -->
                <div class="list-container flex-none glass p-4 rounded-2xl animate-fade-in">
                    <h3 class="font-bold mb-4 uppercase tracking-widest text-sm text-white/40">
                        {{ activeSubTab() === 'dms' ? 'Direct Messages' : 'Bareback Chat Rooms' }}
                    </h3>
                    <div class="flex gap-4 pt-2 overflow-x-auto no-scrollbar pb-2">
                        @if (activeSubTab() === 'dms') {
                            @for (dm of filteredDms(); track dm.id) {
                                <div class="contact-tile-v2 group" [class.active]="activeChatUser()?.id === dm.id" (click)="openChat(dm)">
                                    <img [src]="dm.avatarUrl" alt="User avatar" class="w-16 h-16 rounded-full border-2 border-white/10 group-hover:border-[var(--electric-blue)] transition-all object-cover">
                                    <span class="tile-content-v2">{{ dm.name }}</span>
                                </div>
                            }
                        } @else {
                            @for(room of filteredRooms(); track room.id) {
                                <div class="contact-tile-v2 group" [class.active]="activeChatRoom()?.id === room.id" (click)="enterRoom(room)">
                                     <img [src]="room.imageUrl" alt="Room image" class="w-16 h-16 rounded-2xl border-2 border-white/10 group-hover:border-[var(--electric-blue)] transition-all object-cover">
                                     <span class="tile-content-v2">{{ room.name }}</span>
                                </div>
                            }
                        }
                    </div>
                </div>

                <!-- CHAT AREA -->
                <div class="chat-area flex flex-col animate-fade-in flex-1">
                    @if (activeSubTab() === 'dms') {
                        @if(activeChatUser()) {
                            <div class="chat-header">
                                <span class="text-lg font-black text-white italic uppercase tracking-tighter">{{ activeChatUser()?.name }} 🔥</span>
                            </div>
                            <div #chatMessagesContainer id="chat-messages" class="flex-1 no-scrollbar">
                                @for(msg of activeChatMessages(); track $index) {
                                    <div class="message" [class.user]="msg.isUser" [class.peer]="!msg.isUser" [class.image-message]="!!msg.imageUrl">
                                        @if(msg.imageUrl) {
                                            <img [src]="msg.imageUrl" alt="Generated image" class="generated-image">
                                        } @else if(msg.location) {
                                            <div class="space-y-4">
                                              <div class="p-4 bg-black/30 rounded-2xl border border-white/10 text-center">
                                                <p class="text-2xl mb-2">📍</p>
                                                <p class="text-xs font-bold uppercase tracking-widest text-white/80">Location Shared</p>
                                                <p class="text-[9px] font-mono text-white/40 truncate">{{msg.location.address}}</p>
                                              </div>
                                              <div class="flex gap-2">
                                                <a [href]="generateUberLinkForDropoff(msg.location)" target="_blank" rel="noopener" class="flex-1 text-center px-4 py-3 bg-black text-white rounded-full text-[9px] font-black uppercase tracking-widest italic border border-white/20">Ride (Uber)</a>
                                                <a [href]="generateLyftLinkForDropoff(msg.location)" target="_blank" rel="noopener" class="flex-1 text-center px-4 py-3 bg-[#ff00bf] text-white rounded-full text-[9px] font-black uppercase tracking-widest italic border border-white/20">Ride (Lyft)</a>
                                              </div>
                                            </div>
                                        } @else {
                                            <p>{{ msg.text }}</p>
                                        }
                                    </div>
                                }
                            </div>
                            <div class="input-area relative">
                                @if(isAiOptionsOpen()) {
                                <div class="absolute bottom-full left-0 right-0 p-2 bg-black/80 backdrop-blur-md rounded-t-xl border-t border-b border-[var(--electric-blue)]/50 animate-fade-in-up-short">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <button (click)="$event.stopPropagation(); aiCompose(); isAiOptionsOpen.set(false)" title="AI Compose" class="p-2 text-xl hover:bg-white/10 rounded-md">✨</button>
                                            <button (click)="shareLocation()" title="Share Location" class="p-2 text-xl hover:bg-white/10 rounded-md">📍</button>
                                            <button class="p-2 text-white hover:bg-white/10 rounded-md font-bold">B</button>
                                            <button class="p-2 text-white hover:bg-white/10 rounded-md italic">I</button>
                                        </div>
                                        <div class="px-3 py-1 bg-[var(--neon-pink)]/20 border border-[var(--neon-pink)]/40 rounded-full">
                                            <p class="text-[8px] font-black text-[var(--neon-pink)] tracking-widest uppercase">Grok-4 Unhinged</p>
                                        </div>
                                    </div>
                                </div>
                                }
                                <button (click)="isAiOptionsOpen.set(!isAiOptionsOpen())" title="AI & Formatting" class="compose-btn">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6"><path d="M9.75 3.104a.75.75 0 01.92.51l.366 1.1a.75.75 0 001.446 0l.365-1.1a.75.75 0 01.92-.51 16.033 16.033 0 012.333.683.75.75 0 01.53.916l-.83 2.5a.75.75 0 00.957.886 16.04 16.04 0 012.022-.24.75.75 0 01.745.823l-.38 1.14a.75.75 0 00.584.869 16.035 16.035 0 01.683 2.333.75.75 0 01-.917.53l-2.5-.83a.75.75 0 00-.886.957 16.038 16.038 0 01.24 2.022.75.75 0 01-.823.745l-1.14-.38a.75.75 0 00-.869.584 16.035 16.035 0 01-2.333.683.75.75 0 01-.92-.51l-.365-1.1a.75.75 0 00-1.446 0l-.366 1.1a.75.75 0 01-.92.51 16.033 16.033 0 01-2.333-.683.75.75 0 01-.53-.916l.83-2.5a.75.75 0 00-.957-.886 16.04 16.04 0 01-2.022.24.75.75 0 01-.745-.823l.38-1.14a.75.75 0 00-.584-.869 16.035 16.035 0 01-.683-2.333.75.75 0 01.917-.53l2.5.83a.75.75 0 00.886-.957 16.038 16.038 0 01-.24-2.022.75.75 0 01.823-.745l1.14.38a.75.75 0 00.869-.584 16.035 16.035 0 012.333-.683zM12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"></path></svg>
                                </button>
                                <input type="text" id="msg-input" placeholder="Type a message..." [(ngModel)]="newMessage" (keyup.enter)="sendMessage()" />
                                <button (click)="sendMessage()" title="Send Message">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                                </button>
                                <button (click)="initiateMyStream()" class="live-btn" title="Go Live">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072M20 4a9 9 0 010 12.728M4 4a9 9 0 010 12.728m5.536-5.656a1 1 0 110 1.414 1 1 0 010-1.414z"></path></svg>
                                </button>
                            </div>
                        } @else {
                            <div class="flex items-center justify-center h-full text-center text-white/30">
                                <p class="text-lg font-black italic uppercase">Select a conversation</p>
                            </div>
                        }
                    } @else {
                        @if(activeChatRoom()) {
                            <div class="chat-header">
                                <div class="text-left">
                                    <span class="block text-lg font-black text-white italic uppercase tracking-tighter">{{ activeChatRoom()?.name }}</span>
                                    <span class="block text-[9px] font-bold text-[var(--glowing-green)]/70 uppercase tracking-[0.2em]">{{ activeChatRoom()?.topic }}</span>
                                </div>
                                <button (click)="showLiveMembers()" class="join-live-btn">🟢 Join Live</button>
                            </div>
                            <div #chatMessagesContainer id="chat-messages" class="flex-1 no-scrollbar">
                                @for(msg of activeRoomMessages(); track $index) {
                                    <div class="message" [class.user]="msg.isUser" [class.peer]="!msg.isUser" [class.image-message]="!!msg.imageUrl">
                                        @if(msg.imageUrl) {
                                            <img [src]="msg.imageUrl" alt="Generated image" class="generated-image">
                                        } @else {
                                            <p>{{ msg.text }}</p>
                                        }
                                    </div>
                                }
                            </div>
                            <div class="input-area relative">
                                @if(isAiOptionsOpen()) {
                                <div class="absolute bottom-full left-0 right-0 p-2 bg-black/80 backdrop-blur-md rounded-t-xl border-t border-b border-[var(--electric-blue)]/50 animate-fade-in-up-short">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <button (click)="$event.stopPropagation(); aiComposeRoom(); isAiOptionsOpen.set(false)" title="AI Compose" class="p-2 text-xl hover:bg-white/10 rounded-md">✨</button>
                                            <button class="p-2 text-xl hover:bg-white/10 rounded-md">😀</button>
                                            <button class="p-2 text-white hover:bg-white/10 rounded-md font-bold">B</button>
                                            <button class="p-2 text-white hover:bg-white/10 rounded-md italic">I</button>
                                        </div>
                                        <div class="px-3 py-1 bg-[var(--neon-pink)]/20 border border-[var(--neon-pink)]/40 rounded-full">
                                            <p class="text-[8px] font-black text-[var(--neon-pink)] tracking-widest uppercase">Grok-4 Unhinged</p>
                                        </div>
                                    </div>
                                </div>
                                }
                                <button (click)="isAiOptionsOpen.set(!isAiOptionsOpen())" title="AI & Formatting" class="compose-btn">
                                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6"><path d="M9.75 3.104a.75.75 0 01.92.51l.366 1.1a.75.75 0 001.446 0l.365-1.1a.75.75 0 01.92-.51 16.033 16.033 0 012.333.683.75.75 0 01.53.916l-.83 2.5a.75.75 0 00.957.886 16.04 16.04 0 012.022-.24.75.75 0 01.745.823l-.38 1.14a.75.75 0 00.584.869 16.035 16.035 0 01.683 2.333.75.75 0 01-.917.53l-2.5-.83a.75.75 0 00-.886.957 16.038 16.038 0 01.24 2.022.75.75 0 01-.823.745l-1.14-.38a.75.75 0 00-.869.584 16.035 16.035 0 01-2.333.683.75.75 0 01-.92-.51l-.365-1.1a.75.75 0 00-1.446 0l-.366 1.1a.75.75 0 01-.92.51 16.033 16.033 0 01-2.333-.683.75.75 0 01-.53-.916l.83-2.5a.75.75 0 00-.957-.886 16.04 16.04 0 01-2.022.24.75.75 0 01-.745-.823l.38-1.14a.75.75 0 00-.584-.869 16.035 16.035 0 01-.683-2.333.75.75 0 01.917-.53l2.5.83a.75.75 0 00.886-.957 16.038 16.038 0 01-.24-2.022.75.75 0 01.823-.745l1.14.38a.75.75 0 00.869-.584 16.035 16.035 0 012.333-.683zM12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"></path></svg>
                                </button>
                                <input type="text" id="room-msg-input" placeholder="Type a message..." [(ngModel)]="newRoomMessage" (keyup.enter)="sendRoomMessage()" />
                                <button (click)="sendRoomMessage()" title="Send Message">
                                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                                </button>
                                <button (click)="showLiveMembers()" class="live-btn" title="Go Live">
                                     <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072M20 4a9 9 0 010 12.728M4 4a9 9 0 010 12.728m5.536-5.656a1 1 0 110 1.414 1 1 0 010-1.414z"></path></svg>
                                </button>
                            </div>
                        } @else {
                            <div class="flex items-center justify-center h-full text-center text-white/30">
                                <p class="text-lg font-black italic uppercase">Select a room to join</p>
                            </div>
                        }
                    }
                </div>
            </div>
            
            <!-- AI Panel -->
            <div class="ai-panel flex-none">
                <h4>Grok-4 Unhinged</h4>
                <div class="ai-controls">
                    <select [(ngModel)]="aiStyle">
                        @for (style of aiStyles; track style) {
                            <option [value]="style">{{ style }}</option>
                        }
                    </select>
                    <button (click)="toggleNovaVoice()">🎤 Nova Voice: {{ novaVoiceOn() ? 'ON' : 'OFF' }}</button>
                    <button (click)="aiVoiceClone()">Clone Voice</button>
                    <button (click)="aiGenerateImage()" [disabled]="isGeneratingImage()" class="flex items-center justify-center gap-2">
                      @if (isGeneratingImage()) {
                        <div class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        <span>Synthesizing...</span>
                      } @else {
                        <span>📷 Gen Image</span>
                      }
                    </button>
                </div>
            </div>
        </main>
        
        <!-- AI Tooltip -->
        @if (aiSuggestion() && !isLoadingAiSuggestion() && activeSubTab() === 'dms') {
            <div id="ai-tooltip" class="ai-tooltip animate-pulse" (click)="useSuggestion()">
                Nova suggests: "{{ aiSuggestion() }}"
            </div>
        }
    </div>
  `,
  styles: [`
    :host {
      --electric-blue: #00f2ff;
      --neon-pink: #ff00e6;
      --glowing-green: #00ff85;
      --fiery-orange: #ff6b00;
    }
    #particles-js { background-color: #050208; }
    .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-modal-zoom { animation: modalZoom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
    @keyframes fadeInUpShort { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in-up-short { animation: fadeInUpShort 0.3s ease-out forwards; }

    .status-bar button {
        background: rgba(0, 255, 133, 0.1);
        border: 1px solid var(--glowing-green);
        color: var(--glowing-green);
        padding: 6px 12px;
        border-radius: 99px;
        font-size: 0.7em;
        font-weight: bold;
        cursor: pointer;
        margin-left: 8px;
        transition: all 0.3s;
    }
    .status-bar button:hover {
        background: var(--glowing-green);
        color: #000;
        box-shadow: 0 0 10px var(--glowing-green);
    }

    .sub-tabs button {
      background: transparent;
      border: 1px solid var(--electric-blue);
      color: var(--electric-blue);
      padding: 8px 16px;
      margin-left: 8px;
      border-radius: 99px;
      cursor: pointer;
      font-weight: bold;
      transition: all 0.3s;
    }
    .sub-tabs button.active {
      background: var(--electric-blue);
      color: #000;
      box-shadow: 0 0 15px var(--electric-blue);
    }

    .list-container, .chat-area, .ai-panel {
      background: rgba(10, 5, 20, 0.6);
      border-radius: 15px;
      border: 1px solid var(--electric-blue);
      backdrop-filter: blur(12px);
    }
    .list-container { padding: 1rem; }
    
    .chat-area {
      padding: 0;
      overflow: hidden;
      height: 6in;
    }

    .contact-tile-v2 {
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem;
      border-radius: 1.25rem;
      cursor: pointer;
      transition: all 0.2s ease-in-out;
      width: 6rem;
      background: rgba(255,255,255,0.05);
      border: 1px solid transparent;
    }
    .contact-tile-v2:hover {
        background: rgba(255,255,255,0.1);
        transform: translateY(-4px);
    }
    .contact-tile-v2.active {
      background: var(--neon-pink);
      border-color: var(--neon-pink);
      box-shadow: 0 0 20px var(--neon-pink);
      transform: scale(1.05) translateY(-4px);
    }
    .contact-tile-v2.active img {
        border-color: white;
    }
    .tile-content-v2 {
        font-weight: 700;
        text-align: center;
        font-size: 0.7rem;
        letter-spacing: 0.05em;
        width: 100%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: white;
    }

    .chat-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      background: rgba(0, 255, 133, 0.1);
      color: var(--glowing-green);
      border-bottom: 1px solid var(--glowing-green);
      font-weight: bold;
      flex-shrink: 0;
    }
    .join-live-btn {
      padding: 4px 12px;
      font-size: 0.8em;
      background: var(--glowing-green);
      color: black;
      border-radius: 99px;
    }

    #chat-messages {
      overflow-y: auto;
      background: transparent;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 20px;
      gap: 0.75rem;
    }
    .message {
      padding: 10px 16px;
      font-size: 0.9em;
      border-radius: 20px;
      max-width: 80%;
      word-wrap: break-word;
      box-shadow: 0 4px 10px rgba(0,0,0,0.2);
    }
    .message.user {
      align-self: flex-end;
      background: linear-gradient(135deg, var(--electric-blue), #00b8d4);
      color: #000;
      border-radius: 20px 20px 5px 20px;
    }
    .message.peer {
      align-self: flex-start;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.1));
      border-radius: 20px 20px 20px 5px;
    }
    .message.image-message {
      padding: 0;
      background: transparent;
      box-shadow: none;
      max-width: 320px;
    }
    .message.image-message .generated-image {
      width: 100%;
      border-radius: 1.25rem;
      object-fit: cover;
      border: 4px solid;
    }
    .message.user.image-message .generated-image {
      border-color: var(--electric-blue);
      border-radius: 20px 20px 5px 20px;
    }
    .message.peer.image-message .generated-image {
      border-color: rgba(255, 255, 255, 0.2);
      border-radius: 20px 20px 20px 5px;
    }

    .input-area { 
      display: flex; 
      gap: 10px; 
      margin-top: 0;
      padding: 15px 20px;
      border-top: 1px solid rgba(0, 242, 255, 0.3);
      background: rgba(0,0,0,0.3);
      flex-shrink: 0;
      align-items: center;
      position: relative;
    }
    #msg-input, #room-msg-input {
      flex: 1; 
      padding: 10px 5px; 
      border-radius: 0; 
      border: none;
      border-bottom: 2px solid var(--glowing-green);
      background: transparent; 
      color: #fff;
      font-size: 1rem;
      font-weight: 500;
      outline: none;
      transition: border-color 0.3s ease, box-shadow 0.3s ease;
    }
    #msg-input::placeholder, #room-msg-input::placeholder {
      color: rgba(255,255,255,0.4);
      font-weight: 400;
      font-style: italic;
    }
    #msg-input:focus, #room-msg-input:focus {
      border-color: var(--electric-blue);
      box-shadow: 0 5px 15px -5px var(--electric-blue);
    }
    .input-area button {
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .live-btn { background: var(--neon-pink); }
    .compose-btn { background: var(--glowing-green); }

    .ai-panel {
      padding: 20px;
      background: rgba(255,0,230,0.1);
      border-color: var(--neon-pink);
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .ai-panel h4 {
      text-align: center;
      font-size: 1.25rem;
      font-weight: 900;
      font-style: italic;
      text-transform: uppercase;
      letter-spacing: -0.05em;
      color: var(--neon-pink);
      text-shadow: 0 0 10px var(--neon-pink);
    }
    .ai-controls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.75rem;
      width: 100%;
    }
    .ai-panel button, .ai-panel select {
      padding: 10px 15px;
      border-radius: 20px;
      text-align: center;
      background: rgba(255,255,255,0.1);
      border: 1px solid var(--neon-pink);
      color: var(--neon-pink);
      font-weight: bold;
      -webkit-appearance: none;
      -moz-appearance: none;
      appearance: none;
      cursor: pointer;
    }
    .ai-panel select option { background: #111; color: var(--neon-pink); }

    .ai-tooltip {
      position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
      background: rgba(0,255,133,0.9); color: #000; padding: 15px;
      border-radius: 15px; font-weight: bold; z-index: 100;
      cursor: pointer;
    }
    
    .ar-overlay {
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.9); z-index: 1000;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
    }
    .remote-video { width: 100%; height: 100%; object-fit: cover; }
    .local-video-preview {
        position: absolute; bottom: 20px; right: 20px;
        width: 150px; height: auto; border: 2px solid var(--neon-pink); border-radius: 10px;
    }
    .ar-controls {
        position: absolute; top: 20px; left: 50%; transform: translateX(-50%);
        background: rgba(0,0,0,0.5); padding: 10px 20px; border-radius: 20px;
        display: flex; gap: 20px; align-items: center;
    }
  `]
})
export class SignalsComponent implements OnInit, AfterViewInit, OnDestroy {
  private route: ActivatedRoute = inject(ActivatedRoute);
  private aiService: AiService = inject(AiService);
  private cdr = inject(ChangeDetectorRef);
  private audioService = inject(AudioService);
  
  @ViewChild('chatMessagesContainer') private chatContainer!: ElementRef;
  @ViewChild('localVideo') private localVideoEl!: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') private remoteVideoEl!: ElementRef<HTMLVideoElement>;

  activeSubTab = signal<ChatSubTab>('dms');
  tabs = [ { id: 'dms' as ChatSubTab, label: 'DMs' }, { id: 'rooms' as ChatSubTab, label: 'Chat Rooms' } ];

  dms = signal<ChatUser[]>([ 
    { id: '1', name: 'Alex', avatarUrl: 'https://picsum.photos/seed/alex/100/100' }, 
    { id: '2', name: 'Sam', avatarUrl: 'https://picsum.photos/seed/sam/100/100' }, 
    { id: '3', name: 'Tyler', avatarUrl: 'https://picsum.photos/seed/tyler/100/100' }, 
    { id: '4', name: 'Jordan', avatarUrl: 'https://picsum.photos/seed/jordan/100/100' }, 
    { id: '5', name: 'Casey', avatarUrl: 'https://picsum.photos/seed/casey/100/100' }, 
    { id: '6', name: 'Max', avatarUrl: 'https://picsum.photos/seed/max/100/100' } 
  ]);
  rooms = signal<ChatRoom[]>([
    { id: 'r1', name: 'Breeding', members: 155, topic: '🔥 Actively Seeding', imageUrl: 'https://picsum.photos/seed/breeding/100/100' },
    { id: 'r2', name: 'Cloudy Corner', members: 78, topic: '☁️ PnP Zone', imageUrl: 'https://picsum.photos/seed/cloudy/100/100' },
    { id: 'r3', name: 'CreamPies', members: 210, topic: '💦 Unload Zone', imageUrl: 'https://picsum.photos/seed/creampie/100/100' },
    { id: 'r4', name: 'Raw BBC', members: 124, topic: '♠️ Size Queens Welcome', imageUrl: 'https://picsum.photos/seed/rawbbc/100/100' },
    { id: 'r5', name: 'Cum Dump', members: 301, topic: 'receptacle needed', imageUrl: 'https://picsum.photos/seed/cumdump/100/100' },
    { id: 'r6', name: 'Raw. BB Bear', members: 95, topic: '🐻 Woof!', imageUrl: 'https://picsum.photos/seed/bbbear/100/100' },
    { id: 'r7', name: 'Fill em up', members: 180, topic: '💧 Accepting Deposits', imageUrl: 'https://picsum.photos/seed/fillemup/100/100' }
  ]);
  liveStreams = signal<LiveStream[]>([ { id: 'l1', name: 'Jake', viewers: 42, peerId: 'jake-live-xs' }, { id: 'l2', name: 'Raw Night', viewers: 180, peerId: 'raw-night-live-xs' } ]);
  
  activeChatUser = signal<ChatUser | null>(null);
  activeChatMessages = signal<ChatMessage[]>([]);
  newMessage = signal('');
  searchQuery = signal('');
  userPosition = signal<{ lat: number, lng: number } | null>(null);
  
  activeChatRoom = signal<ChatRoom | null>(null);
  activeRoomMessages = signal<ChatMessage[]>([]);
  newRoomMessage = signal('');

  aiSuggestion = signal<string | null>(null);
  aiStyle = signal('Flirty');
  aiStyles = ['Flirty', 'Playful', 'Seductive'];
  isLoadingAiSuggestion = signal(false);
  isGeneratingImage = signal(false);
  isAiOptionsOpen = signal(false);

  // Live stream state
  novaVoiceOn = signal(false);
  hapticModeOn = signal(true);
  ambientAudioOn = signal(true);
  isLive = signal(false);
  isJoiningLive = signal(false);
  isLiveModalOpen = signal(false);
  liveMembersInRoom = signal<LiveStream[]>([]);

  private peer: any;
  private localStream: MediaStream | null = null;
  private ambientAudio!: HTMLAudioElement;

  filteredDms = computed(() => this.dms().filter(dm => dm.name.toLowerCase().includes(this.searchQuery().toLowerCase())));
  filteredRooms = computed(() => this.rooms().filter(r => r.name.toLowerCase().includes(this.searchQuery().toLowerCase())));

  constructor() {
    this.getUserLocation();
    effect(() => {
        if (this.activeSubTab() === 'dms') {
            this.activeChatRoom.set(null);
        } else if (this.activeSubTab() === 'rooms') {
            this.activeChatUser.set(null);
        }
    });
  }

  private scrollToBottom(): void {
    try {
      if (this.chatContainer) {
        this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
      }
    } catch (err) { /* Fails gracefully if element not ready */ }
  }

  private initAmbientAudio() {
    if (typeof Audio !== 'undefined') {
        this.ambientAudio = new Audio('https://cdn.pixabay.com/download/audio/2022/10/24/audio_a66c89a244.mp3'); 
        this.ambientAudio.loop = true;
        this.ambientAudio.volume = 0.1;
        if (this.ambientAudioOn()) {
            this.ambientAudio.play().catch(e => console.error("Audio play failed", e));
        }
    }
  }

  openChat(user: ChatUser) {
    if (!this.dms().find(dm => dm.id === user.id)) {
      this.dms.update(dms => [user, ...dms]);
    }
    this.activeChatUser.set(user);
    
    // A simple mock message history
    const mockHistory: ChatMessage[] = [
      { text: 'You are now connected with ' + user.name + '.', isUser: false },
    ];
    this.activeChatMessages.set(mockHistory);

    this.cdr.detectChanges();
    setTimeout(() => this.scrollToBottom(), 0);
  }

  private getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.userPosition.set({ lat: position.coords.latitude, lng: position.coords.longitude });
        },
        () => {
          this.userPosition.set({ lat: 34.0522, lng: -118.2437 }); // Fallback to LA
        }
      );
    } else {
        this.userPosition.set({ lat: 34.0522, lng: -118.2437 }); // Fallback
    }
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['dm'] && params['name']) {
        const user = { id: params['dm'], name: params['name'], avatarUrl: 'https://picsum.photos/seed/' + params['name'] + '/100/100' };
        this.openChat(user);
        this.activeSubTab.set('dms');
      }
    });
    this.initAmbientAudio();
  }

  ngAfterViewInit() {
    if (typeof particlesJS !== 'undefined') {
        particlesJS('particles-js', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: ['#00f2ff', '#ff00e6', '#00ff85', '#ff6b00'] },
                shape: { type: 'circle' },
                opacity: { value: 0.5, random: true },
                size: { value: 3, random: true },
                line_linked: { enable: true, distance: 150, color: '#ffffff', opacity: 0.4, width: 1 },
                move: { enable: true, speed: 6, direction: 'none', random: false, straight: false, out_mode: 'out', bounce: false }
            },
            interactivity: {
                detect_on: 'canvas',
                events: { onhover: { enable: true, mode: 'repulse' }, onclick: { enable: true, mode: 'push' }, resize: true },
                modes: { repulse: { distance: 100, duration: 0.4 }, push: { particles_nb: 4 } }
            },
            retina_detect: true
        });
    }
    this.scrollToBottom();
  }
  
  ngOnDestroy() {
    this.ambientAudio?.pause();
  }

  enterRoom(room: ChatRoom) {
    this.activeChatRoom.set(room);
    this.activeRoomMessages.set([
      { text: 'Welcome to ' + room.name + '.', isUser: false },
    ]);
  }

  async sendMessage() {
    if (!this.newMessage().trim() || !this.activeChatUser()) return;
    this.activeChatMessages.update(m => [...m, { text: this.newMessage(), isUser: true }]);
    this.audioService.playMessageSent();
    this.newMessage.set('');
    this.cdr.detectChanges();
    this.scrollToBottom();

    this.isLoadingAiSuggestion.set(true);
    setTimeout(async () => {
      const chatHistory = this.activeChatMessages().map(m => m.isUser ? 'User: ' + m.text : 'Peer: ' + m.text).join('\n');
      const suggestion = await this.aiService.echoQuery(chatHistory, this.aiStyle());
      this.aiSuggestion.set(suggestion);
      this.isLoadingAiSuggestion.set(false);
    }, 1000);
  }
  
  sendRoomMessage() {
     if (!this.newRoomMessage().trim() || !this.activeChatRoom()) return;
    this.activeRoomMessages.update(m => [...m, { text: this.newRoomMessage(), isUser: true }]);
    this.audioService.playMessageSent();
    this.newRoomMessage.set('');
    this.cdr.detectChanges();
    this.scrollToBottom();
  }

  useSuggestion() {
    if (this.aiSuggestion()) {
      this.newMessage.set(this.aiSuggestion()!);
      this.aiSuggestion.set(null);
    }
  }

  async aiCompose() {
    const chatHistory = this.activeChatMessages().map(m => m.isUser ? 'User: ' + m.text : 'Peer: ' + m.text).join('\n');
    const suggestion = await this.aiService.echoQuery(chatHistory, this.aiStyle());
    this.newMessage.set(suggestion);
  }

  async aiComposeRoom() {
    const topic = this.activeChatRoom()?.topic || 'general chat';
    const suggestion = await this.aiService.conciergeQuery('Write a witty message for a chat room about "' + topic + '"');
    this.newRoomMessage.set(suggestion);
  }
  
  async aiGenerateImage() {
    if (this.isGeneratingImage()) return;
    this.isGeneratingImage.set(true);
    try {
      const history = (this.activeSubTab() === 'dms' ? this.activeChatMessages() : this.activeRoomMessages())
        .map(m => m.text).filter(Boolean).join('\n');
      const prompt = await this.aiService.summarizeForImagePrompt(history || 'A cyberpunk social scene');
      const imageUrl = await this.aiService.generateImageFromPrompt(prompt);
      const msg = { isUser: true, imageUrl };
      if (this.activeSubTab() === 'dms') {
        this.activeChatMessages.update(m => [...m, msg]);
      } else {
        this.activeRoomMessages.update(m => [...m, msg]);
      }
    } catch(e) {
      console.error('Image generation failed', e);
    } finally {
      this.isGeneratingImage.set(false);
    }
  }

  shareLocation() {
    if (this.userPosition()) {
      const { lat, lng } = this.userPosition()!;
      this.activeChatMessages.update(m => [...m, {
        isUser: true,
        location: { lat, lng, address: 'Current Location' }
      }]);
    }
  }

  generateUberLinkForDropoff(location: { lat: number, lng: number }): string {
    return 'https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=' + location.lat + '&dropoff[longitude]=' + location.lng;
  }

  generateLyftLinkForDropoff(location: { lat: number, lng: number }): string {
    return 'https://lyft.com/ride?id=lyft&destination[latitude]=' + location.lat + '&destination[longitude]=' + location.lng;
  }

  // Live Methods
  toggleNovaVoice() { this.novaVoiceOn.update(v => !v); }
  toggleHapticMode() { this.hapticModeOn.update(v => !v); if (this.hapticModeOn()) navigator.vibrate(100); }
  toggleAmbientSound() { 
    this.ambientAudioOn.update(v => !v); 
    if (this.ambientAudioOn()) this.ambientAudio.play().catch(e => console.error(e));
    else this.ambientAudio.pause();
  }
  aiVoiceClone() { /* To be implemented */ }

  showLiveMembers() {
    this.liveMembersInRoom.set(this.liveStreams());
    this.isLiveModalOpen.set(true);
  }

  async initiateMyStream() {
    this.isLiveModalOpen.set(false);
    this.isJoiningLive.set(true);
    await this.setupLocalMedia();
    if(this.localStream) {
      this.localVideoEl.nativeElement.srcObject = this.localStream;
      this.isLive.set(true);
    }
    this.isJoiningLive.set(false);
  }

  async joinLive(stream: LiveStream) {
    this.isLiveModalOpen.set(false);
    this.isJoiningLive.set(true);
    await this.setupLocalMedia();
    this.isLive.set(true);
    this.isJoiningLive.set(false);
  }
  
  closeLiveView() {
    this.isLive.set(false);
    this.isJoiningLive.set(false);
    this.localStream?.getTracks().forEach(track => track.stop());
  }
  
  private async setupLocalMedia() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch (e) {
      console.error('Could not get media stream', e);
    }
  }
}
