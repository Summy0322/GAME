// 全螢幕作用於文件，讓舞台外的退出按鈕也能保留。
window.FullscreenControl = {
    busy: false,
    orientationRun: 0,
    orientationOwned: false,
    element() { return document.fullscreenElement || document.webkitFullscreenElement; },
    init() {
        this.button = document.getElementById('fullscreen-toggle');
        this.notice = document.getElementById('fullscreen-notice');
        if (!this.button) return;
        this.button.addEventListener('click', event => { event.stopPropagation(); this.toggle(); });
        this.button.addEventListener('keydown', event => event.stopPropagation());
        for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, () => this.sync());
        window.addEventListener('resize', () => this.layout());
        window.visualViewport?.addEventListener('resize', () => this.layout());
        this.sync();
    },
    sync() {
        const active = !!this.element();
        const entered = active && !this.active;
        this.active = active;
        this.button.setAttribute('aria-pressed', String(active));
        this.button.setAttribute('aria-label', active ? '離開全螢幕' : '進入全螢幕');
        this.button.title = active ? '離開全螢幕' : '進入全螢幕';
        if (!active) this.unlock();
        else if (entered) void this.landscape();
        this.layout();
    },
    layout() {
        const root = document.documentElement, style = getComputedStyle(document.body);
        const left = parseFloat(style.paddingLeft) || 0, top = parseFloat(style.paddingTop) || 0;
        const right = parseFloat(getComputedStyle(this.button).right) || 8;
        const bottom = parseFloat(style.paddingBottom) || 0;
        const width = root.clientWidth - left - Math.max(0, right - 8);
        const height = window.innerHeight - top - bottom;
        const stageWidth = Math.min(width, height * 16 / 9), stageHeight = stageWidth * 9 / 16;
        // 優先利用原有黑邊；接近 16:9 時才預留按鈕位置。
        const needsRail = (width - stageWidth) / 2 < 56 && (height - stageHeight) / 2 < 56;
        root.style.setProperty('--screen-control-space', needsRail ? '56px' : '0px');
    },
    showNotice(message) {
        clearTimeout(this.noticeTimer);
        this.notice.textContent = message;
        this.notice.hidden = false;
        this.noticeTimer = setTimeout(() => { this.notice.hidden = true; }, 4500);
    },
    unlock() {
        this.orientationRun++;
        if (this.orientationOwned) {
            this.orientationOwned = false;
            try { window.screen.orientation?.unlock?.(); } catch (_) { /* 已由瀏覽器解鎖。 */ }
        }
    },
    async landscape() {
        const run = ++this.orientationRun, orientation = window.screen.orientation;
        if (!orientation?.lock) {
            if (window.innerHeight > window.innerWidth) this.showNotice('已進入全螢幕，請將手機橫放。');
            return;
        }
        this.orientationOwned = true;
        try {
            await orientation.lock('landscape');
            if (!this.element()) this.unlock();
        } catch (_) {
            if (run === this.orientationRun) {
                this.orientationOwned = false;
                if (this.element() && window.innerHeight > window.innerWidth) this.showNotice('已進入全螢幕，請將手機橫放。');
            }
        }
    },
    async toggle() {
        if (this.busy) return;
        this.busy = true;
        this.button.disabled = true;
        this.notice.hidden = true;
        try {
            if (this.element()) {
                const exit = document.exitFullscreen || document.webkitExitFullscreen;
                if (!exit) throw new Error('exit unavailable');
                await exit.call(document);
                this.unlock();
            } else {
                const root = document.documentElement;
                const request = root.requestFullscreen || root.webkitRequestFullscreen;
                if (!request) {
                    this.showNotice('此瀏覽器不支援全螢幕，請橫放手機，或加入主畫面遊玩。');
                    return;
                }
                // 直接在使用者點擊內呼叫，保留手機要求的使用者啟用狀態。
                await request.call(root);
            }
        } catch (_) {
            this.showNotice(this.element() ? '暫時無法離開全螢幕，請使用系統返回操作。' : '無法進入全螢幕，請使用瀏覽器開啟並再試一次。');
        } finally {
            this.busy = false;
            this.button.disabled = false;
            this.sync();
        }
    }
};
document.addEventListener('DOMContentLoaded', () => window.FullscreenControl.init());
