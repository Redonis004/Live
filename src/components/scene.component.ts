import { Component, signal, inject, computed, OnDestroy, OnInit, ElementRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService } from '../services/ai.service';
import { DomSanitizer, SafeHtml, SafeUrl } from '@angular/platform-browser';

type ViewTab = 'studio' | 'wall';
type MediaType = 'image' | 'video' | 'audio' | 'file';
type RecordingType = 'video' | 'audio';

interface Comment {
  id: number;
  userId: string;
  username: string;
  avatar: string;
  text: string;
}

interface Post {
  id: number;
  userId: string;
  username: string;
  avatar: string;
  time: string;
  text: string;
  media?: string | SafeUrl;
  mediaType?: MediaType;
  mediaName?: string;
  likes: number;
  comments: number;
  isLiked: boolean;
  commentsData: Comment[];
}

@Component({
  selector: 'app-scene',
  imports: [CommonModule, FormsModule],
  host: {
    '(mousemove)': 'onMouseMove($event)',
    '(touchmove)': 'onTouchMove($event)'
  },
  template: `
    <main class="flex flex-col w-full relative min-h-full">
      
      @if (toastMessage()) {
        <div class="fixed top-8 left-1/2 -translate-x-1/2 z-[2000] px-6 py-3 bg-red-500/80 text-white font-black text-[10px] uppercase tracking-[0.4em] rounded-full shadow-[0_0_40px_rgba(255,0,0,0.4)] animate-modal-zoom italic text-center">
          {{ toastMessage() }}
        </div>
      }

      <!-- View Sub-Navigation -->
      <nav class="flex-none p-6 pb-4">
        <div class="flex items-center justify-center gap-4">
          <div class="flex p-1.5 bg-black/40 backdrop-blur-3xl rounded-full border border-white/10 shadow-2xl ring-1 ring-white/5">
            @for (tab of viewTabs; track tab.id) {
              <button 
                (click)="activeViewTab.set(tab.id)"
                class="relative flex items-center justify-center w-16 h-16 rounded-full transition-all duration-500 group"
                [class.text-white]="activeViewTab() === tab.id"
              >
                 <div class="absolute -top-12 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/90 border border-white/10 rounded-lg text-[8px] font-black uppercase tracking-[0.3em] text-white opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap shadow-2xl translate-y-2 group-hover:translate-y-0">
                   {{ tab.label }}
                </div>

                @if (activeViewTab() === tab.id) {
                  <div class="absolute inset-0 bg-gradient-to-r from-[var(--vivid-emerald)] via-[var(--accent)] to-[var(--secondary)] rounded-full animate-fade-in opacity-90 shadow-[0_0_20px_var(--accent)]"></div>
                } @else {
                  <div class="absolute inset-0 bg-white/5 rounded-full group-hover:bg-white/10"></div>
                }
                <div [innerHTML]="sanitizer.bypassSecurityTrustHtml(tab.icon)" 
                    class="w-7 h-7 relative z-10 transition-all duration-300"
                    [class.text-white]="activeViewTab() === tab.id"
                    [class.text-white/50]="activeViewTab() !== tab.id"
                    [class.group-hover:text-white]="activeViewTab() !== tab.id">
                </div>
              </button>
            }
          </div>
        </div>
      </nav>

      <div class="flex-1 overflow-y-auto no-scrollbar p-6 pt-2">
        @if (activeViewTab() === 'wall') {
          <section class="relative animate-scene-enter wall-section" 
                   [style.transform]="containerTransform()" 
                   style="transform-style: preserve-3d; transition: transform 0.1s linear;">
            <!-- Header -->
            <header class="flex justify-between items-center mb-6 animate-subtle-float">
              <h1 class="text-5xl font-black italic uppercase tracking-tighter text-shadow-glow animate-glitch" data-text="The Wall">The Wall</h1>
              <div class="flex items-center gap-4">
                <button (click)="isSettingsOpen.set(true)" class="w-12 h-12 flex items-center justify-center bg-white/5 rounded-full border border-white/10 text-white/50 hover:text-white transition-all duration-300 active:scale-90">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </button>
                <button (click)="composerOpen.set(true)" class="w-12 h-12 flex items-center justify-center bg-[var(--primary)] rounded-full text-black shadow-[0_0_20px_var(--primary)] transition-transform duration-300 hover:rotate-90 active:scale-90">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6"><path fill-rule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clip-rule="evenodd" /></svg>
                </button>
              </div>
            </header>

            <!-- Posts Feed -->
            <main class="space-y-6">
              @for(post of mockPosts(); track post.id; let i = $index) {
                <div class="post-card animate-fade-in-up" [style.animation-delay]="(i * 100) + 'ms'">
                  <div class="flex items-center mb-3">
                    <img [src]="post.avatar" alt="avatar" class="w-12 h-12 rounded-full ring-4 ring-[var(--primary)]/50" />
                    <div class="ml-3">
                      <p class="font-bold text-white">{{post.username}}</p>
                      <p class="text-sm text-white/70">{{post.time}}</p>
                    </div>
                  </div>
                  <p class="mb-3 text-white/90">{{post.text}}</p>
                  
                  @if(post.media) {
                    <div class="bg-black/40 rounded-xl mb-3 overflow-hidden border border-white/10">
                      @switch (post.mediaType) {
                        @case ('image') { <img [src]="post.media" class="w-full h-full object-cover" /> }
                        @case ('video') { <video [src]="post.media" class="w-full h-full object-cover" controls autoplay loop muted playsinline></video> }
                        @case ('audio') { <audio [src]="post.media" class="w-full" controls></audio> }
                        @case ('file') {
                          <div class="p-4 flex items-center gap-4">
                            <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8 text-white/50" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                            <div class="flex-1"><p class="text-sm font-bold text-white">{{post.mediaName}}</p><p class="text-xs text-white/50">APK File</p></div>
                            <a [href]="post.media" [download]="post.mediaName" class="px-4 py-2 bg-white/10 rounded-full text-xs font-bold text-white">Download</a>
                          </div>
                        }
                      }
                    </div>
                  }

                  <div class="flex justify-around pt-3 border-t border-white/10 relative">
                    <button (mouseenter)="toggleReactionPicker(post.id)" (mouseleave)="activeReactionPicker.set(null)" class="flex items-center gap-2 text-white/70 hover:text-[var(--primary)] transition-colors group">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6 transition-all" [class.fill-current]="post.isLiked" [class.fill-none]="!post.isLiked" [class.group-hover:scale-110]="!post.isLiked"> <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" /> </svg>
                        <span class="text-xs font-bold">{{ post.likes }}</span>
                    </button>
                    @if (activeReactionPicker() === post.id) {
                      <div class="absolute -top-14 left-0 flex gap-2 bg-black/80 backdrop-blur-md border border-white/10 rounded-full p-2 reaction-picker-container" (mouseleave)="activeReactionPicker.set(null)">
                        @for (emoji of ['❤️', '🔥', '😂', '🤯', '👍']; track emoji) {
                          <button (click)="addReaction(post.id, emoji)" class="text-2xl transition-transform hover:scale-125 animate-emoji">{{ emoji }}</button>
                        }
                      </div>
                    }

                    <button (click)="toggleComments(post.id)" class="flex items-center gap-2 text-white/70 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"> <path stroke-linecap="round" stroke-linejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" /> </svg>
                        <span class="text-xs font-bold">{{ post.comments }}</span>
                    </button>
                    <button (click)="isShareModalOpen.set(post)" class="text-white/70 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"> <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 100-2.186m0 2.186c-.18.324-.283.696-.283 1.093s.103.77.283 1.093m0-2.186l-9.566-5.314" /> </svg>
                    </button>
                  </div>
                  
                  @if (openCommentPostId() === post.id) {
                    <div class="mt-4 pt-4 border-t border-white/10 space-y-4 animate-fade-in">
                      @for (comment of post.commentsData; track comment.id) {
                        <div class="flex items-start gap-3 group">
                          <img [src]="comment.avatar" class="w-8 h-8 rounded-full"/>
                          <div class="bg-white/5 rounded-lg p-2 flex-1">
                            @if (editingComment()?.commentId === comment.id) {
                              <textarea [(ngModel)]="editingComment().text" class="w-full bg-black/50 rounded p-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[var(--primary)]" rows="2"></textarea>
                              <div class="flex gap-2 mt-1">
                                <button (click)="saveEditedComment()" class="text-xs text-green-400">Save</button>
                                <button (click)="editingComment.set(null)" class="text-xs text-gray-400">Cancel</button>
                              </div>
                            } @else {
                              <p class="text-xs font-bold text-white">{{comment.username}}</p>
                              <p class="text-sm text-white/80">{{comment.text}}</p>
                            }
                          </div>
                          @if (comment.userId === 'USER_ALPHA' && !editingComment()) {
                            <div class="opacity-0 group-hover:opacity-100 transition-opacity">
                               <button (click)="startEditComment(post.id, comment)" class="text-xs text-white/40 hover:text-white">Edit</button>
                            </div>
                          }
                        </div>
                      }
                      <!-- New Comment Form -->
                      <div class="flex flex-col gap-2">
                         <div class="flex items-center gap-2 p-2 bg-black/40 rounded-t-lg border-b border-white/10">
                            <button class="px-2 text-white/50 hover:text-white font-bold">B</button>
                            <button class="px-2 text-white/50 hover:text-white italic">I</button>
                            <button class="px-2 text-white/50 hover:text-white underline">U</button>
                            <button class="px-2 text-white/50 hover:text-white">😊</button>
                         </div>
                         <textarea [(ngModel)]="newCommentText[post.id]" placeholder="Add a comment..." class="w-full bg-black/40 rounded-b-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[var(--primary)]" rows="2"></textarea>
                         <button (click)="addComment(post.id)" class="self-end px-4 py-1 bg-[var(--primary)] text-black rounded-full text-xs font-bold">Post</button>
                      </div>
                    </div>
                  }
                </div>
              }
            </main>
            
            @if(composerOpen()) {
              <div class="fixed inset-0 bg-black/80 backdrop-blur-md z-40 animate-fade-in" (click)="closeComposer()"></div>
              <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div class="composer-modal w-full max-w-2xl bg-gradient-to-t from-[#1a0a1a] via-[#110511] to-black rounded-3xl p-6 border-t border-[var(--primary)]/30">
                  
                  @if (isRecording()) {
                    <div class="flex flex-col items-center justify-center h-96">
                       <video #cameraPreview *ngIf="isRecording() === 'video'" autoplay muted class="w-full h-64 rounded-xl mb-4"></video>
                       <p class="text-lg text-red-500 font-black animate-pulse mb-4">RECORDING {{ isRecording() | uppercase }}</p>
                       <button (click)="stopRecording()" class="px-8 py-4 bg-red-500 rounded-full text-white font-bold">Stop</button>
                    </div>
                  } @else {
                    <div class="flex items-center gap-2 p-2 bg-black/40 rounded-t-lg border-b border-white/10">
                       <button title="Bold" class="px-3 py-1 text-white/50 hover:text-white font-bold">B</button>
                       <button title="Italic" class="px-3 py-1 text-white/50 hover:text-white italic">I</button>
                       <button title="Underline" class="px-3 py-1 text-white/50 hover:text-white underline">U</button>
                    </div>
                    <textarea #postTextarea [(ngModel)]="newPostText" placeholder="Drop your raw thoughts..." class="w-full bg-black/40 text-xl mb-4 text-white p-2 focus:outline-none" rows="5"></textarea>
                    
                    @if(newPostMedia()) {
                      <div class="mb-4 p-2 bg-black/30 rounded-lg relative">
                        <p class="text-xs text-white/50 mb-2">Media Attached:</p>
                        @if(newPostMedia().type.startsWith('image')) { <img [src]="newPostMedia().data" class="max-h-40 rounded"> }
                        @if(newPostMedia().type.startsWith('video')) { <video [src]="newPostMedia().data" class="max-h-40 rounded" controls></video> }
                        @if(newPostMedia().type.startsWith('audio')) { <audio [src]="newPostMedia().data" controls class="w-full"></audio> }
                        @if(newPostMedia().type.startsWith('application')) { <p class="text-white font-mono">{{ newPostMedia().name }}</p> }
                        <button (click)="newPostMedia.set(null)" class="absolute top-0 right-0 p-1 bg-red-500 rounded-full text-white text-xs">X</button>
                      </div>
                    }

                    <div class="grid grid-cols-3 gap-2 mb-6">
                      <button (click)="photoInput.click()" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">📷 Photo</button>
                      <button (click)="videoInput.click()" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">📹 Video</button>
                      <button (click)="startRecording('video')" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">🎬 Record Clip</button>
                      <button (click)="startRecording('audio')" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">🎤 Voicenote</button>
                      <button (click)="audioInput.click()" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">🎵 MP3</button>
                      <button (click)="apkInput.click()" class="flex items-center justify-center gap-2 bg-[#ff00a2]/20 rounded-xl p-3 text-white/70 text-xs font-bold uppercase hover:bg-[#ff00a2]/40 transition-colors">📎 APK</button>
                    </div>
                    <button (click)="submitPost()" [disabled]="!newPostText() && !newPostMedia()" class="w-full bg-[var(--primary)] text-black font-bold py-4 rounded-full active:scale-95 transition-transform hover:brightness-110 disabled:opacity-30">Drop it on the Wall</button>

                    <input #photoInput type="file" (change)="onFileSelected($event, 'image')" accept="image/*" class="hidden">
                    <input #videoInput type="file" (change)="onFileSelected($event, 'video')" accept="video/*" class="hidden">
                    <input #audioInput type="file" (change)="onFileSelected($event, 'audio')" accept="audio/mpeg" class="hidden">
                    <input #apkInput type="file" (change)="onFileSelected($event, 'file')" accept=".apk" class="hidden">
                  }
                </div>
              </div>
            }
            
            @if(isShareModalOpen()) {
              <div class="fixed inset-0 bg-black/80 backdrop-blur-md z-40 animate-fade-in" (click)="isShareModalOpen.set(null)"></div>
              <div class="fixed inset-x-4 bottom-4 bg-[#1a0a1a] rounded-3xl p-6 z-50 border border-white/20 animate-slide-up space-y-4">
                  <h3 class="text-center font-bold text-white uppercase tracking-widest">Share Post</h3>
                  <button (click)="share('whatsapp', isShareModalOpen()!.text)" class="w-full text-left flex items-center gap-4 p-4 bg-green-500/20 rounded-xl text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M.057 22.118l1.683-5.733A9.82 9.82 0 0 1 10.004 2C15.48 2 20 6.52 20 12.004c0 5.483-4.52 9.997-9.996 9.997a9.82 9.82 0 0 1-5.04-1.348l-5.867 1.466zm4.997-3.23a8.31 8.31 0 0 0 4.95 2.536c4.654 0 8.423-3.772 8.423-8.428S14.653 3.57 10.004 3.57a8.31 8.31 0 0 0-4.636 1.423L3.89 3.525l1.164 4.364a8.31 8.31 0 0 0-1.164 4.597c.002.3.013.6.04.89l.05.42zm4.457-3.415c-.144-.072-.853-.42-.986-.468-.133-.048-.23-.072-.326.072s-.35.42-.43.516c-.08.096-.16.108-.297.06s-.574-.212-1.093-.672c-.407-.358-.683-.805-.763-.943-.08-.137-.008-.21.06-.28.06-.06.133-.163.2-.217.066-.054.088-.09.132-.158.044-.066.022-.12-.01-.168-.033-.048-.297-.71-.407-.973-.108-.26-.22-.224-.3-.224s-.203-.005-.27-.005a.49.49 0 0 0-.35.163c-.12.137-.464.453-.464 1.112s.475 1.287.54 1.383c.066.096.93 1.49 2.254 2.092.31.14.55.223.74.283.33.1.62.086.85.052.26-.04.85-.347.97-.682.117-.335.117-.62.083-.683s-.132-.096-.276-.168z"/></svg>
                    Share to WhatsApp
                  </button>
                  <button (click)="share('x', isShareModalOpen()!.text)" class="w-full text-left flex items-center gap-4 p-4 bg-black border border-white/20 rounded-xl text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 16 16" fill="currentColor"><path d="M9.29 7.28L15.17 0h-1.35L8.76 6.31 4.54 0H0l6.11 8.9L0 16h1.35l5.52-6.62L11.46 16h4.54L9.29 7.28zM7.56 9.87l-.7-1-5.18-7.4H3.2l4.02 5.75.7 1 5.47 7.82h-1.55L7.56 9.87z"/></svg>
                    Share to X
                  </button>
              </div>
            }

            @if(isSettingsOpen()) {
              <div class="fixed inset-0 bg-black/80 backdrop-blur-md z-40 animate-fade-in" (click)="isSettingsOpen.set(false)"></div>
              <div class="fixed inset-x-4 bottom-4 bg-gradient-to-t from-[#1a0a1a] via-[#110511] to-black rounded-3xl p-6 z-50 border border-white/20 animate-slide-up space-y-4">
                  <h3 class="text-center font-bold text-white uppercase tracking-widest">Wall Settings</h3>
                  <div class="space-y-3 pt-4">
                    <div class="flex items-center justify-between p-4 bg-white/5 rounded-xl"><span class="text-sm font-bold text-white/80">Show 8K Media Previews</span><div class="w-10 h-6 bg-green-500 rounded-full p-1 flex items-center"><div class="w-4 h-4 bg-white rounded-full"></div></div></div>
                    <div class="flex items-center justify-between p-4 bg-white/5 rounded-xl"><span class="text-sm font-bold text-white/80">Auto-play Videos</span><div class="w-10 h-6 bg-gray-600 rounded-full p-1 flex items-center"><div class="w-4 h-4 bg-white rounded-full translate-x-4"></div></div></div>
                    <div class="flex items-center justify-between p-4 bg-white/5 rounded-xl"><span class="text-sm font-bold text-white/80">Filter posts with APKs</span><div class="w-10 h-6 bg-gray-600 rounded-full p-1 flex items-center"><div class="w-4 h-4 bg-white rounded-full translate-x-4"></div></div></div>
                  </div>
              </div>
            }
          </section>
        } @else {
          <section class="flex flex-col gap-8 animate-scene-enter pb-20">
            <!-- Header -->
            <div class="text-center space-y-2 pt-4">
              <h2 class="text-7xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#ff00a2] via-[#00fff2] to-[#ffcc00] drop-shadow-[0_0_15px_rgba(255,0,162,0.5)] animate-pulse-slow">
                XS LABS
              </h2>
              <p class="text-white font-bold tracking-[0.5em] uppercase text-xs">Reality Synthesis Engine</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-8 px-2">
              <!-- Image Synth (Funky Pink/Purple) -->
              <div class="relative group rounded-[3rem] p-1 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] transition-transform hover:scale-[1.02] duration-500 shadow-[0_0_40px_rgba(255,0,162,0.3)]">
                 <div class="bg-black/80 backdrop-blur-xl rounded-[2.8rem] p-8 h-full flex flex-col relative overflow-hidden">
                    <div class="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
                    <div class="absolute -top-20 -right-20 w-40 h-40 bg-[var(--primary)] rounded-full blur-[80px] opacity-40 animate-pulse"></div>
                    
                    <h4 class="relative z-10 text-3xl font-black text-white italic uppercase tracking-tighter mb-6 flex items-center gap-3">
                      <span class="text-[#ff00a2]">Visual</span> Synthesis
                    </h4>

                    @if (isGeneratingImage()) {
                      <div class="flex-1 flex flex-col items-center justify-center min-h-[200px]">
                        <div class="w-12 h-12 border-4 border-[#ff00a2] border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-[10px] font-black uppercase tracking-[0.3em] text-[#ff00a2] mt-4 animate-pulse">Hallucinating Pixels...</p>
                      </div>
                    } @else if(generatedImage()) {
                      <div class="relative rounded-2xl overflow-hidden mb-6 border-2 border-[#ff00a2]/50 shadow-[0_0_30px_rgba(255,0,162,0.3)]">
                        <img [src]="generatedImage()" class="w-full aspect-square object-cover animate-fade-in"/>
                        <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
                           <p class="text-[9px] font-black uppercase text-white/80 tracking-widest italic">Generated Successfully</p>
                        </div>
                      </div>
                    } @else {
                      <textarea [ngModel]="imagePrompt()" (ngModelChange)="imagePrompt.set($event)" placeholder="Describe the visual you want to manifest..." class="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-6 text-sm font-bold text-white outline-none focus:border-[#ff00a2] focus:bg-white/10 transition-all italic resize-none mb-6 relative z-10 placeholder:text-white/20"></textarea>
                    }
                    
                    @if (generatedImage()) {
                      <div class="grid grid-cols-3 gap-2 relative z-10 mt-6">
                        <button (click)="shareToScene('image')" class="py-4 bg-white/10 text-white font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-white/20 transition-colors flex items-center justify-center gap-2">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 100-2.186m0 2.186c-.18.324-.283.696-.283 1.093s.103.77.283 1.093m0-2.186l-9.566-5.314" /></svg>
                          Share
                        </button>
                        <button (click)="downloadMedia('image')" class="py-4 bg-white/10 text-white font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-white/20 transition-colors flex items-center justify-center gap-2">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V3" /></svg>
                          Download
                        </button>
                        <button (click)="clearGeneratedMedia()" class="py-4 bg-red-500/20 text-red-400 font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-red-500/40 transition-colors">Clear</button>
                      </div>
                    } @else {
                      <button (click)="generateImage()" 
                              [disabled]="isGeneratingImage() || !imagePrompt()" 
                              class="relative z-10 w-full py-5 bg-gradient-to-r from-[#ff00a2] to-[#9d00ff] text-white font-black rounded-2xl text-[12px] uppercase tracking-[0.4em] italic shadow-lg active:scale-95 disabled:opacity-30 transition-all hover:brightness-125 hover:shadow-[0_0_30px_rgba(255,0,162,0.6)]">
                        Ignite Synth
                      </button>
                    }
                 </div>
              </div>

              <!-- Video Synth (Funky Cyan/Lime) -->
              <div class="relative group rounded-[3rem] p-1 bg-gradient-to-br from-[#00ff85] via-[#00fff2] to-[#0066ff] transition-transform hover:scale-[1.02] duration-500 shadow-[0_0_40px_rgba(0,255,242,0.3)]">
                 <div class="bg-black/80 backdrop-blur-xl rounded-[2.8rem] p-8 h-full flex flex-col relative overflow-hidden">
                    <div class="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
                    <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-[var(--accent)] rounded-full blur-[80px] opacity-40 animate-pulse"></div>

                    <h4 class="relative z-10 text-3xl font-black text-white italic uppercase tracking-tighter mb-6 flex items-center gap-3">
                      <span class="text-[#00fff2]">Motion</span> Synthesis
                    </h4>
                    
                    @if (isGeneratingVideo()) {
                      <div class="flex-1 flex flex-col items-center justify-center min-h-[200px] gap-4">
                        <div class="w-12 h-12 border-4 border-[#00fff2] border-t-transparent rounded-full animate-spin"></div>
                        <div class="text-center">
                           <p class="text-[9px] font-black uppercase tracking-[0.3em] text-[#00fff2] italic animate-pulse">{{ videoGenerationStatus() }}</p>
                           <p class="text-[8px] font-mono text-white/40 mt-1">This may take a moment...</p>
                        </div>
                      </div>
                    } @else if(generatedVideo()) {
                      <div class="relative rounded-2xl overflow-hidden mb-6 border-2 border-[#00fff2]/50 shadow-[0_0_30px_rgba(0,255,242,0.3)]">
                        <video [src]="generatedVideo()" autoplay loop muted playsinline class="w-full aspect-square object-cover animate-fade-in"></video>
                      </div>
                    } @else {
                      <textarea [ngModel]="videoPrompt()" (ngModelChange)="videoPrompt.set($event)" placeholder="Describe the motion you want to create..." class="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-6 text-sm font-bold text-white outline-none focus:border-[#00fff2] focus:bg-white/10 transition-all italic resize-none mb-4 relative z-10 placeholder:text-white/20"></textarea>
                      
                      @if (videoReferenceImage()) {
                        <div class="relative group w-full h-16 mb-6 rounded-xl overflow-hidden border border-white/20">
                          <img [src]="videoReferenceImage()" class="w-full h-full object-cover opacity-60">
                          <div class="absolute inset-0 flex items-center justify-center bg-black/40">
                             <p class="text-[9px] font-black uppercase tracking-widest text-white">Reference Loaded</p>
                          </div>
                          <button (click)="clearReferenceImage()" class="absolute inset-0 flex items-center justify-center bg-red-500/80 opacity-0 group-hover:opacity-100 transition-all text-white font-black text-xs uppercase tracking-widest">Remove</button>
                        </div>
                      } @else {
                        <button (click)="fileInput.click()" class="w-full py-4 mb-6 bg-white/5 border border-dashed border-white/20 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] text-white/40 italic hover:bg-white/10 hover:border-[#00fff2]/50 hover:text-[#00fff2] transition-all relative z-10">
                          + Add Reference Image
                        </button>
                        <input #fileInput type="file" (change)="onFileSelected($event, 'image')" accept="image/*" class="hidden">
                      }
                    }

                    @if (generatedVideo()) {
                      <div class="grid grid-cols-3 gap-2 relative z-10 mt-6">
                        <button (click)="shareToScene('video')" class="py-4 bg-white/10 text-white font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-white/20 transition-colors flex items-center justify-center gap-2">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 100-2.186m0 2.186c-.18.324-.283.696-.283 1.093s.103.77.283 1.093m0-2.186l-9.566-5.314" /></svg>
                          Share
                        </button>
                        <button (click)="downloadMedia('video')" class="py-4 bg-white/10 text-white font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-white/20 transition-colors flex items-center justify-center gap-2">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V3" /></svg>
                          Download
                        </button>
                        <button (click)="clearGeneratedMedia()" class="py-4 bg-red-500/20 text-red-400 font-black rounded-xl text-[10px] uppercase tracking-widest italic hover:bg-red-500/40 transition-colors">Clear</button>
                      </div>
                    } @else {
                       <button (click)="generateVideo()" 
                               [disabled]="isGeneratingVideo() || !videoPrompt()" 
                               class="relative z-10 w-full py-5 bg-gradient-to-r from-[#00fff2] to-[#00ff85] text-black font-black rounded-2xl text-[12px] uppercase tracking-[0.4em] italic shadow-lg active:scale-95 disabled:opacity-30 transition-all hover:brightness-110 hover:shadow-[0_0_30px_rgba(0,255,242,0.6)]">
                         Render Stream
                       </button>
                    }
                 </div>
              </div>
            </div>
          </section>
        }
      </div>
    </main>
  `,
  styles: [`
    .no-scrollbar::-webkit-scrollbar { display: none; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-fade-in { animation: fadeIn 0.6s ease-out forwards; }
    .animate-fade-in-up { animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .glass { background: rgba(255, 255, 255, 0.02); }
    .text-shadow-glow { text-shadow: 0 0 15px var(--primary), 0 0 25px var(--primary); }
    .animate-pulse-slow { animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    
    .animate-glitch { animation: glitch-2 2.5s linear infinite; }
    .animate-glitch:before, .animate-glitch:after {
      content: attr(data-text);
      position: absolute;
      left: 0;
      width: 100%;
      height: 100%;
      background: #050208;
      overflow: hidden;
      top: 0;
    }
    .animate-glitch:before {
      left: 2px;
      text-shadow: -2px 0 var(--primary), 2px 0 var(--accent);
      animation: glitch-anim-1 2s linear infinite reverse;
    }
    .animate-glitch:after {
      left: -2px;
      text-shadow: 2px 0 var(--accent), -2px 0 var(--secondary);
      animation: glitch-anim-2 2s linear infinite reverse;
    }
    @keyframes glitch-anim-1 { 0%, 100% { clip: rect(132px, 9999px, 99px, 0); } 5% { clip: rect(17px, 9999px, 96px, 0); } 10% { clip: rect(40px, 9999px, 66px, 0); } 15% { clip: rect(87px, 9999px, 82px, 0); } 20% { clip: rect(137px, 9999px, 61px, 0); } 25% { clip: rect(34px, 9999px, 14px, 0); } 30% { clip: rect(133px, 9999px, 74px, 0); } 35% { clip: rect(76px, 9999px, 107px, 0); } 40% { clip: rect(56px, 9999px, 133px, 0); } 45% { clip: rect(51px, 9999px, 94px, 0); } 50% { clip: rect(102px, 9999px, 14px, 0); } 55% { clip: rect(119px, 9999px, 44px, 0); } 60% { clip: rect(106px, 9999px, 134px, 0); } 65% { clip: rect(141px, 9999px, 74px, 0); } 70% { clip: rect(20px, 9999px, 78px, 0); } 75% { clip: rect(13px, 9999px, 74px, 0); } 80% { clip: rect(33px, 9999px, 40px, 0); } 85% { clip: rect(43px, 9999px, 86px, 0); } 90% { clip: rect(91px, 9999px, 115px, 0); } 95% { clip: rect(65px, 9999px, 34px, 0); } }
    @keyframes glitch-anim-2 { 0%, 100% { clip: rect(129px, 9999px, 101px, 0); } 5% { clip: rect(129px, 9999px, 101px, 0); } 10% { clip: rect(84px, 9999px, 123px, 0); } 15% { clip: rect(14px, 9999px, 100px, 0); } 20% { clip: rect(62px, 9999px, 105px, 0); } 25% { clip: rect(144px, 9999px, 104px, 0); } 30% { clip: rect(129px, 9999px, 49px, 0); } 35% { clip: rect(48px, 9999px, 116px, 0); } 40% { clip: rect(129px, 9999px, 5px, 0); } 45% { clip: rect(105px, 9999px, 108px, 0); } 50% { clip: rect(41px, 9999px, 74px, 0); } 55% { clip: rect(15px, 9999px, 104px, 0); } 60% { clip: rect(120px, 9999px, 125px, 0); } 65% { clip: rect(101px, 9999px, 8px, 0); } 70% { clip: rect(12px, 9999px, 119px, 0); } 75% { clip: rect(40px, 9999px, 60px, 0); } 80% { clip: rect(1px, 9999px, 31px, 0); } 85% { clip: rect(117px, 9999px, 142px, 0); } 90% { clip: rect(133px, 9999px, 73px, 0); } 95% { clip: rect(32px, 9999px, 50px, 0); } }

    @keyframes emoji-pop { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1.25); opacity: 1; } }
    .animate-emoji { animation: emoji-pop 0.3s ease-out forwards; }
    
    .wall-section::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background-image: url('https://grainy-gradients.vercel.app/noise.svg');
      opacity: 0.04;
      animation: bg-pan 30s linear infinite;
    }
    @keyframes bg-pan {
      0% { background-position: 0% 0%; }
      100% { background-position: 200% 200%; }
    }

    .post-card {
      background: linear-gradient(to bottom, rgba(26, 10, 26, 0.8), rgba(15, 15, 15, 0.8));
      border-radius: 1rem;
      padding: 1rem;
      box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
      border: 1px solid rgba(255, 0, 162, 0.2);
      transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), 
                  border-color 0.4s ease, 
                  box-shadow 0.4s ease;
    }
    .post-card:hover {
      transform: translateY(-8px) translateZ(40px) scale(1.02);
      border-color: rgba(255, 0, 162, 0.5);
      box-shadow: 0 25px 50px -12px rgba(255, 0, 162, 0.2),
                  0 0 0 1px rgba(255, 0, 162, 0.1),
                  inset 0 0 20px rgba(255, 0, 162, 0.05);
    }

    .reaction-picker-container {
      animation: reaction-pop-up 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
    }
    @keyframes reaction-pop-up {
      from { opacity: 0; transform: translateY(10px) scale(0.9); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .composer-modal {
      animation: modal-zoom 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards, breathing-glow 5s ease-in-out infinite;
    }
    @keyframes breathing-glow {
      0%, 100% {
        box-shadow: 0 -10px 60px rgba(255,0,255,0.2), 0 0 0 1px rgba(255, 0, 162, 0.3);
      }
      50% {
        box-shadow: 0 -10px 80px rgba(255,0,255,0.4), 0 0 0 1px rgba(255, 0, 162, 0.5);
      }
    }

    @keyframes scene-enter {
      from { 
        opacity: 0; 
        transform: perspective(1000px) rotateX(-15deg) translateY(60px) scale(0.9);
        filter: blur(10px);
      }
      to { 
        opacity: 1; 
        transform: perspective(1000px) rotateX(0deg) translateY(0) scale(1);
        filter: blur(0);
      }
    }
    .animate-scene-enter {
        animation: scene-enter 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes subtle-float {
        0%, 100% { transform: translateZ(60px) translateY(0); }
        50% { transform: translateZ(60px) translateY(-6px); }
    }
    .animate-subtle-float {
        animation: subtle-float 7s ease-in-out infinite;
    }
  `]
})
export class SceneComponent implements OnDestroy, OnInit {
  aiService = inject(AiService);
  sanitizer = inject(DomSanitizer);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('cameraPreview') cameraPreview!: ElementRef<HTMLVideoElement>;
  
