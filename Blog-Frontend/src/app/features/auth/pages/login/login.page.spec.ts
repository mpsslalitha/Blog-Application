import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let component: LoginPage;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('marks empty form as invalid', () => {
    expect(component.form.valid).toBeFalse();
    component.onSubmit();
    expect(component.email.touched).toBeTrue();
    expect(component.password.touched).toBeTrue();
  });

  it('requires a valid email and password', () => {
    component.form.setValue({
      email: 'not-an-email',
      password: '',
    });

    expect(component.form.valid).toBeFalse();
    expect(component.email.hasError('email')).toBeTrue();
    expect(component.password.hasError('required')).toBeTrue();

    component.form.setValue({
      email: 'jane@example.com',
      password: 'password123',
    });

    expect(component.form.valid).toBeTrue();
  });

  it('toggles password visibility from the eye button', () => {
    const input = () => fixture.nativeElement.querySelector('#login-password') as HTMLInputElement;
    const button = fixture.nativeElement.querySelector('.password-toggle') as HTMLButtonElement;

    expect(input().type).toBe('password');
    expect(fixture.nativeElement.textContent).not.toContain('Remember me');

    button.click();
    fixture.detectChanges();

    expect(input().type).toBe('text');
    expect(button.getAttribute('aria-label')).toBe('Hide password');
  });
});
