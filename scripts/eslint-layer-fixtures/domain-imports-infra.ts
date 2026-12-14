// ESLint 層ガード確認用（意図的な違反）。npm run lint:layer-guard で失敗することを期待する。
import { WebRepository } from "@/infra/webRepository";

void WebRepository;