  activeViewTab = signal<ViewTab>('wall');
  viewTabs = [
    { id: 'wall' as ViewTab, label: 'Wall', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>' },
    { id: 'studio' as ViewTab, label: 'Labs', icon: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2h7L21 12.37A6.97 6.97 0 0 1 14.13 22H9.87a6.97 6.97 0 0 1-6.87-9.63L8.5 2z"></path><path d="M12 9v6"></path><path d="M9 12h6"></path></svg>' }
  ];

  // 5D effect state
  mouseX = signal(0);
  mouseY = signal(0);
  containerTransform = computed(() => 'perspective(3000px) rotateX(' + (this.mouseY() * -0.04) + 'deg) rotateY(' + (this.mouseX() * 0.04) + 'deg)');

  // Labs State
  imagePrompt = signal('');
  videoPrompt = signal('');
  videoReferenceImage = signal<string | null>(null);
  isGeneratingImage = signal(false);
  isGeneratingVideo = signal(false);
  videoGenerationStatus = signal('');
  generatedImage = signal<string | null>(null);
  generatedVideo = signal<string | null>(null);

  // Wall State
  toastMessage = signal<string | null>(null);
  composerOpen = signal(false);
  newPostText = signal('');
  newPostMedia = signal<{ data: string | SafeUrl, type: string, name?: string} | null>(null);
  
  // -- Recording State
  isRecording = signal<RecordingType | null>(null);
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  mockPosts = signal<Post[]>([]);
  openCommentPostId = signal<number | null>(null);
  newCommentText: { [key: number]: string } = {};
  editingComment = signal<{postId: number, commentId: number, text: string} | null>(null);

  isSettingsOpen = signal(false);
  isShareModalOpen = signal<Post | null>(null);
  activeReactionPicker = signal<number | null>(null);

  private videoStatusInterval: any;

  ngOnInit() {
    this.mockPosts.set([
      { id: 1, userId: 'user1', username: 'SynthWaveSurfer', avatar: 'https://picsum.photos/seed/user1/100/100', time: '2h ago', text: 'Just dropped a new synth track. The vibe is pure neon noir. Check it out on the flux!', media: 'https://picsum.photos/seed/post1/600/400', mediaType: 'image', likes: 142, comments: 1, isLiked: false, commentsData: [{id: 101, userId: 'user2', username: 'DataDiver', avatar: 'https://picsum.photos/seed/c1/100/100', text: 'Sick track!'}] },
      { id: 2, userId: 'user2', username: 'GridRunner_01', avatar: 'https://picsum.photos/seed/user2/100/100', time: '5h ago', text: 'Anyone else feeling the digital rain tonight? Perfect mood for some deep coding.', likes: 78, comments: 0, isLiked: true, commentsData: [] },
      { id: 3, userId: 'user3', username: 'ChromeCat', avatar: 'https://picsum.photos/seed/user3/100/100', time: '1d ago', text: 'Found this incredible AR art installation downtown. The future is now.', media: 'https://picsum.photos/seed/post3/600/400', mediaType: 'image', likes: 231, comments: 0, isLiked: false, commentsData: [] },
    ]);
  }

  ngOnDestroy() {
    if (this.videoStatusInterval) clearInterval(this.videoStatusInterval);
    this.stopRecording();
  }

  onMouseMove(e: MouseEvent) { this.mouseX.set((e.clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.clientY / window.innerHeight - 0.5) * 100); }
  onTouchMove(e: TouchEvent) { if (e.touches[0]) { this.mouseX.set((e.touches[0].clientX / window.innerWidth - 0.5) * 100); this.mouseY.set((e.touches[0].clientY / window.innerHeight - 0.5) * 100); } }

  private showToast(message: string) { this.toastMessage.set(message); setTimeout(() => this.toastMessage.set(null), 3000); }

  // Media Generation Logic (Labs)
  async generateImage() {
    if (!this.imagePrompt() || this.isGeneratingImage()) return;
    this.isGeneratingImage.set(true);
    this.generatedImage.set(null);
    try {
      const result = await this.aiService.generateImageFromPrompt(this.imagePrompt());
      this.generatedImage.set(result);
    } catch (error) { console.error('Failed to generate image', error); this.showToast('Image generation failed.'); }
    finally { this.isGeneratingImage.set(false); }
  }

  async generateVideo() {
    if (!this.videoPrompt() || this.isGeneratingVideo()) return;
    this.isGeneratingVideo.set(true);
    this.generatedVideo.set(null);
    this.startVideoStatusUpdates();
    try {
      const result = await this.aiService.generateVideo(this.videoPrompt(), this.videoReferenceImage() ?? undefined);
      this.generatedVideo.set(result);
    } catch (error: any) {
      console.error('Failed to generate video', error);
      
      if (error?.message?.includes('PERMISSION_DENIED')) {
          this.videoGenerationStatus.set('Access Denied');
          this.showToast('Video Synthesis requires special permissions.');
      } else {
          this.videoGenerationStatus.set('Error');
          this.showToast('Video generation failed. Please try again.');
      }
    } finally {
      clearInterval(this.videoStatusInterval);
      this.isGeneratingVideo.set(false);
      if(!this.generatedVideo()){ this.videoGenerationStatus.set(''); }
    }
  }

  startVideoStatusUpdates() {
    const statuses = ['Initializing...', 'Synthesizing...', 'Allocating cores...', 'Generating frames...', 'Upscaling...', 'Finalizing...'];
    let index = 0;
    this.videoGenerationStatus.set(statuses[index]);
    this.videoStatusInterval = setInterval(() => {
      index = (index + 1) % statuses.length;
      this.videoGenerationStatus.set(statuses[index]);
    }, 4000);
  }

  clearGeneratedMedia() { this.generatedImage.set(null); this.generatedVideo.set(null); }
  
  shareToScene(mediaType: 'image' | 'video') {
    const media = mediaType === 'image' ? this.generatedImage() : this.generatedVideo();
    const prompt = mediaType === 'image' ? this.imagePrompt() : this.videoPrompt();
    if (!media) return;

    const newPost: Post = {
      id: Date.now(), userId: 'USER_ALPHA', username: 'Synth_Node_ALPHA', avatar: 'https://picsum.photos/seed/currentuser/100/100', time: 'Just now', text: `Synthesized from XS Labs: "${prompt}"`, media, mediaType, likes: 0, comments: 0, isLiked: false, commentsData: []
    };

    this.mockPosts.update(posts => [newPost, ...posts]);
    this.activeViewTab.set('wall');
    this.showToast('Shared to The Wall!');
  }

  downloadMedia(mediaType: 'image' | 'video') {
    const media = mediaType === 'image' ? this.generatedImage() : this.generatedVideo();
    if (!media) return;

    const link = document.createElement('a');
    const fileExtension = media.startsWith('data:image') ? 'jpeg' : 'mp4';
    link.href = media;
    link.download = `xs_labs_synthesis_${Date.now()}.${fileExtension}`;
    link.click();
    this.showToast('Download started!');
  }

  // Composer and Post Logic
  closeComposer() { this.composerOpen.set(false); this.stopRecording(); this.newPostMedia.set(null); }

  onFileSelected(event: any, type: MediaType) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      if(type === 'image' && this.videoPrompt()) {
         this.videoReferenceImage.set(e.target.result);
      } else {
         this.newPostMedia.set({ data: e.target.result, type: file.type, name: file.name });
      }
    };
    reader.readAsDataURL(file);
  }

