
import { Component, signal, computed, effect } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Interfaces
interface CryptoAsset {
  id: string;
  name: string;
  symbol: string;
  balance: number;
  usdPrice: number;
  logo: string; 
  color: string;
}

interface CryptoTransaction {
  id: string;
  type: 'sent' | 'received';
  assetSymbol: string;
  amount: number;
  date: Date;
  address: string;
}

type WalletAction = 'none' | 'send' | 'receive';

@Component({
  selector: 'app-crypto-wallet',
  imports: [CommonModule, FormsModule],
  providers: [DecimalPipe],
  template: `
    <main class="p-6">
      <!-- Notification Toast -->
      @if (toastMessage()) {
        <div class="fixed top-8 left-1/2 -translate-x-1/2 z-[2000] px-6 py-3 bg-[var(--vivid-emerald)] text-black font-black text-[10px] uppercase tracking-[0.4em] rounded-full shadow-[0_0_40px_rgba(0,255,163,0.4)] animate-modal-zoom italic text-center">
          {{ toastMessage() }}
        </div>
      }
      
      <!-- Wallet Action Modals -->
      @if (activeAction() !== 'none') {
        <div class="fixed inset-0 z-[4500] flex items-center justify-center p-4 md:p-8 animate-fade-in">
          <div class="absolute inset-0 bg-black/95 backdrop-blur-3xl" (click)="closeAction()"></div>
          <div class="w-full max-w-lg glass border border-white/20 rounded-[3rem] p-8 md:p-12 relative z-10 animate-modal-zoom shadow-[0_0_150px_rgba(0,0,0,1)]">
            <div class="flex justify-between items-center mb-10">
              <h3 class="text-3xl font-black italic uppercase text-white tracking-tighter">
                 {{ activeAction() === 'send' ? 'Send Crypto' : 'Receive Crypto' }}
              </h3>
              <button (click)="closeAction()" class="w-12 h-12 bg-white/5 border border-white/10 rounded-full flex items-center justify-center text-white/40 hover:text-white transition-all">
                 <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" stroke-width="3" stroke-linecap="round"></path></svg>
              </button>
            </div>

            @if (activeAction() === 'receive') {
              <div class="text-center space-y-8">
                 <div class="p-6 bg-white rounded-3xl inline-block shadow-2xl">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=xs:A1b2C3d4E5f6G7h8I9j0K1L2M3n4O5p6" alt="QR Code" class="w-48 h-48 rounded-2xl">
                 </div>
                 <div class="space-y-4">
                    <p class="text-[10px] font-black uppercase tracking-[0.4em] text-white/40 italic">Your {{ selectedAsset()?.name }} Address</p>
                    <div class="p-4 bg-black/40 border border-white/10 rounded-2xl text-xs font-mono text-white/60 truncate">
                      {{ receiveAddress() }}
                    </div>
                 </div>
                 <button (click)="copyAddress()" class="w-full py-6 bg-white/10 text-white font-black rounded-3xl text-xs uppercase tracking-widest italic active:scale-95 transition-all">
                   Copy Address
                 </button>
              </div>
            }

            @if (activeAction() === 'send') {
               <div class="space-y-6">
                 <div class="p-4 bg-black/40 rounded-2xl border border-white/10 flex items-center gap-4">
                    <div class="w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black italic shadow-inner" [style.backgroundColor]="selectedAsset()?.color">
                       {{ selectedAsset()?.logo }}
                    </div>
                    <div>
                       <p class="text-xs font-black uppercase text-white/40 tracking-widest italic">Asset</p>
                       <p class="text-lg font-bold text-white">{{ selectedAsset()?.name }}</p>
                    </div>
                 </div>
                 <div class="space-y-2">
                    <label class="text-[9px] font-black uppercase tracking-[0.4em] text-white/30 ml-4 italic">Recipient Address</label>
                    <input type="text" [(ngModel)]="sendAddress" placeholder="0x..." class="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm font-mono text-white outline-none focus:border-[var(--primary)] transition-all shadow-inner">
                 </div>
                 <div class="space-y-2">
                    <label class="text-[9px] font-black uppercase tracking-[0.4em] text-white/30 ml-4 italic">Amount ({{ selectedAsset()?.symbol }})</label>
                    <input type="number" [(ngModel)]="sendAmount" placeholder="0.00" class="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-xl font-black italic text-white outline-none focus:border-[var(--primary)] transition-all shadow-inner">
                 </div>
                 <button (click)="executeSend()" [disabled]="!sendAmount || !sendAddress || isSending()" class="w-full py-7 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white font-black rounded-3xl text-[13px] uppercase tracking-[0.6em] italic shadow-2xl active:scale-95 transition-all disabled:opacity-20">
                   @if (isSending()) {
                     <div class="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                   } @else {
                     Confirm & Send
                   }
                 </button>
               </div>
            }
          </div>
        </div>
      }

      <!-- Header -->
      <header class="mb-10 text-center">
        <h2 class="text-6xl font-black italic tracking-tighter uppercase leading-[0.85] text-white">Crypto Vault</h2>
        <p class="text-gray-500 text-[10px] mt-4 font-black uppercase tracking-[0.6em] italic">Digital Asset Ledger</p>
      </header>

      <!-- Portfolio Overview -->
      <section class="glass p-8 rounded-[3.5rem] border border-white/10 mb-10 grid md:grid-cols-2 gap-8 items-center shadow-2xl">
        <div class="relative w-full aspect-square max-w-[300px] mx-auto">
          <svg viewBox="0 0 36 36" class="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.9155" class="stroke-current text-white/5" stroke-width="2" fill="none"></circle>
            @for (asset of portfolioDistribution(); track asset.id) {
              <circle cx="18" cy="18" r="15.9155" class="stroke-current transition-all duration-1000" 
                      [style.color]="asset.color"
                      [attr.stroke-dasharray]="asset.percentage + ', 100'"
                      [attr.stroke-dashoffset]="-asset.offset"
                      stroke-width="2.5" 
                      fill="none" 
                      stroke-linecap="round"></circle>
            }
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p class="text-[10px] font-black uppercase text-gray-400 tracking-widest italic">Total Value</p>
            <p class="text-4xl font-black italic text-white tracking-tighter">{{ totalBalanceUSD() | number:'1.2-2' }}</p>
            <p class="text-sm font-bold text-gray-500">USD</p>
          </div>
        </div>
        <div class="space-y-4">
          @for (asset of portfolioDistribution(); track asset.id) {
            <div class="flex items-center gap-4">
              <div class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="asset.color"></div>
              <p class="text-sm font-bold uppercase text-white/80 tracking-tight flex-1">{{ asset.name }}</p>
              <p class="text-sm font-mono text-white/50">{{ asset.percentage | number:'1.1-1' }}%</p>
            </div>
          }
        </div>
      </section>

      <!-- Assets & Transactions -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <!-- Assets List -->
        <section class="space-y-6">
          <h3 class="text-[10px] font-black uppercase tracking-[0.5em] text-white/40 italic px-4">Your Assets</h3>
          <div class="space-y-4">
            @for (asset of assets(); track asset.id) {
              <div class="p-5 glass border border-white/10 rounded-[2.5rem] flex items-center justify-between group hover:bg-white/5 transition-all shadow-xl">
                <div class="flex items-center gap-5">
                  <div class="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black italic shadow-inner" [style.backgroundColor]="asset.color">
                    {{ asset.logo }}
                  </div>
                  <div>
                    <p class="text-base font-black italic uppercase text-white tracking-tighter">{{ asset.name }}</p>
                    <p class="text-[10px] font-bold text-white/40 mono">{{ asset.balance | number:'1.4-8' }} {{ asset.symbol }}</p>
                  </div>
                </div>
                <div class="text-right">
                  <p class="text-lg font-black italic text-white">{{ (asset.balance * asset.usdPrice) | number:'1.2-2' }}</p>
                  <p class="text-[9px] font-bold text-white/40 uppercase tracking-widest">USD</p>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3 -mt-1 px-6">
                 <button (click)="openAction('receive', asset)" class="py-3 bg-white/5 border border-white/10 rounded-2xl text-[9px] font-black uppercase tracking-widest text-white/60 italic hover:bg-white/10">Receive</button>
                 <button (click)="openAction('send', asset)" class="py-3 bg-white/5 border border-white/10 rounded-2xl text-[9px] font-black uppercase tracking-widest text-white/60 italic hover:bg-white/10">Send</button>
              </div>
            }
          </div>
        </section>

        <!-- Recent Transactions -->
        <section class="space-y-6">
          <h3 class="text-[10px] font-black uppercase tracking-[0.5em] text-white/40 italic px-4">Recent Activity</h3>
          <div class="space-y-4">
            @for (tx of transactions(); track tx.id) {
              <div class="p-5 glass border border-white/10 rounded-[2.5rem] flex items-center justify-between group hover:bg-white/5 transition-all shadow-xl">
                <div class="flex items-center gap-5">
                  <div class="w-14 h-14 bg-black/40 rounded-2xl flex items-center justify-center text-xl shadow-inner font-black italic" [class.text-green-400]="tx.type === 'received'" [class.text-red-500]="tx.type === 'sent'">
                     {{ tx.type === 'received' ? 'RX' : 'TX' }}
                  </div>
                  <div>
                    <p class="text-base font-black italic uppercase text-white tracking-tighter">{{ tx.type }} {{ tx.assetSymbol }}</p>
                    <p class="text-[9px] font-bold text-white/40 uppercase tracking-widest">{{ tx.date | date:'medium' }}</p>
                  </div>
                </div>
                <p class="text-lg font-mono" [class.text-green-400]="tx.type === 'received'" [class.text-white]="tx.type === 'sent'">
                  {{ tx.type === 'received' ? '+' : '-' }}{{ tx.amount | number:'1.4-8' }}
                </p>
              </div>
            }
            @if (transactions().length === 0) {
              <div class="text-center py-16 opacity-30">
                <p class="text-[10px] font-black uppercase tracking-widest italic">No Transaction History</p>
              </div>
            }
          </div>
        </section>
      </div>
    </main>
  `,
  styles: [`
    .glass { background: rgba(255, 255, 255, 0.02); }
  `]
})
export class CryptoWalletComponent {
  assets = signal<CryptoAsset[]>([]);
  transactions = signal<CryptoTransaction[]>([]);
  activeAction = signal<WalletAction>('none');
  selectedAsset = signal<CryptoAsset | null>(null);
  toastMessage = signal<string | null>(null);

