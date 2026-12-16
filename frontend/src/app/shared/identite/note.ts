import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

/**
 * A handwritten note with an arrow (« prochaine escale : le 20 décembre »). Purely decorative: what it
 * says is also said by the page, so it is hidden from screen readers. `texte` is a translation key.
 */
@Component({
  selector: 'kh-note',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <span dir="auto">{{ texte() | translate: params() }}</span>
    <svg width="42" height="38" viewBox="0 0 42 38" focusable="false">
      <path d="M10 4 Q4 22 18 34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M12 28 L18 34 L20 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex; align-items: flex-start; gap: 4px;
      transform: rotate(-3deg);
      font-family: 'Caveat', cursive; font-weight: 600; font-size: 22px; line-height: 1.1;
      color: var(--k-brun, #9A5B12);
      pointer-events: none;
    }
    svg { flex: none; }
    :host-context([dir='rtl']) { transform: rotate(3deg); font-family: var(--font-arabic); font-weight: 500; font-size: 17px; }
    :host-context([dir='rtl']) svg { transform: scaleX(-1); }
    :host-context([data-theme='dark']) { color: var(--k-safran-clair, #F6D07A); }
  `]
})
export class NoteComponent {
  readonly texte = input.required<string>();
  readonly params = input<Record<string, unknown>>({});
}
