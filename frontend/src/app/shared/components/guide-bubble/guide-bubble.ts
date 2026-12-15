import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, effect, inject, signal, untracked, viewChild
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { GuideService } from '../../../core/services/guide.service';

interface Placement {
  /** Spotlight around the element. */
  box: { top: number; left: number; width: number; height: number };
  bubble: { top: number; left: number; width: number };
  /** Horizontal position of the arrow inside the bubble. */
  arrow: number;
  below: boolean;
}

const MARGIN = 12;
const GAP = 14;
const MAX_WIDTH = 320;
/** The page may still be loading: wait this long for the element of a step. */
const WAIT_STEPS = 25;
const WAIT_MS = 160;

/** Where the bubble goes: under the element when there is room, above otherwise. */
export function place(target: DOMRect, viewport: { width: number; height: number }, bubbleHeight: number): Placement {
  const pad = 6;
  const box = { top: target.top - pad, left: target.left - pad, width: target.width + 2 * pad, height: target.height + 2 * pad };
  const width = Math.min(MAX_WIDTH, viewport.width - 2 * MARGIN);
  const center = target.left + target.width / 2;
  const left = Math.min(Math.max(center - width / 2, MARGIN), viewport.width - MARGIN - width);
  const roomBelow = viewport.height - (box.top + box.height);
  const below = roomBelow >= bubbleHeight + GAP + MARGIN || box.top < bubbleHeight + GAP + MARGIN;
  const top = below
    ? Math.min(box.top + box.height + GAP, viewport.height - bubbleHeight - MARGIN)
    : box.top - GAP - bubbleHeight;
  const arrow = Math.min(Math.max(center - left, 18), width - 18);
  return { box, bubble: { top: Math.max(top, MARGIN), left, width }, arrow, below };
}

/**
 * The bubble of the guide: a short text pointing at an element of the page,
 * "Suivant" / "Passer", then it disappears.
 */
@Component({
  selector: 'app-guide-bubble',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'guide.finish()' },
  template: `
    @if (guide.tour() && guide.step(); as step) {
      @if (placement(); as p) {
        <div class="spotlight" aria-hidden="true"
             [style.top.px]="p.box.top" [style.left.px]="p.box.left"
             [style.width.px]="p.box.width" [style.height.px]="p.box.height"></div>
        <div #bubble class="bubble" role="dialog" aria-modal="false" aria-labelledby="guide-text" data-guide-bubble
             [class.above]="!p.below" [style.top.px]="p.bubble.top" [style.left.px]="p.bubble.left" [style.width.px]="p.bubble.width">
          <span class="arrow" aria-hidden="true" [style.left.px]="p.arrow"></span>
          <p id="guide-text">{{ 'GUIDE.' + guide.tour()!.id + '.' + step.target | translate }}</p>
          <div class="foot">
            <span class="count">{{ 'GUIDE.COUNT' | translate: { n: guide.index() + 1, total: guide.tour()!.steps.length } }}</span>
            <button type="button" class="skip" (click)="guide.finish()" data-guide-skip>{{ 'GUIDE.SKIP' | translate }}</button>
            <button #nextButton type="button" class="k-btn k-btn-primary k-btn-sm" (click)="guide.next()" data-guide-next>
              {{ (guide.isLast() ? 'GUIDE.DONE' : 'GUIDE.NEXT') | translate }}
            </button>
          </div>
        </div>
      }
    }
  `,
  styles: [`
    .spotlight {
      position: fixed; z-index: 1100; border-radius: 14px; pointer-events: none;
      box-shadow: 0 0 0 3px var(--k-safran), 0 0 0 9999px rgba(14, 21, 48, .45);
      transition: all .25s ease;
    }
    .bubble {
      position: fixed; z-index: 1101; padding: 16px 16px 12px; border-radius: 16px;
      background: var(--surface); color: var(--text); box-shadow: 0 18px 40px -12px rgba(14, 21, 48, .6);
      transition: top .25s ease, left .25s ease;
    }
    .arrow {
      position: absolute; top: -7px; width: 14px; height: 14px; margin-left: -7px;
      background: var(--surface); transform: rotate(45deg);
    }
    .bubble.above .arrow { top: auto; bottom: -7px; }
    p { margin: 0 0 12px; font-size: 15px; line-height: 1.45; }
    .foot { display: flex; align-items: center; gap: 8px; }
    .count { font-size: 13px; color: var(--text-muted); margin-inline-end: auto; }
    .skip { background: none; border: 0; padding: 8px; font: inherit; font-weight: 600; color: var(--text-soft); cursor: pointer; }
    .skip:hover { text-decoration: underline; }
    @media (prefers-reduced-motion: reduce) { .spotlight, .bubble { transition: none; } }
  `]
})
export class GuideBubbleComponent {
  protected readonly guide = inject(GuideService);
  private readonly document = inject(DOCUMENT);
  private readonly bubble = viewChild<ElementRef<HTMLElement>>('bubble');
  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');
  readonly placement = signal<Placement | null>(null);
  private target: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const step = this.guide.step();
      untracked(() => this.show(step?.target ?? null));
    });
    const relayout = () => this.layout();
    afterNextRender(() => {
      window.addEventListener('resize', relayout);
      // The page scrolls inside the layout, not the window: listen to every scroll
      this.document.addEventListener('scroll', relayout, true);
    });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('resize', relayout);
      this.document.removeEventListener('scroll', relayout, true);
      this.clearTimer();
    });
  }

  private show(target: string | null, attempt = 0): void {
    this.clearTimer();
    this.target = null;
    this.placement.set(null);
    if (!target) return;
    const element = this.find(target);
    if (!element) {
      // Not there yet (the page is loading) or not on this page at all (then the step is skipped)
      if (attempt < WAIT_STEPS) {
        this.timer = setTimeout(() => this.show(target, attempt + 1), WAIT_MS);
      } else {
        this.guide.next();
      }
      return;
    }
    this.target = element;
    element.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    this.layout();
    // Measure again once the bubble has its real height, then give it the focus
    this.timer = setTimeout(() => {
      this.layout();
      this.nextButton()?.nativeElement.focus({ preventScroll: true });
    });
  }

  /** The first visible element with this data-guide (the sidebar and the drawer hide some). */
  private find(target: string): HTMLElement | null {
    const all = Array.from(this.document.querySelectorAll<HTMLElement>(`[data-guide="${target}"]`));
    return all.find(e => e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0) ?? null;
  }

  private layout(): void {
    if (!this.target) return;
    const height = this.bubble()?.nativeElement.offsetHeight ?? 130;
    const view = this.document.defaultView!;
    this.placement.set(place(this.target.getBoundingClientRect(),
      { width: view.innerWidth, height: view.innerHeight }, height));
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
