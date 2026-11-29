import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Editor } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { Observable } from 'rxjs';
import { PostImage } from '../../../../core/models/post-image.model';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { editorHtml, imageIdsIn, normalizeEditorHtml, plainText } from '../../utils/article-content.util';
import { validateImageFile } from '../../utils/image-file.util';
import { AiAssistantComponent } from '../ai-assistant/ai-assistant.component';

const ArticleImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      'data-image-id': {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-image-id'),
        renderHTML: (attributes: Record<string, string | null>) =>
          attributes['data-image-id'] ? { 'data-image-id': attributes['data-image-id'] } : {},
      },
      'data-align': {
        default: 'center',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-align') || 'center',
        renderHTML: (attributes: Record<string, string | null>) => ({
          'data-align': attributes['data-align'] || 'center',
        }),
      },
      'data-width': {
        default: '100',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-width') || '100',
        renderHTML: (attributes: Record<string, string | null>) => ({
          'data-width': attributes['data-width'] || '100',
        }),
      },
    };
  },
});

interface EditorState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
  bullet: boolean;
  ordered: boolean;
  quote: boolean;
  link: boolean;
  image: boolean;
}

@Component({
  selector: 'app-article-editor',
  standalone: true,
  imports: [AiAssistantComponent],
  templateUrl: './article-editor.component.html',
  styleUrl: './article-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ArticleEditorComponent),
      multi: true,
    },
  ],
})
export class ArticleEditorComponent implements ControlValueAccessor, AfterViewInit, OnDestroy {
  readonly uploadImage = input<((file: File) => Observable<PostImage>) | null>(null);
  readonly locked = input(false);
  readonly tags = input<Tag[]>([]);

  readonly imageRemoved = output<number>();
  readonly coverRequested = output<number>();
  readonly titleAccepted = output<string>();
  readonly tagsAccepted = output<string[]>();

  private readonly surface = viewChild.required<ElementRef<HTMLDivElement>>('surface');
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly uploading = signal(false);
  readonly status = signal<string | null>(null);
  readonly linkOpen = signal(false);
  readonly linkValue = signal('');
  readonly state = signal<EditorState>({
    bold: false,
    italic: false,
    underline: false,
    h1: false,
    h2: false,
    h3: false,
    bullet: false,
    ordered: false,
    quote: false,
    link: false,
    image: false,
  });

  private editor: Editor | null = null;
  private pendingValue: string | null = null;
  private knownIds = new Set<number>();
  private capturedRange: { from: number; to: number } | null = null;
  private stopTracking: (() => void) | null = null;

