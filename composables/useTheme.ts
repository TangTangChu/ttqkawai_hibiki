import { onMounted, watchEffect, type Ref } from "vue";
import { useState } from "#imports";

const THEME_STORAGE_KEY = "dark-theme";

let themeInitialized = false;

const isClient = (): boolean => typeof window !== "undefined";

/** 首屏 `.dark` 类名由 nuxt.config 的 head 内联脚本写入，此处只同步状态与持久化 */
export default function useTheme(): {
    isDark: Ref<boolean>;
    toggleTheme: () => void;
} {
    const isDark = useState<boolean>("is-dark-theme", () => false);

    const applyTheme = (): void => {
        if (!isClient()) return;
        document.documentElement.classList.toggle("dark", isDark.value);
    };

    const toggleTheme = (): void => {
        isDark.value = !isDark.value;
        if (isClient()) {
            localStorage.setItem(
                THEME_STORAGE_KEY,
                isDark.value ? "dark" : "light",
            );
        }
        applyTheme();
    };

    if (import.meta.client && !themeInitialized) {
        themeInitialized = true;

        onMounted((): void => {
            isDark.value = localStorage.getItem(THEME_STORAGE_KEY) === "dark";
            applyTheme();
        });

        watchEffect(applyTheme);
    }

    return { isDark, toggleTheme };
}
