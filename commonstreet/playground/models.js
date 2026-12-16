const byId = id => document.getElementById(id);
const drop = byId('model-drop');
const picker = byId('model-file');
const dialog = byId('model-review');
const form = byId('model-form');
const status = byId('model-status');
const feedback = byId('review-status');
const progress = byId('model-progress');
const submit = byId('review-submit');
const endpoint = new URL('/city/api/models', document.baseURI);
const offline = 'Uploads are unavailable on this host. Nothing was sent.';
let selection = 0;
let file;
let upload;
let local;

function message(element, text) {
  element.textContent = text;
  element.hidden = !text;
}

async function inbox(receipt) {
  const response = await fetch(endpoint, {
    headers: receipt ? {'X-Receipt': receipt} : {},
    cache: 'no-store',
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Unavailable');
  return response.json();
}

async function choose(files) {
  const attempt = ++selection;
  message(status, '');
  if (files.length !== 1 || !/\.glb$/i.test(files[0].name)) {
    message(status, 'Choose one self-contained .glb file with embedded textures.');
    return;
  }
  const candidate = files[0];
  if (candidate.size > 500_000_000) {
    message(status, 'Over 500 MB. See City rules to request an exception.');
    return;
  }
  try {
    const header = new DataView(await candidate.slice(0, 12).arrayBuffer());
    if (header.byteLength < 12 || header.getUint32(0) !== 0x676c5446 ||
        header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== candidate.size) {
      throw new Error('Invalid GLB');
    }
  } catch {
    if (attempt === selection) message(status, 'This file is not a complete GLB 2.0 model. Check the export.');
    return;
  }
  if (attempt !== selection) return;
  message(status, 'Checking the review inbox…');
  try {
    const policy = await inbox();
    if (attempt !== selection) return;
    if (policy.standard !== 250_000_000 || policy.maximum !== 500_000_000 ||
        typeof policy.local !== 'boolean') throw new Error('Unknown policy');
    local = policy.local;
    file = candidate;
    form.reset();
    form.elements.title.value = file.name.slice(0, -4).replace(/[-_]+/g, ' ').slice(0, 80);
    const size = (file.size / 1e6).toLocaleString('en', {maximumFractionDigits: 3});
    const tier = file.size > policy.standard ? 'Extra size approval required' : 'Standard review';
    byId('model-summary').textContent = file.name + ' · ' + (file.size < 1000 ? '<0.001' : size) + ' MB · ' + tier;
    byId('review-scope').textContent = local
      ? 'Local preview only. The file stays on this computer for review.'
      : 'A reviewer checks the model and its license before it joins the source library.';
    submit.textContent = local ? 'Save to local inbox' : 'Submit for review';
    message(status, '');
    message(feedback, '');
    dialog.showModal();
    form.elements.title.focus();
  } catch {
    if (attempt === selection) {
      message(status, offline + ' ');
      const proposal = document.createElement('a');
      proposal.href = 'https://github.com/HareliField/OpenCity/issues/new?template=proposal.md';
      proposal.textContent = 'Propose a model on GitHub';
      status.append(proposal);
    }
  }
}

drop.addEventListener('click', () => picker.click());
picker.addEventListener('change', () => {
  if (picker.files.length) choose([...picker.files]);
  picker.value = '';
});
for (const event of ['dragover', 'drop']) {
  window.addEventListener(event, e => {
    if (e.dataTransfer.types.includes('Files')) e.preventDefault();
  });
}
drop.addEventListener('dragover', e => {
  e.preventDefault();
  drop.classList.add('dragging');
});
drop.addEventListener('dragleave', e => {
  if (!drop.contains(e.relatedTarget)) drop.classList.remove('dragging');
});
drop.addEventListener('drop', e => {
  e.preventDefault();
  drop.classList.remove('dragging');
  if (!dialog.open) choose([...e.dataTransfer.files]);
});

function showReceipt(receipt, state, preview) {
  const descriptions = {
    pending: 'Waiting for review.',
    approved: 'Approved for the source library. Publication and city placement are separate.',
    rejected: 'Declined. The reviewer did not add this model to the library.'
  };
  if (!Object.hasOwn(descriptions, state)) throw new Error('Unknown state');
  const link = document.createElement('a');
  link.href = '#submission=' + receipt;
  link.textContent = 'Review receipt';
  message(status, (preview ? 'Local inbox · ' : '') + descriptions[state] + ' ');
  status.append(link, ' · Bookmark this link to check again.');
}

async function restoreReceipt() {
  const receipt = /^#submission=([a-f0-9]{32})$/.exec(location.hash)?.[1];
  if (!receipt) return;
  const attempt = ++selection;
  try {
    const result = await inbox(receipt);
    if (attempt === selection) showReceipt(receipt, result.status, result.local);
  } catch {
    if (attempt === selection) message(status, 'This receipt is unavailable. Check the original site and try again.');
  }
}
window.addEventListener('hashchange', restoreReceipt);
restoreReceipt();

function cancel() {
  if (upload) upload.abort();
  else dialog.close();
}
byId('review-cancel').addEventListener('click', cancel);
byId('review-close').addEventListener('click', cancel);
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  cancel();
});
dialog.addEventListener('close', () => {
  file = null;
  form.reset();
  drop.focus();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (upload || !file) return;
  const details = Object.fromEntries(new FormData(form));
  details.rights = form.elements.rights.checked;
  for (const input of form.querySelectorAll('input:not([type="checkbox"])')) {
    if (!input.value.trim()) {
      message(feedback, 'Fill in each field before submitting.');
      input.focus();
      return;
    }
  }
  const request = new XMLHttpRequest();
  request.open('POST', endpoint);
  request.responseType = 'json';
  request.timeout = 30 * 60 * 1000;
  request.setRequestHeader('Content-Type', 'model/gltf-binary');
  request.setRequestHeader('X-Model-Info', encodeURIComponent(JSON.stringify(details)));
  upload = request;
  submit.disabled = true;
  for (const input of form.elements) if (input.tagName === 'INPUT') input.disabled = true;
  progress.hidden = false;
  progress.value = 0;
  message(feedback, 'Uploading…');
  request.upload.onprogress = e => {
    if (e.lengthComputable) {
      progress.value = e.loaded / e.total;
      if (e.loaded === e.total) message(feedback, 'Checking the model…');
    }
  };
  request.onloadend = () => {
    upload = null;
    progress.hidden = true;
    submit.disabled = false;
    for (const input of form.elements) if (input.tagName === 'INPUT') input.disabled = false;
    const result = request.response;
    if (request.status === 202 && result?.status === 'pending' && /^[a-f0-9]{32}$/.test(result.receipt)) {
      dialog.close();
      showReceipt(result.receipt, result.status, local);
    } else {
      message(feedback, result?.error || 'No receipt received. Check your connection and try again.');
    }
  };
  request.onabort = () => {
    dialog.close();
    message(status, 'Upload stopped. If the transfer had finished, it may already be in review.');
  };
  request.send(file);
});
