import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { TranslateService } from '@ngx-translate/core';

/** Labels of the Material calendar (buttons, screen reader texts) in the active language. */
@Injectable()
export class TranslatedDatepickerIntl extends MatDatepickerIntl {
  constructor() {
    super();
    // stream() emits once the translations are loaded, then on every language switch.
    inject(TranslateService)
      .stream('DATEPICKER')
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((labels: Record<string, string>) => this.update(labels));
  }

  private update(t: Record<string, string>): void {
    this.calendarLabel = t['CALENDAR'];
    this.openCalendarLabel = t['OPEN'];
    this.closeCalendarLabel = t['CLOSE'];
    this.prevMonthLabel = t['PREV_MONTH'];
    this.nextMonthLabel = t['NEXT_MONTH'];
    this.prevYearLabel = t['PREV_YEAR'];
    this.nextYearLabel = t['NEXT_YEAR'];
    this.prevMultiYearLabel = t['PREV_YEARS'];
    this.nextMultiYearLabel = t['NEXT_YEARS'];
    this.switchToMonthViewLabel = t['CHOOSE_DATE'];
    this.switchToMultiYearViewLabel = t['CHOOSE_MONTH_YEAR'];
    this.changes.next();
  }
}
