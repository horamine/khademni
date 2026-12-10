import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ProfileService } from '../../../core/services/profile.service';

/** Photo of a freelancer, or their initials on cobalt when there is no photo (or it fails to load). */
@Component({
  selector: 'app-freelancer-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (src() && !failed()) {
      <img [src]="src()" [alt]="name()" [style.width.px]="size()" [style.height.px]="size()"
           loading="lazy" (error)="failed.set(true)" />
    } @else {
      <span class="initials" aria-hidden="true" [style.width.px]="size()" [style.height.px]="size()"
            [style.font-size.px]="size() * 0.36">{{ initials() }}</span>
    }
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    img, .initials { border-radius: var(--avatar-radius, 22px); object-fit: cover; display: block; }
    img { background: var(--k-papier); }
    .initials {
      display: inline-flex; align-items: center; justify-content: center;
      background: var(--k-cobalt); color: var(--k-creme);
      font-family: var(--font-display); font-weight: 700; letter-spacing: -0.03em;
    }
  `]
})
export class FreelancerAvatarComponent {
  private readonly profiles = inject(ProfileService);

  readonly name = input.required<string>();
  readonly photoUrl = input<string | null>(null);
  readonly size = input(96);

  readonly failed = signal(false);
  readonly src = computed(() => this.profiles.fileUrl(this.photoUrl()));
  readonly initials = computed(() => this.name().split(/\s+/).filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2));
}
