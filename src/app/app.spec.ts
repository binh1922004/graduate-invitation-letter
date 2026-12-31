import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { GRADUATION_INFO } from './data/invitation.data';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render graduate name at root route', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(GRADUATION_INFO.graduateName);
  });

  it('should greet guest by name from URL guestId without requiring name input', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/invite/minh-khoa');
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Thân gửi Minh Khoa,');
    expect(harness.routeNativeElement?.querySelector('#rsvp-name')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#voice-name')).toBeNull();
  });

  it('should preserve guestId in top navigation fragment links', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/invite/minh-khoa');
    const rsvpNavLink = harness.routeNativeElement?.querySelector('header nav a[href*="#rsvp"]') as HTMLAnchorElement | null;
    expect(rsvpNavLink).toBeTruthy();
    expect(rsvpNavLink?.getAttribute('href')).toBe('/invite/minh-khoa#rsvp');
  });

  it('should render admin route at /admin', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin');
    expect(harness.routeNativeElement?.textContent).toContain('Quản trị thiệp mời');
  });
});
