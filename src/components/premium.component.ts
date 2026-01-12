import { Component, signal, inject, effect, ViewChild, ElementRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubscriptionService, Tier } from '../services/subscription.service';
import { FormsModule } from '@angular/forms';
import { PremiumCardDirective } from '../directives/premium-card.directive';

declare var Stripe: any;
declare var paypal: any;

type PaymentMethod = 'card' | 'paypal';

interface TierOption {
  name: Tier;
  price: string;
  period: string;
  status: string;
  color: string;
}

@Component({
  selector: 'app-premium',
  imports: [CommonModule, FormsModule, PremiumCardDirective],
  template: `
    <main class="min-h-full p-6 relative overflow-hidden bg-gradient-to-br from-[#020104] via-[#1a0821] to-[#050208]">
      <div class="absolute -top-60 -left-60 w-[40rem] h-[40rem] bg-[var(--primary)]/10 rounded-full blur-[150px] animate-pulse"></div>
      <div class="absolute -bottom-60 -right-60 w-[40rem] h-[40rem] bg-[var(--accent)]/10 rounded-full blur-[150px] animate-pulse" style="animation-delay: 2s;"></div>
      
      <div class="relative z-10">
        <!-- Header -->
        <header class="text-center py-16">
          <h1 class="text-7xl md:text-8xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 drop-shadow-[0_0_30px_rgba(255,255,255,0.2)]">
            Go Limitless
          </h1>
          <p class="mt-4 text-base font-bold text-white/60 uppercase tracking-[0.3em] italic">Unlock Raw, Unrestricted Access</p>
        </header>

        <!-- Features -->
        <section class="mb-20 max-w-5xl mx-auto">
          <h2 class="text-xl font-black italic uppercase tracking-widest text-white/40 text-center mb-10">Premium Perks</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (f of features; track f.text; let i = $index) {
              <div class="glass p-6 rounded-3xl border border-white/10 flex items-center gap-5 hover:border-[var(--primary)]/50 hover:-translate-y-1 transition-all duration-300 animate-fade-in-up" [style.animationDelay]="(i * 50) + 'ms'">
                <span class="text-3xl">{{ f.icon }}</span>
                <p class="text-sm font-bold text-white/80 uppercase tracking-tight">{{ f.text }}</p>
              </div>
            }
          </div>
        </section>

        <!-- Tiers -->
        <section>
          <h2 class="text-xl font-black italic uppercase tracking-widest text-white/40 text-center mb-10">Choose Your Tier</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            @for (tier of tiers; track tier.name) {
              <div (click)="selectedTier.set(tier)"
                   appPremiumCard
                   [glowColor]="tier.color"
                   class="bg-gradient-to-b from-white/5 to-transparent rounded-[2.5rem] p-8 text-center cursor-pointer border-2 transition-all duration-300"
                   [class.border-[var(--primary)]]="selectedTier()?.name === tier.name"
                   [class.shadow-[0_0_60px_-10px_var(--primary)]]="selectedTier()?.name === tier.name"
                   [class.scale-105]="selectedTier()?.name === tier.name"
                   [class.border-white/10]="selectedTier()?.name !== tier.name">
                <h3 class="text-2xl font-black mb-4 uppercase italic" [style.color]="tier.color">{{ tier.name }}</h3>
                <p class="text-5xl font-black mb-1 text-white">{{ tier.price }}</p>
                <p class="text-sm font-bold opacity-60 mb-6 text-white/70 uppercase tracking-widest">{{ tier.period }}</p>
                <p class="text-xs font-black italic text-white/90 uppercase tracking-widest">{{ tier.status }}</p>
              </div>
            }
          </div>

          @if (selectedTier(); as tier) {
            <div class="mt-16 glass rounded-[2.5rem] p-8 animate-fade-in-up border border-white/10 max-w-3xl mx-auto">
              <h3 class="text-2xl text-center mb-2 font-black italic uppercase text-white">Checkout for {{ tier.name }}</h3>
              <p class="text-center text-sm text-white/40 font-bold uppercase tracking-widest mb-8">{{ tier.price }}/{{ tier.period }}</p>
              
              <div class="flex justify-center p-1 bg-black/40 rounded-full border border-white/10 mb-8 max-w-sm mx-auto">
                <button (click)="paymentMethod.set('card')" class="flex-1 py-3 rounded-full text-xs font-black uppercase tracking-widest transition-colors" [class.bg-white]="paymentMethod() === 'card'" [class.text-black]="paymentMethod() === 'card'" [class.text-white/60]="paymentMethod() !== 'card'">
                  Card
                </button>
                <button (click)="paymentMethod.set('paypal')" class="flex-1 py-3 rounded-full text-xs font-black uppercase tracking-widest transition-colors" [class.bg-white]="paymentMethod() === 'paypal'" [class.text-black]="paymentMethod() === 'paypal'" [class.text-white/60]="paymentMethod() !== 'card'">
                  Wallet
                </button>
              </div>
              
              @if(isLoading()) {
                 <div class="py-12 flex flex-col items-center justify-center gap-6">
                    <div class="w-16 h-16 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                    <p class="text-xs font-black uppercase tracking-[0.4em] text-white/50 italic">
                       Processing...
                    </p>
                </div>
              } @else {
                 @if (paymentMethod() === 'card') {
                    <button (click)="handleStripeCheckout(tier)" class="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold py-5 rounded-full text-lg uppercase tracking-widest active:scale-95 transition-transform shadow-[0_10px_30px_rgba(99,102,241,0.4)]">
                      Pay with Stripe
                    </button>
                 } @else {
                    <div #paypalContainer class="w-full max-w-sm mx-auto"></div>
                 }
              }
            </div>
          }
        </section>
      </div>
    </main>
  `,
})
export class PremiumComponent implements OnInit {
  sub = inject(SubscriptionService);
  isLoading = signal(false);
  paymentMethod = signal<PaymentMethod>('card');
  selectedTier = signal<TierOption | null>(null);

