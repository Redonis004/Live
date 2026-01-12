import { Component, signal, computed, inject, AfterViewInit, ViewChild, ElementRef, ChangeDetectorRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

declare var L: any;

interface RideService {
  id: string;
  name: string;
  eta: number;
  logo: string;
  isLinked: boolean;
  color: string;
  estimatedCost?: number;
}

@Component({
  selector: 'app-rides',
  imports: [CommonModule, FormsModule],
  template: `
    <main class="p-6">
      <!-- Rides Header -->
      <header class="mb-10 flex justify-between items-end">
        <div>
          <h2 class="text-5xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[var(--primary)] via-[var(--accent)] to-[var(--vivid-emerald)] leading-none">Rides</h2>
          <p class="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 mt-3 italic">Rides Logic Hub</p>
        </div>
        <div class="text-right glass p-4 rounded-[1.5rem] border border-white/5 min-w-[120px]">
          <p class="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 italic">Wallet Balance</p>
          <div class="flex items-center gap-1.5 justify-end">
             <span class="text-[var(--primary)] font-black text-[10px]">LX</span>
             <span class="text-xl font-black italic text-white">{{ walletBalance() | number:'1.2-2' }}</span>
          </div>
        </div>
      </header>
      
      <!-- Linked Accounts Section -->
      <section class="mb-12">
        <h3 class="text-xl font-black italic uppercase tracking-tighter text-white mb-6 opacity-80">Linked Accounts</h3>
        <div class="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
            @for (service of rideServices(); track service.id) {
                <div class="p-6 rounded-[2rem] border flex-none w-64 flex flex-col justify-between glass"
                     [style.background]="'radial-gradient(circle at 100% 0%, ' + (service.id === 'uber' ? 'var(--secondary)' : 'var(--primary)') + '1A, transparent 60%), rgba(10, 5, 20, 0.6)'"
                     [class.border-emerald-500/30]="service.isLinked"
                     [class.border-white/10]="!service.isLinked">
                    <div class="flex items-center gap-4 mb-4">
                        <div class="w-12 h-12 rounded-[1rem] flex items-center justify-center border-2"
                             [style.backgroundColor]="service.color"
                             [style.borderColor]="'rgba(255,255,255,0.2)'">
                            <span class="text-2xl font-black italic text-white">{{ service.logo }}</span>
                        </div>
                        <div>
                            <h4 class="text-lg font-black uppercase italic text-white">{{ service.name.split(' ')[0] }}</h4>
                            @if (service.isLinked) {
                                <p class="text-[8px] font-bold text-[var(--vivid-emerald)] uppercase tracking-widest">Connected</p>
                            } @else {
                                <p class="text-[8px] font-bold text-white/40 uppercase tracking-widest">Not Connected</p>
                            }
                        </div>
                    </div>
                    @if (service.isLinked) {
                        <a [href]="service.id === 'uber' ? 'https://riders.uber.com/trips' : 'https://account.lyft.com/trips'"
                           target="_blank" rel="noopener"
                           class="w-full text-center py-3 bg-white/10 border border-white/20 rounded-full text-white text-[9px] font-black uppercase tracking-widest italic hover:bg-white/20 transition-colors">
                            Manage Trips
                        </a>
                    } @else {
                        <button (click)="linkAccount(service)"
                                class="w-full py-3 bg-white/5 border border-white/10 rounded-full text-white text-[9px] font-black uppercase tracking-widest italic hover:bg-white/10 transition-colors">
                            Connect Account
                        </button>
                    }
                </div>
            }
        </div>
      </section>

      <!-- Map & Request Section -->
      <section class="mb-12 space-y-6">
        <h3 class="text-3xl font-black italic uppercase tracking-tighter text-white">Request a Ride</h3>
        <div #map id="map" class="h-96 w-full rounded-[2rem] border border-white/10 bg-zinc-900 shadow-2xl">
          @if (!userPosition()) {
            <div class="w-full h-full flex flex-col items-center justify-center gap-4">
              <div class="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
              <p class="text-xs font-black uppercase tracking-widest text-white/40 italic">Acquiring GPS Signal...</p>
            </div>
          }
        </div>
        <div class="relative">
          <input 
            type="text" 
            [ngModel]="dropoffAddress()"
            (ngModelChange)="handleAddressChange($event)"
            placeholder="Enter Dropoff Location..."
            class="w-full bg-white/5 border border-white/10 rounded-full px-8 py-4 text-sm font-bold text-white outline-none focus:border-[var(--accent)]/50 focus:shadow-[0_0_25px_var(--accent)]/30 transition-all backdrop-blur-2xl shadow-inner italic"
          >
          @if (addressSuggestions().length > 0) {
            <ul class="absolute top-full left-0 right-0 mt-2 bg-black/90 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl max-h-64 overflow-y-auto z-50">
              @for (s of addressSuggestions(); track s.place_id) {
                <li (click)="selectSuggestion(s)" class="p-4 text-xs font-bold text-white/80 hover:bg-white/10 cursor-pointer transition-colors border-b border-white/5 last:border-b-0">
                  {{ s.display_name }}
                </li>
              }
            </ul>
          }
        </div>
      </section>

      <!-- Services Grid -->
      <section class="space-y-6">
        @for (service of rideServices(); track service.id) {
          <div class="p-8 bg-gradient-to-br from-[#160423] via-[#050208] to-[#041921] border rounded-[3.5rem] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8 transition-all duration-500 hover:bg-white/5 group relative overflow-hidden"
               [class.border-white/10]="!service.isLinked"
               [class.border-emerald-500/30]="service.isLinked">
            
            <div class="absolute top-0 right-0 p-4 opacity-5 pointer-events-none transition-opacity group-hover:opacity-[0.08]" [style.color]="service.color">
               <span class="text-8xl font-black italic uppercase select-none">{{ service.name }}</span>
            </div>

            <div class="flex items-center gap-8 relative z-10">
              <!-- Service Branding -->
              <div class="w-24 h-24 rounded-[2.5rem] flex items-center justify-center border-2 transition-all duration-700 relative overflow-hidden group-hover:scale-110"
                   [style.backgroundColor]="service.color"
                   [style.borderColor]="'rgba(255,255,255,0.2)'"
                   [style.boxShadow]="'0 0 60px -15px ' + service.color">
                 <div class="absolute inset-0 opacity-20 blur-xl animate-pulse bg-white"></div>
                 <span class="text-4xl font-black italic text-white drop-shadow-lg select-none">{{ service.logo }}</span>
              </div>
              
              <div>
                <div class="flex items-center gap-3">
                   <h4 class="text-3xl font-black uppercase italic text-white tracking-tighter leading-none">{{ service.name }}</h4>
                   @if (service.isLinked) {
                     <div class="px-3 py-1 bg-[var(--vivid-emerald)]/20 border border-[var(--vivid-emerald)]/40 rounded-full text-[7px] font-black text-[var(--vivid-emerald)] uppercase tracking-widest italic animate-pulse">Neural Linked</div>
                   }
                </div>
                <div class="flex items-center gap-5 mt-4">
                   <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black flex items-center gap-2">
                      <svg class="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="3"></path></svg>
                      ETA: {{ service.eta }} MIN
                   </p>
                    @if(service.estimatedCost) {
                      <p class="text-[10px] text-[var(--vivid-emerald)] uppercase tracking-widest font-black flex items-center gap-2">
                          <svg class="w-4 h-4 text-[var(--vivid-emerald)]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke-width="2.5"></path></svg>
                          ~{{ service.estimatedCost | number:'1.2-2' }} LX
                      </p>
                    }
                </div>
              </div>
            </div>

            <div class="flex flex-col items-end gap-3 w-full sm:w-auto relative z-10">
              <div class="flex gap-3 w-full sm:w-auto mt-2">
                 @if (service.isLinked) {
                    <button (click)="initiatePayment(service)" 
                           [disabled]="!service.estimatedCost"
                           class="flex-1 sm:flex-none text-center px-10 py-5 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] text-white text-[11px] font-black uppercase rounded-[1.8rem] tracking-[0.4em] shadow-2xl active:scale-95 transition-all italic border border-white/20 disabled:opacity-30 hover:scale-105 hover:brightness-110">
                       Book & Pay with Wallet
                    </button>
                 } @else {
                   <button (click)="linkAccount(service)" 
                           class="flex-1 sm:flex-none px-10 py-5 bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase rounded-[1.8rem] tracking-[0.3em] transition-all hover:bg-white/10 active:scale-95 shadow-xl italic">
                      Connect to Book
                   </button>
                 }
              </div>
            </div>
          </div>
        }
      </section>

      @if (paymentConfirmation(); as confirmation) {
        <div class="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
            <div class="absolute inset-0 bg-black/80 backdrop-blur-md" (click)="paymentConfirmation.set(null)"></div>
            <div class="glass w-full max-w-md rounded-3xl p-8 relative z-10 animate-modal-zoom border border-white/10 bg-[radial-gradient(circle_at_center,rgba(255,0,162,0.05),transparent_80%)]">
                @if(isProcessingPayment()) {
                    <div class="py-12 flex flex-col items-center justify-center gap-6">
                        <div class="w-16 h-16 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
                        <p class="text-xs font-black uppercase tracking-[0.4em] text-white/50 italic">Processing Payment...</p>
                    </div>
                } @else {
                    <h3 class="text-2xl font-black italic uppercase text-white tracking-tighter mb-2">Confirm Ride</h3>
                    <p class="text-sm text-white/50 mb-6">You are about to book a ride with {{ confirmation.service.name }}.</p>

                    <div class="space-y-4 mb-8">
                        <div class="p-4 bg-black/30 rounded-xl border border-white/10">
                            <p class="text-[8px] font-black uppercase tracking-widest text-white/40">Service</p>
                            <p class="font-bold text-white">{{ confirmation.service.name }}</p>
                        </div>
                        <div class="p-4 bg-black/30 rounded-xl border border-white/10">
                            <p class="text-[8px] font-black uppercase tracking-widest text-white/40">Destination</p>
                            <p class="font-bold text-white truncate">{{ dropoffAddress() }}</p>
                        </div>
                        <div class="p-4 bg-black/30 rounded-xl border border-white/10">
                            <p class="text-[8px] font-black uppercase tracking-widest text-white/40">Estimated Cost</p>
                            <p class="font-bold text-lg text-[var(--primary)]">{{ confirmation.cost | number:'1.2-2' }} LX</p>
                        </div>
                    </div>

                    @if(paymentError()) {
                        <div class="p-3 mb-4 bg-red-500/20 border border-red-500/40 rounded-xl text-center">
                            <p class="text-xs font-bold text-red-400">{{ paymentError() }}</p>
                        </div>
                    }

                    <div class="grid grid-cols-2 gap-4">
                        <button (click)="paymentConfirmation.set(null)" class="py-4 bg-white/5 border border-white/10 text-white rounded-full text-xs font-black uppercase tracking-widest italic">Cancel</button>
                        <button (click)="confirmPayment()" class="py-4 bg-[var(--primary)] text-black rounded-full text-xs font-black uppercase tracking-widest italic shadow-[0_0_20px_var(--primary)]">Pay & Book</button>
                    </div>
                }
            </div>
        </div>
      }
    </main>
  `,
  styles: [`
    .glass { background: rgba(10, 5, 20, 0.6); backdrop-filter: blur(40px); }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-modal-zoom { animation: modalZoom 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes modalZoom { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
  `]
})
export class RidesComponent implements AfterViewInit {
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('map') mapContainer!: ElementRef;
  private map: any;
  private dropoffMarker: any;
  private searchTimeout: any;

  walletBalance = signal<number>(parseFloat(localStorage.getItem('xs_wallet_balance') || '1402.50'));
  userPosition = signal<{ lat: number, lng: number } | null>(null);
  dropoffAddress = signal('');
  dropoffPosition = signal<{ lat: number, lng: number } | null>(null);
  addressSuggestions = signal<any[]>([]);
  
  paymentConfirmation = signal<{ service: RideService, cost: number } | null>(null);
  isProcessingPayment = signal(false);
  paymentError = signal<string | null>(null);

  rideServices = signal<RideService[]>([
    { id: 'uber', name: 'Uber Elite', eta: 4, logo: 'U', isLinked: false, color: '#000000' },
    { id: 'lyft', name: 'Lyft Pulse', eta: 6, logo: 'L', isLinked: true, color: '#ff00bf' },
  ]);

  uberLink = computed(() => this.generateUberLink());
  lyftLink = computed(() => this.generateLyftLink());

  rideDistance = computed(() => {
    const from = this.userPosition();
    const to = this.dropoffPosition();
    if (from && to) {
        return this.calculateDistance(from, to);
    }
    return 0;
  });

  constructor() {
    this.getUserLocation();
    effect(() => {
        const distance = this.rideDistance();
        if (distance > 0) {
            this.rideServices.update(services => services.map(s => ({
                ...s,
                estimatedCost: this.estimateCost(s.id, distance)
            })));
        } else {
             this.rideServices.update(services => services.map(s => ({
                ...s,
                estimatedCost: undefined
            })));
        }
    });
  }

  ngAfterViewInit() {
    this.initMap();
  }

  private calculateDistance(pos1: { lat: number, lng: number }, pos2: { lat: number, lng: number }): number {
    if (!pos1 || !pos2) return 0;
    const R = 6371; // Radius of the Earth in km
    const dLat = (pos2.lat - pos1.lat) * Math.PI / 180;
    const dLon = (pos2.lng - pos1.lng) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(pos1.lat * Math.PI / 180) * Math.cos(pos2.lat * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }

  private estimateCost(serviceId: string, distance: number): number {
    const baseFare = 3;
    const ratePerKm = serviceId === 'uber' ? 2.5 : 2.2;
    return baseFare + (distance * ratePerKm);
  }

  private getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.userPosition.set({ lat: position.coords.latitude, lng: position.coords.longitude });
          this.cdr.detectChanges();
          this.initMap();
        },
        () => {
          this.userPosition.set({ lat: 37.7749, lng: -122.4194 }); // Fallback to SF
          this.cdr.detectChanges();
          this.initMap();
        }
      );
    } else {
      this.userPosition.set({ lat: 37.7749, lng: -122.4194 }); // Fallback if no geolocation
      this.initMap();
    }
  }

  private initMap() {
    if (this.map || !this.mapContainer?.nativeElement || !this.userPosition()) {
      return;
    }

    const pos = this.userPosition()!;
    this.map = L.map(this.mapContainer.nativeElement).setView([pos.lat, pos.lng], 15);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(this.map);

    const icon = L.divIcon({
      html: '<div class="w-4 h-4 rounded-full bg-[var(--primary)] shadow-[0_0_15px_var(--primary)] animate-pulse border-2 border-white"></div>',
      className: '',
      iconSize: [16, 16],
    });

    L.marker([pos.lat, pos.lng], { icon }).addTo(this.map).bindPopup('Pickup Location');
  }

  handleAddressChange(query: string) {
    this.dropoffAddress.set(query);
    if (this.searchTimeout) clearTimeout(this.searchTimeout);
    if (query.length < 3) {
      this.addressSuggestions.set([]);
      return;
    }
    this.searchTimeout = setTimeout(() => {
      this.searchAddress(query);
    }, 300);
  }

  async searchAddress(query: string) {
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(query));
      if (!res.ok) throw new Error('Network response was not ok.');
      const data = await res.json();
      this.addressSuggestions.set(data.slice(0, 5));
    } catch (error) {
      console.error("Failed to fetch address suggestions:", error);
      this.addressSuggestions.set([]);
    }
  }

  selectSuggestion(suggestion: any) {
    const lat = parseFloat(suggestion.lat);
    const lng = parseFloat(suggestion.lon);
    this.dropoffPosition.set({ lat, lng });
    this.dropoffAddress.set(suggestion.display_name);
    this.addressSuggestions.set([]);
    
    if (this.map) {
      if (this.dropoffMarker) {
        this.map.removeLayer(this.dropoffMarker);
      }
      
      const dropoffIcon = L.divIcon({
        html: '<div class="w-4 h-4 rounded-full bg-[var(--accent)] shadow-[0_0_15px_var(--accent)] border-2 border-white"></div>',
        className: '',
        iconSize: [16, 16],
      });

      this.dropoffMarker = L.marker([lat, lng], {icon: dropoffIcon})
        .addTo(this.map)
        .bindPopup(suggestion.display_name.split(',')[0]);
        
      const bounds = L.latLngBounds([this.userPosition()!, this.dropoffPosition()!]);
      this.map.fitBounds(bounds.pad(0.2));
    }
  }

  generateUberLink(): string {
    const base = 'https://m.uber.com/ul';
    const params = new URLSearchParams();
    params.append('client_id', 'YOUR_UBER_CLIENT_ID_PLACEHOLDER');
    params.append('action', 'setPickup');
    params.append('pickup', 'my_location');

    const dropoff = this.dropoffPosition();
    if (dropoff) {
      params.append('dropoff[latitude]', dropoff.lat.toString());
      params.append('dropoff[longitude]', dropoff.lng.toString());
      params.append('dropoff[nickname]', this.dropoffAddress());
    } else if (this.dropoffAddress()) {
      params.append('dropoff[formatted_address]', this.dropoffAddress());
    }

    return base + '?' + params.toString();
  }

  generateLyftLink(): string {
    const base = 'https://lyft.com/ride';
    const params = new URLSearchParams();
    params.append('id', 'lyft');
    params.append('partner', 'YOUR_LYFT_CLIENT_ID_PLACEHOLDER');

    const pickup = this.userPosition();
    if (pickup) {
      params.append('pickup[latitude]', pickup.lat.toString());
      params.append('pickup[longitude]', pickup.lng.toString());
    }

    const dropoff = this.dropoffPosition();
    if (dropoff) {
      params.append('destination[latitude]', dropoff.lat.toString());
      params.append('destination[longitude]', dropoff.lng.toString());
    }
    
    return base + '?' + params.toString();
  }

  async linkAccount(service: RideService) {
    await new Promise(r => setTimeout(r, 1800));
    this.rideServices.update(services => services.map(s => s.id === service.id ? { ...s, isLinked: true } : s));
  }
  
  initiatePayment(service: RideService) {
    if (!service.estimatedCost) return;
    this.paymentError.set(null);
    this.paymentConfirmation.set({ service, cost: service.estimatedCost });
  }

  confirmPayment() {
    const confirmation = this.paymentConfirmation();
    if (!confirmation) return;

    if (this.walletBalance() < confirmation.cost) {
        this.paymentError.set('Insufficient funds in Wallet.');
        return;
    }

    this.isProcessingPayment.set(true);
    setTimeout(() => {
        this.walletBalance.update(balance => balance - confirmation.cost);
        localStorage.setItem('xs_wallet_balance', this.walletBalance().toString());
        
        const link = confirmation.service.id === 'uber' ? this.uberLink() : this.lyftLink();
        window.open(link, '_blank');
        
        this.isProcessingPayment.set(false);
        this.paymentConfirmation.set(null);
    }, 2000);
  }
}