  clearReferenceImage() {
    this.videoReferenceImage.set(null);
  }

  async startRecording(type: RecordingType) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: type === 'video', audio: true });
      this.isRecording.set(type);
      this.recordedChunks = [];
      if (type === 'video') {
        this.cdr.detectChanges(); // Ensure video element is available
        this.cameraPreview.nativeElement.srcObject = stream;
      }
      this.mediaRecorder = new MediaRecorder(stream);
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) this.recordedChunks.push(event.data);
      };
      this.mediaRecorder.onstop = () => {
        const mimeType = type === 'video' ? 'video/webm' : 'audio/webm';
        const blob = new Blob(this.recordedChunks, { type: mimeType });
        const url = this.sanitizer.bypassSecurityTrustUrl(URL.createObjectURL(blob));
        this.newPostMedia.set({ data: url, type: mimeType, name: `recording.${mimeType.split('/')[1]}`});
        stream.getTracks().forEach(track => track.stop());
      };
      this.mediaRecorder.start();
    } catch (err) {
      console.error('Error starting recording:', err);
      this.showToast('Could not start recording. Check permissions.');
    }
  }

  stopRecording() {
    this.mediaRecorder?.stop();
    this.isRecording.set(null);
  }

  submitPost() {
    if (!this.newPostText() && !this.newPostMedia()) return;
    const postMedia = this.newPostMedia();
    const newPost: Post = {
      id: Date.now(), userId: 'USER_ALPHA', username: 'USER_ALPHA', avatar: 'https://picsum.photos/seed/currentuser/100/100', time: 'Just now', text: this.newPostText(), 
      media: postMedia?.data, mediaType: postMedia ? (postMedia.type.split('/')[0] as MediaType) : undefined, mediaName: postMedia?.name,
      likes: 0, comments: 0, isLiked: false, commentsData: []
    };
    this.mockPosts.update(posts => [newPost, ...posts]);
    this.newPostText.set('');
    this.closeComposer();
  }

  // Interaction Logic
  toggleLike(postId: number) { this.mockPosts.update(posts => posts.map(p => (p.id === postId) ? { ...p, isLiked: !p.isLiked, likes: p.isLiked ? p.likes - 1 : p.likes + 1 } : p)); }
  toggleComments(postId: number) { this.openCommentPostId.set(this.openCommentPostId() === postId ? null : postId); this.editingComment.set(null); }

  addComment(postId: number) {
    const commentText = this.newCommentText[postId];
    if (!commentText?.trim()) return;
    this.mockPosts.update(posts => posts.map(p => {
      if (p.id === postId) {
        const newComment: Comment = { id: Date.now(), userId: 'USER_ALPHA', username: 'USER_ALPHA', avatar: 'https://picsum.photos/seed/currentuser/100/100', text: commentText };
        return { ...p, commentsData: [...p.commentsData, newComment], comments: p.comments + 1 };
      }
      return p;
    }));
    this.newCommentText[postId] = '';
  }

  startEditComment(postId: number, comment: Comment) { this.editingComment.set({ postId, commentId: comment.id, text: comment.text }); }
  
  saveEditedComment() {
    const edit = this.editingComment();
    if (!edit) return;
    this.mockPosts.update(posts => posts.map(p => {
      if (p.id === edit.postId) {
        return { ...p, commentsData: p.commentsData.map(c => c.id === edit.commentId ? {...c, text: edit.text} : c) };
      }
      return p;
    }));
    this.editingComment.set(null);
  }

  toggleReactionPicker(postId: number) { this.activeReactionPicker.set(postId); }
  addReaction(postId: number, emoji: string) {
    this.mockPosts.update(posts => posts.map(p => (p.id === postId) ? { ...p, likes: p.likes + 1, isLiked: emoji === '❤️' ? true : p.isLiked } : p));
    this.activeReactionPicker.set(null);
  }

  share(platform: 'whatsapp' | 'x', text: string) {
    const url = platform === 'whatsapp' ? `https://wa.me/?text=${encodeURIComponent(text)}` : `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    this.isShareModalOpen.set(null);
  }
}