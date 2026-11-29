import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  let fixture: ComponentFixture<FooterComponent>;
  const authenticated = signal(false);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: authenticated, logout: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(FooterComponent);
  });

  it('shows login and register for guests', () => {
    authenticated.set(false);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Log in');
    expect(text).toContain('Register');
    expect(text).not.toContain('Log out');
  });

  it('hides login and register after sign-in', () => {
    authenticated.set(true);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('Log in');
    expect(text).not.toContain('Register');
    expect(text).toContain('Log out');
    expect(text).toContain('My Posts');
  });
});
