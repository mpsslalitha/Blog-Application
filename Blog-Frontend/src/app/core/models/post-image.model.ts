export interface PostImage {
  imageId: number;
  fileName: string;
  imageUrl: string;
  contentType: string;
  fileSize: number;
  displayOrder: number;
  coverImage: boolean;
}

export interface ImageUploadFailure {
  file: File;
  message: string;
}

export interface ImageUploadBatch {
  uploaded: PostImage[];
  failures: ImageUploadFailure[];
}

export interface ImageUploadProgress {
  type: 'progress';
  completed: number;
  total: number;
}

export interface ImageUploadDone {
  type: 'done';
  batch: ImageUploadBatch;
}

export type ImageUploadEvent = ImageUploadProgress | ImageUploadDone;

export const EMPTY_IMAGE_BATCH: ImageUploadBatch = { uploaded: [], failures: [] };
