
import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';

interface RideService {
  id: string;
  name: string;
  eta: number;
  cost: number;
  logo: string;
  isLinked: boolean;
  color: string;
}

@Component({
  selector: 'app-rides',
  imports: [CommonModule],
  template: `
    <div class="p-6 min-h-screen">
      <!-- Rides Header -->
      <div class="mb-10 flex justify-between items-end">
        <div>
          <h2 class="text-5xl font-black italic uppercase tracking-tighter text-white leading-none">Rides</h2>
          <p class="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 mt-3 italic">Neural Transit Matrix</p>
        </div>
        <div class="text-right glass p-4 rounded-[1.5rem] border border-white/5 min-w-[120px]">
          <p class="text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 italic">LUX Balance</p>
          <div class="flex items-center gap-1.5 justify-end">
             <span class="text-[var(--primary)] font-black text-[10px]">LX</span>
             <span class="text-xl font-black italic text-white">{{ walletBalance() | number:'1.2-2' }}</span>
          </div>
        </div>
      </div>
      
      <!-- Hero Transit Card -->
      <div class="relative w-full aspect-[21/9] rounded-[3.5rem] overflow-hidden mb-12 border border-white/10 group shadow-[0_40px_100px_rgba(0,0,0,0.6)] bg-zinc-950">
        <img src="https://picsum.photos/seed/nightride/1200/600" class="w-full h-full object-cover transition-transform duration-[3s] group-hover:scale-110 opacity-60">
        <div class="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"></div>
        <div class="absolute bottom-8 left-10">
          <div class="flex items-center gap-3 mb-3">
            <div class="w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-ping shadow-[0_0_15px_var(--accent)]"></div>
            <span class="text-[10px] font-black uppercase text-[var(--accent)] tracking-[0.4em] italic drop-shadow-[0_0_8px_var(--accent)]">Grid Status: Active</span>
          </div>
          <p class="text-4xl font-black italic uppercase tracking-tighter text-white">Select Transit Node</p>
        </div>
      </div>

      <!-- Services Grid -->
      <div class="space-y-6">
        @for (service of rideServices(); track service.id) {
          <div class="p-8 glass border rounded-[3.5rem] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8 transition-all duration-500 hover:bg-white/5 group relative overflow-hidden"
               [class.border-white/10]="!service.isLinked"
               [class.border-[var(--vivid-emerald)]/30]="service.isLinked">
            
            <div class="absolute top-0 right-0 p-4 opacity-5 pointer-events-none transition-opacity group-hover:opacity-10">
               <span class="text-8xl font-black italic uppercase select-none">{{ service.name }}</span>
            </div>

            <div class="flex items-center gap-8 relative z-10">
              <!-- Service Branding (Logos) -->
              <div class="w-24 h-24 rounded-[2.5rem] flex items-center justify-center border-2 transition-all duration-700 relative overflow-hidden shadow-2xl group-hover:scale-110"
                   [style.backgroundColor]="service.color"
                   [style.borderColor]="'rgba(255,255,255,0.2)'">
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
                   <p class="text-[10px] text-[var(--primary)] uppercase tracking-widest font-black flex items-center gap-2">
                      <svg class="w-4 h-4 text-[var(--primary)]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" stroke-width="3"></path></svg>
                      Direct Signal
                   </p>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-end gap-3 w-full sm:w-auto relative z-10">
              <div class="text-right">
                <p class="text-3xl font-black text-white italic tracking-tighter drop-shadow-2xl">
                   {{ service.cost | number:'1.2-2' }} <span class="text-sm text-[var(--primary)] font-black">LX</span>
                </p>
                <p class="text-[8px] text-gray-600 uppercase tracking-widest font-black mt-1 italic">Encrypted Protocol Fee</p>
              </div>
              
              <div class="flex gap-3 w-full sm:w-auto mt-2">
                 @if (!service.isLinked) {
                   <button (click)="linkAccount(service)" 
                           class="flex-1 sm:flex-none px-10 py-5 bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase rounded-[1.8rem] tracking-[0.3em] transition-all hover:bg-white/10 active:scale-95 shadow-xl italic">
                      Link Account
                   </button>
                 } @else {
                   <button (click)="requestRide(service)" 
                           [disabled]="isOrdering() || walletBalance() < service.cost"
                           class="flex-1 sm:flex-none px-10 py-5 bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] text-white text-[11px] font-black uppercase rounded-[1.8rem] tracking-[0.4em] shadow-[0_15px_50px_rgba(255,0,162,0.4)] active:scale-95 disabled:opacity-20 transition-all italic border border-white/20">
                      @if (isOrdering()) {
                         <div class="flex items-center gap-3">
                            <div class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Syncing...</span>
                         </div>
                      } @else {
                         Pay with Wallet
                      }
                   </button>
                 }
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Logic Footer -->
      <div class="mt-12 p-12 glass rounded-[4rem] border border-[var(--accent)]/10 text-center relative overflow-hidden group shadow-2xl">
        <div class="absolute inset-0 bg-gradient-to-br from-[var(--accent)]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
        <div class="absolute -top-20 -right-20 w-60 h-60 bg-[var(--accent)] blur-[100px] opacity-5 animate-pulse"></div>
        
        <p class="text-[12px] font-black uppercase tracking-[0.8em] text-[var(--accent)] mb-6 italic drop-shadow-[0_0_8px_var(--accent)]">Neural Ledger Protocol</p>
        <p class="text-[15px] font-bold text-gray-500 italic leading-relaxed max-w-2xl mx-auto uppercase tracking-tight">
          "Authorized transit nodes are linked to your In.xS frequency. All disbursements are settled instantly via encrypted LUX signals on the primary ledger."
        </p>
      </div>

      <!-- Success Portal Modal -->
      @if (activeOrder()) {
         <div class="fixed inset-0 z-[1000] flex items-center justify-center p-6 animate-fade-in">
            <div class="absolute inset-0 bg-black/98 backdrop-blur-[100px]" (click)="activeOrder.set(null)"></div>
            <div class="w-full max-w-lg glass border border-white/20 rounded-[4rem] p-12 relative z-10 shadow-[0_80px_160px_rgba(0,0,0,1)] text-center animate-modal-zoom overflow-hidden">
               <div class="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--vivid-emerald)] via-[var(--accent)] to-[var(--secondary)]"></div>
               
               <div class="w-28 h-28 bg-[var(--vivid-emerald)] rounded-full flex items-center justify-center shadow-[0_0_80px_var(--vivid-emerald)] mx-auto mb-10 animate-success-ping border-4 border-white/20">
                  <svg class="w-14 h-14 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="5"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"></path></svg>
               </div>

               <h3 class="text-5xl font-black italic uppercase tracking-tighter text-white leading-[0.9] mb-6">Transit Node<br>Synchronized</h3>
               <p class="text-[11px] font-black text-gray-500 uppercase tracking-[0.5em] italic">Driver frequency identified on grid</p>
               
               <div class="mt-12 p-8 bg-white/5 border border-white/5 rounded-[3rem] flex items-center justify-between shadow-inner">
                  <div class="text-left">
                     <p class="text-[9px] font-black text-gray-600 uppercase tracking-widest italic mb-1">Arrival Signal</p>
                     <p class="text-3xl font-black text-white italic tracking-tighter">{{ activeOrder()?.eta }} MINS</p>
                  </div>
                  <div class="w-16 h-16 rounded-[1.8rem] flex items-center justify-center text-3xl shadow-2xl border border-white/10"
                       [style.backgroundColor]="activeOrder()?.color">
                     <span class="text-white font-black italic">{{ activeOrder()?.logo }}</span>
                  </div>
               </div>

               <button (click)="activeOrder.set(null)" 
                       class="w-full py-7 mt-12 bg-white text-black font-black rounded-[2.5rem] text-[14px] uppercase tracking-[0.6em] active:scale-95 transition-all italic shadow-2xl hover:brightness-110">
                  Authorize Map View
               </button>
            </div>
         </div>
      }
    </div>
  `,
  styles: [`
    .glass {
      background: rgba(255, 255, 255, 0.02);
      backdrop-filter: blur(50px);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes modalZoom {
      from { opacity: 0; transform: scale(0.8) translateY(30px); filter: blur(30px); }
      to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0); }
    }
    @keyframes successPing {
      0% { transform: scale(0.8); opacity: 0; }
      50% { transform: scale(1.1); }
      100% { transform: scale(1); opacity: 1; }
    }
    .animate-fade-in { animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-modal-zoom { animation: modalZoom 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-success-ping { animation: successPing 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
  `]
})
export class RidesComponent {
  walletBalance = signal<number>(parseFloat(localStorage.getItem('xs_wallet_balance') || '1402.50'));
  isOrdering = signal(false);
  activeOrder = signal<RideService | null>(null);