  sendAmount: number | null = null;
  sendAddress = '';
  isSending = signal(false);

  receiveAddress = computed(() => {
    if (!this.selectedAsset()) return '';
    return `xs_${this.selectedAsset()?.symbol.toLowerCase()}_${crypto.randomUUID().replace(/-/g, '')}`;
  });

  totalBalanceUSD = computed(() => {
    return this.assets().reduce((acc, asset) => acc + asset.balance * asset.usdPrice, 0);
  });
  
  portfolioDistribution = computed(() => {
    const total = this.totalBalanceUSD();
    if (total === 0) return [];
    let cumulativePercent = 0;
    return this.assets().map(asset => {
      const value = asset.balance * asset.usdPrice;
      const percentage = (value / total) * 100;
      const item = { ...asset, percentage, offset: cumulativePercent };
      cumulativePercent += percentage;
      return item;
    });
  });

  constructor() {
    this.loadWalletData();
    effect(() => {
      localStorage.setItem('xs_crypto_assets', JSON.stringify(this.assets()));
      localStorage.setItem('xs_crypto_txs', JSON.stringify(this.transactions()));
      const lxAsset = this.assets().find(a => a.id === 'lx');
      if (lxAsset) {
        localStorage.setItem('xs_wallet_balance', lxAsset.balance.toString());
      }
    });
  }

