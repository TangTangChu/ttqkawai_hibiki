import type { ApiMeta } from "~/composables/useApi";

export interface I18nMeta {
    /** 当前实际返回内容的语言 */
    current: string;
    /** 系统默认语言 */
    default: string;
    /** 内容已发布的语言列表；服务端 omitempty，列表接口固定省略该字段 */
    available?: string[];
    /** 是否发生了默认语言回退 */
    fallback: boolean;
    /** 仅 fallback=true 时返回实际回退到的语言，未回退时服务端省略该字段 */
    fallback_to?: string;
}

/**
 * 内容读取接口（单条 / by-path / tree）的 meta：只带 i18n，不带分页；
 * 分页字段仅在列表接口出现，所以这里按可选取。
 */
export interface ExtendedApiMeta extends Partial<ApiMeta> {
    i18n?: I18nMeta;
}
