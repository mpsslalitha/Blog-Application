export interface Comment {
  commentId: number;
  content: string;
  postId: number;
  authorId: number;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRequest {
  content: string;
}
