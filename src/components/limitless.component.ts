import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-limitless',
  imports: [CommonModule],
  template: `
    <div class="p-6">
      <div class="text-center mb-10">
        <div class="inline-block px-4 py-1 bg-gradient-to-r from-[#ff0080] to-[#7928ca] rounded-full text-[10px] font-black uppercase tracking-[0.3em] mb-4 glow-pink">
          Elite Tier Access
        </div>
        <h2 class="text-5xl font-black italic tracking-tighter uppercase leading-none">Limitless</h2>
        <p class="text-gray-500 text-sm mt-4 max-w-[80%] mx-auto font-medium">Unlock the full power of the In.xS network with extreme high-performance features.</p>
      </div>

      <div class="space-y-4">
        @for (tier of tiers; track tier.name) {
          <div class="p-6 rounded-[2.5rem] border transition-all hover:scale-[1.02] cursor-pointer relative overflow-hidden"
               [class.bg-white/5]="!tier.featured"
               [class.border-white/10]="!tier.featured"
               [class.bg-gradient-to-br]="tier.featured"
               [class.from-[#ff0080]/20]="tier.featured"
               [class.to-[#7928ca]/20]="tier.featured"
               [class.border-[#ff0080]/40]="tier.featured">
            
            @if (tier.featured) {
              <div class="absolute -top-6 -right-6 w-20 h-20 bg-[var(--vivid-gold)] blur-2xl opacity-20"></div>
            }

            <div class="flex justify-between items-start mb-4">
              <div>
                <h4 class="text-xl font-black italic uppercase leading-none">{{ tier.name }}</h4>
                <p class="text-[9px] font-bold text-gray-500 uppercase tracking-widest mt-1">{{ tier.billing }}</p>
              </div>
              <div class="text-right">
                <p class="text-2xl font-black italic leading-none">{{ tier.price }}</p>
                <p class="text-[8px] font-black uppercase text-[#ff0080] mt-1">USD</p>
              </div>
            </div>

            <ul class="space-y-2 mb-6">
              @for (feature of tier.features; track feature) {
                <li class="flex items-center gap-2 text-[10px] font-black uppercase tracking-tight text-gray-300">
                  <svg class="w-3 h-3 text-[#00dfd8]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" stroke-width="3"></path></svg>
                  {{ feature }}
                </li>
              }
            </ul>

            <button (click)="subscribe(tier)"
                    class="w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all relative overflow-hidden group"
                    [class.bg-white/10]="!tier.featured"
                    [class.text-white]="!tier.featured"
                    [class.bg-[#ff0080]]="tier.featured"
                    [class.text-black]="tier.featured"
                    [class.glow-pink]="tier.featured">
              <span class="relative z-10">
                {{ activeTier() === tier.name ? 'Link Active' : 'Subscribe Now' }}
              </span>
              @if (activeTier() === tier.name) {
                <div class="absolute inset-0 bg-white/20 animate-pulse"></div>
              }
            </button>
          </div>
        }
      </div>

      <div class="mt-8 text-center px-6">
        <p class="text-[8px] font-bold text-gray-600 uppercase tracking-widest leading-loose">
          Secure payment via Stripe or Apple Pay. Cancel anytime. 
          Terms of service apply to all In.xS Limitless tiers.
        </p>
      </div>
    </div>
  `
})
export class LimitlessComponent {
  activeTier = signal<string | null>(localStorage.getItem('xs_subscription_tier'));

  tiers = [
    { 
      name: 'Lite', 
      price: '$2', 
      billing: 'Weekly', 
      featured: false,
      features: ['5 Photos / 1 Video', 'Unlimited DMs', 'No Ads']
    },
    { 
      name: 'Pro', 
      price: '$10', 
      billing: 'Monthly', 
      featured: true,
      features: ['10 Photos / 5 Videos', 'Global Search', 'Priority Signals', 'Bank Transfers']
    },
    { 
      name: 'Infinite', 
      price: '$120', 
      billing: 'Yearly', 
      featured: false,
      features: ['Full Suite Access', '25 Photos / 10 Videos', 'Early Feature Beta', 'Elite Profile Badge']
    }
  ];

  subscribe(tier: any) {
    localStorage.setItem('xs_subscription_tier', tier.name);
    this.activeTier.set(tier.name);
    
    // Vivid confirm feedback
    alert(`Uplink Complete: You are now a ${tier.name.toUpperCase()} node.`);
  }
}
