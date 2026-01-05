
import { Component, signal, OnInit, OnDestroy, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { LandingComponent } from './components/landing.component';
import { AgeVerificationComponent } from './components/age-verification.component';
import { AiService } from './services/ai.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, LandingComponent, AgeVerificationComponent],
  template: `
    @if (!isAgeVerified()) {
      <app-age-verification (onVerified)="setAgeVerified()"></app-age-verification>
    } @else if (!isVerified()) {
      <app-landing (onVerify)="verifyUser()"></app-landing>
    } @else {
      <div class="h-screen flex flex-col bg-[var(--bg-color)] text-[var(--text-color)] selection:bg-[var(--primary)]/30 overflow-hidden transition-colors duration-700">
        <!-- Chromatic Header -->
        <header class="flex-none p-6 flex justify-between items-center glass border-b border-white/5 z-[60] shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
          <div class="flex items-center gap-4">
            @if (aiService.currentIcon()) {
              <div class="w-11 h-11 rounded-2xl overflow-hidden shadow-2xl shadow-[var(--primary)]/30 border-2 border-white/20 rotate-3 transition-transform hover:rotate-0 hover:scale-105 duration-500">
                <img [src]="aiService.currentIcon()" class="w-full h-full object-cover">
              </div>
            } @else {
              <div class="w-9 h-9 bg-gradient-to-br from-[#ff00a2] via-[#9d00ff] to-[#00fff2] rounded-xl flex items-center justify-center glow-vivid rotate-3 transition-transform hover:rotate-0 shadow-lg">
                <span class="text-sm font-black text-white italic drop-shadow-md">XS</span>
              </div>
            }
            <h1 class="font-black tracking-[-0.07em] text-3xl lowercase italic bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/40">In.xS</h1>
          </div>
          
          <div class="flex items-center gap-3">
            <div class="px-4 py-1.5 bg-[var(--surface-color)] border border-white/5 rounded-full flex items-center gap-2 backdrop-blur-xl transition-all duration-500"
                 [style.borderColor]="isOnline() ? 'var(--primary-30)' : 'rgba(255, 77, 0, 0.3)'">
              <div class="w-2 h-2 rounded-full animate-pulse transition-all duration-500" 
                   [style.backgroundColor]="isOnline() ? 'var(--accent)' : '#ff4d00'"
                   [style.boxShadow]="isOnline() ? '0 0 15px var(--accent)' : '0 0 15px #ff4d00'"></div>
              <span class="text-[10px] font-black uppercase tracking-[0.2em] transition-colors duration-500"
                    [style.color]="isOnline() ? 'var(--accent)' : '#ff4d00'">
                {{ isOnline() ? 'ACTIVE' : 'OFFLINE' }}
              </span>
            </div>
          </div>
        </header>

        <!-- Managed Scroll Container -->
        <main class="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar relative scroll-smooth">
          <div class="pb-32">
            <router-outlet></router-outlet>
          </div>
        </main>
        
        <!-- Synapse Dock (Vibrant Floating Navigation) -->
        <div class="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] w-full max-w-[96%] pointer-events-none">
          <nav class="mx-auto flex items-center justify-around gap-1 p-1.5 bg-black/60 backdrop-blur-[40px] rounded-[2.5rem] border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.9)] pointer-events-auto ring-1 ring-white/10">
            @for (item of navItems; track item.path) {
              <a 
                [routerLink]="item.path"
                routerLinkActive
                #rla="routerLinkActive"
                class="relative flex flex-col items-center justify-center flex-1 py-3 rounded-[1.5rem] transition-all duration-500 group overflow-visible"
                [style.backgroundColor]="rla.isActive ? item.color : item.color + '15'"
                [style.boxShadow]="rla.isActive ? '0 10px 30px ' + item.color + '88, inset 0 0 15px rgba(255,255,255,0.4)' : 'none'"
                [class.scale-105]="rla.isActive"
              >
                @if (rla.isActive) {
                  <div class="absolute inset-0 border-2 border-white/40 rounded-[1.5rem] animate-ping-slow opacity-20"></div>
                }

                <div [innerHTML]="item.icon" 
                     class="w-4 h-4 transition-all duration-500 flex items-center justify-center mb-1 relative z-10" 
                     [style.color]="rla.isActive ? '#fff' : item.color"
                     [class.animate-nav-active]="rla.isActive">
                </div>

                <span class="text-[7px] font-black uppercase tracking-tight transition-all duration-500 text-center leading-none relative z-10"
                      [style.color]="rla.isActive ? '#fff' : item.color"
                      [class.opacity-100]="rla.isActive"
                      [class.opacity-80]="!rla.isActive">
                  {{ item.label }}
                </span>
              </a>
            }
          </nav>
        </div>
      </div>
    }
  `
})
export class AppComponent implements OnInit, OnDestroy {
  aiService = inject(AiService);
  router = inject(Router);
  
