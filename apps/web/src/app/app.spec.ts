import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
  it('renders the shell with a link home', async () => {
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const brand: HTMLAnchorElement = fixture.nativeElement.querySelector('a.brand');
    expect(brand.getAttribute('href')).toBe('/');
    expect(brand.textContent).toContain('Angular soft-nav playground');
  });
});
