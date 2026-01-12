import { Routes } from '@angular/router';
import { SceneComponent } from './components/scene.component';
import { ProfileComponent } from './components/profile.component';
import { NetworkComponent } from './components/network.component';
import { XsComponent } from './components/xs.component';
import { SignalsComponent } from './components/signals.component';
import { RidesComponent } from './components/rides.component';
import { PremiumComponent } from './components/premium.component';
import { VerificationComponent } from './components/verification.component';
import { LimitlessComponent } from './components/limitless.component';
import { CryptoWalletComponent } from './components/crypto-wallet.component';

export const routes: Routes = [
  { path: '', redirectTo: 'profile', pathMatch: 'full' }, // Starts with Account tab
  { path: 'profile', component: ProfileComponent },
  { path: 'network', component: NetworkComponent },
  { path: 'signals', component: SignalsComponent },
  { path: 'scene', component: SceneComponent },
  { path: 'xs', component: XsComponent },
  { path: 'rides', component: RidesComponent },
  { path: 'crypto', component: CryptoWalletComponent },
  { path: 'elite', component: PremiumComponent }, // Premium/Elite Tab
  { path: 'limitless', component: LimitlessComponent },
  { path: 'verify', component: VerificationComponent }
];