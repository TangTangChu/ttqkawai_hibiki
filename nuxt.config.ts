import tailwindcss from "@tailwindcss/vite";
export default defineNuxtConfig({
    compatibilityDate: "2025-07-15",
    devtools: { enabled: true },
    experimental: {
        // 启用 i18n differentDomains 时需改回 false
        staticRoutes: true,
    },
    css: ["~/assets/css/main.css"],
    runtimeConfig: {
        public: {
            apiBase:
                process.env.NUXT_PUBLIC_API_BASE ||
                "https://cms.tantanchugasuki.cn/nozomi",
            siteUrl:
                process.env.NUXT_PUBLIC_SITE_URL ||
                "https://tantanchugasuki.cn",
            gitHash: process.env.NUXT_PUBLIC_GIT_HASH || "dev",
        },
    },
    vite: {
        plugins: [tailwindcss()],
    },
    i18n: {
        strategy: "no_prefix",
        locales: [
            { code: "zh", iso: "zh-CN", name: "简体中文", file: "zh.json" },
            { code: "en", iso: "en-US", name: "English", file: "en.json" },
            { code: "ja", iso: "ja-JP", name: "日本語", file: "ja.json" },
        ],
        defaultLocale: "zh",
    },
    app: {
        pageTransition: {
            name: "page",
            mode: "out-in",
        },
        head: {
            title: "糖糖毬的个人站",
            script: [
                {
                    // 首帧前写入 .dark，避免亮色闪烁；键名与 composables/useTheme.ts 共用
                    innerHTML:
                        "(function(){try{if(localStorage.getItem('dark-theme')==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})()",
                },
            ],
            link: [
                {
                    rel: "icon",
                    type: "image/avif",
                    href: "https://img.tantanchugasuki.cn/i/r/avatar",
                },
            ],
            htmlAttrs: {
                lang: "zh-CN",
            },
        },
    },
    modules: ["@nuxtjs/i18n", "@nuxtjs/mdc", "anri-ui/nuxt"],
    mdc: {
        highlight: {
            noApiRoute: true,
            langs: [
                "python",
                "javascript",
                "typescript",
                "bash",
                "json",
                "yaml",
                "markdown",
                "vue",
                "html",
                "css",
                "go",
                "java",
                "cpp",
                "csharp",
                "php",
                "ruby",
                "rust",
                "sql",
                "dockerfile",
                "powershell",
                "c"
            ],
        },
        headings: {
            anchorLinks: true,
        },
    },
});
