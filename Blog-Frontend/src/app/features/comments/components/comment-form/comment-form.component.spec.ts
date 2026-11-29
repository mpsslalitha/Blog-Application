import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommentFormComponent } from './comment-form.component';

describe('CommentFormComponent', () => {
  let fixture: ComponentFixture<CommentFormComponent>;
  let component: CommentFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommentFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CommentFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires non-empty content within 1000 characters', () => {
    expect(component.form.valid).toBeFalse();

    component.form.setValue({ content: '' });
    expect(component.content.hasError('required')).toBeTrue();

    component.form.setValue({ content: 'Nice write-up' });
    expect(component.form.valid).toBeTrue();
  });

  it('emits trimmed content on submit', () => {
    const emitted: string[] = [];
    component.submitted.subscribe((value) => emitted.push(value));

    component.form.setValue({ content: '  Hello world  ' });
    component.onSubmit();

    expect(emitted).toEqual(['Hello world']);
  });
});
