import { Component, signal, OnInit, OnDestroy, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { LandingComponent } from './components/landing.component';
import { AgeVerificationComponent } from './components/age-verification.component';
import { AboutComponent } from './components/about.component';
import { AiService } from './services/ai.service';
import { SubscriptionService } from './services/subscription.service';
import { AudioService } from './services/audio.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, LandingComponent, AgeVerificationComponent, AboutComponent],
  template: `
    @if (!isAgeVerified()) {
      <app-age-verification (onVerified)="setAgeVerified()"></app-age-verification>
    } @else if (!isAboutRead()) {
      <app-about (onContinue)="setAboutRead()"></app-about>
    } @else if (!isVerified()) {
      <app-landing (onVerify)="verifyUser()"></app-landing>
    } @else {
      <div class="h-[100dvh] flex flex-col bg-[var(--bg-color)] text-[var(--text-color)] selection:bg-[var(--primary)]/30 overflow-hidden transition-colors duration-700">
        <!-- Chromatic Header -->
        <header class="flex-none p-3 md:p-4 flex justify-between items-center glass border-b border-white/5 z-[60] shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
          <div class="flex items-center gap-2 md:gap-3">
            <!-- Global Back Signal -->
            <button (click)="goBack()" 
                    class="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 active:scale-90 transition-all shadow-xl group"
                    title="Return to Previous Node">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="transition-transform group-hover:-translate-x-1">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            @if (aiService.currentIcon()) {
              <div class="w-9 h-9 md:w-10 md:h-10 rounded-lg md:rounded-xl overflow-hidden shadow-2xl shadow-[var(--primary)]/30 border-2 border-white/20 rotate-3 transition-transform hover:rotate-0 hover:scale-105 duration-500">
                <img [src]="aiService.currentIcon()" class="w-full h-full object-cover">
              </div>
            } @else {
              <div class="w-8 h-8 md:w-9 md:h-9 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-lg md:rounded-xl flex items-center justify-center rotate-3 transition-transform hover:rotate-0 shadow-lg">
                <span class="text-xs md:text-sm font-black text-white italic drop-shadow-md">XS</span>
              </div>
            }
            <h1 class="font-black tracking-[-0.07em] text-2xl md:text-3xl lowercase italic bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/40 hidden sm:block">In.xS</h1>
          </div>
          
          <div class="flex items-center gap-2 md:gap-3">
            @if (subscriptionService.isElite()) {
              <div class="hidden md:flex px-3 py-1 bg-[var(--vivid-gold)]/20 border border-[var(--vivid-gold)]/40 rounded-full items-center gap-2 animate-fade-in shadow-[0_0_20px_rgba(255,204,0,0.2)]">
                <span class="text-[8px] font-black uppercase text-[var(--vivid-gold)] tracking-[0.2em]">{{ subscriptionService.tier() }} Tier</span>
              </div>
            }
            
            <div class="flex items-center gap-2">
              <div class="px-3 py-1 md:px-4 md:py-1.5 bg-[var(--surface-color)] border border-white/5 rounded-full flex items-center gap-2 backdrop-blur-xl transition-all duration-500">
                <div class="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full animate-pulse transition-all duration-500" 
                     [style.backgroundColor]="isOnline() ? 'var(--accent)' : '#ff4d00'"
                     [style.boxShadow]="isOnline() ? '0 0 15px var(--accent)' : '0 0 15px #ff4d00'"></div>
                <span class="text-[8px] md:text-[10px] font-black uppercase tracking-[0.1em] md:tracking-[0.2em] transition-colors duration-500"
                      [style.color]="isOnline() ? 'var(--accent)' : '#ff4d00'">
                  {{ isOnline() ? 'ACTIVE' : 'OFFLINE' }}
                </span>
              </div>

              <button id="signout-btn" 
                      (click)="handleLogout()" 
                      class="flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-1.5 bg-red-500/10 border border-red-500/30 rounded-full text-red-500 hover:bg-red-500/20 transition-all active:scale-90 shadow-lg"
                      title="Log Out">
                <span class="hidden lg:inline text-[9px] font-black uppercase tracking-widest italic">Log Out</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              </button>
            </div>
          </div>
        </header>

        <main class="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar relative scroll-smooth">
          <div class="pb-36 md:pb-32">
            <router-outlet></router-outlet>
          </div>
        </main>
        
        <!-- Synapse Dock (8 Tabs) -->
        <div class="fixed bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-fit px-4 pointer-events-none">
          <nav class="mx-auto flex items-center gap-1.5 md:gap-2 p-1.5 bg-black/85 backdrop-blur-[100px] rounded-full border border-white/10 shadow-[0_40px_120px_rgba(0,0,0,1)] pointer-events-auto ring-1 ring-white/10 overflow-x-auto no-scrollbar max-w-[95vw] md:max-w-none">
            @for (item of navItems(); track item.path) {
              <a 
                [routerLink]="item.path"
                routerLinkActive
                #rla="routerLinkActive"
                (click)="audioService.playNavigate()"
                class="relative flex-none flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 group overflow-visible border-[1.5px]"
                [style.background]="rla.isActive ? 'radial-gradient(circle, ' + item.color + 'FF 0%, ' + item.color + 'AA 100%)' : item.color + '1A'"
                [style.borderColor]="rla.isActive ? 'rgba(255,255,255,0.6)' : item.color + '22'"
                [style.boxShadow]="rla.isActive ? '0 8px 30px ' + item.color + '88' : 'none'"
              >
                <!-- Tooltip Label -->
                <div class="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/95 border border-white/10 rounded-lg text-[7px] font-black uppercase tracking-[0.3em] text-white opacity-0 group-hover:opacity-100 transition-all pointer-events-none whitespace-nowrap shadow-2xl translate-y-2 group-hover:translate-y-0">
                   {{ item.label }}
                </div>

                @if (rla.isActive) {
                  <div class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_12px_white] z-20"></div>
                }

                <div [innerHTML]="sanitizer.bypassSecurityTrustHtml(item.icon)" 
                     class="w-4 h-4 md:w-5 md:h-5 transition-all duration-300 flex items-center justify-center relative z-10" 
                     [style.color]="rla.isActive ? '#fff' : item.color"
                     [style.opacity]="rla.isActive ? '1' : '0.6'"
                     [class.drop-shadow-[0_0_8px_white]]="rla.isActive">
                </div>
                
                <!-- Background Pulse for Activity -->
                @if (rla.isActive) {
                  <div class="absolute inset-0 rounded-full animate-ping opacity-20" [style.backgroundColor]="item.color"></div>
                }
              </a>
            }
          </nav>
        </div>
      </div>
    }
  `,
})
export class AppComponent implements OnInit, OnDestroy {
  aiService = inject(AiService);
  sanitizer = inject(DomSanitizer);
  subscriptionService = inject(SubscriptionService);
  audioService = inject(AudioService);
  private location = inject(Location);
  private router = inject(Router);

