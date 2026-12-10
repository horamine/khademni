import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideToastr } from 'ngx-toastr';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { DateAdapter, provideNativeDateAdapter } from '@angular/material/core';
import { DD_MM_YYYY_DATE_FORMATS, DdMmYyyyDateAdapter } from './core/adapters/dd-mm-yyyy-date-adapter';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { initLanguage } from './core/init/language.initializer';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideAnimationsAsync(),
    // Needed by mat-datepicker (contract dialog) - fixes "No provider for DateAdapter"
    // Dates are typed and shown as DD/MM/YYYY (the native adapter expects MM/DD/YYYY).
    provideNativeDateAdapter(DD_MM_YYYY_DATE_FORMATS),
    { provide: DateAdapter, useClass: DdMmYyyyDateAdapter },
    provideToastr({
      timeOut: 4000,
      positionClass: 'toast-top-right',
      preventDuplicates: true,
      progressBar: true,
      closeButton: true,
    }),
    provideCharts(withDefaultRegisterables()),
    provideTranslateService({
      fallbackLang: 'fr',
    }),
    provideTranslateHttpLoader({
      prefix: './assets/i18n/',
      suffix: '.json',
    }),
    // Saved language applied and loaded before the first render (no flicker).
    provideAppInitializer(initLanguage),
  ]
};


