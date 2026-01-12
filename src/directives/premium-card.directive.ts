import { Directive, signal, input, computed } from '@angular/core';

@Directive({
  selector: '[appPremiumCard]',
  standalone: true,
  host: {
    '(mouseenter)': 'isHovered.set(true)',
    '(mouseleave)': 'isHovered.set(false)',
    '[style.transform]': 'transform()',
    '[style.boxShadow]': 'boxShadow()',
    '[style.transition]': "'transform 0.3s ease, box-shadow 0.3s ease'"
  }
})
export class PremiumCardDirective {
  isHovered = signal(false);
  glowColor = input<string>('#ff00ff');

  transform = computed(() => this.isHovered() ? 'scale(1.05) translateY(-8px)' : 'scale(1) translateY(0)');
  boxShadow = computed(() => this.isHovered() ? `0 20px 50px ${this.glowColor()}60` : 'none');
}
