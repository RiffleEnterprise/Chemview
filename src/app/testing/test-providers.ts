import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { IonicStorageModule } from '@ionic/storage-angular';

export const testImports = [IonicModule.forRoot(), IonicStorageModule.forRoot()];

export const testProviders = [
  provideZoneChangeDetection(),
  provideRouter([]),
  provideHttpClient(),
  provideHttpClientTesting(),
];