  isAgeVerified = signal(localStorage.getItem('xs_age_verified') === 'true');
  isVerified = signal(localStorage.getItem('xs_verified') === 'true');
  isOnline = signal(navigator.onLine);

  private onlineHandler = () => this.isOnline.set(true);
  private offlineHandler = () => this.isOnline.set(false);

  navItems: NavItem[] = [
    { 
      label: 'Identity', 
      path: '/profile', 
      color: '#ff00a2', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>` 
    },
    { 
      label: 'Connections', 
      path: '/network', 
      color: '#00fff2', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>` 
    },
    { 
      label: 'AI Oracle', 
      path: '/xs', 
      color: '#ffcc00', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>` 
    },
    { 
      label: 'Channels', 
      path: '/signals', 
      color: '#00ffa3', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>` 
    },
    { 
      label: 'Studio', 
      path: '/scene', 
      color: '#0066ff', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>` 
    },
    { 
      label: 'Rides', 
      path: '/rides', 
      color: '#ff4d00', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>` 
    },
    { 
      label: 'Premium', 
      path: '/limitless', 
      color: '#9d00ff', 
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12c-2-2-5-4-8-4a6 6 0 1 0 0 12c3 0 6-2 8-4Zm0 0c2 2 5 4 8 4a6 6 0 1 0 0-12c-3 0-6 2-8 4Z"/></svg>` 
    }
  ];

  ngOnInit() {
    this.applyGlobalStylesFromStorage();
    window.addEventListener('online', this.onlineHandler);
    window.addEventListener('offline', this.offlineHandler);
  }

  ngOnDestroy() {
    window.removeEventListener('online', this.onlineHandler);
    window.removeEventListener('offline', this.offlineHandler);
  }

  setAgeVerified() {
    this.isAgeVerified.set(true);
    localStorage.setItem('xs_age_verified', 'true');
  }

  verifyUser() {
    this.isVerified.set(true);
    localStorage.setItem('xs_verified', 'true');
    this.router.navigate(['/profile']);
  }

  private applyGlobalStylesFromStorage() {
    const savedBlur = localStorage.getItem('xs_vcore_--glass-blur');
    const savedOpacity = localStorage.getItem('xs_vcore_--glass-opacity');
    const savedHue = localStorage.getItem('xs_vcore_--primary');
    const savedTheme = localStorage.getItem('xs_vcore_theme_mode') || 'dark';

    if (savedBlur) document.documentElement.style.setProperty('--glass-blur', savedBlur);
    if (savedOpacity) document.documentElement.style.setProperty('--glass-opacity', savedOpacity);
    if (savedHue) document.documentElement.style.setProperty('--primary', savedHue);
    
    this.applyThemeVariables(savedTheme === 'dark');
  }

  private applyThemeVariables(dark: boolean) {
    if (dark) {
      document.documentElement.style.setProperty('--bg-color', '#050208');
      document.documentElement.style.setProperty('--text-color', '#ffffff');
      document.documentElement.style.setProperty('--border-color', 'rgba(255, 0, 162, 0.2)');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(13, 2, 33, var(--glass-opacity))');
      document.documentElement.style.setProperty('--surface-color', 'rgba(255, 255, 255, 0.08)');
    } else {
      document.documentElement.style.setProperty('--bg-color', '#fdfaff');
      document.documentElement.style.setProperty('--text-color', '#0f172a');
      document.documentElement.style.setProperty('--border-color', 'rgba(157, 0, 255, 0.2)');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(255, 255, 255, var(--glass-opacity))');
      document.documentElement.style.setProperty('--surface-color', 'rgba(15, 23, 42, 0.05)');
    }
  }
}