  isAgeVerified = signal(localStorage.getItem('xs_age_verified') === 'true');
  isAboutRead = signal(localStorage.getItem('xs_about_read') === 'true');
  isVerified = signal(localStorage.getItem('xs_verified_status') === 'true');

  isOnline = signal(navigator.onLine);
  
  private onlineHandler = () => this.isOnline.set(true);
  private offlineHandler = () => this.isOnline.set(false);

  // SVG Icons
  accountIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
  networkIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18a5.87 5.87 0 0 0 4.17 1.82 6 6 0 0 0 0-11.64A5.87 5.87 0 0 0 12 6a5.87 5.87 0 0 0-4.17 1.82 6 6 0 0 0 0 11.64A5.87 5.87 0 0 0 12 18z"></path><path d="M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"></path><path d="M20 12h2"></path><path d="M2 12h2"></path></svg>';
  signalsIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12.566v-1.132a2 2 0 0 1 .9-1.732l6.4-3.692a2 2 0 0 1 2.2 0l6.4 3.692a2 2 0 0 1 .9 1.732v1.132a2 2 0 0 1-.9 1.732l-6.4 3.692a2 2 0 0 1-2.2 0l-6.4-3.692a2 2 0 0 1-.9-1.732z"></path><path d="m2 17.6 6.4 3.69a2 2 0 0 0 2.2 0l6.4-3.69"></path><path d="m2 7.6 6.4 3.69a2 2 0 0 0 2.2 0l6.4-3.69"></path></svg>';
  wallIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>';
  xsIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 2h7L21 12.37A6.97 6.97 0 0 1 14.13 22H9.87a6.97 6.97 0 0 1-6.87-9.63L8.5 2z"></path><path d="M12 9v6"></path><path d="M9 12h6"></path></svg>';
  ridesIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v7c0 .6.4 1 1 1h2"></path><circle cx="7" cy="17" r="2"></circle><circle cx="17" cy="17" r="2"></circle></svg>';
  eliteIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
  cryptoIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V8H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2v4h4v-4a2 2 0 0 0-2-2z"/></svg>';

