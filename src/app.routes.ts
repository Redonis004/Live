
import { Routes } from '@angular/router';
import { SceneComponent } from './components/scene.component';
import { ProfileComponent } from './components/profile.component';
import { NetworkComponent } from './components/network.component';
import { XsComponent } from './components/xs.component';
import { SignalsComponent } from './components/signals.component';
import { RidesComponent } from './components/rides.component';
import { LimitlessComponent } from './components/limitless.component';

export const routes: Routes = [
  { path: '', redirectTo: 'scene', pathMatch: 'full' },
  { path: 'profile', component: ProfileComponent },
  { path: 'network', component: NetworkComponent },
  { path: 'xs', component: XsComponent },
  { path: 'signals', component: SignalsComponent },
  { path: 'scene', component: SceneComponent },
  { path: 'rides', component: RidesComponent },
  { path: 'limitless', component: LimitlessComponent }
];