  rideServices = signal<RideService[]>([
    { 
      id: 'uber', 
      name: 'Uber Elite', 
      eta: 4, 
      cost: 14.20, 
      logo: 'U', 
      isLinked: false, 
      color: '#000000' 
    },
    { 
      id: 'lyft', 
      name: 'Lyft Pulse', 
      eta: 6, 
      cost: 11.50, 
      logo: 'L', 
      isLinked: true, 
      color: '#ff00bf' 
    },
    { 
      id: 'hopp', 
      name: 'Hopp Prime', 
      eta: 2, 
      cost: 8.90, 
      logo: 'H', 
      isLinked: false, 
      color: '#00fff2' 
    }
  ]);

  async linkAccount(service: RideService) {
    alert(`Initializing Secure Handshake with ${service.name}...`);
    await new Promise(r => setTimeout(r, 1800));
    this.rideServices.update(services => 
      services.map(s => s.id === service.id ? { ...s, isLinked: true } : s)
    );
    alert(`Neural Link established with ${service.name}. Authentication verified.`);
  }

  async requestRide(service: RideService) {
    // Refresh balance from storage just in case
    const currentBal = parseFloat(localStorage.getItem('xs_wallet_balance') || '0');
    this.walletBalance.set(currentBal);

    if (this.walletBalance() < service.cost) {
      alert('Insufficient LUX liquidity. Replenish your Identity Vault to authorize transit.');
      return;
    }

    this.isOrdering.set(true);
    await new Promise(r => setTimeout(r, 2200));

    // Deduct from wallet
    const newBalance = this.walletBalance() - service.cost;
    this.walletBalance.set(newBalance);
    localStorage.setItem('xs_wallet_balance', newBalance.toString());

    // Record Transaction in primary ledger
    const transactions = JSON.parse(localStorage.getItem('xs_transactions') || '[]');
    transactions.unshift({
      id: 'TRANSIT_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      type: 'withdrawal',
      grossAmount: service.cost,
      fee: service.cost * 0.05,
      netAmount: service.cost * 0.95,
      currency: 'LUX',
      status: 'completed',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      assetLabel: `Transit: ${service.name}`
    });
    localStorage.setItem('xs_transactions', JSON.stringify(transactions.slice(0, 50)));

    this.isOrdering.set(false);
    this.activeOrder.set(service);
  }
}
