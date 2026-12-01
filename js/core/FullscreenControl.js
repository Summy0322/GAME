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
        window.visualViewport?.addEventListener('scroll', () => this.layout());
        window.addEventListener('orientationchange', () => this.settleLayout());
        window.screen.orientation?.addEventListener?.('change', () => this.settleLayout());
        window.addEventListener('pageshow', () => this.settleLayout());
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.settleLayout(); });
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
        this.settleLayout();
    },
    settleLayout() {
        // 全螢幕、系統橫向鎖定與工具列收起可能分幾步才完成。
        // 每次都讀取當下尺寸，並只在轉換後短暫補查，不持續輪詢。
        for (const timer of this.layoutTimers || []) clearTimeout(timer);
        this.layout();
        this.layoutTimers = [80, 250, 600, 1200].map(delay => setTimeout(() => this.layout(), delay));
    },
    layout() {
        const viewport = window.visualViewport;
        const positive = values => values.filter(value => Number.isFinite(value) && value > 0);
        const widths = positive([window.innerWidth, viewport?.width]);
        const heights = positive([window.innerHeight, viewport?.height]);
        if (!widths.length || !heights.length) return;
        // 工具列／轉向時，layout viewport 和實際看得見的區域未必同步。
        // 取兩者都容得下的範圍，避免暫時較大的高度把底部推出畫面。
        const root = document.documentElement;
        const dimensions = {
            '--viewport-width': Math.min(...widths),
            '--viewport-height': Math.min(...heights),
            '--viewport-left': Math.max(0, viewport?.offsetLeft || 0),
            '--viewport-top': Math.max(0, viewport?.offsetTop || 0)
        };
        for (const [name, value] of Object.entries(dimensions)) {
            const pixels = `${value}px`;
            if (root.style.getPropertyValue(name) !== pixels) root.style.setProperty(name, pixels);
        }
        const stage = document.getElementById('game-wrapper');
        if (!stage) return;
        const game = stage.getBoundingClientRect(), button = this.button.getBoundingClientRect();
        const overlaps = button.left < game.right && button.right > game.left && button.top < game.bottom && button.bottom > game.top;
        document.documentElement.classList.toggle('fullscreen-over-stage', overlaps);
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
        } finally {
            this.settleLayout();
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
