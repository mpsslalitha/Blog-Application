import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RegisterPage } from './register.page';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let component: RegisterPage;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires matching passwords of at least 8 characters', () => {
    component.form.setValue({
      name: 'Jane',
      email: 'jane@example.com',
      password: 'short',
      confirmPassword: 'short',
    });

    expect(component.password.hasError('minlength')).toBeTrue();
    expect(component.form.valid).toBeFalse();

    component.form.setValue({
      name: 'Jane',
      email: 'jane@example.com',
      password: 'password123',
      confirmPassword: 'password456',
    });

    expect(component.confirmPassword.hasError('passwordMismatch')).toBeTrue();
    expect(component.form.valid).toBeFalse();

    component.form.setValue({
      name: 'Jane',
      email: 'jane@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    expect(component.form.valid).toBeTrue();
  });
});