  // Synapse Dock (8 Tabs)
  navItems = signal<NavItem[]>([
    { label: 'Account', path: '/profile', icon: this.accountIcon, color: '#ff00a2' },
    { label: 'Network', path: '/network', icon: this.networkIcon, color: '#9d00ff' },
    { label: 'Signals', path: '/signals', icon: this.signalsIcon, color: '#00ffa3' },
    { label: 'Wall', path: '/scene', icon: this.wallIcon, color: '#ff00a2' },
    { label: 'XS', path: '/xs', icon: this.xsIcon, color: '#00fff2' },
    { label: 'Rides', path: '/rides', icon: this.ridesIcon, color: '#ffcc00' },
    { label: 'Crypto', path: '/crypto', icon: this.cryptoIcon, color: '#f7931a' },
    { label: 'Elite', path: '/elite', icon: this.eliteIcon, color: '#ff0055' }
  ]);

  ngOnInit() {
    this.registerServiceWorker();
    this.loadUISettings();
    window.addEventListener('online', this.onlineHandler);
    window.addEventListener('offline', this.offlineHandler);
  }

  ngOnDestroy() {
    window.removeEventListener('online', this.onlineHandler);
    window.removeEventListener('offline', this.offlineHandler);
  }

  private registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      const swUrl = `${location.origin}/sw.js`;
      navigator.serviceWorker.register(swUrl)
        .then(registration => {
          console.log('Service Worker registered successfully from AppComponent with scope:', registration.scope);
        })
        .catch(error => {
          console.error('Service Worker registration failed from AppComponent:', error);
        });
    }
  }

  loadUISettings() {
    const settings: { [key: string]: string | null } = {
      '--glass-blur': (localStorage.getItem('xs_vcore_--glass-blur') || '32') + 'px',
      '--glass-opacity': localStorage.getItem('xs_vcore_--glass-opacity') || '0.65',
      '--primary': localStorage.getItem('xs_vcore_--primary') || '#ff00a2',
      '--app-saturation': localStorage.getItem('xs_vcore_--app-saturation') || '1',
      '--app-brightness': localStorage.getItem('xs_vcore_--app-brightness') || '1',
      '--app-contrast': localStorage.getItem('xs_vcore_--app-contrast') || '1',
      '--app-sepia': localStorage.getItem('xs_vcore_--app-sepia') || '0',
      '--app-grayscale': localStorage.getItem('xs_vcore_--app-grayscale') || '0',
      '--app-hue-rotate': (localStorage.getItem('xs_vcore_--app-hue-rotate') || '0') + 'deg'
    };
    for (const [prop, value] of Object.entries(settings)) {
      if (value) {
        document.documentElement.style.setProperty(prop, value);
      }
    }

    const font = localStorage.getItem('xs_vcore_--font-main') || 'Inter';
    let fontStack = "'Inter', sans-serif";
    if (font === 'Mono') fontStack = "'JetBrains Mono', monospace";
    if (font === 'Cursive') fontStack = "'Great Vibes', cursive";
    document.body.style.fontFamily = fontStack;
  }
  
  setAgeVerified() {
    localStorage.setItem('xs_age_verified', 'true');
    this.isAgeVerified.set(true);
  }

  setAboutRead() {
    localStorage.setItem('xs_about_read', 'true');
    this.isAboutRead.set(true);
  }

  verifyUser() {
    localStorage.setItem('xs_verified_status', 'true');
    this.isVerified.set(true);
  }

  goBack() {
    this.audioService.playNavigate();
    this.location.back();
  }
  
  handleLogout() {
    this.audioService.playDeny();
    localStorage.clear();
    this.isAgeVerified.set(false);
    this.isAboutRead.set(false);
    this.isVerified.set(false);
    this.router.navigate(['/']);
  }
}