import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AudioService {
  soundEnabled = signal<boolean>(localStorage.getItem('xs_sound_enabled') !== 'false');

  private sounds = {
    click: 'data:audio/wav;base64,UklGRkIAAABXQVZFZm10IBAAAAABAAEAiBUAAIgVAAABAAgAZGF0YQAYAAAAAAYrwww/G4IeCB3s/eL5/v////8=',
    navigate: 'data:audio/wav;base64,UklGRoABAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABgAZGF0YQBoAAAAAP////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/',
    confirm: 'data:audio/wav;base64,UklGRlAAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgaAAAABv//BAD+/wgA/P8EAP7/BgD+/wIA/v8CAP7/AgD+/wAA/v8=',
    deny: 'data:audio/wav;base64,UklGRmAAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgaAAAA/v8CAP7/AgD+/wIA/v8EAP7/BgD+/wQA/v8GAAH//wY=',
    interaction: 'data:audio/wav;base64,UklGRkYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAgAAAAAGpqc3R/gn6DfoF+gX6BfoF+gX5/f39/f39/f39+fn5+fjs=',
    message: 'data:audio/wav;base64,UklGRlgBAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABgAZGF0YQBYAQAA////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/AP8A/wD/'
  };

  private playSound(sound: keyof typeof this.sounds, volume: number = 0.3) {
    if (!this.soundEnabled()) return;
    try {
      const audio = new Audio(this.sounds[sound]);
      audio.volume = volume;
      audio.play().catch(e => {
        // Ignore errors often caused by rapid playback or browser restrictions
      });
    } catch (e) {
      console.error("Failed to play sound", e);
    }
  }

  playClick() { this.playSound('click', 0.4); }
  playNavigate() { this.playSound('navigate', 0.2); }
  playConfirm() { this.playSound('confirm', 0.3); }
  playDeny() { this.playSound('deny', 0.3); }
  playInteraction() { this.playSound('interaction', 0.5); }
  playMessageSent() { this.playSound('message', 0.25); }

  toggleSound() {
    this.soundEnabled.update(v => !v);
    localStorage.setItem('xs_sound_enabled', String(this.soundEnabled()));
    if (this.soundEnabled()) {
      this.playConfirm();
    }
  }
}
