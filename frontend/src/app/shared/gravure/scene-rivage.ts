import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { gravureId } from './gravure-id';

/**
 * The shore, at the top of the page: sky of the page's paper, saffron sun, the lighthouse in the
 * middle, the boat on the left and the dotted route to the island with the blue door; the sea in
 * three bands. Full width, never framed: the section it sits in gives its height.
 */
@Component({
  selector: 'kh-scene-rivage',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scene-rivage.html',
  styleUrl: './gravure.scss'
})
export class SceneRivageComponent {
  readonly grain = gravureId('kh-grain-rivage');
}
