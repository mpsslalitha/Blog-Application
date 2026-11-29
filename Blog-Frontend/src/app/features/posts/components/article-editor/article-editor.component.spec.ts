import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ArticleEditorComponent } from './article-editor.component';

describe('ArticleEditorComponent', () => {
  let fixture: ComponentFixture<ArticleEditorComponent>;
  let component: ArticleEditorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArticleEditorComponent],
      providers: [provideHttpClient()],
    }).compileComponents();
    fixture = TestBed.createComponent(ArticleEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes a rich text surface', () => {
    expect(fixture.nativeElement.querySelector('.article-surface')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Undo"]')).not.toBeNull();
  });

  it('loads an existing article without dropping its image', () => {
    component.writeValue(
      '<p>Intro</p><img src="/uploads/posts/a.png" alt="A" data-image-id="8" data-align="center" data-width="100"><p>End</p>'
    );
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.getAttribute('src')).toBe('/uploads/posts/a.png');
    expect(image.getAttribute('data-image-id')).toBe('8');
    expect(fixture.nativeElement.textContent).toContain('Intro');
  });

  it('uploads a selected image and inserts it', () => {
    fixture.componentRef.setInput('uploadImage', () =>
      of({
        imageId: 3,
        fileName: 'photo.png',
        imageUrl: '/uploads/posts/photo.png',
        contentType: 'image/png',
        fileSize: 4,
        displayOrder: 0,
        coverImage: false,
      })
    );
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['img'], 'photo.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.getAttribute('src')).toBe('/uploads/posts/photo.png');
    expect(image.getAttribute('data-image-id')).toBe('3');
  });

  it('shows a validation error and does not upload an invalid file', () => {
    const upload = jasmine.createSpy('upload');
    fixture.componentRef.setInput('uploadImage', upload);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['gif'], 'anim.gif', { type: 'image/gif' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(upload).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Only JPEG, PNG, or WebP');
  });

  it('reports an upload failure', () => {
    fixture.componentRef.setInput('uploadImage', () => throwError(() => new Error('Upload failed.')));
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['img'], 'photo.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Upload failed.');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });
});
