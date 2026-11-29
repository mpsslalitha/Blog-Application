import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PostImageUploaderComponent } from './post-image-uploader.component';

describe('PostImageUploaderComponent', () => {
  let fixture: ComponentFixture<PostImageUploaderComponent>;
  let component: PostImageUploaderComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PostImageUploaderComponent, HttpClientTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(PostImageUploaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => component.clearPending());

  it('previews valid images and reports files that cannot be uploaded', () => {
    const png = new File(['png'], 'beach.png', { type: 'image/png' });
    const gif = new File(['gif'], 'anim.gif', { type: 'image/gif' });

    component.addFiles([png, gif]);
    fixture.detectChanges();

    expect(component.pending().map((item) => item.file.name)).toEqual(['beach.png']);
    expect(component.errors()[0]).toContain('anim.gif');
    expect(fixture.nativeElement.textContent).toContain('Preview');
    expect(fixture.nativeElement.textContent).toContain('anim.gif');
  });

  it('ignores a duplicate of a file already selected', () => {
    const png = new File(['png'], 'beach.png', { type: 'image/png' });
    component.addFiles([png, png]);

    expect(component.pending().length).toBe(1);
    expect(component.hasPending()).toBeTrue();
  });
});
