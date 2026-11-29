export type AiOperation =
  | 'IMPROVE'
  | 'GRAMMAR'
  | 'CONCISE'
  | 'EXPAND'
  | 'TITLE'
  | 'SUMMARY'
  | 'TAGS';

export interface AiRequest {
  text: string;
  operation: AiOperation;
}

export interface AiResponse {
  text: string;
}
