// Read the saved choice before the page is painted, including on article deep links.
window.SiteLanguage = (() => {
    const storageKey = 'yanpan-site-language';
    const root = document.documentElement;
    const pageTitle = document.querySelector('title');
    const englishTitle = pageTitle.textContent;

    function savedLanguage() {
        try {
            return localStorage.getItem(storageKey) === 'zh' ? 'zh' : 'en';
        } catch {
            return 'en';
        }
    }

    function text(english, chinese) {
        return root.lang === 'zh-CN' ? chinese : english;
    }

    function updatePageTitle() {
        document.title = text(englishTitle, pageTitle.dataset.zh || englishTitle);
    }

    function apply(language) {
        root.lang = language === 'zh' ? 'zh-CN' : 'en';
        updatePageTitle();
        const portrait = document.querySelector('[data-alt-zh]');
        if (portrait) {
            portrait.dataset.altEn ||= portrait.alt;
            portrait.alt = text(portrait.dataset.altEn, portrait.dataset.altZh);
        }
        const button = document.querySelector('.language-switch');
        if (button) {
            button.textContent = text('中文', 'English');
            button.lang = text('zh-CN', 'en');
            button.setAttribute('aria-label', text('切换到中文', 'Switch to English'));
        }
    }

    function change(language) {
        apply(language);
        document.dispatchEvent(new Event('site-language-change'));
    }

    apply(savedLanguage());
    document.addEventListener('DOMContentLoaded', () => {
        const button = document.querySelector('.language-switch');
        if (!button) return;
        apply(text('en', 'zh'));
        button.addEventListener('click', () => {
            const next = text('zh', 'en');
            try {
                localStorage.setItem(storageKey, next);
            } catch { /* The current page can still switch when storage is unavailable. */ }
            change(next);
        });
    });
    // A tab or a page restored from the browser's back/forward cache can be stale.
    function sync() {
        const saved = savedLanguage();
        if (saved !== text('en', 'zh')) change(saved);
    }
    window.addEventListener('storage', event => {
        if (event.key === storageKey || event.key === null) sync();
    });
    window.addEventListener('pageshow', event => { if (event.persisted) sync(); });

    return { text, updatePageTitle };
})();
