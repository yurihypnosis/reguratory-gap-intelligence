import { type Analyzer, demoAnalyzer } from './analyzer';
import { e2eAnalyzer } from './e2eAnalyzer';

// VITE_E2E はビルド時に固定される。通常のビルドでは e2eAnalyzer は参照されず、バンドルから除かれる。
export const analyzer: Analyzer = import.meta.env.VITE_E2E ? e2eAnalyzer : demoAnalyzer;
