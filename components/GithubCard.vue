<template>
    <div v-if="parsed" class="my-3 block cv-auto">
        <a
            :href="parsed.href"
            target="_blank"
            rel="noopener noreferrer"
            class="group block rounded-2xl border border-primary/10 bg-surface/80 p-4 text-on-background! no-underline! transition-[border-color,background-color] duration-200 hover:border-primary/20 hover:bg-primary/5"
        >
            <span class="flex items-center gap-3">
                <AnriImage
                    v-if="parsed.type === 'user'"
                    class="m-0 h-12 w-12 shrink-0 rounded-full object-cover shadow-none"
                    :src="previewImage"
                    alt="GitHub avatar"
                    loading="lazy"
                />
                <span class="block min-w-0 flex-1">
                    <span
                        class="block truncate text-base font-bold text-on-background"
                    >
                        {{ detail?.title || cardTitle }}
                    </span>
                    <span
                        class="mt-0.5 block truncate text-sm text-on-background/60"
                    >
                        {{ detail?.description || parsed.href }}
                    </span>
                </span>
            </span>

            <AnriImage
                v-if="parsed.type !== 'user'"
                class="mt-3 hidden w-full rounded-xl object-contain shadow-none sm:block"
                :src="previewImage"
                alt="GitHub preview"
                loading="lazy"
            />

            <span class="mt-3 flex items-center justify-between gap-3">
                <span
                    class="inline-flex items-center rounded-full border border-primary/10 px-2.5 py-1 text-[0.73rem] font-semibold leading-tight text-on-background/60"
                >
                    {{ detail?.subtitle || cardSubtitle }}
                </span>

                <span class="inline-flex min-w-0 items-center justify-end gap-2">
                    <span
                        v-if="stats.length > 0"
                        class="hidden flex-wrap items-center justify-end gap-1.5 text-right text-[0.78rem] text-on-background/60 sm:inline-flex"
                    >
                        <template
                            v-for="(stat, index) in stats"
                            :key="stat.label"
                        >
                            <span
                                v-if="index > 0"
                                aria-hidden="true"
                                class="text-on-background/40"
                            >
                                ·
                            </span>
                            <span class="whitespace-nowrap">
                                <strong class="font-bold text-on-background">
                                    {{ stat.value }}
                                </strong>
                                {{ stat.label }}
                            </span>
                        </template>
                    </span>
                    <span
                        class="text-[0.74rem] text-on-background/60 capitalize"
                    >
                        {{ detail?.state || "GitHub" }}
                    </span>
                </span>
            </span>
        </a>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useGithubCard, type GithubCardStat } from "~/composables/useGithubCard";
import {
    getCardSubTitle,
    getCardTitle,
    getPreviewImage,
    parseGithubLink,
} from "~/utils/markdown/plugins/github-card";

const props = defineProps<{
    href: string;
}>();

const parsed = computed(() => parseGithubLink(props.href));
const { detail } = useGithubCard(parsed);

const previewImage = computed(() =>
    parsed.value ? getPreviewImage(parsed.value) : "",
);
const cardTitle = computed(() =>
    parsed.value ? getCardTitle(parsed.value) : props.href,
);
const cardSubtitle = computed(() =>
    parsed.value ? getCardSubTitle(parsed.value) : "GitHub",
);
const stats = computed((): GithubCardStat[] => detail.value?.stats ?? []);
</script>
