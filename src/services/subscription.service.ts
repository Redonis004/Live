
import { Injectable, signal, computed } from '@angular/core';

export type Tier = 'Free' | 'Lite' | 'Moderate' | 'Active' | 'Pro';

@Injectable({
  providedIn: 'root'
})
export class SubscriptionService {
  private _tier = signal<Tier>((localStorage.getItem('xs_subscription_tier') as Tier) || 'Free');
  
  tier = computed(() => this._tier());
  isElite = computed(() => this._tier() !== 'Free');

  // Dynamic limits based on Neural Tier
  videoLimit = computed(() => this.isElite() ? 5 : 2);
  photoLimit = computed(() => this.isElite() ? 10 : 5);
  
  // System tab video limits specifically
  systemVideoLimit = computed(() => this.isElite() ? 5 : 1);

  async subscribe(tier: Tier): Promise<void> {
    // Simulate Neural Handshake with Payment Gateway
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    this._tier.set(tier);
    localStorage.setItem('xs_subscription_tier', tier);
  }

  async restoreEntitlements(): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const saved = localStorage.getItem('xs_subscription_tier') as Tier;
    if (saved && saved !== 'Free') {
      this._tier.set(saved);
      return true;
    }
    return false;
  }

  cancel(): void {
    this._tier.set('Free');
    localStorage.removeItem('xs_subscription_tier');
  }
}
