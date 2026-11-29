import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PostEditorComponent } from './post-editor.component';

describe('PostEditorComponent', () => {
  let fixture: ComponentFixture<PostEditorComponent>;
  let component: PostEditorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostEditorComponent],
      providers: [provideHttpClient()],
    }).compileComponents();

    fixture = TestBed.createComponent(PostEditorComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('categories', [
      { id: 1, name: 'Engineering', slug: 'engineering' },
    ]);
    fixture.componentRef.setInput('tags', [
      { id: 2, name: 'Angular', slug: 'angular' },
      { id: 3, name: 'Java', slug: 'java' },
    ]);
    fixture.detectChanges();
  });

  it('requires title, content, and category', () => {
    expect(component.form.valid).toBeFalse();
    expect(component.getRequestValue()).toBeNull();

    component.form.setValue({
      title: '',
      content: '',
      categoryId: null,
      tagIds: [],
    });
    component.markAllTouched();

    expect(component.title.hasError('required')).toBeTrue();
    expect(component.content.hasError('required')).toBeTrue();
    expect(component.categoryId.hasError('required')).toBeTrue();
  });

  it('builds a PostRequest without authorId', () => {
    component.form.setValue({
      title: '  Hello BlogSphere  ',
      content: 'Body content',
      categoryId: 1,
      tagIds: [2, 3],
    });

    const payload = component.getRequestValue();
    expect(payload).toEqual({
      title: 'Hello BlogSphere',
      content: 'Body content',
      categoryId: 1,
      tagIds: [2, 3],
    });
    expect((payload as { authorId?: number }).authorId).toBeUndefined();
  });

  it('enforces a 200 character title limit', () => {
    component.form.controls.title.setValue('a'.repeat(201));
    expect(component.title.hasError('maxlength')).toBeTrue();
    expect(component.getRequestValue()).toBeNull();
  });

  it('stores a selected cover image after upload', () => {
    fixture.componentRef.setInput('uploadCover', () =>
      of({
        imageId: 6,
        fileName: 'cover.png',
        imageUrl: '/uploads/posts/cover.png',
        contentType: 'image/png',
        fileSize: 8,
        displayOrder: 0,
        coverImage: true,
      })
    );
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('.cover input') as HTMLInputElement;
    const file = new File(['img'], 'cover.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const preview = fixture.nativeElement.querySelector('.cover-preview') as HTMLImageElement;
    expect(preview.getAttribute('src')).toContain('/uploads/posts/cover.png');
  });
});
