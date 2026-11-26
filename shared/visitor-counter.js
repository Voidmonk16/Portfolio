const KEY = 'voidmonk-portfolio';
const ACTION = 'visits';
const NAMESPACE = 'view';
const FLAG = 'vm-visit-counted';

let value = null;
let fetchPromise = null;

function loadCounterAPI() {
  return new Promise((resolve, reject) => {
    if (window.counterApi) return resolve();

    const script = document.createElement('script');
    script.src = 'https://counterapi.com/counterapi.embed.js';
    script.async = true;
    script.onload = () => {
      if (window.counterApi) resolve();
      else reject(new Error('CounterAPI unavailable'));
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function updateValue(result) {
  const count = (result && typeof result.value === 'number') 
    ? result.value 
    : (result && typeof result.count === 'number' ? result.count : null);

  if (count === null) return null;

  value = count;
  window.dispatchEvent(
    new CustomEvent('vm:visits', { detail: { value } })
  );
  return value;
}

export function fetchVisits() {
  if (value !== null) return Promise.resolve(value);
  if (fetchPromise) return fetchPromise;

  fetchPromise = loadCounterAPI()
    .then(() => new Promise((resolve) => {
      let counted = false;
      try {
        counted = sessionStorage.getItem(FLAG) === '1';
      } catch (_) {}

      const callback = (err, result) => {
        if (err || !result) {
          fetchPromise = null;
          return resolve(null);
        }

        if (!counted) {
          try {
            sessionStorage.setItem(FLAG, '1');
          } catch (_) {}
        }

        const updated = updateValue(result);
        resolve(updated);
      };

      if (counted) {
        window.counterApi.read(KEY, ACTION, NAMESPACE, {}, callback);
      } else {
        window.counterApi.increment(KEY, ACTION, NAMESPACE, {}, callback);
      }
    }))
    .catch(() => {
      fetchPromise = null;
      return null;
    });

  return fetchPromise;
}

export function startVisitCounter() {
  fetchVisits().catch(() => {});
}

export const getVisits = () => value;
