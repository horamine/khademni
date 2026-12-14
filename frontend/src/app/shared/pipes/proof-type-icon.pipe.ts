import { Pipe, PipeTransform } from '@angular/core';
import { ProofType } from '../../core/models/selection.model';

const ICONS: Record<ProofType, string> = {
  LINK: 'link',
  FILE: 'attach_file',
  VIDEO: 'smart_display',
  TEXT: 'notes'
};

/** Material icon of the kind of proof a criterion expects. */
@Pipe({ name: 'proofTypeIcon', standalone: true })
export class ProofTypeIconPipe implements PipeTransform {
  transform(type: ProofType | null | undefined): string {
    return type ? ICONS[type] : 'help';
  }
}
