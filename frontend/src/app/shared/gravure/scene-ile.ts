import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { gravureId } from './gravure-id';

/** The island, at the bottom of the page: the boat has arrived before the house with the blue door. */
@Component({
  selector: 'kh-scene-ile',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scene-ile.html',
  styleUrl: './gravure.scss'
})
export class SceneIleComponent {
  readonly grain = gravureId('kh-grain-ile');
}
