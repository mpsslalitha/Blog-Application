import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DestroyRef } from '@angular/core';
import { Tag } from '../../../../core/models/tag.model';
import { ErrorHandlerService } from '../../../../core/services/error-handler.service';
import { AiOperation, AiRequest } from '../../models/ai.model';
import { AiService } from '../../services/ai.service';

interface SuggestedTag {
  name: string;
  selected: boolean;
  available: boolean;
}

type PreviewKind = 'replace' | 'title' | 'summary' | 'tags';

const SELECTION_OPERATIONS: { operation: AiOperation; label: string }[] = [
  { operation: 'IMPROVE', label: 'Improve writing' },
  { operation: 'GRAMMAR', label: 'Fix grammar' },
  { operation: 'CONCISE', label: 'Make concise' },
  { operation: 'EXPAND', label: 'Expand content' },
];

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ai-assistant.component.html',
  styleUrl: './ai-assistant.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiAssistantComponent {
  readonly tags = input<Tag[]>([]);
  readonly readSelection = input.required<() => string | null>();
  readonly readArticle = input.required<() => string>();
  readonly replaceSelection = input.required<(value: string) => void>();
  readonly insertText = input.required<(value: string) => void>();
  readonly releaseSelection = input<() => void>(() => undefined);

  readonly titleAccepted = output<string>();
  readonly tagsAccepted = output<string[]>();

  readonly selectionActions = SELECTION_OPERATIONS;
  readonly menuOpen = signal(false);
  readonly busy = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly previewKind = signal<PreviewKind | null>(null);
  readonly draft = signal('');
  readonly suggestedTags = signal<SuggestedTag[]>([]);
  readonly copied = signal(false);

  private readonly ai = inject(AiService);
  private readonly errors = inject(ErrorHandlerService);
  private readonly destroyRef = inject(DestroyRef);
  private lastRequest: AiRequest | null = null;

  toggleMenu(): void {
    if (this.busy()) {
      return;
    }
    this.menuOpen.update((open) => !open);
    this.notice.set(null);
  }

  runSelection(operation: AiOperation): void {
    const text = this.readSelection()();
    this.menuOpen.set(false);
    if (!text) {
      this.notice.set('Select some text in the article first.');
      return;
    }
    this.request({ text, operation }, 'replace');
  }

  runArticle(operation: Extract<AiOperation, 'TITLE' | 'SUMMARY' | 'TAGS'>): void {
    const text = this.readArticle()().trim();
    this.menuOpen.set(false);
    if (!text) {
      this.notice.set('Write some of the article before using this action.');
      return;
    }
    const kind: PreviewKind = operation === 'TITLE' ? 'title' : operation === 'SUMMARY' ? 'summary' : 'tags';
    this.request({ text, operation }, kind);
  }

  retry(): void {
    if (!this.lastRequest || this.busy()) {
      return;
    }
    const kind = this.kindFor(this.lastRequest.operation);
    this.request(this.lastRequest, kind);
  }

  accept(): void {
    const kind = this.previewKind();
    const value = this.draft().trim();
    if (!kind || !value) {
      return;
    }
    if (kind === 'replace') {
      this.replaceSelection()(value);
    } else if (kind === 'title') {
      this.titleAccepted.emit(value);
    }
    this.closePreview();
  }

  insertSummary(): void {
    const value = this.draft().trim();
    if (!value) {
      return;
    }
    this.insertText()(value);
    this.closePreview();
  }

  copySummary(): void {
    const value = this.draft().trim();
    if (!value || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(value).then(() => {
      this.copied.set(true);
    });
  }

  toggleTag(name: string): void {
    this.suggestedTags.update((tags) =>
      tags.map((tag) => (tag.name === name && tag.available ? { ...tag, selected: !tag.selected } : tag))
    );
  }

  addSelectedTags(): void {
    const selected = this.suggestedTags()
      .filter((tag) => tag.selected && tag.available)
      .map((tag) => tag.name);
    if (!selected.length) {
      this.notice.set('Select a suggested tag that already exists in your tag list.');
      return;
    }
    this.tagsAccepted.emit(selected);
    this.closePreview();
  }

  cancel(): void {
    this.closePreview();
  }

  private request(request: AiRequest, kind: PreviewKind): void {
    this.lastRequest = request;
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.copied.set(false);
    this.previewKind.set(null);
    this.ai
      .generate(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          const text = response.text?.trim() ?? '';
          if (!text) {
            this.error.set('The writing assistant returned an empty response. Please try again.');
            return;
          }
          if (kind === 'tags') {
            const parsed = this.parseTags(text);
            if (!parsed.length) {
              this.error.set('The writing assistant did not return any tags. Please try again.');
              return;
            }
            this.suggestedTags.set(parsed);
            this.previewKind.set('tags');
            this.draft.set('');
            return;
          }
          this.draft.set(text);
          this.previewKind.set(kind);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.error.set(this.errors.getMessage(error, 'The writing assistant could not complete that request.'));
        },
      });
  }

  private parseTags(result: string): SuggestedTag[] {
    const existing = new Map(this.tags().map((tag) => [tag.name.trim().toLowerCase(), tag.name]));
    const seen = new Set<string>();
    const tags: SuggestedTag[] = [];
    for (const part of result.split(/[\n,]/)) {
      const name = part
        .replace(/^\s*(?:[-*]|\d+[.)])\s*/, '')
        .replace(/^["']|["']$/g, '')
        .trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) {
        continue;
      }
      seen.add(key);
      tags.push({
        name,
        available: existing.has(key),
        selected: existing.has(key),
      });
      if (tags.length === 5) {
        break;
      }
    }
    return tags;
  }

  private kindFor(operation: AiOperation): PreviewKind {
    if (operation === 'TITLE') {
      return 'title';
    }
    if (operation === 'SUMMARY') {
      return 'summary';
    }
    if (operation === 'TAGS') {
      return 'tags';
    }
    return 'replace';
  }

  private closePreview(): void {
    this.previewKind.set(null);
    this.draft.set('');
    this.suggestedTags.set([]);
    this.error.set(null);
    this.copied.set(false);
    this.lastRequest = null;
    this.releaseSelection()();
  }
}
