import { onMounted, ref, type Ref } from "vue";
import {
    getLinkKey,
    type ParsedGithubLink,
} from "~/utils/markdown/plugins/github-card";

export interface GithubCardStat {
    value: string;
    label: string;
}

export interface GithubCardDetail {
    title?: string;
    subtitle?: string;
    description?: string;
    stats?: GithubCardStat[];
    state?: string;
}

interface CachedDetail {
    expiresAt: number;
    value: GithubCardDetail;
}

const CACHE_PREFIX = "gh-card:v1:";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

/* 若按站点语言格式化会得到「1.2万」，与 GitHub 的写法不一致，故固定 en */
const compactNumber = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
});

const formatNumber = (value: number): string =>
    compactNumber.format(value).toLowerCase();

const asRecord = (value: unknown): Record<string, unknown> | null =>
    value !== null && typeof value === "object"
        ? (value as Record<string, unknown>)
        : null;

const asString = (value: unknown): string =>
    typeof value === "string" ? value : "";

const asNumber = (value: unknown): number =>
    typeof value === "number" ? value : 0;

const asLogin = (value: unknown): string => {
    const login = asString(asRecord(value)?.login);
    return login ? `@${login}` : "";
};

const readCache = (key: string): GithubCardDetail | null => {
    try {
        const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as CachedDetail | null;
        if (typeof parsed?.expiresAt !== "number") return null;
        if (parsed.expiresAt < Date.now()) {
            localStorage.removeItem(`${CACHE_PREFIX}${key}`);
            return null;
        }
        return parsed.value ?? null;
    } catch {
        return null;
    }
};

const writeCache = (key: string, value: GithubCardDetail): void => {
    try {
        const payload: CachedDetail = {
            expiresAt: Date.now() + CACHE_TTL_MS,
            value,
        };
        localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(payload));
    } catch {
        // 配额或序列化失败时跳过缓存
    }
};

const buildApiUrl = (link: ParsedGithubLink): string | null => {
    const owner = encodeURIComponent(link.owner);
    const repo = link.repo ? encodeURIComponent(link.repo) : "";
    const number = link.number ? encodeURIComponent(link.number) : "";

    if (link.type === "user") {
        return `https://api.github.com/users/${owner}`;
    }

    if (!link.repo) return null;

    switch (link.type) {
        case "repo":
            return `https://api.github.com/repos/${owner}/${repo}`;
        case "issue":
            return number
                ? `https://api.github.com/repos/${owner}/${repo}/issues/${number}`
                : null;
        case "pull":
            return number
                ? `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`
                : null;
        case "release": {
            const base = `https://api.github.com/repos/${owner}/${repo}/releases`;
            if (link.tag) {
                return `${base}/tags/${encodeURIComponent(link.tag)}`;
            }
            return number ? `${base}/${number}` : `${base}/latest`;
        }
        default:
            return null;
    }
};

const mapDetail = (
    link: ParsedGithubLink,
    payload: unknown,
): GithubCardDetail | null => {
    const data = asRecord(payload);
    if (!data) return null;

    if (link.type === "user") {
        const login = asString(data.login) || link.owner;
        return {
            title: asString(data.name) || `@${login}`,
            subtitle: `@${login}`,
            description: asString(data.bio) || "GitHub User",
            stats: [
                { value: formatNumber(asNumber(data.followers)), label: "followers" },
                { value: formatNumber(asNumber(data.public_repos)), label: "repos" },
            ],
        };
    }

    if (link.type === "repo") {
        return {
            title: asString(data.full_name),
            subtitle: asString(data.language) || "Repository",
            description: asString(data.description) || "GitHub repository",
            stats: [
                { value: formatNumber(asNumber(data.stargazers_count)), label: "stars" },
                { value: formatNumber(asNumber(data.forks_count)), label: "forks" },
                { value: formatNumber(asNumber(data.open_issues_count)), label: "issues" },
            ],
        };
    }

    if (link.type === "issue" || link.type === "pull") {
        // issues 接口也会返回 PR，此类数据按 PR 解析
        if (link.type === "issue" && data.pull_request) return null;

        const author = asLogin(data.user);
        const number = asString(data.number) || link.number || "";
        const merged = asString(data.merged_at) !== "";
        const state =
            link.type === "pull" && merged
                ? "merged"
                : asString(data.state) || "open";

        return {
            title: asString(data.title),
            subtitle: `${link.owner}/${link.repo} #${number}`,
            description: author
                ? `opened by ${author}`
                : link.type === "pull"
                  ? "GitHub Pull Request"
                  : "GitHub Issue",
            stats: [
                { value: formatNumber(asNumber(data.comments)), label: "comments" },
            ],
            state,
        };
    }

    if (link.type === "release") {
        const tagName = asString(data.tag_name) || "release";
        const author = asLogin(data.author);
        const isDraft = Boolean(data.draft);
        const isPrerelease = Boolean(data.prerelease);

        return {
            title: asString(data.name) || tagName,
            subtitle: `${link.owner}/${link.repo} ${tagName}`,
            description: author
                ? `published by ${author}`
                : "GitHub Release",
            state: isDraft ? "draft" : isPrerelease ? "prerelease" : "released",
        };
    }

    return null;
};

const requestDetail = async (
    link: ParsedGithubLink,
): Promise<GithubCardDetail | null> => {
    const url = buildApiUrl(link);
    if (!url) return null;

    try {
        const response = await fetch(url, {
            headers: { Accept: "application/vnd.github+json" },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) return null;
        return mapDetail(link, await response.json());
    } catch {
        return null;
    }
};

const inFlight = new Map<string, Promise<GithubCardDetail | null>>();

const loadDetail = (link: ParsedGithubLink): Promise<GithubCardDetail | null> => {
    const key = getLinkKey(link);
    const cached = readCache(key);
    if (cached) return Promise.resolve(cached);

    const pending = inFlight.get(key);
    if (pending) return pending;

    const task = requestDetail(link)
        .then((detail) => {
            if (detail) writeCache(key, detail);
            return detail;
        })
        .finally(() => {
            inFlight.delete(key);
        });

    inFlight.set(key, task);
    return task;
};

/**
 * 在客户端按需请求：GitHub 匿名 API 按来源 IP 限 60 次/小时，
 * 若在 SSR 阶段发起，全部卡片共用服务器 IP，会被限流。
 */
export const useGithubCard = (
    link: Ref<ParsedGithubLink | null>,
): { detail: Ref<GithubCardDetail | null> } => {
    const detail = ref<GithubCardDetail | null>(null);

    onMounted(() => {
        const current = link.value;
        if (!current) return;

        void loadDetail(current).then((loaded) => {
            // 请求期间链接可能已变更，旧结果不得覆盖新卡片
            if (loaded && link.value?.href === current.href) {
                detail.value = loaded;
            }
        });
    });

    return { detail };
};
