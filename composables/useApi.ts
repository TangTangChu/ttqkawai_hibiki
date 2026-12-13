import { ref, computed } from "vue";
import type { Ref } from "vue";

export interface ApiResponse<T> {
    data: T | null;
    error: ApiError | null;
    loading: boolean;
    meta?: ApiMeta;
}

interface ErrorResponse {
    status?: number;
    name?: string;
    message: string;
    details?: Record<string, unknown>;
}

export interface ApiMeta {
    current_page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
}

const DEFAULT_BASE_URL = "https://cms.tantanchugasuki.cn/nozomi";

interface CmsEnvelope<T> {
    code: number;
    message: string;
    data: T;
    meta?: ApiMeta;
}

/** CMS 请求错误：携带 HTTP 状态码与后端 details，供 ErrorDisplay 直接渲染。 */
export class ApiError extends Error {
    readonly status: number;
    readonly details: Record<string, unknown>;

    constructor(
        status: number,
        message: string,
        name = "ApiError",
        details: Record<string, unknown> = {},
    ) {
        super(message);
        this.name = name;
        this.status = status;
        this.details = details;
    }
}

const isCmsEnvelope = <T>(value: unknown): value is CmsEnvelope<T> => {
    if (!value || typeof value !== "object") return false;
    const record = value as Record<string, unknown>;
    return typeof record.code === "number" && "data" in record;
};

const normalizeError = (err: unknown): ApiError => {
    if (err instanceof ApiError) return err;
    if (err instanceof Error) {
        return new ApiError(500, err.message, err.name);
    }
    return new ApiError(500, "Unknown error occurred", "UnknownError");
};

const isAbortError = (err: unknown): boolean =>
    err instanceof DOMException && err.name === "AbortError";

export function useApi<T>(
    initial?: {
        data: T | null;
        meta?: ApiMeta;
    } | null,
): {
    data: Ref<T | null>;
    error: Ref<ApiError | null>;
    loading: Ref<boolean>;
    meta: Ref<ApiMeta | undefined>;
    get: (endpoint: string) => Promise<void>;
    post: (endpoint: string, body: unknown) => Promise<void>;
    put: (endpoint: string, body: unknown) => Promise<void>;
    del: (endpoint: string) => Promise<void>;
} {
    // Vue 3.5 的 ref<T>() 返回 Ref<UnwrapRef<T>, ...>，泛型 T 在 UnwrapRef 中无法化简，
    // 故用断言保持 ApiResponse<T> 可写类型（运行时无影响）
    const response = ref({
        data: initial?.data ?? null,
        error: null,
        loading: false,
        meta: initial?.meta,
    }) as unknown as Ref<ApiResponse<T>>;

    const config = useRuntimeConfig();
    const baseURL =
        config.public !== null &&
        config.public.apiBase !== null &&
        config.public.apiBase !== ""
            ? config.public.apiBase
            : DEFAULT_BASE_URL;
    // SSR 透传访客真实 UA，CSR 下浏览器请求自带
    const requestUserAgent = import.meta.server
        ? useRequestHeader("user-agent")
        : undefined;
    let activeController: AbortController | null = null;
    let requestId = 0;

    const fetchData = async (
        endpoint: string,
        options: RequestInit = {},
    ): Promise<void> => {
        requestId += 1;
        const currentId = requestId;
        activeController?.abort();
        const controller = new AbortController();
        activeController = controller;

        response.value.loading = true;
        response.value.error = null;

        const headers: Record<string, string> = Object.assign(
            {},
            options.headers,
        );
        if (options.body !== undefined) {
            headers["Content-Type"] = "application/json";
        }
        if (requestUserAgent) {
            headers["User-Agent"] = requestUserAgent;
        }

        try {
            const res = await fetch(
                `${baseURL}${endpoint}`,
                Object.assign({}, options, {
                    signal: controller.signal,
                    headers,
                }),
            );

            if (!res.ok) {
                const body = (await res
                    .json()
                    .catch(() => null)) as ErrorResponse | null;
                throw new ApiError(
                    res.status,
                    body?.message ||
                        `API request failed with status ${res.status}`,
                    body?.name || "ApiError",
                    body?.details ?? {},
                );
            }

            const payload: unknown = await res.json();
            if (currentId !== requestId) return;

            if (isCmsEnvelope<T>(payload)) {
                if (payload.code !== 200) {
                    throw new ApiError(
                        res.status,
                        payload.message ||
                            `API request failed with status ${payload.code}`,
                    );
                }
                response.value.data = payload.data;
                response.value.meta = payload.meta;
                return;
            }

            response.value.data = payload as T;
        } catch (err) {
            if (isAbortError(err)) return;
            response.value.error = normalizeError(err);
        } finally {
            if (currentId === requestId) {
                response.value.loading = false;
            }
        }
    };

    const get = (endpoint: string): Promise<void> =>
        fetchData(endpoint, { method: "GET" });

    const post = (endpoint: string, body: unknown): Promise<void> =>
        fetchData(endpoint, {
            method: "POST",
            body: JSON.stringify({ data: body }),
        });

    const put = (endpoint: string, body: unknown): Promise<void> =>
        fetchData(endpoint, {
            method: "PUT",
            body: JSON.stringify({ data: body }),
        });

    const del = (endpoint: string): Promise<void> =>
        fetchData(endpoint, { method: "DELETE" });

    return {
        data: computed(() => response.value.data),
        error: computed(() => response.value.error),
        loading: computed(() => response.value.loading),
        meta: computed(() => response.value.meta),
        get,
        post,
        put,
        del,
    };
}
