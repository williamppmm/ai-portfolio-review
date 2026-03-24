let stTimer;

export function setStatus(msg, color) {
  const el = document.getElementById('save-status');
  el.textContent = msg;
  el.style.color = color;
  clearTimeout(stTimer);
  stTimer = setTimeout(() => { el.textContent = ''; }, 3500);
}

export function setPriceTimestamp(text, color) {
  const el = document.getElementById('price-timestamp');
  el.textContent = text;
  el.style.display = 'inline-block';
  el.style.color = color;
}
