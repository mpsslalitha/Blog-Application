import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArticleBodyComponent } from './article-body.component';

describe('ArticleBodyComponent', () => {
  let fixture: ComponentFixture<ArticleBodyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArticleBodyComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ArticleBodyComponent);
  });

  it('renders sanitized inline images from article html', () => {
    fixture.componentRef.setInput(
      'content',
      '<p>Before</p><img src="/uploads/posts/diagram.png" alt="Diagram"><p>After</p>'
    );
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.src).toContain('/uploads/posts/diagram.png');
    expect(image.alt).toBe('Diagram');
    expect(fixture.nativeElement.textContent).toContain('Before');
    expect(fixture.nativeElement.textContent).toContain('After');
  });

  it('restores an image whose source was removed when the post was saved', () => {
    fixture.componentRef.setInput('content', '<p>Before</p><img alt="Photo" data-image-id="8"><p>After</p>');
    fixture.componentRef.setInput('images', [
      {
        imageId: 8,
        fileName: 'photo.png',
        imageUrl: '/uploads/posts/photo.png',
        contentType: 'image/png',
        fileSize: 12,
        displayOrder: 0,
        coverImage: false,
      },
    ]);
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(image.src).toContain('/uploads/posts/photo.png');
    expect(image.alt).toBe('Photo');
  });

  it('is not editable when the article is opened for reading', () => {
    fixture.componentRef.setInput('content', '<p>A published paragraph.</p>');
    fixture.detectChanges();

    expect(fixture.nativeElement.getAttribute('contenteditable')).not.toBe('true');
    expect(fixture.nativeElement.querySelector('[contenteditable="true"]')).toBeNull();
  });

  it('keeps older plain-text posts readable', () => {
    fixture.componentRef.setInput('content', 'Line one\nLine two');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.plain').textContent).toContain('Line one');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('shows images that were uploaded beside a plain-text article', () => {
    fixture.componentRef.setInput('content', 'A story without markup');
    fixture.componentRef.setInput('images', [
      {
        imageId: 2,
        fileName: 'photo.webp',
        imageUrl: '/uploads/postsphoto.webp',
        contentType: 'image/webp',
        fileSize: 12,
        displayOrder: 0,
        coverImage: false,
      },
    ]);
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(fixture.nativeElement.textContent).toContain('A story without markup');
    expect(image.src).toContain('/uploads/posts/photo.webp');
  });
});