  loadWalletData() {
    const storedAssets = localStorage.getItem('xs_crypto_assets');
    const storedTxs = localStorage.getItem('xs_crypto_txs');
    const lxBalance = parseFloat(localStorage.getItem('xs_wallet_balance') || '1402.50');

    if (storedAssets) {
      this.assets.set(JSON.parse(storedAssets));
      this.assets.update(assets => assets.map(a => a.id === 'lx' ? {...a, balance: lxBalance} : a));
    } else {
      this.assets.set([
        { id: 'lx', name: 'LimitlessCoin', symbol: 'LX', balance: lxBalance, usdPrice: 1, logo: 'LX', color: '#ff00a2' },
        { id: 'btc', name: 'Bitcoin', symbol: 'BTC', balance: 0.05, usdPrice: 65000, logo: '₿', color: '#f7931a' },
        { id: 'eth', name: 'Ethereum', symbol: 'ETH', balance: 1.5, usdPrice: 3500, logo: 'Ξ', color: '#627eea' },
      ]);
    }

    if (storedTxs) {
      const parsedTxs = JSON.parse(storedTxs).map((tx: any) => ({...tx, date: new Date(tx.date)}));
      this.transactions.set(parsedTxs);
    } else {
       this.transactions.set([
         {id: '1', type: 'received', assetSymbol: 'BTC', amount: 0.02, date: new Date(), address: '...'},
         {id: '2', type: 'sent', assetSymbol: 'ETH', amount: 0.5, date: new Date(Date.now() - 86400000), address: '...'},
       ]);
    }
  }

  openAction(action: WalletAction, asset: CryptoAsset) {
    this.selectedAsset.set(asset);
    this.activeAction.set(action);
    this.sendAddress = '';
    this.sendAmount = null;
  }

  closeAction() {
    this.activeAction.set('none');
    this.selectedAsset.set(null);
  }

  copyAddress() {
    navigator.clipboard.writeText(this.receiveAddress());
    this.showToast('Address Copied!');
  }

  async executeSend() {
    if (!this.sendAmount || !this.sendAddress || !this.selectedAsset()) return;

    const asset = this.selectedAsset();
    if (this.sendAmount > asset.balance) {
      this.showToast('Insufficient funds');
      return;
    }

    this.isSending.set(true);
    await new Promise(r => setTimeout(r, 2000));

    this.assets.update(assets => assets.map(a => 
      a.id === asset.id ? { ...a, balance: a.balance - this.sendAmount! } : a
    ));

    this.transactions.update(txs => [
      {
        id: crypto.randomUUID(),
        type: 'sent',
        assetSymbol: asset.symbol,
        amount: this.sendAmount!,
        date: new Date(),
        address: this.sendAddress
      },
      ...txs
    ]);

    this.isSending.set(false);
    this.closeAction();
    this.showToast('Transaction Sent!');
  }

  private showToast(message: string) {
    this.toastMessage.set(message);
    setTimeout(() => this.toastMessage.set(null), 2500);
  }
}
