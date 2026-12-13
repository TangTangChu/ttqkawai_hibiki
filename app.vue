<script setup lang="ts">
import { useHead } from "#imports";
import { useI18n } from "vue-i18n";
import { provideAnriLabels, useGamepadNavigation, useToast } from "anri-ui";
import { SITE_NAME } from "~/utils/seo";

const { t, locale, locales } = useI18n();
const config = useRuntimeConfig();

const { showToast } = useToast();
const { connected } = useGamepadNavigation();

watch(connected, (attached) => {
    showToast(
        attached ? "succ" : "info",
        t(
            attached
                ? "common.gamepad.connected"
                : "common.gamepad.disconnected",
        ),
    );
});

// anri-ui 组件的内置文案统一取站点语言包，随 locale 切换自动更新。
provideAnriLabels(
    computed(() => ({
        close: t("common.action.close"),
        clear: t("common.action.clear"),
        search: t("common.action.search"),
        loading: t("common.label.loading"),
        switchLanguage: t("common.action.switchLanguage"),
        toggleTheme: t("common.action.toggleTheme"),
        pagination: {
            nav: t("common.label.pagination"),
            prev: t("common.label.prevPage"),
            next: t("common.label.nextPage"),
            page: (page: number) => t("common.label.page", { page }),
        },
        loadMore: {
            loadMore: t("common.action.loadMore"),
            noMore: t("common.label.noMore"),
        },
        prevNext: {
            nav: t("common.label.prevNextNav"),
            prev: t("common.action.prevContent"),
            next: t("common.action.nextContent"),
        },
        lightbox: {
            prev: t("common.lightbox.prev"),
            next: t("common.lightbox.next"),
            zoom: t("common.lightbox.zoom"),
            pan: t("common.lightbox.pan"),
        },
    })),
);

const htmlLang = computed(() => {
    const current = (locales.value as { code: string; iso: string }[]).find(
        (l) => l.code === locale.value,
    );
    return current?.iso ?? "zh-CN";
});

useHead(() => ({
    titleTemplate: (titleChunk) => {
        const siteTitle = t("site.title");
        return titleChunk && titleChunk !== siteTitle
            ? `${titleChunk} | ${siteTitle}`
            : siteTitle;
    },
    htmlAttrs: { lang: htmlLang.value },
}));

useHead({
    script: [
        {
            type: "application/ld+json",
            innerHTML: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: SITE_NAME,
                url: config.public.siteUrl,
            }),
        },
    ],
});
</script>

<template>
    <div class="contents">
        <NuxtLayout>
            <NuxtRouteAnnouncer />
            <PageTransition />
            <NuxtPage />
            <AnriLightbox />
        </NuxtLayout>
        <MusicPlayer />
    </div>
</template>
