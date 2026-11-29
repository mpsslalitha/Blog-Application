import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { LucideAngularModule, Pencil, Trash2 } from 'lucide-angular';
import { Comment } from '../../../../core/models/comment.model';
import { CommentFormComponent } from '../comment-form/comment-form.component';

@Component({
  selector: 'app-comment-list',
  standalone: true,
  imports: [DatePipe, LucideAngularModule, CommentFormComponent],
  templateUrl: './comment-list.component.html',
  styleUrl: './comment-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommentListComponent {
  readonly comments = input.required<Comment[]>();
  readonly currentUserId = input<number | null>(null);
  readonly busyCommentId = input<number | null>(null);

  readonly edit = output<{ commentId: number; content: string }>();
  readonly remove = output<number>();

  readonly editingId = signal<number | null>(null);
  readonly editIcon = Pencil;
  readonly deleteIcon = Trash2;

  canManage(comment: Comment): boolean {
    const userId = this.currentUserId();
    return userId != null && userId === comment.authorId;
  }

  startEdit(comment: Comment): void {
    this.editingId.set(comment.commentId);
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  saveEdit(commentId: number, content: string): void {
    this.edit.emit({ commentId, content });
    this.editingId.set(null);
  }
}
