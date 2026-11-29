import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Tag } from '../../../../core/models/tag.model';
import { AiService } from '../../services/ai.service';
import { AiAssistantComponent } from './ai-assistant.component';

describe('AiAssistantComponent', () => {
  let fixture: ComponentFixture<AiAssistantComponent>;
  let replaced: string | null;
  let released: boolean;
  let title: string | null;
  let addedTags: string[] | null;

  const tags: Tag[] = [
    { id: 1, name: 'Java', slug: 'java' },
    { id: 2, name: 'Spring', slug: 'spring' },
  ];

  function setup(generate: jasmine.Spy): void {
    replaced = null;
    released = false;
    title = null;
    addedTags = null;
    TestBed.configureTestingModule({
      imports: [AiAssistantComponent],
      providers: [{ provide: AiService, useValue: { generate } }],
    });
    fixture = TestBed.createComponent(AiAssistantComponent);
    fixture.componentRef.setInput('tags', tags);
    fixture.componentRef.setInput('readSelection', () => 'rough draft');
    fixture.componentRef.setInput('readArticle', () => 'A full article about Spring.');
    fixture.componentRef.setInput('replaceSelection', (value: string) => {
      replaced = value;
    });
    fixture.componentRef.setInput('insertText', () => undefined);
    fixture.componentRef.setInput('releaseSelection', () => {
      released = true;
    });
    fixture.componentInstance.titleAccepted.subscribe((value) => {
      title = value;
    });
    fixture.componentInstance.tagsAccepted.subscribe((value) => {
      addedTags = value;
    });
    fixture.detectChanges();
  }

  it('asks for a selection before editing text', () => {
    setup(jasmine.createSpy('generate'));
    fixture.componentRef.setInput('readSelection', () => null);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.ai-trigger').click();
    fixture.detectChanges();
    const improve = [...fixture.nativeElement.querySelectorAll('.menu button')].find((button: HTMLButtonElement) =>
      button.textContent?.includes('Improve writing')
    ) as HTMLButtonElement;
    improve.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Select some text');
    expect(replaced).toBeNull();
  });

  it('replaces only the selected text after the author accepts', () => {
    const generate = jasmine.createSpy('generate').and.returnValue(of({ text: 'Clearer draft' }));
    setup(generate);

    fixture.nativeElement.querySelector('.ai-trigger').click();
    fixture.detectChanges();
    const improve = [...fixture.nativeElement.querySelectorAll('.menu button')].find((button: HTMLButtonElement) =>
      button.textContent?.includes('Improve writing')
    ) as HTMLButtonElement;
    improve.click();
    fixture.detectChanges();

    expect(generate).toHaveBeenCalledWith({ text: 'rough draft', operation: 'IMPROVE' });
    fixture.nativeElement.querySelector('.btn-primary').click();
    fixture.detectChanges();

    expect(replaced).toBe('Clearer draft');
  });

  it('leaves the article unchanged when the author cancels', () => {
    setup(jasmine.createSpy('generate').and.returnValue(of({ text: 'Clearer draft' })));

    fixture.componentInstance.runSelection('GRAMMAR');
    fixture.detectChanges();
    const cancel = [...fixture.nativeElement.querySelectorAll('button')].find((button: HTMLButtonElement) =>
      button.textContent?.trim() === 'Cancel'
    ) as HTMLButtonElement;
    cancel.click();
    fixture.detectChanges();

    expect(replaced).toBeNull();
    expect(released).toBeTrue();
  });

  it('shows an error and can retry', () => {
    const generate = jasmine.createSpy('generate').and.returnValues(
      throwError(() => new HttpErrorResponse({
        status: 503,
        error: {
          status: 503,
          message: 'The writing assistant is temporarily unavailable. Please try again.',
          timestamp: '',
        },
      })),
      of({ text: 'A useful title' })
    );
    setup(generate);

    fixture.componentInstance.runArticle('TITLE');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('temporarily unavailable');

    fixture.nativeElement.querySelector('.error-panel .btn-secondary').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.btn-primary').click();
    fixture.detectChanges();

    expect(title).toBe('A useful title');
  });

  it('adds only selected tags that already exist', () => {
    setup(jasmine.createSpy('generate').and.returnValue(of({ text: 'Java, Spring, Made Up' })));

    fixture.componentInstance.runArticle('TAGS');
    fixture.detectChanges();
    const madeUp = [...fixture.nativeElement.querySelectorAll('.chip')].find((button: HTMLButtonElement) =>
      button.textContent?.includes('Made Up')
    ) as HTMLButtonElement;
    expect(madeUp.disabled).toBeTrue();

    fixture.nativeElement.querySelector('.btn-primary').click();
    fixture.detectChanges();

    expect(addedTags).toEqual(['Java', 'Spring']);
  });
});
