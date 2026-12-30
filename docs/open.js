"use strict";

(async () => {
  const message = document.querySelector('#cover p');
  const retry = document.querySelector('#cover button');
  retry.onclick = () => location.reload();
  window.addEventListener('hashchange', () => location.reload());
  const token = location.hash.slice(1);
  if (!/^[\w-]{43}$/.test(token)) {
    message.textContent = 'Открой полную ссылку на подарок или отсканируй QR-код.';
    return;
  }
  let payload;
  try {
    const response = await fetch('./gift.bin', {cache: 'no-cache'});
    if (!response.ok) throw new Error();
    payload = new Uint8Array(await response.arrayBuffer());
  } catch {
    message.textContent = 'Не удалось загрузить подарок. Проверь интернет и попробуй ещё раз.';
    retry.hidden = false;
    return;
  }
  try {
    const raw = atob(token.replaceAll('-', '+').replaceAll('_', '/') + '=');
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(raw, c => c.charCodeAt(0)),
      'AES-GCM', false, ['decrypt']);
    const bytes = await crypto.subtle.decrypt({name: 'AES-GCM', iv: payload.subarray(0, 12)},
      key, payload.subarray(12));
    let offset = 4 + new DataView(bytes).getUint32(0);
    const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, offset - 4)));
    for (const [file, type, length] of data.images) {
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes, offset, length)], {type}));
      offset += length;
      for (const field of ['css', 'body', 'js']) data[field] = data[field].replaceAll(file, url);
    }
    const style = document.createElement('style');
    style.textContent = data.css;
    document.head.append(style);
    document.title = data.title;
    document.body.innerHTML = data.body;
    const script = document.createElement('script');
    script.textContent = data.js;
    document.body.append(script);
  } catch {
    message.textContent = 'Не удалось открыть подарок. Проверь, что ссылка скопирована целиком.';
    retry.hidden = false;
  }
})();
