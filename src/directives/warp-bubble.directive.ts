import { Directive } from '@angular/core';

@Directive({
  selector: '[appWarpBubble]',
  host: {
    '[class.warp-bubble-host]': 'true',
  },
})
export class WarpBubbleDirective {}
