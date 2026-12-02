// 仮の設定値。ファイル形式・サイズ上限・初期対応規格は未確定
// （docs/FEATURE_mvp-gap-analysis.md オープンクエスチョン1・2）。確定したらここだけを差し替える。
export const SOP_ACCEPT = '.pdf,.docx,.txt,.md';
export const SOP_ACCEPT_LABEL = 'PDF、Word、テキスト、Markdown';
export const SOP_MAX_FILE_SIZE = '10MB';
export const STANDARDS = ['ISO 13485:2016'] as const;

// 認証は未実装のため、判定者は固定のデモ利用者とする。
export const CURRENT_USER = 'QA担当者（デモ）';