  @ViewChild('paypalContainer', { static: false }) paypalContainer?: ElementRef;
  private stripe: any;

  features = [
    { icon: '📸', text: 'Expanded Media Vault (10 Photos / 5 Videos)' },
    { icon: '📡', text: 'Unlimited Network Scan Range' },
    { icon: '📹', text: 'HD Video & Voice Signals in DMs' },
    { icon: '👀', text: 'See Who Viewed Your Profile' },
    { icon: '❤️', text: 'Unlimited Likes & Oinks' },
    { icon: '🚀', text: 'Weekly Profile Boosts' },
    { icon: '✨', text: 'Exclusive Neon Elite Badge' },
    { icon: '🚫', text: 'Ad-Free Signal Stream' },
    { icon: '⚙️', text: 'Advanced Kink & Role Filters' },
    { icon: '👻', text: 'Discreet Mode (Hide from Grid)' },
  ];

  tiers: TierOption[] = [
    { name: 'Lite', price: '$2', period: 'Weekly', status: 'Lite', color: '#00fff2' },
    { name: 'Moderate', price: '$10', period: 'Monthly', status: 'Moderate', color: '#00ffa3' },
    { name: 'Active', price: '$40', period: '6 Months', status: 'Active', color: '#ffcc00' },
    { name: 'Pro', price: '$120', period: 'Annually', status: 'Pro', color: '#ff0055' },
  ];
  
  constructor() {
    effect(() => {
      // This effect will re-render PayPal buttons when the tier or payment method changes.
      if (this.paymentMethod() === 'paypal' && this.selectedTier() && this.paypalContainer?.nativeElement) {
        this.renderPayPalButtons();
      }
    });
  }

  ngOnInit() {
    // A test key is used here. In a real app, this should come from a secure environment configuration.
    if (typeof Stripe !== 'undefined') {
      this.stripe = Stripe('pk_test_51PLaUjRsyAgd23rfgGOt3s97ACcAYa8755i2q22IuJ0KtlEKL1Uu1k52fF33a1f7aLQR5gB13Jg8eN3e7g3j5eP8002a7cT4sA');
    }
  }

  async handleStripeCheckout(tier: TierOption) {
    this.isLoading.set(true);

    // In a real application, you would make a call to your backend here
    // to create a Stripe Checkout session. The backend would return a session ID.
    // e.g., const { sessionId } = await fetch('/api/create-checkout-session', ...);
    // Then you would redirect to Stripe:
    // await this.stripe.redirectToCheckout({ sessionId });

    // We simulate the process since we don't have a backend.
    await new Promise(r => setTimeout(r, 1500));
    
    // In a real app, a webhook from Stripe would confirm the subscription.
    // Here, we simulate the success callback.
    await this.sub.subscribe(tier.name);
    this.selectedTier.set(null);
    this.isLoading.set(false);
    alert(`Stripe Subscription for ${tier.name} tier is now active! 🔥`);
  }

  private renderPayPalButtons() {
    const tier = this.selectedTier();
    if (typeof paypal === 'undefined' || !this.paypalContainer?.nativeElement || !tier) {
      // Retry if PayPal SDK is not loaded yet
      setTimeout(() => this.renderPayPalButtons(), 200);
      return;
    }
    
    const container = this.paypalContainer.nativeElement;
    container.innerHTML = ''; // Clear any existing buttons

    paypal.Buttons({
      style: {
        layout: 'vertical',
        color: 'blue',
        shape: 'rect',
        label: 'subscribe'
      },
      createSubscription: (data: any, actions: any) => {
        // For a real application, you must create subscription plans in your PayPal developer dashboard.
        // Each plan (e.g., Lite, Pro) will have its own Plan ID.
        console.log('Creating PayPal subscription for plan:', 'YOUR_PAYPAL_PLAN_ID_FOR_' + tier.name.toUpperCase());
        return actions.subscription.create({
          'plan_id': 'P-YOUR-PLAN-ID', // IMPORTANT: Replace with your actual Plan ID from PayPal
        });
      },
      onApprove: async (data: any, actions: any) => {
        this.isLoading.set(true);
        // This is where you would normally notify your server to verify and activate the subscription.
        // For simulation purposes, we'll just confirm it on the client side.
        console.log('PayPal subscription approved:', data);
        await new Promise(r => setTimeout(r, 1500)); // Simulate backend confirmation
        await this.sub.subscribe(tier.name);
        this.selectedTier.set(null);
        this.isLoading.set(false);
        alert(`PayPal Subscription for ${tier.name} tier is now active! 🔥`);
      },
      onError: (err: any) => {
        console.error('PayPal Button Error:', err);
        alert('An error occurred with your PayPal payment.');
        this.isLoading.set(false);
      }
    }).render(container);
  }

  async restore() {
    this.isLoading.set(true);
    try {
      await this.sub.restoreEntitlements();
    } finally {
      this.isLoading.set(false);
    }
  }
}
