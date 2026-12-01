(() => {
    'use strict';
    let loading = false;
    document.addEventListener('error', event => {
        if (event.target instanceof HTMLImageElement && event.target.classList.contains('team-logo')) event.target.hidden = true;
    }, true);
    // Remove old third-party workers before a token can be entered. A controlled
    // document must be reloaded after unregistering; the admin checks this too.
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(registrations => {
            for (const registration of registrations) {
                const worker = registration.active || registration.waiting || registration.installing;
                if (worker && /\/sw(?:\(1\))?\.js$/.test(new URL(worker.scriptURL).pathname)) registration.unregister().catch(() => {});
            }
        }).catch(() => {});
    }
    document.addEventListener('keydown', async event => {
        if (!(event.ctrlKey && event.shiftKey && event.code === 'KeyB')) return;
        event.preventDefault();
        if (loading) return;
        loading = true;
        try {
            if (!window.PLBetsData) await import('./bets-data.js');
            const admin = await import('./admin.js');
            admin.openAdmin();
        } catch { alert('Could not open the admin panel. Refresh the page and try again.'); }
        finally { loading = false; }
    }, true);
})();
