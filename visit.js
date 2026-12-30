// 방문 수. 들어올 때마다(새로고침 포함), 게임이나 도구를 열 때마다 센다. 첫 화면(게임)과 수업 도구를 오가는 것과 뒤로 가기는 세지 않는다. 저장하는 것은 숫자뿐이다.
// 저장소와 규칙은 volley-relay/README.md. 보여 줄 곳은 <p id="visits" hidden></p>,
// 게임별은 <p data-visits="폴더" hidden></p>
(async () => {
    const DB = 'https://volley-relay-7f3k2-default-rtdb.asia-southeast1.firebasedatabase.app/v';
    const kst = new Date(Date.now() + 9 * 3600e3).toISOString().replace(/-/g, '');
    const day = 'd/' + kst.slice(0, 8), month = 'm/' + kst.slice(0, 6);
    const get = async key => {
        const r = await fetch(`${DB}/${key}.json`);
        if (!r.ok) throw new Error(r.status);
        return (await r.json()) || 0;
    };
    const patch = body => fetch(`${DB}.json`, { method: 'PATCH', body: JSON.stringify(body), keepalive: true, priority: 'low' });
    try {
        if (location.hostname === 'jiy3388.github.io' && !navigator.webdriver) {
            const how = performance.getEntriesByType('navigation')[0]?.type;
            const menu = /^\/((tools|app)\/)?(index\.html)?$/.test(location.pathname);
            const inside = menu && document.referrer.startsWith(location.origin + '/');
            if (how === 'reload' || (how !== 'back_forward' && !inside)) {
                const one = { '.sv': { increment: 1 } };
                const slug = !menu && (location.pathname.match(/^\/([a-z0-9-]+)\//) || [])[1];
                await Promise.all([patch({ [day]: one, [month]: one }),
                    slug && patch({ [`g${day}/${slug}`]: one, [`g${month}/${slug}`]: one })]);
            }
        }
    } catch (e) { /* 못 세도 페이지는 그대로 쓴다 */ }
    const text = (d, m) => `${d.toLocaleString()}명 · 이번 달 ${m.toLocaleString()}명`;
    const showGames = async () => {
        const boxes = document.querySelectorAll('[data-visits]');
        if (!boxes.length) return;
        try {
            const [d, m] = await Promise.all([get('g' + day), get('g' + month)]);
            for (const b of boxes) {
                b.textContent = '오늘 ' + text(d[b.dataset.visits] || 0, m[b.dataset.visits] || 0);
                b.hidden = false;
            }
        } catch (e) { /* 숫자를 못 받으면 숨긴 채로 둔다 */ }
    };
    const show = async () => {
        showGames();
        const box = document.getElementById('visits');
        if (!box) return;
        try {
            const [d, m] = await Promise.all([get(day), get(month)]);
            box.textContent = '오늘 방문자 ' + text(d, m);
            box.hidden = false;
        } catch (e) { /* 숫자를 못 받으면 숨긴 채로 둔다 */ }
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show);
    else show();
    // 게임을 하고 뒤로 왔을 때 새 숫자로 바꾼다
    addEventListener('pageshow', e => e.persisted && show());
})();