  readonly readSelection = (): string | null => this.captureSelection();
  readonly readArticle = (): string => plainText(this.getHtml());
  readonly replaceSelection = (value: string): void => this.replaceCaptured(value);
  readonly insertText = (value: string): void => this.insertPlainText(value);
  readonly releaseSelection = (): void => this.clearCapture();
  private suppress = false;
  private formDisabled = false;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const locked = this.locked();
      this.editor?.setEditable(!this.formDisabled && !locked);
    });
  }

  ngAfterViewInit(): void {
    this.editor = new Editor({
      element: this.surface().nativeElement,
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
          code: false,
          codeBlock: false,
          strike: false,
          horizontalRule: false,
          gapcursor: false,
        }),
        Underline,
        Link.configure({
          openOnClick: false,
          autolink: true,
          protocols: ['http', 'https', 'mailto'],
        }),
        ArticleImage,
        Placeholder.configure({ placeholder: 'Start writing your story…' }),
      ],
      editorProps: {
        attributes: {
          class: 'article-surface',
          'aria-label': 'Article body',
        },
      },
      onUpdate: () => this.publish(),
      onSelectionUpdate: () => this.syncState(),
      onBlur: () => this.onTouched(),
    });

    this.apply(this.pendingValue ?? '');
    this.pendingValue = null;
    this.editor.setEditable(!this.formDisabled && !this.locked());
    this.syncState();
  }

  ngOnDestroy(): void {
    this.clearCapture();
    this.editor?.destroy();
  }

  writeValue(value: string | null): void {
    const html = editorHtml(value);
    if (!this.editor) {
      this.pendingValue = html;
      return;
    }
    this.apply(html);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled = isDisabled;
    this.editor?.setEditable(!isDisabled && !this.locked());
  }

  run(command: () => boolean): void {
    if (this.busy()) {
      return;
    }
    command();
    this.syncState();
  }

  undo(): void {
    this.run(() => this.editor?.chain().focus().undo().run() ?? false);
  }

  redo(): void {
    this.run(() => this.editor?.chain().focus().redo().run() ?? false);
  }

  toggleHeading(level: 1 | 2 | 3): void {
    this.run(() => this.editor?.chain().focus().toggleHeading({ level }).run() ?? false);
  }

  toggleBold(): void {
    this.run(() => this.editor?.chain().focus().toggleBold().run() ?? false);
  }

  toggleItalic(): void {
    this.run(() => this.editor?.chain().focus().toggleItalic().run() ?? false);
  }

  toggleUnderline(): void {
    this.run(() => this.editor?.chain().focus().toggleUnderline().run() ?? false);
  }

  toggleBullet(): void {
    this.run(() => this.editor?.chain().focus().toggleBulletList().run() ?? false);
  }

  toggleOrdered(): void {
    this.run(() => this.editor?.chain().focus().toggleOrderedList().run() ?? false);
  }

  toggleQuote(): void {
    this.run(() => this.editor?.chain().focus().toggleBlockquote().run() ?? false);
  }

  openLink(): void {
    const current = this.editor?.getAttributes('link')['href'];
    this.linkValue.set(typeof current === 'string' ? current : '');
    this.linkOpen.set(true);
  }

  applyLink(): void {
    const raw = this.linkValue().trim();
    if (!raw) {
      this.editor?.chain().focus().unsetLink().run();
    } else {
      const href = /^(https?:|mailto:)/i.test(raw) ? raw : `https://${raw}`;
      this.editor?.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
    this.linkOpen.set(false);
    this.syncState();
  }

  closeLink(): void {
    this.linkOpen.set(false);
  }

  chooseImage(): void {
    if (this.busy()) {
      return;
    }
    this.fileInput().nativeElement.click();
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    const problem = validateImageFile(file);
    if (problem) {
      this.status.set(problem);
      return;
    }

    const upload = this.uploadImage();
    if (!upload) {
      this.status.set('Add a title and category before inserting an image.');
      return;
    }

    this.uploading.set(true);
    this.status.set('Uploading image…');
    upload(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (image) => {
          this.editor
            ?.chain()
            .focus()
            .setImage({
              src: image.imageUrl,
              alt: image.fileName ?? 'Article image',
            })
            .updateAttributes('image', {
              'data-image-id': String(image.imageId),
              'data-align': 'center',
              'data-width': '100',
            })
            .run();
          this.uploading.set(false);
          this.status.set(null);
          this.syncState();
        },
        error: (error: unknown) => {
          this.uploading.set(false);
          this.status.set(this.failureMessage(error, 'Unable to upload the image.'));
        },
      });
  }

  align(value: 'left' | 'center' | 'right'): void {
    this.run(() => this.editor?.chain().focus().updateAttributes('image', { 'data-align': value }).run() ?? false);
  }

  width(value: '40' | '70' | '100'): void {
    this.run(() => this.editor?.chain().focus().updateAttributes('image', { 'data-width': value }).run() ?? false);
  }

  useSelectedAsCover(): void {
    const id = Number(this.editor?.getAttributes('image')['data-image-id']);
    if (Number.isFinite(id) && id > 0) {
      this.coverRequested.emit(id);
    }
  }

  getHtml(): string {
    return normalizeEditorHtml(this.editor?.getHTML() ?? '');
  }

  captureSelection(): string | null {
    this.clearCapture();
    const editor = this.editor;
    if (!editor) {
      return null;
    }
    const { from, to, empty } = editor.state.selection;
    if (empty || from === to) {
      return null;
    }
    const text = editor.state.doc.textBetween(from, to, '\n').trim();
    if (!text) {
      return null;
    }
    this.capturedRange = { from, to };
    const track = ({ transaction }: { transaction: { docChanged: boolean; mapping: { map: (position: number, bias: number) => number } } }) => {
      if (!this.capturedRange || !transaction.docChanged) {
        return;
      }
      this.capturedRange = {
        from: transaction.mapping.map(this.capturedRange.from, -1),
        to: transaction.mapping.map(this.capturedRange.to, 1),
      };
    };
    editor.on('transaction', track);
    this.stopTracking = () => editor.off('transaction', track);
    return text;
  }

  replaceCaptured(value: string): void {
    const editor = this.editor;
    const range = this.capturedRange;
    this.clearCapture();
    if (!editor || !range || !value.trim()) {
      return;
    }
    const docSize = editor.state.doc.content.size;
    const from = Math.max(0, Math.min(range.from, docSize));
    const to = Math.max(from, Math.min(range.to, docSize));
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        tr.insertText(value, from, to);
        return true;
      })
      .run();
  }

  insertPlainText(value: string): void {
    const editor = this.editor;
    if (!editor || !value.trim()) {
      return;
    }
    const paragraphs = value
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .map((paragraph) => ({ type: 'paragraph', content: [{ type: 'text', text: paragraph }] }));
    editor.chain().focus().insertContent(paragraphs).run();
  }

  private clearCapture(): void {
    this.stopTracking?.();
    this.stopTracking = null;
    this.capturedRange = null;
  }

  private failureMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return this.errorHandler.getMessage(error, fallback);
  }

  private busy(): boolean {
    return this.uploading() || this.formDisabled || this.locked();
  }

  private apply(html: string): void {
    if (!this.editor) {
      return;
    }
    this.suppress = true;
    this.editor.commands.setContent(html, false);
    this.knownIds = new Set(imageIdsIn(this.editor.getHTML()));
    this.suppress = false;
    this.syncState();
  }

  private publish(): void {
    if (!this.editor) {
      return;
    }
    const html = normalizeEditorHtml(this.editor.getHTML());
    const ids = new Set(imageIdsIn(html));
    if (!this.suppress) {
      for (const id of this.knownIds) {
        if (!ids.has(id)) {
          this.imageRemoved.emit(id);
        }
      }
      this.onChange(html);
    }
    this.knownIds = ids;
    this.syncState();
  }

  private syncState(): void {
    const editor = this.editor;
    if (!editor) {
      return;
    }
    this.state.set({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      h1: editor.isActive('heading', { level: 1 }),
      h2: editor.isActive('heading', { level: 2 }),
      h3: editor.isActive('heading', { level: 3 }),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      link: editor.isActive('link'),
      image: editor.isActive('image'),
    });
    this.changeDetector.markForCheck();
  }
}
