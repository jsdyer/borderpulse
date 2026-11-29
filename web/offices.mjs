const input = typeof document === 'undefined' ? null : document.getElementById('office-query');
const status = typeof document === 'undefined' ? null : document.getElementById('office-status');
const results = typeof document === 'undefined' ? null : document.getElementById('office-results');

function matches(office, query) {
  const value = query.trim().toLocaleLowerCase('en-CA');
  return [office.number, office.name, office.city, office.province, ...office.services].some(field => String(field || '').toLocaleLowerCase('en-CA').includes(value));
}

async function initialise() {
  try {
    const response = await fetch(new URL('./data/offices.json', import.meta.url));
    if (!response.ok) throw new Error('Directory unavailable');
    const data = await response.json();
    function render() {
      const hits = data.offices.filter(office => matches(office, input.value));
      status.textContent = `${hits.length} matching offices. Showing up to 40.`;
      results.replaceChildren();
      for (const office of hits.slice(0, 40)) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = `./${encodeURIComponent(office.number)}/`;
        link.textContent = office.name;
        const place = document.createElement('span');
        place.textContent = ` — ${[office.city, office.province].filter(Boolean).join(', ')}`;
        item.append(link, place);
        results.append(item);
      }
    }
    input.addEventListener('input', render);
    render();
  } catch {
    status.textContent = 'The directory could not be loaded. Reload the page to try again.';
  }
}
if (input && status && results) initialise();
export { matches };
