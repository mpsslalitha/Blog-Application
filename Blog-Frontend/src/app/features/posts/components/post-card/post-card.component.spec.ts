import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PostCardComponent } from './post-card.component';

describe('PostCardComponent', () => {
  let fixture: ComponentFixture<PostCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(PostCardComponent);
  });

  it('shows a cover image when the post has one', () => {
    fixture.componentRef.setInput('post', post({
      coverImage: {
        imageId: 1,
        fileName: 'cover.png',
        imageUrl: '/uploads/posts/cover.png',
        contentType: 'image/png',
        fileSize: 10,
        displayOrder: 0,
        coverImage: true,
      },
    }));
    fixture.detectChanges();

    const image = fixture.nativeElement.querySelector('.cover img') as HTMLImageElement;
    expect(image.getAttribute('src')).toContain('/uploads/posts/cover.png');
    expect(fixture.nativeElement.textContent).toContain('Spring story');
  });

  it('renders the card without a cover image', () => {
    fixture.componentRef.setInput('post', post());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cover')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('A short story');
  });
});

function post(extra: Record<string, unknown> = {}) {
  return {
    id: 5,
    title: 'Spring story',
    content: '<p>A short story</p>',
    status: 'PUBLISHED',
    authorId: 1,
    authorName: 'Ada',
    categoryId: 2,
    categoryName: 'Engineering',
    tags: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    publishedAt: '2026-01-02T00:00:00Z',
    ...extra,
  };
}
