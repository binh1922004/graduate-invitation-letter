import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { GRADUATION_INFO } from './data/invitation.data';
import { GuestProfile } from './models/invitation.model';
import { GuestLookupService } from './services/guest-lookup.service';

const VALID_TEST_GUEST: GuestProfile = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Minh Khoa',
};

describe('App', () => {
  beforeEach(async () => {
    const mockGuestLookup: Partial<GuestLookupService> = {
      fetchById: async (id: string | null) =>
        id === VALID_TEST_GUEST.id ? VALID_TEST_GUEST : null,
      fetchDefaultHostVoice: async () => null,
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: GuestLookupService, useValue: mockGuestLookup },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should block access at root route without a valid guest ID', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/');
    await harness.fixture.whenStable();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Thiệp mời không hợp lệ');
    expect(harness.routeNativeElement?.querySelector('#rsvp')).toBeNull();
  });

  it('should block access for an invalid or non-existent guest ID', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/invite/non-existent-id-123');
    await harness.fixture.whenStable();
    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(text).toContain('Thiệp mời không hợp lệ');
    expect(harness.routeNativeElement?.querySelector('#voice-guestbook')).toBeNull();
  });

  it('should render full invitation and greet guest for a valid guest ID', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/invite/${VALID_TEST_GUEST.id}`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const text = harness.routeNativeElement?.textContent ?? '';
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      GRADUATION_INFO.graduateName
    );
    expect(text).toContain('Thân gửi Minh Khoa,');
    expect(harness.routeNativeElement?.querySelector('#rsvp-name')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#voice-name')).toBeNull();
  });

  it('should preserve guestId in top navigation fragment links', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/invite/${VALID_TEST_GUEST.id}`);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const rsvpNavLink = harness.routeNativeElement?.querySelector(
      'header nav a[href*="#rsvp"]'
    ) as HTMLAnchorElement | null;
    expect(rsvpNavLink).toBeTruthy();
    expect(rsvpNavLink?.getAttribute('href')).toBe(`/invite/${VALID_TEST_GUEST.id}#rsvp`);
  });

  it('should render admin route at /admin', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin');
    expect(harness.routeNativeElement?.textContent).toContain('Quản trị thiệp mời');
  });
});
