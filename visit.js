// 방문자 수. 기기마다 하루에 한 번, 한 달에 한 번만 센다. 저장하는 것은 숫자뿐이다.
// 저장소와 규칙은 volley-relay/README.md. 보여 줄 곳은 <p id="visits" hidden></p>
(async () => {
    const DB = 'https://volley-relay-7f3k2-default-rtdb.asia-southeast1.firebasedatabase.app/v';
    const kst = new Date(Date.now() + 9 * 3600e3).toISOString().replace(/-/g, '');
    const day = 'd/' + kst.slice(0, 8), month = 'm/' + kst.slice(0, 6);
    const get = async key => {
        const r = await fetch(`${DB}/${key}.json`);
        if (!r.ok) throw new Error(r.status);
        return (await r.json()) || 0;
    };
    try {
        if (location.hostname === 'jiy3388.github.io' && !navigator.webdriver) {
            const seen = JSON.parse(localStorage.getItem('visit') || '[]');
            const add = [day, month].filter(k => !seen.includes(k));
            if (add.length) {
                const body = Object.fromEntries(add.map(k => [k, { '.sv': { increment: 1 } }]));
                const r = await fetch(`${DB}.json`, { method: 'PATCH', body: JSON.stringify(body), keepalive: true });
                if (r.ok) localStorage.setItem('visit', JSON.stringify([day, month]));
            }
        }
    } catch (e) { /* 못 세도 페이지는 그대로 쓴다 */ }
    const show = async () => {
        const box = document.getElementById('visits');
        if (!box) return;
        try {
            const [d, m] = await Promise.all([get(day), get(month)]);
            box.textContent = `오늘 방문자 ${d.toLocaleString()}명 · 이번 달 ${m.toLocaleString()}명`;
            box.hidden = false;
        } catch (e) { /* 숫자를 못 받으면 숨긴 채로 둔다 */ }
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show);
    else show();
})();
